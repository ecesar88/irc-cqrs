# IRC CQRS: server

This is the GraphQL backend for the IRC clone.

- Express, GraphQL Yoga and Pothos serve the API.
- A plain TypeScript CQRS core writes to PostgreSQL through Prisma.
- The same core reads from Valkey projections.

[`../docs/architecture.md`](../docs/architecture.md) describes the design. [`../docs/roadmap.md`](../docs/roadmap.md) describes the plan. [`CHANGELOG.md`](CHANGELOG.md) lists the changes.

> The write path (Month 1) exists: the command bus, the command handlers and four mutations. The read path, the projector and the subscriptions do not exist yet.

## Prerequisites

- **Node.js 22.21.1** (see `.nvmrc` and `.node-version`)
- **pnpm 10.17.1**. `package.json` pins this version, and `corepack enable` uses it.
- **Docker** with Compose v2, for Postgres and Valkey

## Getting started

```bash
cp .env.example .env
pnpm install
make up                      # start Postgres and Valkey, then wait for the healthchecks
make migrate-dev name=init   # first time only: create and apply the first migration (commit it)
make seed                    # add the users and the #general and #random channels
pnpm dev                     # serve http://127.0.0.1:3001/graphql
```

After you commit the first migration, a fresh clone needs only two commands: `make setup` and `pnpm dev`. `make setup` runs `up`, `migrate` and `seed`.

**Seed accounts:**

- `dev@example.com` / `devpassword`, with the `DEVELOPER` role
- 20 random users, `<username>@example.com` / `password`, with the `USER` role

## Environment

`src/environment/env.ts` validates the variables at startup. See `.env.example` for example values.

| Variable | Required | Default | Notes |
| --- | --- | --- | --- |
| `APP_NAME` | yes | | The startup banner shows this name |
| `NODE_ENV` | | `development` | `development`, `production` or `test` |
| `SERVER_HOSTNAME` | yes | | |
| `SERVER_PORT` | | `3333` | `.env.example` uses `3001`, and `spectaql.yml` expects `3001` |
| `DATABASE_URL` | yes | | PostgreSQL connection string |
| `VALKEY_URL` | | `redis://127.0.0.1:6379` | Valkey uses the Redis protocol, so the URL starts with `redis://` |
| `JWT_SECRET` | yes | | The secret for the HS512 token signatures |
| `ENABLE_AUTH` | | `false` | `true`/`false` (also `1`/`0`, `yes`/`no`, `on`/`off`). When true, `authenticateResolver` enforces the allowed roles |

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Starts the server in watch mode with OpenTelemetry instrumentation. It also writes `schema.graphql` |
| `pnpm test` | Runs Vitest in watch mode |
| `pnpm test:run` | Runs Vitest one time. Use this command in hooks and CI |
| `pnpm typecheck` | Runs `tsc` |
| `pnpm lint` / `pnpm lint:fix` | Runs ESLint / runs Prettier |
| `pnpm db:migrate` | Runs `prisma migrate dev` |
| `pnpm db:seed` | Runs the seed scripts |
| `pnpm gen:schema` | Writes `src/server/graphql/schema.graphql`, without a server start |
| `pnpm gen-docs` | Builds the SpectaQL docs into `public/`. It introspects the running server |

To run one test file or the tests with a given name:

```bash
pnpm test src/server/graphql/schema/healthcheck/__tests__/healthcheck.test.ts
pnpm test -t "healthCheck"
```

Run `make` to see the list of infrastructure targets. Two targets are for Valkey:

- `make valkey-cli` opens an interactive `valkey-cli` session.
- `make valkey-monitor` streams every command that Valkey receives. Use it to watch the projector.

## Endpoints

| Path | What |
| --- | --- |
| `/graphql` | The GraphQL API. A `GET` request from a browser opens GraphiQL |
| `/info/healthcheck` | REST healthcheck endpoint |
| `/info/docs` | SpectaQL API docs (run `pnpm gen-docs` first) |
| `/info/docs/voyager` | GraphQL Voyager schema explorer |

## GraphQL schema and client codegen

`src/server/graphql/schema.graphql` is a printed snapshot of the schema. Two things write this file:

- each `pnpm dev` start, but only when `NODE_ENV=development` (so tests never change it)
- `pnpm gen:schema`

