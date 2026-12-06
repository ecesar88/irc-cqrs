# Input validation plugin

This is a small custom Pothos plugin. It validates the arguments of a field with Zod before the resolver runs.

- Implementation: `src/server/graphql/plugins/InputValidationPlugin/plugin.ts`
- Type augmentation (adds the `validate` field option): `src/server/graphql/plugins/InputValidationPlugin/types.ts`
- Registration: `src/server/graphql/builder.ts` (`SchemaBuilder.registerPlugin('InputValidationPlugin', …)` and `plugins: [..., 'InputValidationPlugin']`)

## Usage

Give a Zod schema to the **field-level** `validate` option. The schema describes the **full args object**, not one argument:

```ts
// schema.ts
export const LoginSchema = z.object({
  input: z.object({
    email: z.email(),
    password: z.string().max(32)
  })
})

// operations.ts
builder.mutationField('login', (t) =>
  t.field({
    type: Auth,
    validate: LoginSchema,
    args: {
      input: t.arg({ type: AuthCreateInput, required: true })
    },
    resolve: login
  })
)
```

## Behaviour

1. The plugin wraps every resolver. A field without a `validate` option runs without change.
2. If a field has a `validate` option, the plugin calls `schema.parse(args)`. The resolver then receives the **parsed** args. Zod transforms and defaults apply, and Zod removes unknown keys.
3. If the validation fails, the plugin throws `InputValidationError` (from `schema/_errors/errors.ts`). The `errors` field of this error contains the issue details. `zod-validation-error` formats these details.

You can return the failure as a typed GraphQL result, instead of a top-level error. To do this, list the error class in the `errors` option of the field (Pothos errors plugin):

```ts
errors: { types: [InputValidationError, BusinessError] },
```

If the field does not list the error, the error goes through the error handlers in `src/server/plugins/errorHandlers/`. `InputValidationErrorHandler` logs it.

## Gotchas

- The plugin does **not** support the arg-level API from `@pothos/plugin-validation` (`t.arg(...).validate(schema)`). The project does not install that package. Legacy code in `reference/kitchen-manager/schema/user/` still uses this API. This is one reason why that module is not compiled.
- The schema receives the full args object. For this reason, a schema for one `input` argument must be inside a wrapper: `z.object({ input: … })`.
