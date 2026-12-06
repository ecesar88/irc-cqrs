# CQRS sketches

> These are early proof-of-concept snippets. They come from before the stack decisions. They use the raw `pg` driver, `ioredis` and a bare `http.createServer`. The project uses Prisma, Valkey through `iovalkey`, and Express instead (see [decisions](../decisions/)). The shapes of the buses, handlers, events and projector are still correct. [architecture.md](../architecture.md) contains the current design.

<<<<<<< HEAD:docs/impl/examples/entrypoint.md
<https://share.google/aimode/nB0mar4YJF0bonn4F>

### Overview 1: Component & Domain Architecture

```ASCII
===================================================================================
                   COMPONENT OVERVIEW & DOMAIN BOUNDARIES
===================================================================================

[ CLIENT / PRESENTATION DOMAIN ]
┌─────────────────────────────────────────────────────────────────────────────────┐
│ React-Ink CLI Client                                                            │
│  │                                                                              │
│  ├──> Terminal UI Layout Engine (Renders rooms, rosters, & input fields)        │
│  ├──> Apollo Client / Urql Core (Frameworkless GraphQL HTTP & WebSocket client) │
│  └──> Local State Store (Caches active room context, username, and token)       │
└─────────────────────────────────────────────────────────────────────────────────┘
       │ (HTTP Mutations/Queries)  ▲ (WS Subscriptions)
       ▼                           │
[ API GATEWAY LAYER ] ─────────────────────────────────────────────────────────────
┌─────────────────────────────────────────────────────────────────────────────────┐
│ GraphQL Server (graphql-yoga + graphql-ws + Pothos)                             │
│  │                                                                              │
│  ├──> Native HTTP / WS Listener (Manually attached to bare-metal Node http.Server)│
│  ├──> Pothos Schema Builder (Code-first execution types, Query/Mutation/Sub)    │
│  ├──> GraphQL Resolvers (Maps requests 1:1 to Command or Query payload objects)  │
│  └──> Connection Manager (Tracks open websocket handshakes & connection drops)  │
└─────────────────────────────────────────────────────────────────────────────────┘
       │                                           ▲
       │ (Dispatches Commands)                     │ (Executes Queries)
       ▼                                           │
[ APPLICATION CORE DOMAIN ] ───────────────────────┴───────────────────────────────
┌────────────────────────────────────────┐       ┌────────────────────────────────┐
│ WRITE MODEL (Command Domain)           │       │ READ MODEL (Query Domain)      │
│                                        │       │                                │
│ ├──> CommandBus Registry (Map store)   │       │ ├──> QueryBus Registry (Map)   │
│ ├──> Router/Dispatcher (Finds handlers)│       │ ├──> Router/Dispatcher         │
│ └──> Command Handlers                  │       │ └──> Query Handlers            │
│       ├──> Input Validator             │       │       └──> Read-Optimized Data │
│       ├──> Business Invariants Guard   │       │            Mapper              │
│       └──> Postgres Client Engine      │       │                                │
└────────────────────────────────────────┘       └────────────────────────────────┘
       │                                                   ▲
       │ (Emits Raw Domain Event)                          │ (Reads Formatted View)
       ▼                                                   │
[ ASYNCHRONOUS STORAGE & INTER-PROCESS COMMUNICATION LAYER ] ─────────────────────
┌─────────────────────────────────────────────────────────────────────────────────┐
│ PostgreSQL Storage Cluster (System of Record / Write DB)                        │
│  └──> Relational Tables (`users`, `channels`, transactional `channel_messages`) │
├─────────────────────────────────────────────────────────────────────────────────┤
│ Redis Distributed Memory Space (Transport Message Broker & In-Memory Read View) │
│  ├──> Pub/Sub Channels (`channel:*:events`) <─── (Bridges Write -> Read Domain) │
│  ├──> Read Cache Structures (`channel:*:history` Redis Lists [0..49])            │
│  └──> Presence Registry (`channel:*:roster` Redis Sets)                         │
├─────────────────────────────────────────────────────────────────────────────────┤
│ Asynchronous Background Worker (The Projector Module)                          │
│  ├──> Pattern Subscription Engine (`ioredis.psubscribe`)                         │
│  ├──> Event Route Discriminator (Evaluates JSON string schema metadata types)    │
│  └──> Cache Projection Pipeline (`ioredis.pipeline` targeting LPUSH & LTRIM)     │
└─────────────────────────────────────────────────────────────────────────────────┘

```

### Overview 2: High-Level End-to-End Runtime Lifecycle

