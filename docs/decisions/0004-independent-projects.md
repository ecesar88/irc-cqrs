# 0004: Server and client as independent projects

**Status:** Accepted

## Context

A React Ink terminal client will follow the backend. Later, the server and the client will be in separate repositories.

## Decision

- For now, keep one git repository with two **fully independent** projects: `server/` and `client/`.
- The repository has no pnpm workspace and no root `package.json`. The two projects share nothing. Each project has its own dependencies, lockfile, `.gitignore`, formatter, linter and editor config.
- The GraphQL API is the only contract between the two projects. The client generates its types with graphql-codegen. It uses the `schema.graphql` file of the server, or it introspects a running server.

## Consequences

- `server/` installs Husky into the root `.git` (`prepare: cd .. && husky server/.husky`). Because of this, each hook must start with `cd server`. After the split, change `prepare` to plain `husky`.
- To split the repository, run `git subtree split --prefix=server`. Do the same for `client`.
- The repo-wide docs in `docs/` are for both projects. The server-only docs are in `server/docs/`.
