# Architecture

This is an IRC-style chat backend that uses **CQRS** (Command Query Responsibility Segregation). Writes and reads use separate paths and separate stores. Asynchronous domain events connect the two sides. A React Ink terminal client will talk to the server over GraphQL: queries and mutations over HTTP, and subscriptions over WebSocket.

> **Status:** this document describes the target design. The write path (Month 1) exists: the command bus, the four command handlers and their mutations. The read path, the projector and the subscriptions do not exist yet. See [roadmap.md](roadmap.md) for the milestones.

## Stack

| Concern | Choice | Why |
| --- | --- | --- |
| HTTP and GraphQL transport | Express + GraphQL Yoga + Pothos (code-first) | [ADR 0001](decisions/0001-express-pothos.md) |
| CQRS core | Plain TypeScript: hand-written buses, handlers, events and projector. No CQRS framework | [ADR 0001](decisions/0001-express-pothos.md) |
| Write model | PostgreSQL through Prisma | [ADR 0002](decisions/0002-prisma.md) |
| Read model and event broker | Valkey (pub/sub, lists, sets) through `iovalkey` | [ADR 0003](decisions/0003-valkey.md) |
| Realtime | GraphQL subscriptions over `graphql-ws` | |
| Client | React Ink, in a separate project | [ADR 0004](decisions/0004-independent-projects.md), [client plan](client/cli-plan.md) |

## The one rule

**GraphQL resolvers never access a datastore.** This rule includes `ctx.prisma`. A resolver maps its arguments to a Command or a Query. Then it dispatches that object through the matching bus. The resolver does nothing else.

- **Command handlers** enforce the business invariants, write to Postgres through Prisma, and then publish a domain event. They return nothing, or at most a confirmation.
- **Query handlers** read only from the Valkey projections. They never read from Postgres.
- **The projector** is the only component that writes to the read model. It consumes events and updates Valkey.

## Components

```mermaid
flowchart TB
  client["React Ink client"]

  subgraph api["GraphQL API: Express + Yoga + Pothos"]
    resolvers["Resolvers: args to Command or Query"]
    subs["Subscriptions: graphql-ws"]
  end

  subgraph core["CQRS core (plain TypeScript)"]
    cbus["CommandBus"] --> chandlers["Command handlers"]
    qbus["QueryBus"] --> qhandlers["Query handlers"]
  end

  subgraph stores["Stores"]
    pg[("PostgreSQL: write model")]
    vk[("Valkey: pub/sub + read model")]
  end

  projector["Projector worker"]

  client -- "HTTP: queries and mutations" --> resolvers
  subs -- "WebSocket push" --> client
  resolvers --> cbus
  resolvers --> qbus
  chandlers -- "Prisma" --> pg
  chandlers -- "publish domain event" --> vk
  vk -- "psubscribe channel:*:events" --> projector
  projector -- "LPUSH / LTRIM / SADD" --> vk
  qhandlers -- "LRANGE / SMEMBERS" --> vk
  vk -- "event stream" --> subs
```

## Lifecycle: send a message, then read it

```mermaid
sequenceDiagram
  participant A as Client A
  participant API as GraphQL API
  participant CB as CommandBus
  participant PG as PostgreSQL
  participant VK as Valkey
  participant PR as Projector
  participant QB as QueryBus
  participant B as Client B

  A->>API: mutation sendMessage
  API->>CB: dispatch SendMessageCommand
  CB->>PG: insert Message (Prisma)
  CB->>VK: PUBLISH channel:{id}:events MessageSentEvent
  API-->>A: confirmation

  VK-->>PR: pmessage MessageSentEvent
  PR->>VK: LPUSH + LTRIM channel:{id}:history

  VK-->>API: event on channel:{id}:events
  API-->>B: subscription onMessageReceived

  B->>API: query getChatHistory
  API->>QB: execute GetChatHistoryQuery
  QB->>VK: LRANGE channel:{id}:history 0 49
  API-->>B: messages
```

## Operations

| Action | GraphQL entry point | CQRS message | Store | Event emitted |
| --- | --- | --- | --- | --- |
| Register a user | `mutation connectUser` | `ConnectUserCommand` | Write: Postgres | `UserConnectedEvent` |
| Create a channel | `mutation createChannel` | `CreateChannelCommand` | Write: Postgres | `ChannelCreatedEvent` |
| Join a channel | `mutation joinChannel` | `JoinChannelCommand` | Write: Postgres | `UserJoinedEvent` |
| Send a message | `mutation sendMessage` | `SendMessageCommand` | Write: Postgres | `MessageSentEvent` |
| Fetch history | `query getChatHistory` | `GetChatHistoryQuery` | Read: Valkey list | none |
| List channel users | `query getActiveUsers` | `GetActiveUsersQuery` | Read: Valkey set | none |
| Live messages | `subscription onMessageReceived` | none (async iterator) | Valkey pub/sub | none |
| Disconnect (socket closed) | none (WebSocket `close`) | `DisconnectUserCommand` | Write: Postgres, then roster cleanup | `UserDisconnectedEvent` |

