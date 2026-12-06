# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

<<<<<<< HEAD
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
=======
## What this is

This repo is a CQRS IRC clone. It is an IDP learning project. Read these docs first:

- [docs/architecture.md](docs/architecture.md): the target design. It contains the operation matrix, the event envelope, the Valkey key layout and the write model.
- [docs/roadmap.md](docs/roadmap.md): the monthly milestones, their status, and the planned improvements (I1 to I10). Before you start a milestone, do the improvements that must come before it.
- [docs/decisions/](docs/decisions/): the stack decisions. These ADRs have priority over older text.

[docs/examples/cqrs-sketches.md](docs/examples/cqrs-sketches.md) is older text. It uses raw `pg`, `ioredis` and a bare HTTP server. The ADRs replace those choices.

### Stack

| Concern | Choice |
| --- | --- |
| Transport | Express + GraphQL Yoga + Pothos |
| CQRS core | Plain TypeScript: hand-written buses, handlers, events and projector. No CQRS library. No DI library. |
| Write model | PostgreSQL through Prisma (`@prisma/adapter-pg`) |
| Read model and pub/sub | Valkey through `iovalkey`. The project does not install `iovalkey` yet. |

### The core rule

Resolvers must not access a datastore. This rule includes `ctx.prisma`.

- A resolver maps its arguments to a Command or a Query. Then it dispatches that object through its bus.
- A command handler writes through Prisma. Then it publishes an event.
- A query handler reads only from Valkey.
- Only the projector writes to the read model.

### Current state

The write path (Month 1) exists. The read path, the projector and the subscriptions do not exist yet. These parts are live:

- the command bus and four commands: `connectUser`, `createChannel`, `joinChannel` and `sendMessage`
- a `LogEventPublisher` that only logs the domain events (Valkey comes in Month 2)
- the `auth` and `healthcheck` modules
- the Prisma models `User`, `Channel`, `ChannelMember` and `Message`
- Postgres and Valkey in Docker
- the first Prisma migration in `src/prisma/migrations/`

### Code layout (in `server/src/`)

The code is split by CQRS side. [docs/architecture.md](docs/architecture.md) has the full import rules.

- `cqrs/`: the core (`Command`, `CommandHandler`, `CommandBus`, `DomainEvent`, `EventPublisher`). Do not import Prisma, Pothos, Express or Valkey here.
- `events/`: the event contracts that both sides share.
- `write/<aggregate>/<command>.ts`: one command class and its handler in each file. Only this folder writes domain data through Prisma (`WriteDb`).
- `read/`: the projector and the query handlers (Month 2 and 3). Only Valkey.
- `server/cqrs.ts`: the composition root. It builds each handler and registers it on the bus.
- `server/graphql/schema/<module>/`: the Pothos types and mutations. The resolvers only dispatch commands.

### Add a command

1. Create `write/<aggregate>/<name>.ts` with the command class (static literal `type`) and the handler.
2. In the handler, enforce the business rules. Throw `BusinessError` or `RecordNotFoundError`.
3. Write through `WriteDb`. Use `$transaction` for more than one write.
4. After the write, publish the event. Define the event in `events/`.
5. Register the handler in `server/cqrs.ts`.
6. Add the mutation in `server/graphql/schema/<module>/`. Validate the input shape with Zod. List the error classes in `errors.types`.
7. In the resolver, generate the UUID, dispatch the command, and return the UUID.
8. Add tests in `write/__tests__/` and `server/graphql/__tests__/`.

## Repo layout

`server/` and `client/` are fully independent projects. They will become separate repos later.

- The repo has no workspace and no root `package.json`.
- Do not share code between the two projects.
- Do not share dependencies or configuration between the two projects.
- The GraphQL schema is the only contract between the two projects.

Folders:

- `server/` contains the API (package `@irc-cqrs/server`). **All paths below are relative to `server/`. Run all commands from `server/`.**
- `client/` is a placeholder for the React Ink client. See [docs/client/cli-plan.md](docs/client/cli-plan.md).
- The root contains only `docs/`, `.claude/` (agent skills), `.vscode/`, `README.md` and this file.

