# 0001: Express + Yoga + Pothos for the API, plain TypeScript for CQRS

**Status:** Accepted

## Context

The original plan had no framework at all. A bare `http.createServer` sent the requests to GraphQL Yoga, without Express. The scaffold already had a working Express + Yoga + Pothos setup. It included middleware (Helmet, CORS, logging), error handling and rate limiting. It also included a custom validation plugin, GraphiQL, SpectaQL docs and Voyager.

The goal of the project is to learn CQRS. HTTP plumbing is not part of that goal.

## Decision

- Keep **Express + GraphQL Yoga + Pothos** as the transport layer.
- Build the **CQRS core in plain TypeScript**. The `CommandBus`, the `QueryBus`, the handlers, the events and the projector are hand-written. The core uses no CQRS library, no DI library and no mediator library.

## Consequences

- The project drops the "no Express" success criterion. The "no framework in the CQRS core" criterion stays.
- `graphql-ws` must attach to the `http.Server` that `express.listen` returns. It cannot attach to a server that the code creates by hand.
- The boundary is strict. Express and Pothos code can build and dispatch Commands and Queries. That code must not contain business logic or data access.