The original plan listed the commands, but it did not name `ChannelCreatedEvent` or `UserDisconnectedEvent`. These two names fill that gap. You can rename them.

## Bus contracts

Each bus is an in-memory registry. It maps the `type` of a message to exactly one handler:

```ts
export interface Command { readonly type: string }
export interface CommandHandler<T extends Command> {
  execute(command: T): Promise<void>
}

export interface Query { readonly type: string }
export interface QueryHandler<T extends Query, TResult> {
  execute(query: T): Promise<TResult>
}
```

At startup, `server/src/server/cqrs.ts` registers each handler explicitly with `bus.register(type, handler)`. If a type has no registered handler, `dispatch` throws an error. The bus also refuses a second handler for the same type. See [examples/cqrs-sketches.md](examples/cqrs-sketches.md) for longer sketches of the buses, handlers and projector.

Command handlers return nothing. When a mutation must return an id, the resolver generates the UUID, puts it in the command, and returns it after the dispatch.

## Code layout

The server code is split by CQRS side. All paths are in `server/src/`:

| Path | Contains | Can import |
| --- | --- | --- |
| `cqrs/` | The core: `Command`, `CommandHandler`, `CommandBus`, `DomainEvent`, `EventPublisher` | Nothing from Prisma, Pothos, Express or Valkey |
| `events/` | The event contracts that both sides share | `cqrs/` only |
| `write/` | One file per command: the command class and its handler | Prisma (through `WriteDb`), `cqrs/`, `events/` |
| `read/` | Month 2 and 3: the projector and the query handlers | Valkey, `cqrs/`, `events/` |
| `server/cqrs.ts` | The composition root: it builds each handler with its dependencies and registers it | All of the above |
| `server/graphql/schema/<module>/` | Pothos types and mutations. The resolvers only dispatch commands | `cqrs/` and the command classes. Never Prisma |

The GraphQL context gives resolvers `commandBus` and `user`. It does not give them a database client.

## Events

After the Postgres write succeeds, the command handler publishes an event through the `EventPublisher`. In Month 1 the publisher only logs the event. From Month 2, it publishes the event to Valkey as a JSON message:

```json
{
  "eventId": "uuid",
  "type": "MessageSentEvent",
  "occurredAt": "ISO-8601",
  "data": {
    "messageId": "…",
    "channelId": "…",
    "channelName": "#general",
    "authorId": "…",
    "content": "…",
    "createdAt": "ISO-8601"
  }
}
```

`occurredAt` is the time of the publication. The read side can use it to measure the data freshness (see the success criteria).

The handler publishes the event after the commit, not inside the transaction. If the publication fails after the commit, the event is lost. An outbox table (the handler writes the event in the same transaction, and a relay publishes it) would fix this. The Month 1 code does not have an outbox. See improvement I1 in the [roadmap](roadmap.md#improvements).

The projector selects its handler from the event `type`. It logs and ignores the types that it does not handle.

Plain pub/sub does not store messages. If the projector is down when a command handler publishes an event, the projector never receives that event. In that case, you would have to rebuild the read model from Postgres. Valkey Streams (consumer groups with acknowledgements) would fix this, if it becomes a real problem. See improvements I1 and I3 in the [roadmap](roadmap.md#improvements).

## Valkey key layout

| Key | Type | Written by | Read by |
| --- | --- | --- | --- |
| `channel:{id}:events` | Pub/sub channel | Command handlers | Projector, subscriptions |
| `channel:{id}:history` | List, newest first, capped with `LTRIM 0 49` | Projector | `GetChatHistoryQuery` |
| `channel:{id}:roster` | Set of user ids | Projector | `GetActiveUsersQuery`, presence cleanup |

Pub/sub needs dedicated connections, because a subscribed client cannot run normal commands. For this reason, each process keeps one connection for commands and a separate connection for subscriptions.

## Write model

The Prisma schema is in `server/src/prisma/schema.prisma`:

- **User**: `username` and `email` are unique. The password is a bcrypt hash. `role` is `DEVELOPER`, `ADMIN` or `USER`.
- **Channel**: `name` is unique, in IRC style (for example `#general`). A channel has an optional `topic` and an owner.
- **ChannelMember**: connects a User to a Channel (composite primary key), with a `joinedAt` time.
- **Message**: `content`, an author and a channel, with an index on `(channelId, createdAt)`.

Postgres is the system of record. If Valkey loses its data, you can rebuild the read model from Postgres.

## Success criteria

1. **Total isolation:** no resolver queries a datastore or calls a service directly. All work goes through the Command bus or the Query bus.
2. **Framework-free core:** the CQRS layer uses no CQRS framework and no DI framework. Express, Yoga and Pothos are only transport.
3. **Data freshness:** the time from the Postgres commit to the Valkey projection update stays below 50 ms.
4. **Read resilience:** history queries continue to work while Postgres is down. The Month 3 demo shows this.