Git hooks:

- Husky hooks are in `server/.husky/`.
- The `prepare` script is `cd .. && husky server/.husky`.
- Git runs the hooks from the repo root. Start each hook with `cd server`.

## Writing English text

Use the `asd-ste100` skill ([.claude/skills/asd-ste100/SKILL.md](.claude/skills/asd-ste100/SKILL.md)) for all English text that you write in this repo. Select the mode from the type of text:

- **Strict:** error messages, log messages, GraphQL `description` strings, Zod error messages, prompts, and instructions for agents. This file is in this group.
- **STE-flavored:** Markdown docs, READMEs, ADRs, code comments, commit messages, and PR descriptions.

Do not apply the skill to identifiers or code. Do not apply the skill to text that you quote from a different source.

After you change a Markdown file, run the linter on that file. Run the linter from the repo root:

```bash
python3 .claude/skills/asd-ste100/scripts/ste-lint.py <file>
```

Fix the findings in the text that you wrote. Do not rewrite text from other authors, unless the task tells you to do it.

## Changelog

Each project has its own changelog in the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format. The server changelog is [server/CHANGELOG.md](server/CHANGELOG.md).

- When you make a notable change, add an entry to the `[Unreleased]` section in the same task. Do not wait for a release.
- Put each entry under one of these types: `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed` or `Security`.
- Write one change in each entry. Write for a user of the project: say what changed, not how you changed it.
- Do not add entries for refactors or test changes that users cannot see.
- A change to the root `docs/` goes in the changelog of the project that it describes.
- At a release, move the `[Unreleased]` entries to a new section: `## [x.y.z] - YYYY-MM-DD`. Then update the links at the end of the file.
- Write the entries in STE-flavored mode. Run the linter on the changelog after each change.

## Commands

Run these commands from `server/`:

```bash
make up                         # start Postgres and Valkey, then wait for the healthchecks
make migrate-dev name=<name>    # create and apply a Prisma migration (this does not generate the client)
pnpm prisma generate            # write the Prisma client to src/prisma/generated/ and the ERD to src/prisma/erd.svg
make seed                       # add dev@example.com/devpassword, 20 users (password "password"), #general and #random
pnpm dev                        # serve http://127.0.0.1:3001/graphql and write src/server/graphql/schema.graphql
pnpm test                       # run Vitest in watch mode
pnpm test:run                   # run Vitest one time (use this in hooks and CI)
pnpm test src/server/graphql/schema/healthcheck/__tests__/healthcheck.test.ts   # run one file
pnpm test -t "healthCheck"                                                    # run tests by name
pnpm typecheck                  # run tsc
pnpm lint                       # run ESLint
pnpm lint:fix                   # run Prettier
pnpm gen:schema                 # write schema.graphql, without a server start
make valkey-monitor             # stream all Valkey commands (use this to watch the projector)
```

Tests need the containers. Run `make up` before you run tests.

The Vitest global setup loads `.env.test`. Then it runs `prisma migrate deploy` on the `irc_cqrs_test` database. The script in `docker/postgres/init/` creates that database when Docker creates a new Postgres volume. [server/README.md](server/README.md) has more details.

## Architecture notes

- **Module registration:** `src/server/graphql/schema.ts` registers each module through side-effect imports of `schema/<module>/operations` and `schema/<module>/types`.
  - Import each new module in `schema.ts`.
  - If tests use the module, also import it in `src/utils/tests/createMockServer.ts`.
  - Do not declare a root type without fields. GraphQL rejects an empty object type. This applies to `mutationType` now and to `subscriptionType` later.
- **`schema.graphql`:** This file is a schema snapshot for client codegen.
  - `bootstrap.ts` calls `writeSchemaFile()` only when `NODE_ENV=development`.
  - `pnpm gen:schema` also calls `writeSchemaFile()`.
  - Do not make an import of `schema.ts` write files.
