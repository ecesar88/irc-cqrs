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

---

## Improvements

These items are architecture and quality work outside the monthly features. The review after Month 1 found them. Each item names the milestone that it must come before. When you finish an item, mark it `[x]` and add an entry to the server changelog.

### Before Month 2

The Valkey work builds on these two items.

- [ ] **I1. Reliable event delivery.**
  - Problem: a command handler publishes its event after the commit. If the publication fails, or the process stops between the commit and the publication, the event is lost. Plain pub/sub also drops the events that arrive while the projector is down.
  - Plan: write each event to an outbox table, in the same transaction as the change. A relay reads the outbox, publishes the events and marks them as sent. As an alternative, publish to Valkey Streams and use consumer groups with acknowledgements.
- [ ] **I2. Neutral error classes.**
  - Problem: the command handlers import `BusinessError` and `RecordNotFoundError` from `src/server/graphql/schema/_errors/`. The write side then depends on the transport layer.
  - Plan: move the error classes to a module outside the GraphQL layer (for example `src/cqrs/errors.ts`). The GraphQL layer registers these classes as Pothos types and maps them.

### Before Month 3

- [ ] **I3. Projection rebuild.**
  - Problem: if the read model drifts from Postgres, nothing can repair it.
  - Plan: add a script that clears the Valkey projections and builds them again from Postgres. Use it after a projector failure and after a change to the projection shape.
- [ ] **I4. Chat history beyond 50 messages.**
  - Problem: the history projection keeps only the 50 newest messages (`LTRIM 0 49`), and query handlers never read Postgres. A client cannot page through older messages.
  - Plan: select one option and record it in an ADR. Option A: keep a longer list in Valkey, with a sorted set for pagination. Option B: a second read model for old messages. Option C: accept the limit for the MVP.

### Any time

- [ ] **I5. Uniqueness from the database constraints.**
  - Problem: the handlers read before they write (check, then act). Two requests at the same time can both pass the check. The unique constraint stops the second request, but the client gets a Prisma error instead of a `BusinessError`.
  - Plan: let the unique constraint decide. In the handler, map the Prisma `P2002` error to a `BusinessError`. Keep the read only if it gives a better error message.
- [ ] **I6. Auth and the CQRS rule.**
  - Problem: `login` and the stub context read Postgres directly, and the stub reads it on every request. This is an exception to the rule "queries never read Postgres", and no document records it.
  - Plan: record the exception in an ADR (auth is infrastructure, not a domain query), or move the reads behind the query bus. Replace the stub context with real JWT auth.
- [ ] **I7. Database error messages.**
  - Problem: for the Prisma codes `P2001`, `P2003`, `P2004` and `P2012`, the error handler sends the Prisma message to the client. That message can contain table and constraint names.
  - Plan: send a general message to the client, and log the Prisma message on the server.
- [ ] **I8. Scaffold cleanup.**
  - Problem: the scaffold has two logging stacks (winston and node-color-log), and a Prisma extension that calls `console.log` for each query. The rate limiter uses `x-forwarded-for` as the key, and a client can set that header to any value.
  - Plan: use one logger, and log the queries only at the debug level. Use the socket address as the rate-limiter key, or trust the header only behind a known proxy.
- [ ] **I9. Continuous integration.**
  - Problem: no pipeline runs the type check, the linter or the tests.
  - Plan: add a CI workflow for `server/` that starts Postgres and Valkey, and runs `pnpm typecheck`, `pnpm lint` and `pnpm test:run`. Limit it to changes in `server/**`, so that it moves with the server at the repository split.
- [ ] **I10. Versioning.**
  - Problem: `server/package.json` still has the Kitchen Manager version `1.0.0`, and the changelog has no versioning rule.
  - Plan: set the version to `0.1.0` for the first release. Add the Semantic Versioning statement to the changelog, and tag each release.