```ASCII
===================================================================================
             HIGH-LEVEL LIFECYCLE: SEND MESSAGE <─> READ HISTORY LOOP
===================================================================================

[ USER A: SENDS A MESSAGE ]
   │
   ▼
1. React-Ink Terminal UI  ──────( Fires `sendMessage` Mutation )─────► [ GraphQL API ]
                                                                          │
                                                                  (Maps to Command)
                                                                          ▼
2. PostgreSQL (Write DB)  ◄────( Executed by CommandHandler )─────── [ Command Bus ]
   │                                                                      │
(Saves State Permanently)                                         (Returns `void`)
   │                                                                      ▼
   ▼                                                                [ GraphQL API ]
3. Redis Pub/Sub Stream   ◄────( Emits `MessageSentEvent` )               │
                                                                    (Returns `true`)
                                                                          ▼
                                                                [ React-Ink UI A ]
                                                               (Confirms Input Sent)
-----------------------------------------------------------------------------------
[ BACKEND COUPLING & STATE SYNCHRONIZATION ]

4. Redis Pub/Sub Stream ───────( Broadcasts Event Payload )───────► [ Async Projector ]
                                                                          │
                                                                    (Trims to Max 50)
                                                                          ▼
5. Redis Read-Cache     ◄──────( LPUSH Formatted JSON Message )───────────┘
   (`channel:123:history` List)
-----------------------------------------------------------------------------------
[ USER B: FETCHES HISTORY & RECEIVES LIVE CHAT UPDATES ]

   ┌─── A: READING RECENT CHAT HISTORY (On-Demand Query) ──────────────────────────┐
   │                                                                              │
   │   React-Ink UI B ─────( Fires `getChatHistory` )─────► [ GraphQL API ]       │
   │                                                           │                  │
   │                                                    (Maps to Query)           │
   │                                                           ▼                  │
   │   Redis Read Cache ◄──( Fetches via LRANGE 0 49 )─── [ Query Bus ]           │
   │         │                                                 │                  │
   │   (Instant Data) ─────────────────────────────────────────┴─► React-Ink UI B │
   │                                                                              │
   └─── B: RECEIVING NEW LIVE MESSAGES (Real-Time Push Stream) ───────────────────┘
   │                                                                              │
   │   React-Ink UI B ◄──( Pushes WebSocket Frame )── [ GraphQL Subscription ]    │
   │                                                           ▲                  │
   │                                                    (Listens via WS)          │
   │                                                           │                  │
   │   Redis Pub/Sub Stream ───────────────────────────────────┘                  │
   └──────────────────────────────────────────────────────────────────────────────┘

```

### Conversation

<https://share.google/aimode/Wt5hqFhWIUpVLNCzc>

## Project structure

The Write Model, Read Model and Async Storage & IPC layer live together under `src/server/cqrs/`. The other folders in `src/server/` (`graphql`, `controllers`, `routes`, `middleware`, `interceptors`, `plugins`, `policies`, `services`) belong to the transport layer and should not hold CQRS logic.

`cqrs/` is grouped by feature, matching the feature folders in `graphql/schema/`. Code shared by all features goes in `cqrs/_shared/`.

```ASCII
src/server/
├── controllers/ graphql/ interceptors/ middleware/   ← transport layer (existing)
├── plugins/ policies/ routes/ services/
└── cqrs/
    ├── _shared/                     cross-cutting plumbing, no feature logic
    │   ├── bus/
    │   │   ├── commandBus.ts        CommandBus + Command/CommandHandler interfaces
    │   │   └── queryBus.ts          QueryBus + Query/QueryHandler interfaces
    │   ├── events/
    │   │   ├── domainEvent.ts       DomainEvent<TType, TData> envelope (eventId, type, data)
    │   │   └── eventPublisher.ts    publishes to `channel:*:events` on Valkey
    │   ├── projection/
    │   │   └── projectorRunner.ts   one psubscribe, routes each event to the matching feature projection
    │   ├── valkey.ts                separate pub, sub and write clients
    │   ├── errors.ts                DomainError, InfraError (+ UniqueViolation, RecordNotFound)
    │   └── result.ts                fromPrisma / fromValkey / fromNullable (neverthrow adapters)
    │
    ├── user/
    │   ├── commands/
    │   │   └── connectUser.ts       ConnectUserCommand + handler
    │   ├── events.ts                UserConnectedEvent
    │   └── index.ts                 registers handlers on the buses
    │
    ├── channel/
    │   ├── commands/
    │   │   ├── joinChannel.ts
    │   │   └── leaveChannel.ts      also used by the connection-drop cleanup
    │   ├── queries/
    │   │   └── getRoster.ts         reads `channel:*:roster` set
    │   ├── events.ts                UserJoinedEvent, UserLeftEvent
    │   ├── projection.ts            SADD / SREM on the roster set
    │   └── index.ts
    │
    └── message/
        ├── commands/
        │   └── sendMessage.ts       validation + Postgres insert + publishes MessageSentEvent
        ├── queries/
        │   └── getChatHistory.ts    LRANGE on `channel:*:history`
        ├── events.ts                MessageSentEvent
        ├── projection.ts            LPUSH + LTRIM 0 49
        └── index.ts
```

