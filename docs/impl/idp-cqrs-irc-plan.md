# IDP Project Plan: Frameworkless CQRS IRC Clone

## Project Overview

This project targets the design and implementation of a lightweight **Internet Relay Chat (IRC) clone** using **TypeScript** without any overarching web or application frameworks (e.g., NestJS, Express). System segregation relies on the **CQRS (Command Query Responsibility Segregation)** pattern to separate structural mutations (Commands) from read operations (Queries). Real-time communication and data isolation are managed via **GraphQL** (Mutations, Queries, and Subscriptions) built over vanilla HTTP/WebSocket engines.

---

## Technical Stack Architecture

* **Runtime & Language:** Node.js, [TypeScript](https://www.typescriptlang.org/) (Strict Mode), executed directly with `tsx`.
* **API Transport Layer:** [GraphQL Yoga](https://the-guild.dev/graphql/yoga) (Standalone HTTP execution) + `graphql-ws` (Independent RFC-compliant WebSocket transport).
* **Write Datastore:** [PostgreSQL](https://www.postgresql.org/) via the vanilla `pg` library (Direct SQL clients with explicit connection pooling).
* **Read & Cache Datastore:** [Redis](https://redis.io/) via `ioredis` (Used for fast lookups, channel user rosters, and ephemeral states).
* **Event Broker:** `ioredis` Pub/Sub (For cross-process data synchronization and live subscription pushes).

---

## Core CQRS Infrastructure Architecture (Vanilla TypeScript)

To decouple commands and queries without a framework, the application utilizes custom in-memory buses acting as mediators.

```
                  ┌───────────────────────────────┐
                  │       GraphQL Resolver        │
                  └───────────────┬───────────────┘
                                  │
                 ┌────────────────┴────────────────┐
                 ▼                                 ▼
       [Dispatches Command]               [Dispatches Query]
                 │                                 │
                 ▼                                 ▼
       ┌──────────────────┐               ┌──────────────────┐
       │   Command Bus    │               │    Query Bus     │
       └─────────┬────────┘               └─────────┬────────┘
                 │                                 │
                 ▼                                 ▼
       ┌──────────────────┐               ┌──────────────────┐
       │ Command Handler  │               │  Query Handler   │
       └─────────┬────────┘               └─────────┬────────┘
                 │                                 │
                 ▼                                 ▼
       ┌──────────────────┐               ┌──────────────────┐
       │ Write DB (pg)    │               │ Read DB (Redis)  │
       └──────────────────┘               └──────────────────┘
```

### 1. Command Bus Code Architecture

```typescript
export interface Command { readonly type: string; }
export interface CommandHandler<T extends Command> {
  execute(command: T): Promise<void>;
}

export class CommandBus {
  private handlers = new Map<string, CommandHandler<any>>();

  public register<T extends Command>(type: string, handler: CommandHandler<T>): void {
    this.handlers.set(type, handler);
  }

  public async dispatch(command: Command): Promise<void> {
    const handler = this.handlers.get(command.type);
    if (!handler) throw new Error(`No Command Handler registered for: ${command.type}`);
    await handler.execute(command);
  }
}
```

### 2. Query Bus Code Architecture

```typescript
export interface Query { readonly type: string; }
export interface QueryHandler<T extends Query, TResult> {
  execute(query: T): Promise<TResult>;
}

export class QueryBus {
  private handlers = new Map<string, QueryHandler<any, any>>();

  public register<T extends Query, R>(type: string, handler: QueryHandler<T, R>): void {
    this.handlers.set(type, handler);
  }

  public async dispatch<R>(query: Query): Promise<R> {
    const handler = this.handlers.get(query.type);
    if (!handler) throw new Error(`No Query Handler registered for: ${query.type}`);
    return await handler.execute(query) as R;
  }
}
```

---

## Technical Mapping Matrix

| Functional Action | GraphQL Entry Point | CQRS Mechanism | Storage Dependency | Event Emitted |
| :--- | :--- | :--- | :--- | :--- |
| **User Sign On** | `mutation connectUser` | `ConnectUserCommand` | Write: `PostgreSQL` | `UserConnectedEvent` |
| **Join IRC Room** | `mutation joinChannel` | `JoinChannelCommand` | Write: `PostgreSQL` | `UserJoinedEvent` |
| **Send Text Msg** | `mutation sendMessage` | `SendMessageCommand` | Write: `PostgreSQL` | `MessageSentEvent` |
| **Fetch History** | `query getHistory` | `GetHistoryQuery` | Read: `Redis` / `PostgreSQL` fallback | None |
| **Get Room Users** | `query getActiveUsers` | `GetActiveUsersQuery` | Read: `Redis` (Set data structures) | None |
| **Realtime Stream** | `subscription onMessage` | AsyncIterator Engine | Read: `Redis Pub/Sub` | None |

---

## Complete Implementation Roadmap

### Phase 1: Foundations & Domain Design (Weeks 1-2)

* **Infrastructure Initialization:** Set up standard TypeScript configs, paths matching, and environment loading using vanilla `dotenv`.
* **Database Provisioning:** Design raw SQL schemas containing strict constraints for tables `users`, `channels`, and `messages`. Write pure migration scripts.
* **Bus Integration:** Wire up the standalone `CommandBus` and `QueryBus` classes. Implement structural type checks.

### Phase 2: Engine Coupling & GraphQL Integration (Weeks 3-4)

* **Server Implementation:** Scaffold a bare-metal Node.js `http.createServer` instance passing execution handlers off to `graphql-yoga`.
* **Resolvers Mapping:** Map GraphQL Mutations straight into typed commands, forwarding execution parameters directly to `commandBus.dispatch()`.
* **Write Handlers Development:** Implement the command handlers utilizing the `pg` connection pool. Guard state boundaries manually using SQL isolation levels.

### Phase 3: Projections & Real-Time Sync Layer (Weeks 5-6)

* **Projection Engine:** Build independent domain event listeners. When a command succeeds, emit an event out to a data projector.
* **Cache Synchronization:** The data projector reads incoming events and updates optimized Redis structures (`HSET` for state, `ZADD` for chronologically sorted log items).
* **WebSocket Engine Setup:** Configure `graphql-ws` directly onto the Node HTTP server server instance. Map `Subscription` schemas out to target specific `ioredis` Pub/Sub keys.

### Phase 4: Error Mitigation & Verification (Week 7)

* **Connection Termination Safety:** Catch sudden WebSocket disconnections (`ws.on('close')`). Issue a `DisconnectUserCommand` asynchronously to pull presence out of the active read caches.
* **Testing Coverage:** Write unit suites for custom routing loops, and build integration sweeps validating data visibility states between writes to Postgres and reads from Redis.

---

## Success Criteria & Performance Targets

1. **Total Isolation:** Zero occurrences of GraphQL schema resolvers directly querying databases or calling alternative services bypassing the custom Command/Query buses.
2. **Framework Freedom:** Package configurations must show absolutely no dependencies on NestJS, Express, Fastify, or custom wrapper libraries.
3. **Data Freshness:** Read synchronization latency (the interval between Postgres execution commit and Redis representation update) must stay consistently under 50 milliseconds.
