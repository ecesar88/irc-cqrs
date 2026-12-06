# Reference code (not compiled)

These modules come from Kitchen Manager, the project that supplied the scaffold for this server. The repo keeps them only as examples of the module patterns:

- Pothos `types`, `operations` and `resolvers`
- `business.ts` validators
- the `neverthrow` service layer
- pagination and filtering

These modules use Prisma models that no longer exist. Their relative imports point to their old location in `src/server/graphql/schema/`. For these reasons, `tsc`, ESLint and Vitest exclude this folder. Read the modules and copy the patterns. Do not import from this folder.

| Path | Shows |
| --- | --- |
| `kitchen-manager/schema/customer/` | The most complete example: `service.ts` with `neverthrow` `ResultAsync` chains, pagination and filtering, `business.ts` validations, auth scopes, and field-level `validate` with Zod |
| `kitchen-manager/schema/car/` | A minimal module: a `business.ts` validator and resolver tests |
| `kitchen-manager/schema/user/` | CRUD with password hashing. It still uses the old arg-level `.validate()` API, and the custom plugin does not support that API |
| `kitchen-manager/schema/_sharedTypes/` | Pothos object types for the old `Email` and `Phone` models |
| `kitchen-manager/seeds/car.ts` | A seed script |

**Important:** these resolvers and services call `ctx.prisma` directly. The CQRS design forbids this pattern. In this project, resolvers dispatch Commands and Queries through the buses. See `docs/architecture.md` at the repo root.