- **Resolvers** (`graphql/schema/<feature>/resolvers.ts`) only build a Command or Query and send it to the matching bus.
- **Registration:** each feature's `index.ts` registers its own handlers on the buses. `bootstrap.ts` only imports the feature modules, so there's no central handler list.
- **Projections:** each feature's `projection.ts` exports a map from event type to projection handler. `projectorRunner.ts` subscribes once and merges the maps to route events. Adding a feature never means editing a central `switch`, which replaces the single `ChannelProjector` from the [Asynchronous Projector](#asynchronous-projector) example.
- **Postgres** keeps going through the existing Prisma setup (`src/config/prisma.ts`, `services/prismaService.ts`).
- **Valkey connections:** subscribing and writing need separate connections, because a connection in subscriber mode can't run commands like `LPUSH`.
- **Presence** is part of `channel/`: the roster is the channel's member list, and cleanup after a connection drops is just a `LeaveChannel` command. If presence later needs its own rules, such as heartbeats or away status, it can move into a separate `presence/` folder.
- **Why one `cqrs/` folder** instead of separate `core/` and `infrastructure/` folders: the projector and the pub/sub bridge link the write side to the read side, so they change together with both.

### Import rule

Nothing in `cqrs/**` may import from `graphql/`, `routes/`, `controllers/` or `middleware/`. Dependencies only point from the transport layer into `cqrs/`. Errors, types and validation that handlers need belong in `cqrs/` (or a transport-free shared folder), not in `graphql/schema/_errors`. This can be enforced with ESLint's `import/no-restricted-paths`.

## Where business logic lives

Business rules (e.g. "username must be unique", "user is eligible for a discount", "user must be in the channel to post") go in the **command handler**, never in the command object or the GraphQL resolver.

- **Command:** plain data describing what the user wants to do. No logic, no dependencies.
- **Resolver:** translates a GraphQL request into a command and dispatches it. Rules placed here would be skipped by any other caller (CLI, tests, workers).
- **Handler:** loads the current state, checks the rules, writes to the DB and publishes the event.

> **Error handling convention:** handlers in `cqrs/` return neverthrow `ResultAsync<void, SpecificErrorUnion>` and are unwrapped only at the boundary (resolvers, projector runner). The full rules, the concepts behind them and a side-by-side lifecycle comparison with exceptions are in [Error handling with neverthrow](../error-handling-with-neverthrow.md). The examples below show both styles.

### Three kinds of validation

| Kind | Example | Where | Why |
| --- | --- | --- | --- |
| **Input shape** | username is 3–16 chars, matches `[a-z0-9_]`, field is required | GraphQL input types + `InputValidationPlugin` | Only depends on the request, so it can reject early without touching the DB |
| **Business rule** | username not taken, user eligible for discount, user is a channel member before posting | Command handler (optionally through a policy function) | Needs current state and must apply no matter where the command came from |
| **Data integrity** | `UNIQUE(username)` | Postgres constraint | The final guarantee against races |

### Request lifecycle: `connectUser(username: "alice")`

```ASCII
React-Ink client
  │  mutation connectUser(username: "alice")
  ▼
GraphQL layer  (src/server/graphql/...)
  ├─ 1. Schema/type check            → wrong type / missing field     → GraphQL error
  ├─ 2. InputValidationPlugin        → "username too short"           → validation error
  └─ 3. Resolver: new ConnectUserCommand("alice") → commandBus.dispatch(cmd)
  ▼
CommandBus  (cqrs/_shared/bus)
  └─ 4. Looks up handler by cmd.type
  ▼
ConnectUserHandler  (cqrs/user/commands/connectUser.ts)
  ├─ 5. Load state from the WRITE DB (Postgres), not the Valkey cache
  ├─ 6. Check invariants: "username already taken?" → UsernameTaken
  ├─ 7. Write: INSERT INTO users ...   (UNIQUE violation → map to same UsernameTaken)
  └─ 8. Publish UserConnectedEvent    → Valkey `...:events`
  ▼
Resolver returns true  ───────────────────────────────►  client
                                    (async, separately)
Projector picks up UserConnectedEvent → updates read model in Valkey
```

A failure at any step stops the request there. How the failure reaches the client depends on the style:

