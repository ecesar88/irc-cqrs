# Changelog

This file lists all notable changes to the server. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

Add each change to the `Unreleased` section when you make it. At a release, move those entries to a new version section with the release date.

## [Unreleased]

The server starts from the Kitchen Manager scaffold. These entries list the changes from that baseline.

### Added

- The write path (Month 1): the `CommandBus` in `src/cqrs/`, one handler for each command in `src/write/`, and the composition root in `src/server/cqrs.ts`.
- The mutations `connectUser` (it registers a user), `createChannel`, `joinChannel` and `sendMessage`. Each mutation returns the id of the new row, or a typed error result.
- The domain events `UserConnectedEvent`, `ChannelCreatedEvent`, `UserJoinedEvent` and `MessageSentEvent`, and the `EventPublisher` interface. `LogEventPublisher` logs each event until Month 2 adds Valkey.
- The Prisma write model on PostgreSQL: `User`, `Channel`, `ChannelMember` and `Message`.
- Seed data: the `dev_user` developer account, 20 users, and the `#general` and `#random` channels.
- A Valkey service, healthchecks and a separate test database in `docker-compose.yml`.
- The Make targets `help`, `logs-valkey`, `valkey-cli`, `valkey-monitor` and `studio`, and a `name=<name>` option for `migrate-dev`.
- The scripts `pnpm lint`, `pnpm test:run` and `pnpm gen:schema`.
- `src/server/graphql/schema.graphql` for client codegen. The dev server writes it at startup, and `pnpm gen:schema` writes it on request.
- The `VALKEY_URL` environment variable.
- Tests for the command bus, the command handlers and the write-path mutations.
- Documentation: the root and server READMEs, the architecture doc, the roadmap, four ADRs, the validation plugin doc and `CLAUDE.md`.
- The ASD-STE100 writing standard for all English text, with a linter (`.claude/skills/asd-ste100/` at the repo root).

### Changed

- The server moved into `server/` as an independent project (`@irc-cqrs/server`). It has its own dependencies, lockfile and tooling.
- The database changed from SQLite to PostgreSQL, through `@prisma/adapter-pg`.
- The GraphQL context gives resolvers `commandBus` and `user`. It no longer gives them a Prisma client, so a resolver cannot access the database.
- The stub auth context loads the seeded `dev_user`. Before, it used a hardcoded user that did not exist in the database.
- The user roles are `DEVELOPER`, `ADMIN` and `USER`. The roles `SUPER_ADMIN` and `MANAGER` no longer exist.
- The `me` query returns `id`, `username` and `email`. The old `name` field no longer exists.
- The `login` password limit increased from 32 to 72 characters, the same limit as for registration.
- `ENABLE_AUTH` accepts `true`/`false`, `1`/`0`, `yes`/`no` and `on`/`off`. Other values stop the server at startup.
- An import of `schema.ts` no longer writes `schema.graphql`. Before, each test run changed the file.
- The Makefile manages only the backing services. The API runs on the host with `pnpm dev`.
- The Dockerfile uses Node.js 22.21.1, the same version as `.nvmrc`.
- ESLint uses a flat config with `typescript-eslint`, without the React and Electron presets.
- Vitest resolves the `src/*` and `@PrismaClient` aliases, and it runs the test files one at a time.
- The error messages, log messages, GraphQL descriptions and code comments follow ASD-STE100.
- The root page (`/`) describes the endpoints correctly.

### Removed

- The Kitchen Manager GraphQL modules. `reference/kitchen-manager/` keeps `car`, `customer` and `user` as examples, but the build does not compile them.
- The SQLite adapter and the SQLite migrations.
- Unused packages, for example CASL, the Brazilian document validators, `axios`, `ramda` and `ts-node`.
- The CPF, CNPJ and CEP validation helpers, the CASL RBAC policy, the `ValidateWith` interceptor and the Kitchen Manager seeds.
- `package copy.json` and `eslint.config copy.mjs`.

### Fixed

- `authenticateResolver` enforced the allowed roles when `ENABLE_AUTH` was off, and ignored them when it was on. Now it enforces them only when `ENABLE_AUTH` is on.
- `ENABLE_AUTH="false"` turned auth on.
- The Prisma error handler compared the error name with the Prisma error codes, so no case matched. Now it uses the error code.
- The GraphQL logger logged each anonymous operation as a mutation.
- `logInfo` and `logError` did not put the `id` in the message.
- The healthcheck test imported `describe` from `node:test` instead of Vitest.
- `.env.example` set `SECRET_KEY`, but the server needs `JWT_SECRET`.
- For anonymous operations, the auth error message showed "undefined" instead of the field name.
- The `login` validation used an arg-level `.validate()` API that the validation plugin does not support.

### Security

- `login` validates the email and password against the database. Before, the resolver was a stub that issued a token for any input.
- `login` no longer logs the password, and `authenticateUser` no longer prints bearer tokens.
- The source code no longer contains a hardcoded email address and phone number.

[Unreleased]: https://github.com/ecesar88/irc-cqrs/commits/main