The React Ink client will generate its types from this file with [graphql-codegen](https://the-guild.dev/graphql/codegen). As an alternative, it can introspect a running server at `/graphql`.

## Testing

Tests need the containers. Run `make up` first.

The Vitest global setup (`src/utils/tests/setup.ts`) does two things:

1. It loads `.env.test`.
2. It runs `prisma migrate deploy` on the `irc_cqrs_test` database.

The script in `docker/postgres/init/` creates that database when Docker creates the Postgres volume for the first time. If your volume is older than that script, run `make clean && make up`. This command deletes your local data.

The test files run one at a time (`fileParallelism: false`), because they share the test database. `resetWriteModel(prisma)` deletes all rows between tests.

The tests have three levels:

- `src/cqrs/__tests__/`: unit tests for the command bus. They do not use the database.
- `src/write/__tests__/`: the command handlers against the test database. `RecordingEventPublisher` keeps the published events, so the tests can inspect them.
- `src/server/graphql/__tests__/`: the mutations through GraphQL. These tests cover validation, auth scopes and the error unions.

GraphQL tests build an in-process server with `createTestServer(context)` (`src/utils/tests/createMockServer.ts`). The tests send requests to that server through `@graphql-tools/executor-http`. Give the server a mutable context object, and call `createTestServer` only one time in each file. If a test needs a module, import that module in `createMockServer.ts`.

## Try the write path

Start the server (`pnpm dev`) and open GraphiQL at `http://127.0.0.1:3001/graphql`. The requests run as the seeded `dev_user`, so run `make seed` first.

```graphql
mutation {
  createChannel(input: { name: "#demo", topic: "Month 1 demo" }) {
    __typename
    ... on MutationCreateChannelSuccess { data }
    ... on Error { message }
  }
  sendMessage(input: { channel: "#demo", content: "Hello from the write path" }) {
    __typename
    ... on MutationSendMessageSuccess { data }
    ... on Error { message }
  }
}
```

Each mutation returns the id of the new row. The server log shows each published event (`[📣]: Published …`). Run `make studio` to see the rows in Prisma Studio.

A failure comes back as a typed result, not as a top-level error: `InputValidationError`, `BusinessError`, `RecordNotFoundError` or `AuthError`.

## Project layout

```
src/
  bootstrap.ts            entry point: Yoga and Envelop plugins, mounted on Express
  environment/env.ts      environment validation
  config/prisma.ts        Postgres driver adapter
  prisma/schema.prisma    write model (User, Channel, ChannelMember, Message)
  cqrs/                   CQRS core: Command, CommandHandler, CommandBus, DomainEvent, EventPublisher
  events/                 event contracts that both sides share
  write/                  command classes and their handlers (one file per command)
  read/                   projector and query handlers (Month 2 and 3)
  seeds/                  seed scripts
  scripts/                one-off scripts (printSchema)
  server/
    cqrs.ts               composition root: builds the handlers and registers them on the bus
    events/               event publishers (LogEventPublisher now, Valkey in Month 2)
    graphql/
      builder.ts          Pothos SchemaBuilder and its plugins
      schema.ts           module registration (side-effect imports)
      schema/<module>/    types.ts, operations.ts, resolvers.ts, schema.ts (Zod)
      plugins/            custom InputValidationPlugin
      context/            per-request context
    middleware/ routes/ controllers/ plugins/ policies/ services/
  utils/                  logger, neverthrow helpers, test utilities
reference/                legacy Kitchen Manager modules, kept as examples (not compiled)
docs/                     server-only docs (validation plugin)
docker/                   container init scripts
```

To add a GraphQL module:

1. Create `schema/<module>/`.
2. Import its `operations` and `types` in `schema.ts`.
3. If tests need the module, also import it in `createMockServer.ts`.

Resolvers must dispatch Commands and Queries. They must not call Prisma. The GraphQL context gives them `commandBus` and `user`, but no database client. The architecture doc explains this rule and the import boundaries. `CLAUDE.md` at the repo root lists the steps to add a command.

Input validation uses a field-level `validate: zodSchema` option. See [docs/validation-plugin.md](docs/validation-plugin.md).

## Auth

- The server signs JWTs with HS512 and `JWT_SECRET`.
- The `login` mutation validates the email and password against the database.
- The `refreshToken` mutation is still a stub.
- The per-request context (`src/server/graphql/context/index.ts`) is also a **stub**. It loads the seeded `dev_user` for every request. If the database has no seed data, the user is null and the authenticated mutations return `AuthError`. This stays true until the context calls `performAuthentication` again.

## Git hooks

Husky hooks are in `server/.husky/`. The git repository is the parent folder. For this reason, `prepare` runs `cd .. && husky server/.husky`, and each hook must start with `cd server`.

Commits follow Conventional Commits (`commitlint.config.js`).

Use `pnpm test:run` in a pre-push hook. Plain `pnpm test` starts watch mode and does not exit.

## Docker image

```bash
docker build -t irc-cqrs-server .
```

The image runs `pnpm dev`, so it is a development image. Compose runs only the backing services. It does not run the API.