- **Exceptions:** the handler throws, and the error goes back up through `dispatch` and the resolver. Pothos's ErrorsPlugin (for error classes listed in the field's `errors.types`) or the existing `plugins/errorHandlers` turn it into a GraphQL error. The resolver needs no try/catch.
- **neverthrow (project convention):** the handler returns `Err(UsernameTaken)`. The bus passes the `ResultAsync` through untouched, and the resolver unwraps it once with `resolveResult`, which rethrows the error so ErrorsPlugin can return it as a GraphQL union member.

### Example: `connectUser` with exceptions (for comparison)

```typescript
// cqrs/user/commands/connectUser.ts
import { Prisma } from '@PrismaClient'
import { prisma } from '../../../services/prismaService'
import type { Command, CommandHandler } from '../../_shared/bus/commandBus'
import { BusinessError } from '../../_shared/errors'
import { eventPublisher } from '../../_shared/events/eventPublisher'
import { userConnected } from '../events'

// The command: plain data, no logic
export class ConnectUserCommand implements Command {
  readonly type = 'ConnectUserCommand'
  constructor(public readonly username: string) {}
}

// The handler: where the business rules live
export class ConnectUserHandler implements CommandHandler<ConnectUserCommand> {
  async execute(cmd: ConnectUserCommand): Promise<void> {
    // Business rule, checked against the write DB (never the Valkey read cache)
    const existing = await prisma.user.findUnique({ where: { username: cmd.username } })
    if (existing) throw new BusinessError('Username already taken')

    let user
    try {
      user = await prisma.user.create({ data: { username: cmd.username } })
    } catch (error) {
      // Another request inserted the same username between the check and the insert
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new BusinessError('Username already taken')
      }
      throw error
    }

    await eventPublisher.publish(userConnected({ userId: user.id, username: user.username }))
  }
}
```

```typescript
// cqrs/user/index.ts
import { commandBus } from '../_shared/bus/commandBus'
import { ConnectUserHandler } from './commands/connectUser'

commandBus.register('ConnectUserCommand', new ConnectUserHandler())
```

```typescript
// graphql/schema/user/resolvers.ts: no business logic, only translation
builder.mutationField('connectUser', (t) =>
  t.boolean({
    args: { username: t.arg.string({ required: true }) }, // input shape rules live on the arg/input type
    resolve: async (_, args) => {
      await commandBus.dispatch(new ConnectUserCommand(args.username))
      return true
    },
  }),
)
```

### Example: `connectUser` with neverthrow (project convention)

