# IRC with CQRS and react-ink

## Architecture overview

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

## Links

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

## Todos/backlog

- Presence tracking domain:
  - For handling unexpected connection timeouts or disconnects using Redis Sets
