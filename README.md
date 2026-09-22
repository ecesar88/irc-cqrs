# IRC CQRS

An IRC-style chat system. The project exists to learn **CQRS**:

- Commands write to PostgreSQL.
- Events go through Valkey to a projector.
- Queries read from the Valkey projections.
- GraphQL subscriptions push new messages to clients in real time.

A React Ink terminal client comes after the backend.

This is an IDP learning project. The [roadmap](docs/roadmap.md) splits the work into monthly milestones.

## Repository layout

| Path | What |
| --- | --- |
| [`server/`](server/) | GraphQL API: Express, Yoga, Pothos, Prisma, Valkey. Start with [server/README.md](server/README.md) |
| [`client/`](client/) | Placeholder for the React Ink terminal client |
| [`docs/`](docs/) | Design docs for both projects |

`server/` and `client/` are **independent projects**. Each project has its own dependencies, lockfile and tooling. The two projects share nothing, and they will become separate repositories later ([ADR 0004](docs/decisions/0004-independent-projects.md)). The GraphQL schema is the only contract between them.

## Quick start

```bash
cd server
cp .env.example .env
pnpm install
make setup   # start Postgres and Valkey, apply the migrations, add the seed data
pnpm dev     # serve http://127.0.0.1:3001/graphql
```

`make setup` needs a committed migration. Before the first migration exists, run `make up`, `make migrate-dev name=init` and `make seed` instead. [server/README.md](server/README.md) has the full steps.

## Docs

- [Architecture](docs/architecture.md): the CQRS design, the event flow, the Valkey key layout and the write model
- [Roadmap](docs/roadmap.md): the monthly milestones, their demos, their status and the planned improvements
- [Decisions](docs/decisions/): the reasons for Express + Pothos, Prisma, Valkey and independent projects
- [Client plan](docs/client/cli-plan.md): the blueprint for the React Ink client
- [CQRS sketches](docs/examples/cqrs-sketches.md): early code sketches of the buses, handlers and projector
- [Server changelog](server/CHANGELOG.md): the notable changes to the server