The same feature following the [neverthrow rules](../error-handling-with-neverthrow.md#12-rules-checklist). `fromPrisma`, `UniqueViolation` and `InfraError` come from `cqrs/_shared/` (see [§5 of the guide](../error-handling-with-neverthrow.md#5-implementation-guide-for-this-project)).

```typescript
// cqrs/user/commands/connectUser.ts
import type { ResultAsync } from 'neverthrow'
import { prisma } from '../../../services/prismaService'
import type { Command, CommandHandler } from '../../_shared/bus/commandBus'
import { InfraError, UniqueViolation } from '../../_shared/errors'
import { eventPublisher } from '../../_shared/events/eventPublisher'
import { fromPrisma } from '../../_shared/result'
import { UsernameTaken } from '../errors'
import { userConnected } from '../events'

// Every way this command can fail, visible in the type
export type ConnectUserError = UsernameTaken | InfraError

export class ConnectUserCommand implements Command {
  readonly type = 'ConnectUserCommand'
  constructor(public readonly username: string) {}
}

export class ConnectUserHandler implements CommandHandler<ConnectUserCommand, ConnectUserError> {
  execute(cmd: ConnectUserCommand): ResultAsync<void, ConnectUserError> {
    // No separate "does it exist?" query: the UNIQUE constraint IS the check,
    // and mapErr promotes the violation into a domain error. No race, one round trip.
    return fromPrisma(prisma.user.create({ data: { username: cmd.username } }))
      .mapErr((e) => (e instanceof UniqueViolation ? new UsernameTaken(cmd.username) : e))
      .andThen((user) =>
        eventPublisher.publish(userConnected({ userId: user.id, username: user.username }))
      )
  }
}
```

```typescript
// cqrs/user/index.ts: same as before
commandBus.register('ConnectUserCommand', new ConnectUserHandler())
```

```typescript
// graphql/schema/user/operations.ts: unwrap once, at the boundary
builder.mutationField('connectUser', (t) =>
  t.boolean({
    errors: { types: [UsernameTaken] }, // becomes a GraphQL union member the client can switch on
    args: { username: t.arg.string({ required: true }) },
    resolve: (_, args) =>
      resolveResult(
        commandBus
          .dispatch<ConnectUserError>(new ConnectUserCommand(args.username))
          .map(() => true)
      ),
  }),
)
```

What changes compared with the exception version:

- **The signature lists every failure.** `ResultAsync<void, UsernameTaken | InfraError>` tells callers what can go wrong, and the compiler checks it.
- **Prisma errors are classified once,** in `fromPrisma`. The handler never inspects `P2002` itself.
- **The bus never unwraps.** `resolveResult` is the only place a `Result` becomes a throw.
- **InfraError** (DB down, Valkey timeout) isn't listed in `errors.types`, so it's masked for the client and logged by the Envelop error handlers.

### Example: shared policy (discount eligibility)

When a rule is needed by more than one handler, put it in a pure function under the feature's `policies/` folder. Because it's a plain function, it can be tested without a database.

```typescript
// cqrs/<feature>/policies/discountEligibility.ts
export type EligibilityInput = { accountAgeDays: number; ordersCount: number; hasActiveDiscount: boolean }

export function isEligibleForDiscount(input: EligibilityInput): boolean {
  return !input.hasActiveDiscount && input.accountAgeDays >= 30 && input.ordersCount >= 3
}
```

- **Controls a write** (applying the discount at checkout): the command handler loads the input from Postgres, calls the policy and fails with a domain error (e.g. `err(new NotEligibleForDiscount())`) if it returns `false`.
- **Only displayed** ("you're eligible"): a query handler calls the same policy with data from the read model.

### Things to watch for

- **Check rules against the write DB, not the read cache.** Valkey is updated asynchronously and can lag behind, so two requests could both see "alice" as free.
- **Check-then-insert has a race.** The `UNIQUE` constraint is what guarantees uniqueness. The exception example catches `P2002` itself. The neverthrow example skips the pre-check and lets `fromPrisma` classify the violation as `UniqueViolation`, which `mapErr` promotes to `UsernameTaken`.
- **Don't reuse the inherited helpers** (`src/utils/neverthrow.ts`, `BaseBusinessTemplate`, `BusinessError` in `graphql/schema/_errors`). They break the [import rule](#import-rule) and the neverthrow rules. See the [anti-patterns list](../error-handling-with-neverthrow.md#8-anti-patterns-seen-in-this-repo).
- **Command return values:** commands return `ResultAsync<void, SpecificErrorUnion>`. The client reads results through queries or subscriptions.

## Links
=======
## Source conversations
>>>>>>> 3750ab10a0f7302a5e041affaa75d8d855aa47f4:docs/examples/cqrs-sketches.md

- Architecture overview: <https://share.google/aimode/nB0mar4YJF0bonn4F>
- Conversation: <https://share.google/aimode/Wt5hqFhWIUpVLNCzc>
- Lifecycle: <https://share.google/aimode/7P0mP44v9PcL0ACad>

## Examples

```bash
npm install graphql graphql-yoga graphql-ws ws @pothos/core ioredis
npm install --save-dev typescript @types/node @types/ws tsx
```

```typescript

import { createServer } from 'node:http';
import { createYoga, createSchema } from 'graphql-yoga';
import { WebSocketServer } from 'ws';
import { useServer } from 'graphql-ws/lib/use/ws';
import SchemaBuilder from '@pothos/core';
import Redis from 'ioredis';

// ==========================================
// 1. IN-MEMORY CQRS BUS INFRASTRUCTURE
// ==========================================
export interface Command { readonly type: string; }
export interface CommandHandler<T extends Command> {
  execute(command: T): Promise<void>;
}

export class CommandBus {
  private handlers = new Map<string, CommandHandler<any>>();

  register<T extends Command>(type: string, handler: CommandHandler<T>) {
    this.handlers.set(type, handler);
  }

  async dispatch(command: Command): Promise<void> {
    const handler = this.handlers.get(command.type);
    if (!handler) throw new Error(`No handler found for command: ${command.type}`);
    await handler.execute(command);
  }
}

// Instantiate our Singleton Buses
const commandBus = new CommandBus();
const redisPub = new Redis(); // Used to publish read-model events
const redisSub = new Redis(); // Used to listen for real-time subscription streams

// ==========================================
// 2. DOMAIN LOGIC (COMMAND & HANDLER EXAMPLE)
// ==========================================
class SendMessageCommand implements Command {
  readonly type = 'SendMessageCommand';
  constructor(public channelId: string, public sender: string, public content: string) {}
}

class SendMessageHandler implements CommandHandler<SendMessageCommand> {
  async execute(command: SendMessageCommand): Promise<void> {
    // 1. Run business logic & validate invariants here.
    // 2. Save directly to your operational Write Database (e.g., Postgres client).
    console.log(`[Write DB] Message saved to channel ${command.channelId}`);

    // 3. Emit Domain Event to update the Read Model & trigger Subscriptions asynchronously
    const eventPayload = JSON.stringify({
      channelId: command.channelId,
      sender: command.sender,
      content: command.content,
      timestamp: new Date().toISOString(),
    });
    
    await redisPub.publish(`channel:${command.channelId}:messages`, eventPayload);
  }
}

// Manually register handlers into the bus
commandBus.register('SendMessageCommand', new SendMessageHandler());

// ==========================================
// 3. POTHOS GRAPHQL SCHEMA BUILDER (CODE-FIRST)
// ==========================================
// Define the shape of our graph objects
interface ChatMessage {
  channelId: string;
  sender: string;
  content: string;
  timestamp: string;
}

const builder = new SchemaBuilder<{
  Objects: { Message: ChatMessage };
}>({});

// Define GraphQL object types
builder.objectType('Message', {
  fields: (t) => ({
    channelId: t.exposeString('channelId'),
    sender: t.exposeString('sender'),
    content: t.exposeString('content'),
    timestamp: t.exposeString('timestamp'),
  }),
});

// Root Types Setup
builder.queryType({
  fields: (t) => ({
    hello: t.string({
      resolve: () => 'IRC System Operational',
    }),
  }),
});

builder.mutationType({
  fields: (t) => ({
    sendMessage: t.boolean({
      args: {
        channelId: t.arg.string({ required: true }),
        sender: t.arg.string({ required: true }),
        content: t.arg.string({ required: true }),
      },
      resolve: async (_, args) => {
        // Map the mutation arguments 1-to-1 directly into a Command
        const command = new SendMessageCommand(args.channelId, args.sender, args.content);
        
        // Dispatch to the Command Bus (Mutate side)
        await commandBus.dispatch(command);
        return true;
      },
    }),
  }),
});

builder.subscriptionType({
  fields: (t) => ({
    onMessageReceived: t.field({
      type: 'Message',
      args: { channelId: t.arg.string({ required: true }) },
      subscribe: async function* (_, args) {
        // Create an internal generator queue bound to Redis Pub/Sub events
        const channelPattern = `channel:${args.channelId}:messages`;
        const queue: ChatMessage[] = [];
        let resolveNext: ((value: unknown) => void) | null = null;

        redisSub.subscribe(channelPattern);
        redisSub.on('message', (channel, message) => {
          if (channel === channelPattern) {
            queue.push(JSON.parse(message));
            if (resolveNext) {
              resolveNext({ value: queue.shift(), done: false });
              resolveNext = null;
            }
          }
        });

        while (true) {
          if (queue.length > 0) {
            yield queue.shift()!;
          } else {
            yield new Promise<ChatMessage>((resolve) => {
              resolveNext = resolve as any;
            });
          }
        }
      },
      resolve: (payload) => payload,
    }),
  }),
});

const schema = builder.toSchema();

// ==========================================
// 4. BARE-METAL SERVER WIRING (YOGA + WS)
// ==========================================
// Build the core HTTP/Yoga app handler
const yoga = createYoga({ schema });
const server = createServer(yoga);

// Layer the native WebSocket protocol server over our HTTP server port
const wsServer = new WebSocketServer({
  server,
  path: yoga.graphqlEndpoint,
});

// Delegate all websocket client management to graphql-ws
useServer(
  {
    schema,
    execute: yoga.execute,
    subscribe: yoga.subscribe,
  },
  wsServer
);

const PORT = 4000;
server.listen(PORT, () => {
  console.log(`🚀 IRC Core API running at http://localhost:${PORT}${yoga.graphqlEndpoint}`);
  console.log(`🔌 Live WebSocket Subscriptions linked at ws://localhost:${PORT}${yoga.graphqlEndpoint}`);
});

