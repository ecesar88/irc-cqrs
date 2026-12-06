# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this project is

A **CQRS IRC clone** backend in TypeScript with hand-written (frameworkless) CQRS buses, built as an IDP (Individual Development Plan) project. A React-Ink CLI client is planned separately. GraphQL (Yoga + Pothos + `graphql-ws`) is the transport. PostgreSQL is the write store. Valkey (Redis-compatible, accessed through `ioredis`) is the read cache and the pub/sub event broker. Custom in-memory Command and Query buses connect the two sides.

**The repo is mid-transition.** Most of `src/` was copied from an older project (the "Kitchen Manager" API: cars, customers, orders, employees, etc.). Treat those modules as reference scaffolding, not IRC features. Specifically:

- `package.json` is a bare stub. The original scripts and dependencies are in `package copy.json` and have to be ported over before `pnpm` scripts work. `node_modules/` is still from the old project.
- `README.md`, `Makefile`, `docker-compose.yml` and `.env.example` still describe Kitchen Manager (container `kitchen_manager`, DB `kitchen_manager_db`, SQLite `DATABASE_URL`).
- `server.ts` at the root is a standalone raw-TCP HTTP learning exercise. It is not the app entry point.
- `src/server/cqrs/` contains only empty folders for now. No CQRS code has been written yet.

## Key docs (read before designing anything)

- `docs/impl/examples/entrypoint.md`: architecture diagrams, bus/projector examples, **the `cqrs/` folder layout, the import rule and where business logic lives**. This is the main design reference.
- `docs/impl/idp-cqrs-irc-plan.md`: stack, GraphQL→Command/Query→event mapping table and success criteria.
- `docs/impl/roadmap-compact.md` / `roadmap.md`: four monthly milestones: (1) write path with `connectUser`/`sendMessage`, (2) async projector into Valkey, (3) read path with `getChatHistory` served only from Valkey (must keep working with Postgres down), (4) subscriptions (`onMessageReceived`) and roster cleanup on disconnect.
- `docs/impl/error-handling-with-neverthrow.md`: error-handling concepts, the implementation guide and the rules checklist for `cqrs/`.
- `docs/impl/cli_implementation_plan.md`: the React-Ink client plan.

### Decisions that override `idp-cqrs-irc-plan.md`

- **Postgres access uses Prisma**, not vanilla `pg` with raw SQL migrations. Use the existing setup: `src/prisma/schema.prisma`, `src/config/prisma.ts` and `services/prismaService.ts`. Schema changes go through Prisma migrations.
- **The HTTP server stays on Express,** even though the plan's success criteria forbid it. `src/bootstrap.ts` and `src/utils/server/init.ts` mount Yoga on Express. When subscriptions are added, attach `graphql-ws` (via `ws`'s `WebSocketServer`) to the `http.Server` that Express's `listen` returns. A bare `node:http` server would be preferable but isn't planned right now, so don't migrate to it unless asked.

## Commands

Run these once the scripts from `package copy.json` are restored (package manager: **pnpm**):

```bash
pnpm dev                 # tsx watch with OTel instrumentation, entry src/bootstrap.ts, loads .env
pnpm test                # vitest (watch mode by default)
pnpm vitest run <path>   # run a single test file once, e.g. src/server/graphql/schema/user/__tests__/resolvers.test.ts
pnpm vitest run -t "<test name>"   # run tests whose name matches
pnpm typecheck           # tsc
pnpm lint:fix            # prettier --write .
pnpm db:migrate          # prisma migrate dev
pnpm db:seed             # seeds in src/seeds/
pnpm gen-docs            # SpectaQL docs into public/
```

- **Tests:** Vitest's global setup (`src/utils/tests/setup.ts`) loads `.env.test` and runs `pnpm prisma migrate deploy` before the suite. Resolver tests live in `__tests__/` next to the module and use `src/utils/tests/createMockServer.ts`.
- **Docker:** `docker-compose.yml` currently only starts Postgres 18 on port 5432. There is no Valkey service yet.

## Architecture

### Request flow

```
GraphQL resolver ──dispatch──► CommandBus ─► CommandHandler ─► Postgres ─► publish DomainEvent ─► Valkey pub/sub
                                                                                                    │
GraphQL resolver ──execute───► QueryBus ──► QueryHandler ──► Valkey read model ◄── projector ◄──────┘
GraphQL subscription ◄──────────────────────────────────────────────────────── Valkey pub/sub
```

