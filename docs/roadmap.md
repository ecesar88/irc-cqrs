# Roadmap

The plan splits the backend MVP into four monthly milestones. Each milestone delivers one layer of the [architecture](architecture.md). Each milestone ends with a live demo at a 1-on-1. The React Ink client comes after the backend MVP is complete.

| Month | Focus | Core libraries | Demo | Status |
| --- | --- | --- | --- | --- |
| 1 | Write path | Pothos, Prisma | A GraphQL mutation adds a row in Postgres | 🟡 In progress |
| 2 | Sync engine | `iovalkey` | A command handler publishes an event, and the projector updates Valkey in a separate process | ⚪ Not started |
| 3 | Read path | Pothos, `iovalkey` | A GraphQL query gets its data from Valkey, even with Postgres stopped | ⚪ Not started |
| 4 | Live streaming | `graphql-ws` | A message sent in window A appears in window B | ⚪ Not started |
| 5+ | Terminal client | React Ink, graphql-codegen | A chat between two terminals | ⚪ Not started |

When a milestone changes state, update its status: ⚪ not started, 🟡 in progress, 🟢 done.

**Completed scaffolding:** the Express + Yoga + Pothos server, the Prisma write model (users, channels, memberships and messages), and Postgres and Valkey in `docker-compose`.

---

## Month 1: the write path (command pipeline)

**Goal:** show that actions can enter the system, pass the business rules, and persist in the source of truth. No frontend is necessary.

- [x] Build the plain TypeScript `CommandBus` registry (`server/src/cqrs/`).
- [x] Implement the command handlers (`server/src/write/`) and the Pothos mutations `connectUser`, `createChannel`, `joinChannel` and `sendMessage`. The resolvers only dispatch commands.
- [x] Publish the domain events through an `EventPublisher`. In Month 1 the publisher only logs them.
- [x] Add tests for the bus, the handlers and the mutations.
- [ ] Create the initial Prisma migration: run `make migrate-dev name=init` and commit it.
- [ ] Run the tests and the demo.

**Demo:** run `sendMessage` from GraphiQL at `/graphql`. Then show the new row in Prisma Studio (`make studio`), with its timestamp and UUID.

## Month 2: the sync engine (asynchronous projector)

**Goal:** connect the write side to the read side asynchronously, through events on Valkey.

- Add the `iovalkey` clients as services in `src/server/services/_manager.ts`. Use one client for commands and publishing, and one client for subscriptions.
- After the Postgres commit, make each command handler publish a JSON event (for example `MessageSentEvent`) to `channel:{id}:events`.
- Build the `ChannelProjector` worker:
  - It runs `psubscribe` on `channel:*:events`.
  - It writes the history projection with `LPUSH` and `LTRIM`.
  - It writes the roster projection with `SADD` and `SREM`.

**Demo:** run `make valkey-monitor` next to the API. Run a mutation. Show that the projector receives the event and writes the history entry within milliseconds.

## Month 3: the read path (query pipeline)

**Goal:** serve all reads from Valkey. The read path does not use the transactional store at all.

- Build the plain TypeScript `QueryBus` registry.
- Implement `GetChatHistoryHandler` (`LRANGE`) and `GetActiveUsersHandler` (`SMEMBERS` on the channel roster).
- Add the Pothos queries `getChatHistory` and `getActiveUsers`.

**Demo:** show the latency of a chat history query. Then stop the Postgres container (`docker compose stop postgres`). Show that the same query still returns immediately.

## Month 4: live event streaming (GraphQL subscriptions)

**Goal:** complete the real-time loop. The server pushes new messages to connected clients.

- Attach `graphql-ws` to the `http.Server` that Express returns.
- Add the Pothos subscriptions `onMessageReceived` and `onUserJoined`. Valkey pub/sub supplies their events.
- Track the active users in `channel:{id}:roster`. When a socket closes, dispatch `DisconnectUserCommand` to remove the user.

**Demo:** open two GraphiQL windows next to each other. Subscribe in window A. Send a message in window B. The message appears in window A without a refresh.

## Month 5+: terminal client

Build the React Ink client as a separate project in `client/` (see [client/cli-plan.md](client/cli-plan.md)). Generate its GraphQL types with graphql-codegen from the `schema.graphql` file of the server.