```

<https://share.google/aimode/md42Q023BdG8qLXfY>

## Query Bus

```typescript
import Redis from 'ioredis';
import SchemaBuilder from '@pothos/core';

// Ensure you have a running Redis instance or a mock client
const redisReadClient = new Redis();

// ==========================================
// 1. PURE TYPESCRIPT QUERY BUS 
// ==========================================
export interface Query { readonly type: string; }
export interface QueryHandler<TQuery extends Query, TResult> {
  execute(query: TQuery): Promise<TResult>;
}

export class QueryBus {
  private handlers = new Map<string, QueryHandler<any, any>>();

  register<TQuery extends Query, TResult>(type: string, handler: QueryHandler<TQuery, TResult>) {
    this.handlers.set(type, handler);
  }

  async execute<TResult>(query: Query): Promise<TResult> {
    const handler = this.handlers.get(query.type);
    if (!handler) throw new Error(`No handler found for query: ${query.type}`);
    return handler.execute(query) as Promise<TResult>;
  }
}

// Instantiate the Query Bus Singleton
const queryBus = new QueryBus();

// ==========================================
// 2. DOMAIN LOGIC: GET CHAT HISTORY QUERY
// ==========================================
// Strongly typed shape matching the read-model data in Redis
interface ChatMessage {
  channelId: string;
  sender: string;
  content: string;
  timestamp: string;
}

