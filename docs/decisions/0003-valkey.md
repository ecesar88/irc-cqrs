# 0003: Valkey for the read model and event broker

**Status:** Accepted

## Context

The design needs an in-memory store for the read projections (history lists and roster sets). It also needs a pub/sub broker to carry events from the write side to the projector and to the subscriptions. The early docs said Redis with `ioredis`. After Redis changed its license, Valkey became the fully open-source option. Valkey is a Linux Foundation fork. It is compatible with the Redis protocol (RESP) and the Redis commands.

## Decision

- Use **Valkey** for both the read model and pub/sub. `server/docker-compose.yml` runs the `valkey/valkey` image.
- Use **`iovalkey`** as the Node client. It is a fork of `ioredis` with the same API. The project does not install it yet. Month 2 adds it.

## Consequences

- All Redis and `ioredis` code in the sketches stays valid (`LPUSH`, `LTRIM`, `LRANGE`, `SADD`, `psubscribe` and the other commands). Connection URLs use the `redis://` scheme.
- Pub/sub needs dedicated subscriber connections. For this reason, each process opens at least two clients.
- Plain pub/sub does not store events. The projector never receives an event that arrives while the projector is down. If this becomes a problem, change to Valkey Streams.