- Command handlers return `ResultAsync<void, SpecificErrorUnion>` (neverthrow; see Error handling below). Clients read results through queries or subscriptions.
- The projector is a background worker. It `psubscribe`s to `channel:*:events` and updates Valkey structures: `channel:<id>:history` (a list trimmed to 50 entries) and `channel:<id>:roster` (a set).
- Subscribing and writing need **separate Valkey connections**, because a client in subscriber mode can't run `LPUSH` and similar commands.

### Layering in `src/server/`

- **Transport layer (existing):** `graphql/` (Pothos builder, schema, context, `InputValidationPlugin`), `controllers/`, `routes/`, `middleware/`, `interceptors/`, `plugins/` (Envelop error handlers, logger, payload formatter), `policies/` (CASL RBAC, auth scopes), `services/` (Prisma client). **No CQRS logic goes in these folders.**
- **`cqrs/` (new), grouped by feature:**
  - `_shared/`: `bus/` (CommandBus, QueryBus), `events/` (DomainEvent envelope, publisher), `projection/` (`projectorRunner`), Valkey clients, `errors.ts` (`DomainError`, `InfraError`) and `result.ts` (neverthrow adapters).
  - `user/`, `channel/`, `message/`: each has `commands/`, `queries/`, `errors.ts` (feature domain errors), `events.ts`, `projection.ts` (map from event type to handler) and `index.ts` (registers its handlers on the buses).
  - Presence/roster is part of `channel/`. Disconnect cleanup dispatches a `LeaveChannel` command.

### Rules

- **Import rule:** nothing in `cqrs/**` may import from `graphql/`, `routes/`, `controllers/` or `middleware/`. Dependencies only point from transport into `cqrs/`. The existing `src/utils/baseBusiness.ts` breaks this rule by importing `BusinessError` from `graphql/schema/_errors`. Don't copy that pattern.
- **Resolvers only translate** GraphQL args into a Command or Query and dispatch it. They never query a database directly (an IDP success criterion).
- **Where each kind of validation goes:**
  - Input shape (lengths, formats, required fields) goes in GraphQL input types and `InputValidationPlugin`.
  - Business rules (uniqueness, membership, eligibility) go in the **command handler**, checked against the **write DB, never the Valkey cache**. Rules shared between handlers go in pure functions under `cqrs/<feature>/policies/`.
  - Data integrity is enforced by DB constraints. `fromPrisma` classifies `P2002` as `UniqueViolation`, and handlers promote it to a domain error with `mapErr` (e.g. `UsernameTaken`), so there's no pre-check race.
- New projections go in the feature's `projection.ts`. Don't add a central `switch` over event types.

### Error handling (neverthrow)

`cqrs/**` uses neverthrow on purpose. It's a deliberate learning goal of the project, so don't suggest dropping it. The full guide is `docs/impl/error-handling-with-neverthrow.md`. Its §12 checklist is binding. In short:

- Handlers return `ResultAsync<void, SpecificErrorUnion>`. Never use plain `Error` as the error type, and never return `Promise<ResultAsync<…>>`.
- Every Prisma/Valkey call is wrapped with `fromPrisma` / `fromValkey` from `cqrs/_shared/result.ts`. Use `fromNullable` (an `== null` check, not truthiness) for "not found" on reads.
- Failure classes:
  - `DomainError` subclasses are client-safe and become GraphQL union members via Pothos ErrorsPlugin `errors.types`.
  - `InfraError` and its subclasses are masked for the client.
  - Defects (bugs, e.g. a missing handler registration) `throw`.
- Unwrap only at boundaries: `resolveResult` (in `graphql/utils/`) in resolvers, and `match` in the projector runner. The bus and handlers never unwrap. `_unsafeUnwrap` is for tests only.
- When a handler's error union changes, update the resolver field's `errors.types` and register the new error class as a GraphQL object.
- Don't import the inherited `src/utils/neverthrow.ts` / `BaseBusinessTemplate` from `cqrs/`. The guide's §8 lists their defects.

### Inherited patterns in old modules

Each `graphql/schema/<feature>/` in the copied modules has `types.ts`, `schemas.ts`, `operations.ts`, `resolvers.ts` and optionally `business.ts`/`service.ts`. Their business logic runs inside the GraphQL folder, through `BaseBusinessTemplate` (`src/utils/baseBusiness.ts`) and neverthrow. This is the pattern CQRS is replacing. Pothos is configured with `defaultInputFieldRequiredness: true` and the Errors and ScopeAuth plugins (`src/server/graphql/builder.ts`).

## Conventions

- **Prettier:** single quotes, no semicolons, `printWidth: 100`, no trailing commas.
- **Commits:** Conventional Commits, enforced by commitlint.
- **Path aliases** (`tsconfig.json`): `src/*`, and `@PrismaClient` → `src/prisma/generated/`.
- Environment variables are read through `src/environment/env.ts`.