class GetChatHistoryQuery implements Query {
  readonly type = 'GetChatHistoryQuery';
  constructor(public channelId: string, public limit: number) {}
}

class GetChatHistoryHandler implements QueryHandler<GetChatHistoryQuery, ChatMessage[]> {
  async execute(query: GetChatHistoryQuery): Promise<ChatMessage[]> {
    const redisKey = `channel:${query.channelId}:history`;
    
    // Read directly from a Redis List (or Sorted Set) representing the Read Projection
    // LRANGE retrieves items from index 0 to limit-1
    const rawMessages = await redisReadClient.lrange(redisKey, 0, query.limit - 1);
    
    // Map string values out of Redis back into strict domain objects
    return rawMessages.map((msg) => JSON.parse(msg) as ChatMessage);
  }
}

// Manually register our standalone handler to our frameworkless Query Bus
queryBus.register('GetChatHistoryQuery', new GetChatHistoryHandler());

// ==========================================
// 3. POTHOS GRAPHQL INTEGRATION
// ==========================================
// Instantiating/extending your existing Pothos builder instance
const builder = new SchemaBuilder<{
  Objects: { Message: ChatMessage };
}>({});

// Ensure the type system is registered
builder.objectType('Message', {
  fields: (t) => ({
    channelId: t.exposeString('channelId'),
    sender: t.exposeString('sender'),
    content: t.exposeString('content'),
    timestamp: t.exposeString('timestamp'),
  }),
});

// Defining the Root Query Layer mapping to the Query Bus
builder.queryType({
  fields: (t) => ({
    getChatHistory: t.field({
      type: ['Message'], // Tells Pothos this returns an Array of Messages
      args: {
        channelId: t.arg.string({ required: true }),
        limit: t.arg.int({ defaultValue: 50 }),
      },
      resolve: async (_, args) => {
        // Instantiate the Query Command Object
        const query = new GetChatHistoryQuery(args.channelId, args.limit ?? 50);
        
        // Route it through our internal Query Bus (completely bypassing domain/write layers)
        const result = await queryBus.execute<ChatMessage[]>(query);
        return result;
      },
    }),
  }),
});

```

<https://share.google/aimode/KIV8aTsLtNhNs9o7C>

## Command Bus

```typescript
import pg from 'pg';
import Redis from 'ioredis';
import SchemaBuilder from '@pothos/core';

// Setup our external library connections
const pgClient = new pg.Client({ connectionString: 'postgresql://...' });
const redisPubClient = new Redis();

// ==========================================
// 1. PURE TYPESCRIPT COMMAND BUS 
// ==========================================
export interface Command { readonly type: string; }
export interface CommandHandler<TCommand extends Command> {
  // Returns void because Commands do not return data back to the user
  execute(command: TCommand): Promise<void>;
}

export class CommandBus {
  private handlers = new Map<string, CommandHandler<any>>();

  register<TCommand extends Command>(type: string, handler: CommandHandler<TCommand>) {
    this.handlers.set(type, handler);
  }

  async dispatch(command: Command): Promise<void> {
    const handler = this.handlers.get(command.type);
    if (!handler) throw new Error(`No handler found for command: ${command.type}`);
    await handler.execute(command);
  }
}

// Instantiate the Command Bus Singleton
const commandBus = new CommandBus();

// ==========================================
// 2. DOMAIN LOGIC: SEND MESSAGE COMMAND
// ==========================================
class SendMessageCommand implements Command {
  readonly type = 'SendMessageCommand';
  constructor(
    public channelId: string, 
    public senderId: string, 
    public content: string
  ) {}
}