- **Validation:** Use the custom `InputValidationPlugin`.
  - Set the field-level option `validate: zodSchema`.
  - The Zod schema parses the full args object, for example `z.object({ input: … })`.
  - The plugin does not support the arg-level `.validate()` method from `@pothos/plugin-validation`.
  - See [server/docs/validation-plugin.md](server/docs/validation-plugin.md).
- **Errors:** The error classes are in `schema/_errors/`.
  - To return an error as a union result, list it in the field option `errors: { types: [...] }`. This option comes from the Pothos errors plugin.
  - The `neverthrow` helpers are in `src/utils/neverthrow.ts`.
  - The error handlers are in `src/server/plugins/errorHandlers/`.
- **Tests:** Vitest resolves the `src/*` and `@PrismaClient` aliases through `vitest.config.ts`. The test files run one at a time, because they share one test database.
  - Use `resetWriteModel(prisma)` to delete all rows between tests.
  - Use `RecordingEventPublisher` to inspect the published events.
  - Give `createTestServer(context)` a mutable context object. Call it only one time in each test file.
- **Service lifecycle:** `src/server/services/_manager.ts` contains a list of `{ name, init, shutdown }` entries.
  - The server runs each `init` at startup and each `shutdown` at exit.
  - Prisma is in this list. Add the Valkey clients to this list.
  - Pub/sub needs a dedicated subscriber connection.
- **Context:** The GraphQL context contains `commandBus` and `user`. It does not contain a database client.
  - The context is a stub. It loads the seeded `dev_user` for every request.
  - If the database has no seed data, `user` is null and authenticated mutations return `AuthError`.
  - Use `requireUser(ctx)` in a resolver to get a non-null user.
- **Auth:** The server signs JWTs with HS512 and `JWT_SECRET`. The `refreshToken` mutation is a stub.
- **Environment:** `src/environment/env.ts` validates the variables with Zod when a module imports it. Run scripts with `--env-file=.env`.
- **Imports:** The path aliases are `src/*` and `@PrismaClient`.
  - `@PrismaClient` points to the generated client in `src/prisma/generated/`. The generator is `prisma-client-js`.
  - Import Prisma types from `@PrismaClient`. Do not import them from the generated internal files.
- **Prisma client:** `pnpm prisma generate` writes the client to `src/prisma/generated/`. Git ignores this folder.
  - In Prisma 7, `prisma migrate dev` does not generate the client.
  - Run `pnpm prisma generate` after each change to `schema.prisma` and after a fresh clone.
  - If the client does not exist, Vitest fails with `Cannot find package '@PrismaClient'`.
- **ERD:** `pnpm prisma generate` also runs `prisma-erd-generator`. This generator writes `src/prisma/erd.svg` with mermaid-cli and the puppeteer `chrome-headless-shell`.
  - The puppeteer `postinstall` script downloads the browser to `~/.cache/puppeteer`. pnpm 10 does not run this script, because `package.json` does not approve it.
  - An ERD failure does not stop the client generation. But the command exits with an error.
  - If the ERD step fails with `Could not find Chrome (ver. <version>)`, run `pnpm dlx puppeteer browsers install chrome-headless-shell@<version>`.
  - Ignore the message `Unable to find chromium path for you MacOS arm64 machine`. It does not cause the failure.
  - To skip the ERD, run `DISABLE_ERD=true pnpm prisma generate`.
- **Legacy reference:** `reference/kitchen-manager/` contains modules from Kitchen Manager. The repo keeps them only as pattern examples.
  - tsc, ESLint and Vitest exclude this folder. Its imports do not resolve.
  - Do not import from this folder.
  - These modules call `ctx.prisma` directly. The core rule forbids this.
- **`server.ts`:** This file (directly in `server/`) is a raw TCP learning experiment. It is not part of the app.
- **Style:** Prettier (`.prettierrc.yaml`) sets no semicolons, single quotes, width 100 and no trailing commas. Commits follow Conventional Commits.
>>>>>>> 3750ab10a0f7302a5e041affaa75d8d855aa47f4
