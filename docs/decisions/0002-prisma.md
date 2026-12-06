# 0002: Prisma for the PostgreSQL write model

**Status:** Accepted

## Context

The original plan used the plain `pg` driver, with hand-written SQL and migration scripts. The scaffold already used Prisma (with a SQLite adapter), and `@prisma/adapter-pg` was available.

## Decision

Use **Prisma** with the `@prisma/adapter-pg` driver adapter on PostgreSQL:

- The schema is in `server/src/prisma/schema.prisma`. `prisma migrate dev` generates the migrations.
- Only the **command handlers** use the Prisma client. Resolvers never use `ctx.prisma`. Query handlers never read from Postgres.

## Consequences

- Prisma supplies typed models and migrations. The project does not need raw SQL or a separate migration runner.
- For transaction and isolation-level control, use `prisma.$transaction(..., { isolationLevel })`. Do not write `BEGIN` or `SET TRANSACTION` by hand.
- The project no longer contains the SQLite adapter or the old SQLite migrations. The first Postgres migration does not exist yet.