class SendMessageHandler implements CommandHandler<SendMessageCommand> {
  async execute(command: SendMessageCommand): Promise<void> {
    // A. Business Logic & Invariants Checking
    if (command.content.trim() === '') {
      throw new Error('Cannot send an empty message');
    }

    // B. Safe Write to Primary Database (PostgreSQL)
    const queryText = 'INSERT INTO channel_messages(channel_id, sender_id, content, created_at) VALUES($1, $2, $3, NOW()) RETURNING *';
    const values = [command.channelId, command.senderId, command.content];
    
    // We run the safe transactional write
    const dbResult = await pgClient.query(queryText, values);
    const savedMessage = dbResult.rows[0];

    // C. Emit a Domain Event to bridge the Write side to the Read side
    // We publish a JSON payload representing the event that just happened
    const eventPayload = JSON.stringify({
      eventId: crypto.randomUUID(),
      type: 'MessageSentEvent',
      data: {
        channelId: savedMessage.channel_id,
        senderId: savedMessage.sender_id,
        content: savedMessage.content,
        timestamp: savedMessage.created_at,
      }
    });

    // We stream it into Redis Pub/Sub so listeners can react instantly
    await redisPubClient.publish(`channel:${command.channelId}:events`, eventPayload);
  }
}

// Manually register our handler to our frameworkless Command Bus
commandBus.register('SendMessageCommand', new SendMessageHandler());

// ==========================================
// 3. POTHOS GRAPHQL INTEGRATION
// ==========================================
// Setting up the GraphQL Schema Builder
const builder = new SchemaBuilder({});

// Defining the Root Mutation Layer mapping to the Command Bus
builder.mutationType({
  fields: (t) => ({
    sendMessage: t.boolean({
      args: {
        channelId: t.arg.string({ required: true }),
        senderId: t.arg.string({ required: true }),
        content: t.arg.string({ required: true }),
      },
      resolve: async (_, args) => {
        // 1. Transform raw GraphQL input into a Domain Command object
        const command = new SendMessageCommand(args.channelId, args.senderId, args.content);
        
        // 2. Dispatch to the command bus. If it fails, an error bubbles up to GraphQL.
        await commandBus.dispatch(command);
        
        // 3. Return a structural confirmation (boolean) indicating receipt
        return true;
      },
    }),
  }),
});
```

## Asynchronous Projector

```typescript
import Redis from 'ioredis';

// Setup our Redis clients
// We need a dedicated subscription client because once a client calls SUBSCRIBE, 
// it enters subscriber mode and cannot run standard commands like LPUSH.
const redisSubClient = new Redis(); 
const redisWriteClient = new Redis(); // Used to write data to the read-cache

// ==========================================
// 1. DEFINING THE PROJECTOR
// ==========================================
export class ChannelProjector {
  async start() {
    console.log('📡 Channel Projector background worker started...');

    // Subscribe to events across ALL channels using a wildcard pattern
    // This matches the `channel:${channelId}:events` channel used in our Command Bus
    await redisSubClient.psubscribe('channel:*:events');

    // Listen for incoming pattern-matched messages
    redisSubClient.on('pmessage', async (pattern, channel, rawEvent) => {
      try {
        const event = JSON.parse(rawEvent);
        
        // Route the event to the correct projection logic based on its type
        switch (event.type) {
          case 'MessageSentEvent':
            await this.handleMessageSent(event.data);
            break;
            
          case 'UserJoinedEvent':
            // You can easily add more event handlers here later!
            // await this.handleUserJoined(event.data);
            break;

          default:
            console.warn(`[Projector] Unhandled event type: ${event.type}`);
        }
      } catch (error) {
        console.error('[Projector Error] Failed to process event:', error);
      }
    });
  }

  // ==========================================
  // 2. PROJECTION LOGIC (UPDATING THE READ MODEL)
  // ==========================================
  private async handleMessageSent(eventData: {
    channelId: string;
    senderId: string;
    content: string;
    timestamp: string;
  }) {
    const historyKey = `channel:${eventData.channelId}:history`;

    console.log(`[Projector] Catching event! Projecting message into Redis key: ${historyKey}`);

    // Create a clean data structure optimized exactly for what the Query Bus expects
    const readModelMessage = JSON.stringify({
      channelId: eventData.channelId,
      sender: eventData.senderId,
      content: eventData.content,
      timestamp: eventData.timestamp,
    });

    // We execute an atomic pipeline to update our Redis Read Cache line
    const pipeline = redisWriteClient.pipeline();

    // 1. Push the new message to the head (left side) of the Redis list
    pipeline.lpush(historyKey, readModelMessage);

    // 2. Trim the list to a maximum length (e.g., keep only the 50 most recent messages)
    // This prevents your memory cache from growing infinitely and slowing down
    pipeline.ltrim(historyKey, 0, 49);

    // Execute both commands atomically
    await pipeline.exec();
    
    console.log(`[Projector] Successfully updated Read Cache for channel ${eventData.channelId}`);
  }
}

// ==========================================
// 3. EXECUTION
// ==========================================
// In your server entry file, you simply instantiate and start it
const projector = new ChannelProjector();
projector.start();
```
