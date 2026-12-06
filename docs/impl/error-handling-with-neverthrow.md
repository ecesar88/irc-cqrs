# Error handling with neverthrow

How the `cqrs/` backend handles errors with [neverthrow](https://github.com/supermacro/neverthrow), why it does, and how that compares with plain exceptions.

> **Status:** `src/server/cqrs/**` uses neverthrow under the rules in this document. The inherited Kitchen Manager modules under `src/server/graphql/schema/` use an older, inconsistent style. Treat them as the "before" picture (see [Anti-patterns](#8-anti-patterns-seen-in-this-repo)), not as examples to follow.

## Contents

1. [The idea: errors as values](#1-the-idea-errors-as-values)
2. [Railway-oriented programming](#2-railway-oriented-programming)
3. [The three kinds of failure](#3-the-three-kinds-of-failure)
4. [neverthrow in 5 minutes](#4-neverthrow-in-5-minutes)
5. [Implementation guide for this project](#5-implementation-guide-for-this-project)
6. [Full request lifecycle: `sendMessage` with and without neverthrow](#6-full-request-lifecycle-sendmessage-with-and-without-neverthrow)
7. [Comparison examples](#7-comparison-examples)
8. [Anti-patterns seen in this repo](#8-anti-patterns-seen-in-this-repo)
9. [Testing](#9-testing)
10. [Pros and cons](#10-pros-and-cons)
11. [When to use it and when not to](#11-when-to-use-it-and-when-not-to)
12. [Rules checklist](#12-rules-checklist)
13. [Further reading](#13-further-reading)

---

## 1. The idea: errors as values

TypeScript has no checked exceptions. Any function can `throw`, but its signature doesn't say so, so nothing forces a caller to handle a failure:

```typescript
// The signature promises a User. Whether, when, or with what it fails is invisible.
async function connectUser(username: string): Promise<User>
```

The **errors-as-values** approach puts the failure into the return type:

```typescript
// The signature says: "you get a User, OR one of these two errors"
function connectUser(username: string): ResultAsync<User, UsernameTaken | InfraError>
```

A `Result<T, E>` is a box holding **exactly one** of two things:

- `Ok<T>`: the success value
- `Err<E>`: the failure value

To get at the `T` you have to go through the `Result`, which means acknowledging that it could be an `E`. The compiler checks that the error was considered, the same way `strictNullChecks` makes you consider `null`.

This isn't new or specific to TypeScript:

| Language | Equivalent |
| --- | --- |
| Rust | `Result<T, E>` plus the `?` operator (built into the language) |
| Go | `value, err := f()` (a convention, not a type) |
| Haskell / Scala | `Either[E, T]` |
| F# / Elm / Swift / Kotlin | `Result` |
| TypeScript | `neverthrow`, `Effect`, `ts-results`, hand-rolled discriminated unions |

---

## 2. Railway-oriented programming

Scott Wlaschin's mental model: every operation is a piece of track with **two rails**, success on top and failure on the bottom.

```ASCII
          validate        load channel       check member        insert          publish
 input ─────■───────────────────■───────────────────■─────────────────■────────────────■─────► Ok(void)
             ╲                   ╲                   ╲                 ╲                ╲
              ╲                   ╲                   ╲                 ╲                ╲
 ──────────────●───────────────────●───────────────────●─────────────────●────────────────●──► Err(e)
         InvalidInput      ChannelNotFound     NotChannelMember      InfraError       InfraError
```

- While every step succeeds, the value moves along the top rail.
- The first step that fails **switches** to the bottom rail.
- Once on the bottom rail, the remaining steps are **skipped**. The error travels unchanged to the end, where one place decides what to do with it.

Each neverthrow combinator is a different kind of track piece:

```ASCII
map(f)         transform the success value; can't fail       ──f──►        (bottom rail passes through)
andThen(f)     next step that CAN fail (switch point)        ──f──► / ╲     (adds f's error types)
mapErr(f)      transform the failure value                   (top passes)   ──f──► on bottom
orElse(f)      try to RECOVER from a failure                 bottom ──f──► may jump back to top
match(ok, err) end of the line: fold both rails into one value
```

Two properties make this useful:

1. **Linear reading.** The code reads top to bottom as the happy path, and the failure handling is implicit in the track. There are no jumps to a `catch` somewhere up the stack.
2. **Error types accumulate.** `andThen` merges error unions: chaining a step that fails with `A` and one that fails with `B` gives `Result<T, A | B>`. The final type lists every way the pipeline can fail.

---

## 3. The three kinds of failure

The main design decision isn't the library. It's **classifying failures**. Every failure in this backend belongs to one of three groups:

| Kind | Examples | Expected? | Who handles it | Mechanism |
| --- | --- | --- | --- | --- |
| **Domain error** | `UsernameTaken`, `ChannelNotFound`, `NotChannelMember` | Yes, part of the business rules | The **client**, which shows a specific message | `Err(DomainError)` → GraphQL error union member |
| **Infrastructure error** | Postgres down, Valkey timeout, unexpected constraint violation | Yes, it can happen, but there's nothing useful to tell the user | **Operators** via logs; the client gets a generic error | `Err(InfraError)` → masked GraphQL error |
| **Defect (bug)** | Handler not registered, impossible state, `undefined is not a function` | **No**, it means the code is wrong | **Developers** via the crash/log | `throw`; never put into a `Result` |

> **Rule of thumb:** if a caller could reasonably do something different depending on *which* failure happened, it belongs in the `Result`. If the only sensible response is "log it and fix the code," `throw`.

Putting defects into `Result`s is a common mistake. It makes every signature carry error types that no caller can handle (`| ProgrammerMistake`), and it hides bugs behind "handled" errors.

---

## 4. neverthrow in 5 minutes

Version in this repo: **neverthrow 8.2.0**.

### Constructing

```typescript
import { ok, err, okAsync, errAsync, Result, ResultAsync } from 'neverthrow'

const a: Result<number, never> = ok(42)
const b: Result<never, ParseError> = err(new ParseError('bad input'))

const c: ResultAsync<number, never> = okAsync(42)       // async version
const d: ResultAsync<never, InfraError> = errAsync(new InfraError('down', cause))
```

### Wrapping code that throws

```typescript
// Promise-returning code that may reject (Prisma, ioredis, fetch, ...)
ResultAsync.fromPromise(prisma.user.create({ data }), (e) => mapPrismaError(e))

// Synchronous code that may throw (JSON.parse, ...). Returns a *function*
const safeJsonParse = Result.fromThrowable(JSON.parse, (e) => new MalformedEvent(String(e)))
safeJsonParse(raw) // Result<any, MalformedEvent>

// Promise that is known never to reject
ResultAsync.fromSafePromise(Promise.resolve(1))
```

### Transforming and chaining

| Method | Use when | Signature (simplified) |
| --- | --- | --- |
| `map(f)` | next step **can't fail** | `Result<T,E>` → `(T → U)` → `Result<U,E>` |
| `andThen(f)` | next step **can fail** | `Result<T,E>` → `(T → Result<U,F>)` → `Result<U, E\|F>` |
| `asyncAndThen(f)` | sync `Result` followed by an async step | `Result<T,E>` → `(T → ResultAsync<U,F>)` → `ResultAsync<U, E\|F>` |
| `mapErr(f)` | translate an error (e.g. infra → domain) | `Result<T,E>` → `(E → F)` → `Result<T,F>` |
| `orElse(f)` | recover from some errors | `Result<T,E>` → `(E → Result<T,F>)` → `Result<T,F>` |
| `andTee(f)` / `orTee(f)` | side effect (logging) without changing the value | value passes through unchanged |
| `match(onOk, onErr)` | **end of the line**: turn both rails into one value | `Result<T,E>` → `U` (or `Promise<U>` for `ResultAsync`) |
| `unwrapOr(default)` | end of the line with a fallback | `Result<T,E>` → `T` |

`ResultAsync.andThen` accepts a callback that returns either a `Result` or a `ResultAsync`, so sync and async steps mix freely.

### Combining several results

```typescript
// All must succeed; stops at the first error. Like Promise.all
ResultAsync.combine([loadChannel(id), loadUser(userId)])  // ResultAsync<[Channel, User], E1 | E2>

// Run all and collect EVERY error (good for validation)
Result.combineWithAllErrors([checkLength(name), checkCharset(name)])  // Result<[...], E[]>
```

### Generator syntax (`safeTry`)

For long pipelines, `safeTry` lets you write imperative-looking code that still short-circuits like `?` in Rust. `yield*` on a `Result`/`ResultAsync` either gives you the `Ok` value or exits the whole function with the `Err`:

```typescript
import { safeTry, ok } from 'neverthrow'

const result = safeTry(async function* () {
  const channel = yield* loadChannel(id)          // exits here with Err if it fails
  const member = yield* loadMembership(channel, userId)
  return ok({ channel, member })
}) // ResultAsync<{ channel, member }, ChannelNotFound | NotChannelMember | InfraError>
```

In neverthrow 8.x you can `yield*` a result directly. The older `.safeUnwrap()` is no longer needed.

### Inspecting (rarely needed)

```typescript
if (result.isOk()) result.value   // narrowed to Ok
if (result.isErr()) result.error  // narrowed to Err
```

Prefer `match`/combinators over `isOk`/`isErr` branching. `_unsafeUnwrap()` and `_unsafeUnwrapErr()` exist **for tests only**.

---

## 5. Implementation guide for this project

### 5.1 Layout

```ASCII
src/server/cqrs/
├── _shared/
│   ├── errors.ts      DomainError, InfraError (+ adapter subclasses), concrete shared errors
│   ├── result.ts      fromPrisma(), fromValkey(), fromNullable(): the ONLY wrapping points
│   ├── bus/           CommandBus / QueryBus typed with ResultAsync
│   └── events/        eventPublisher.publish(): returns ResultAsync<void, InfraError>
└── <feature>/
    ├── errors.ts      feature domain errors (ChannelNotFound, NotChannelMember, ...)
    └── commands/…     handlers return ResultAsync<void, <Feature>Error>
src/server/graphql/
└── utils/resolveResult.ts   the single unwrap point for resolvers
```

### 5.2 Error hierarchy

```typescript
// cqrs/_shared/errors.ts

/** Expected, business-level failure. Its message is safe to show the client. */
export abstract class DomainError extends Error {
  readonly kind = 'domain' as const
  abstract readonly code: string

  constructor(message: string) {
    super(message)
    this.name = new.target.name
  }
}

/** Expected technical failure. Logged in full, masked for the client. */
export class InfraError extends Error {
  readonly kind = 'infra' as const
  readonly code: string = 'INFRA_ERROR'

  constructor(message: string, readonly cause?: unknown) {
    super(message)
    this.name = new.target.name
  }
}

/** Adapter-level refinements. Subclasses of InfraError, so they're "infra" unless a handler promotes them. */
export class UniqueViolation extends InfraError {
  readonly code = 'UNIQUE_VIOLATION'
  constructor(readonly fields: string[], cause?: unknown) {
    super(`Unique constraint violated on: ${fields.join(', ')}`, cause)
  }
}

export class RecordNotFound extends InfraError {
  readonly code = 'RECORD_NOT_FOUND'
}
```

Why make `UniqueViolation` and `RecordNotFound` subclasses of `InfraError`:

- A handler that **doesn't care** about them gets them for free under `InfraError`, so no `mapErr` is needed and the error type stays short.
- A handler that **does care** narrows with `instanceof` and promotes them into a domain error (`UniqueViolation` → `UsernameTaken`).

```typescript
// cqrs/user/errors.ts
export class UsernameTaken extends DomainError {
  readonly code = 'USERNAME_TAKEN'
  constructor(readonly username: string) {
    super(`Username "${username}" is already taken`)
  }
}

// cqrs/channel/errors.ts
export class ChannelNotFound extends DomainError {
  readonly code = 'CHANNEL_NOT_FOUND'
  constructor(readonly channelId: string) {
    super(`Channel ${channelId} does not exist`)
  }
}

export class NotChannelMember extends DomainError {
  readonly code = 'NOT_CHANNEL_MEMBER'
  constructor(readonly userId: string, readonly channelId: string) {
    super(`You must join channel ${channelId} before posting`)
  }
}
```

### 5.3 Adapters: the only place external code is wrapped

```typescript
// cqrs/_shared/result.ts
import { Prisma } from '@PrismaClient'
import { err, ok, Result, ResultAsync } from 'neverthrow'
import { InfraError, RecordNotFound, UniqueViolation } from './errors'

function mapPrismaError(e: unknown): InfraError {
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === 'P2002') return new UniqueViolation((e.meta?.target as string[]) ?? [], e)
    if (e.code === 'P2025') return new RecordNotFound('Record to update/delete not found', e)
  }
  return new InfraError('Database operation failed', e)
}

/** Every Prisma call in cqrs/ goes through this. */
export function fromPrisma<T>(
  query: PromiseLike<T>
): ResultAsync<T, UniqueViolation | RecordNotFound | InfraError> {
  return ResultAsync.fromPromise(query, mapPrismaError)
}

/** Every ioredis/Valkey call in cqrs/ goes through this. */
export function fromValkey<T>(op: Promise<T>): ResultAsync<T, InfraError> {
  return ResultAsync.fromPromise(op, (e) => new InfraError('Valkey operation failed', e))
}

/** null/undefined → Err. Uses `== null`, NOT truthiness: 0, '' and false are valid values. */
export function fromNullable<T, E>(value: T | null | undefined, onMissing: () => E): Result<T, E> {
  return value == null ? err(onMissing()) : ok(value)
}
```

`findUnique` returns `null` rather than throwing when nothing matches. That's why "not found" for reads is handled with `fromNullable` and a **domain-specific** error, not with `RecordNotFound`.

### 5.4 Buses

```typescript
// cqrs/_shared/bus/commandBus.ts
import type { ResultAsync } from 'neverthrow'

export interface Command {
  readonly type: string
}

export interface CommandHandler<TCommand extends Command, E extends Error> {
  execute(command: TCommand): ResultAsync<void, E>
}

export class CommandBus {
  private handlers = new Map<string, CommandHandler<any, any>>()

  register<TCommand extends Command, E extends Error>(
    type: string,
    handler: CommandHandler<TCommand, E>
  ) {
    this.handlers.set(type, handler)
  }

  dispatch<E extends Error>(command: Command): ResultAsync<void, E> {
    const handler = this.handlers.get(command.type)
    // A missing handler is a wiring BUG (a defect), not an expected failure, so throw
    if (!handler) throw new Error(`No handler registered for ${command.type}`)
    return handler.execute(command)
  }
}
```

> **Known limitation:** a `Map`-based bus can't infer `E` from the command, so the caller states it: `commandBus.dispatch<SendMessageError>(cmd)`. That's an unchecked assertion. If it bothers you, a typed registry (a `CommandMap` type from command type → `{ command, error }`) can make it checked. That's a good follow-up exercise.

The bus **never unwraps**. It only routes.

### 5.5 Handlers

```typescript
// cqrs/user/commands/connectUser.ts
export type ConnectUserError = UsernameTaken | InfraError

export class ConnectUserCommand implements Command {
  readonly type = 'ConnectUserCommand'
  constructor(readonly username: string) {}
}

export class ConnectUserHandler implements CommandHandler<ConnectUserCommand, ConnectUserError> {
  execute(cmd: ConnectUserCommand): ResultAsync<void, ConnectUserError> {
    return fromPrisma(prisma.user.create({ data: { username: cmd.username } }))
      .mapErr((e) => (e instanceof UniqueViolation ? new UsernameTaken(cmd.username) : e))
      .andThen((user) => eventPublisher.publish(userConnected(user)))
  }
}
```

Note that **there's no "check if the username exists" query**. The `UNIQUE` constraint is the check, and `mapErr` promotes the violation into a domain error. That's one round trip instead of two, and it removes the check-then-insert race entirely.

### 5.6 The boundary: resolvers

The resolver is where the `Result` leaves the "values" world and enters GraphQL. Pothos's **ErrorsPlugin** (already registered in `graphql/builder.ts`) catches thrown errors whose class is listed in `errors.types` and returns them as **union members**. So the resolver unwraps once and rethrows the error:

```typescript
// graphql/utils/resolveResult.ts
import type { ResultAsync } from 'neverthrow'

/** The single place where a cqrs Result becomes a GraphQL response. */
export function resolveResult<T, E extends Error>(result: ResultAsync<T, E>): Promise<T> {
  return result.match(
    (value) => value,
    (error) => {
      throw error // ErrorsPlugin turns listed DomainErrors into union members; others hit Envelop's handler and get masked
    }
  )
}
```

```typescript
// graphql/schema/user/operations.ts
builder.mutationField('connectUser', (t) =>
  t.boolean({
    errors: { types: [UsernameTaken] },
    args: { username: t.arg.string({ required: true }) },
    resolve: (_, args) =>
      resolveResult(
        commandBus
          .dispatch<ConnectUserError>(new ConnectUserCommand(args.username))
          .map(() => true)
      )
  })
)
```

Each domain error class must be registered as a GraphQL object implementing the shared `Error` interface. This is the same pattern as `graphql/schema/_errors/objects.ts`:

```typescript
builder.objectType(UsernameTaken, {
  name: 'UsernameTaken',
  interfaces: [ErrorInterface],
  fields: (t) => ({ username: t.exposeString('username') })
})
```

The React-Ink client then branches on `__typename`:

```graphql
mutation {
  connectUser(username: "alice") {
    __typename
    ... on MutationConnectUserSuccess { data }
    ... on UsernameTaken { message username }
  }
}
```

The error union that started as a TypeScript type in the handler now reaches the client as a GraphQL union. That's what gives neverthrow its value here: **the typed errors have a real consumer.**

> **Keep `errors.types` in sync manually.** Nothing derives it from `ConnectUserError`. When you add an error to a handler's union, also add it to the field's `errors.types`, or it will be masked as a generic error.

### 5.7 The other boundary: the projector

The projector runner is the second consumer that **branches on the error type**:

```typescript
// cqrs/_shared/projection/projectorRunner.ts
class MalformedEvent extends Error {}

const parseJson = Result.fromThrowable(JSON.parse, () => new MalformedEvent('Invalid JSON'))

async function onEvent(raw: string): Promise<void> {
  await parseJson(raw)
    .andThen(toDomainEvent)                      // Result<DomainEvent, MalformedEvent>
    .asyncAndThen((event) => project(event))     // ResultAsync<void, MalformedEvent | InfraError>
    .match(
      () => undefined,
      (error) => {
        if (error instanceof MalformedEvent) {
          logger({ level: LOG_LEVEL.WARN, message: 'Skipping malformed event', object: raw })
          return // retrying would fail forever
        }
        logger({ level: LOG_LEVEL.ERROR, message: 'Projection failed; read model is stale', object: error })
        // retry / dead-letter / schedule a rebuild: Valkey might be back soon
      }
    )
}
```

---

## 6. Full request lifecycle: `sendMessage` with and without neverthrow

Same feature, same rules, same GraphQL contract, implemented both ways.

**Business rules:** the channel must exist, and the sender must be a member of it. If both hold, insert the message and publish `MessageSentEvent`.

> The Prisma models (`channel`, `channelMember`, `message`) are illustrative. The real IRC schema hasn't been written yet.

### 6.1 Without neverthrow (exceptions)

```ASCII
React-Ink client
  │  mutation sendMessage(channelId, content)
  ▼
GraphQL layer
  ├─ 1. Schema/type check + InputValidationPlugin         ──throw──► GraphQL validation error
  └─ 2. resolve: await commandBus.dispatch(cmd); return true
  ▼
CommandBus.dispatch ── await handler.execute(cmd)
  ▼
SendMessageHandler.execute (async, returns Promise<void>)
  ├─ 3. channel = await prisma.channel.findUnique(...)     ──Prisma throws──┐
  │     if (!channel) throw new ChannelNotFound(...)        ──throw─────────┤
  ├─ 4. member = await prisma.channelMember.findUnique(...)                 │
  │     if (!member) throw new NotChannelMember(...)        ──throw─────────┤
  ├─ 5. message = await prisma.message.create(...)          ──Prisma throws─┤
  └─ 6. await eventPublisher.publish(messageSent(message))  ──ioredis throws┤
                                                                            │
         ◄──────────── exception travels up the call stack ─────────────────┘
  ▼
Resolver (no try/catch) → Pothos ErrorsPlugin
  ├─ ChannelNotFound / NotChannelMember (listed in errors.types) → union member to client
  └─ anything else (PrismaClientKnownRequestError, ioredis error, TypeError…)
        → Envelop useErrorHandler → plugins/errorHandlers/* (handlePrismaErrors, …) → masked error
```

```typescript
// cqrs/message/commands/sendMessage.ts (exception version)
export class SendMessageHandler {
  async execute(cmd: SendMessageCommand): Promise<void> {
    const channel = await prisma.channel.findUnique({ where: { id: cmd.channelId } })
    if (!channel) throw new ChannelNotFound(cmd.channelId)

    const member = await prisma.channelMember.findUnique({
      where: { channelId_userId: { channelId: channel.id, userId: cmd.senderId } }
    })
    if (!member) throw new NotChannelMember(cmd.senderId, cmd.channelId)

    const message = await prisma.message.create({
      data: { channelId: channel.id, senderId: cmd.senderId, content: cmd.content }
    })

    await eventPublisher.publish(messageSent(message))
  }
}

// graphql/schema/message/operations.ts
builder.mutationField('sendMessage', (t) =>
  t.boolean({
    errors: { types: [ChannelNotFound, NotChannelMember] },
    args: { channelId: t.arg.string(), content: t.arg.string() },
    resolve: async (_, args, ctx) => {
      await commandBus.dispatch(new SendMessageCommand(args.channelId, ctx.user.id, args.content))
      return true
    }
  })
)
```

**What the types tell you:** `execute(): Promise<void>`. Nothing about the four ways it can fail. You learn them by reading the body (and the bodies of anything it calls).

**Where raw library errors are translated:** globally, in `plugins/errorHandlers/*`, **after** they've left the domain. The handler never sees them as domain concepts.

### 6.2 With neverthrow (errors as values)

```ASCII
React-Ink client
  │  mutation sendMessage(channelId, content)
  ▼
GraphQL layer
  ├─ 1. Schema/type check + InputValidationPlugin         ──throw──► GraphQL validation error
  └─ 2. resolve: resolveResult(commandBus.dispatch<SendMessageError>(cmd).map(() => true))
  ▼
CommandBus.dispatch ── returns handler.execute(cmd)  (no await, no unwrap)
  ▼
SendMessageHandler.execute (returns ResultAsync<void, SendMessageError>)
  │
  │   ═══ success rail ═══════════════════════════════════════════════════════════► Ok(void)
  ├─ 3. fromPrisma(channel.findUnique)  ─╮ InfraError
  │     andThen fromNullable(...)       ─┤ ChannelNotFound
  ├─ 4. fromPrisma(member.findUnique)   ─┤ InfraError
  │     andThen fromNullable(...)       ─┤ NotChannelMember
  ├─ 5. fromPrisma(message.create)      ─┤ InfraError (UniqueViolation ⊂ InfraError)
  └─ 6. eventPublisher.publish(...)     ─┤ InfraError
  │                                      ▼
  │   ═══ failure rail ═══════════════════════════════════════════════════════════► Err(e)
  ▼
resolveResult(...).match(ok → value, err → throw)          ◄── the ONE unwrap point
  ▼
Pothos ErrorsPlugin
  ├─ ChannelNotFound / NotChannelMember → union member to client
  └─ InfraError → Envelop error handler → logged in full, masked for client
```

```typescript
// cqrs/message/commands/sendMessage.ts (neverthrow version)
export type SendMessageError = ChannelNotFound | NotChannelMember | InfraError

export class SendMessageHandler implements CommandHandler<SendMessageCommand, SendMessageError> {
  execute(cmd: SendMessageCommand): ResultAsync<void, SendMessageError> {
    return fromPrisma(prisma.channel.findUnique({ where: { id: cmd.channelId } }))
      .andThen((channel) => fromNullable(channel, () => new ChannelNotFound(cmd.channelId)))
      .andThen((channel) =>
        fromPrisma(
          prisma.channelMember.findUnique({
            where: { channelId_userId: { channelId: channel.id, userId: cmd.senderId } }
          })
        )
      )
      .andThen((member) =>
        fromNullable(member, () => new NotChannelMember(cmd.senderId, cmd.channelId))
      )
      .andThen((member) =>
        fromPrisma(
          prisma.message.create({
            data: { channelId: member.channelId, senderId: cmd.senderId, content: cmd.content }
          })
        )
      )
      .andThen((message) => eventPublisher.publish(messageSent(message)))
  }
}

// graphql/schema/message/operations.ts
builder.mutationField('sendMessage', (t) =>
  t.boolean({
    errors: { types: [ChannelNotFound, NotChannelMember] },
    args: { channelId: t.arg.string(), content: t.arg.string() },
    resolve: (_, args, ctx) =>
      resolveResult(
        commandBus
          .dispatch<SendMessageError>(new SendMessageCommand(args.channelId, ctx.user.id, args.content))
          .map(() => true)
      )
  })
)
```

The same handler written with `safeTry`, which reads like the exception version but keeps the typed errors:

```typescript
execute(cmd: SendMessageCommand): ResultAsync<void, SendMessageError> {
  return safeTry(async function* () {
    const channel = yield* fromPrisma(prisma.channel.findUnique({ where: { id: cmd.channelId } }))
      .andThen((c) => fromNullable(c, () => new ChannelNotFound(cmd.channelId)))

    yield* fromPrisma(
      prisma.channelMember.findUnique({
        where: { channelId_userId: { channelId: channel.id, userId: cmd.senderId } }
      })
    ).andThen((m) => fromNullable(m, () => new NotChannelMember(cmd.senderId, cmd.channelId)))

    const message = yield* fromPrisma(
      prisma.message.create({ data: { channelId: channel.id, senderId: cmd.senderId, content: cmd.content } })
    )

    return eventPublisher.publish(messageSent(message))
  })
}
```

**What the types tell you:** `ResultAsync<void, ChannelNotFound | NotChannelMember | InfraError>`. Every failure mode is visible in the signature, and the compiler rejects any step that introduces an error not in that union.

**Where raw library errors are translated:** at the adapter (`fromPrisma`/`fromValkey`), **before** they enter the domain. Handlers only ever see `InfraError` or domain errors.

### 6.3 Side-by-side summary

| Step | Exceptions | neverthrow |
| --- | --- | --- |
| Input shape validation | GraphQL input types + `InputValidationPlugin` | Same |
| Handler signature | `Promise<void>`; failures invisible | `ResultAsync<void, A \| B \| InfraError>`; failures listed |
| Domain rule fails | `throw new ChannelNotFound()` | `err(new ChannelNotFound())` / `fromNullable(...)` |
| Prisma/ioredis rejects | Raw library error escapes upward | Converted to `InfraError` at the adapter |
| Control flow on failure | Stack unwinds to the nearest `catch` | Remaining steps skipped; `Err` returned normally |
| Unwrap point | None needed (exceptions already propagate) | Exactly one: `resolveResult` / projector `match` |
| Client sees domain errors | ErrorsPlugin union (same) | ErrorsPlugin union (same) |
| Client sees infra errors | Masked by Envelop handlers | Masked by Envelop handlers |
| Forgetting to handle an error | Silent until runtime | Type error (with lint: unused `Result` flagged) |
| Lines of code | Fewer | More (wrappers, combinators, error types) |

The client-facing behaviour is **identical**. The difference is entirely inside the server: where errors are named, where they're translated, and how much the compiler knows about them.

---

## 7. Comparison examples

### 7.1 Single fallible step

```typescript
// Exceptions
const user = await prisma.user.findUnique({ where: { id } })
if (!user) throw new UserNotFound(id)
return user

// neverthrow
return fromPrisma(prisma.user.findUnique({ where: { id } }))
  .andThen((user) => fromNullable(user, () => new UserNotFound(id)))
```

**Verdict:** a tie in readability. The exception version is shorter. The neverthrow version puts `UserNotFound` in the return type.

### 7.2 Translating a low-level error into a domain error

```typescript
// Exceptions: you must remember the try/catch and the Prisma error shape at every call site
try {
  await prisma.user.create({ data: { username } })
} catch (e) {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
    throw new UsernameTaken(username)
  }
  throw e
}

// neverthrow: the adapter already classified the error; the handler only promotes it
fromPrisma(prisma.user.create({ data: { username } }))
  .mapErr((e) => (e instanceof UniqueViolation ? new UsernameTaken(username) : e))
```

**Verdict:** neverthrow wins. Error classification happens once, in the adapter, and the promotion is a one-liner that the compiler checks.

### 7.3 Parallel independent steps

```typescript
// Exceptions
const [channel, user] = await Promise.all([loadChannel(channelId), loadUser(userId)])

// neverthrow
ResultAsync.combine([loadChannel(channelId), loadUser(userId)])
  .andThen(([channel, user]) => /* ... */)
// error type: ChannelNotFound | UserNotFound | InfraError, inferred automatically
```

**Verdict:** similar ergonomics. neverthrow infers the combined error type.

### 7.4 Collecting all validation failures

```typescript
// Exceptions: throwing stops at the first failure, so you build an array by hand
const failures: string[] = []
if (name.length < 3) failures.push('too short')
if (!/^[a-z0-9_]+$/.test(name)) failures.push('invalid characters')
if (failures.length) throw new InvalidUsername(failures)

// neverthrow
Result.combineWithAllErrors([checkLength(name), checkCharset(name)])
  .mapErr((errors) => new InvalidUsername(errors.map((e) => e.message)))
```

**Verdict:** neverthrow is slightly cleaner, and each check is a small reusable function. This is what `BaseBusinessTemplate` in `src/utils/baseBusiness.ts` was trying to do.

### 7.5 Recovery / fallback

```typescript
// Exceptions
let history: Message[]
try {
  history = await readHistoryFromValkey(channelId)
} catch {
  history = await readHistoryFromPostgres(channelId)
}

// neverthrow
readHistoryFromValkey(channelId).orElse(() => readHistoryFromPostgres(channelId))
```

**Verdict:** neverthrow wins on clarity. `orElse` says "recover from failure" directly, and the result type shows the fallback's errors. (Note that roadmap Month 3 deliberately has *no* Postgres fallback for `getChatHistory`; this example only illustrates the combinator.)

### 7.6 Side effects without changing the value

```typescript
// neverthrow
fromPrisma(prisma.message.create({ data }))
  .andTee((message) => logger({ level: LOG_LEVEL.INFO, message: `Saved message ${message.id}` }))
  .orTee((error) => logger({ level: LOG_LEVEL.ERROR, message: 'Insert failed', object: error }))
  .andThen((message) => eventPublisher.publish(messageSent(message)))
```

The exception equivalent is a log line before or after an `await`, or inside a `catch`.

### 7.7 Where neverthrow is just overhead

```typescript
// A pure function that can't fail: don't wrap it
const formatRosterLine = (user: User) => `${user.username} (${user.status})` // ✅
const formatRosterLine = (user: User) => ok(`${user.username} (${user.status})`) // ❌ noise
```

---

## 8. Anti-patterns seen in this repo

The inherited Kitchen Manager modules show what happens when neverthrow is used without rules. Each item below is a real defect in the current code (`tsc` reports several of them).

| Anti-pattern | Where | Why it's wrong |
| --- | --- | --- |
| **Always `Error` as the error type** | `customer/service.ts`, `src/utils/neverthrow.ts` | Removes the main benefit: the compiler can't tell "not found" from "DB down." |
| **Unwrapping immediately after every call** | `unwrapResult(...)` in most resolvers | Turns the `Result` straight back into a throw; you pay for neverthrow and get exceptions. |
| **`async` function returning `ResultAsync`** | `customer/service.ts` (`Promise<ResultAsync<…>>`) | Wraps the value twice. `ResultAsync` is already awaitable; the type misdescribes the runtime value. |
| **Promise inside `okAsync`** | `customer/service.ts` `update()` | `okAsync(prisma.customer.update(...))` puts a *pending promise* in the `Ok`; a failing update escapes the `Result` completely. |
| **Passing a function where a promise is expected** | `customer/service.ts` `remove()` | `wrapInResultAsync(async () => …)`: `fromPromise` calls `.then` on a function, so it **always** throws a `TypeError` and deletion is broken. |
| **Returning `ok(x)` to GraphQL** | `order/resolvers.ts` | The client receives the `Ok` wrapper object, not the data. |
| **Truthiness instead of null check** | `fromNullableAsync` in `src/utils/neverthrow.ts` | `0`, `''` and `false` are treated as "missing." |
| **`e as Error` cast** | `wrapInResultAsync`, `fromAsyncResult` | Thrown values can be anything; the cast lies. Map `unknown` to a real error class instead. |
| **Mixing throw and Result inside one function** | `customer/service.ts` `remove()` | Readers can't tell which failures are values and which are exceptions. |
| **Domain errors defined in the transport layer** | `BusinessError` in `graphql/schema/_errors` | Breaks the import rule; `cqrs/` can't use it. |

Don't import `src/utils/neverthrow.ts` from `cqrs/`. Use `cqrs/_shared/result.ts`.

---

## 9. Testing

Handlers are tested by calling `execute` directly. There's no GraphQL server and no `expect(...).rejects`:

```typescript
it('rejects posting to a channel the user has not joined', async () => {
  const result = await handler.execute(new SendMessageCommand(channelId, outsiderId, 'hi'))

  expect(result.isErr()).toBe(true)
  expect(result._unsafeUnwrapErr()).toBeInstanceOf(NotChannelMember) // _unsafe* is fine in tests
})

it('publishes MessageSentEvent on success', async () => {
  const result = await handler.execute(new SendMessageCommand(channelId, memberId, 'hi'))

  expect(result.isOk()).toBe(true)
  expect(publishSpy).toHaveBeenCalledWith(expect.objectContaining({ type: 'MessageSentEvent' }))
})
```

The exception equivalent:

```typescript
await expect(handler.execute(cmd)).rejects.toBeInstanceOf(NotChannelMember)
```

Both work. The neverthrow version makes it easy to also check fields of the error (`result._unsafeUnwrapErr().channelId`) without extra `try/catch` code.

Adapters (`fromPrisma`, `fromValkey`) are the only place that needs tests for "library throws X → we return Y."

---

## 10. Pros and cons

### Pros

| | |
| --- | --- |
| **Failures are visible in signatures** | `ResultAsync<void, ChannelNotFound \| NotChannelMember \| InfraError>` documents itself, and the compiler keeps it accurate. |
| **Compiler-checked handling** | You can't use the success value without going through the `Result`. Combined with `eslint-plugin-neverthrow`, ignored results are flagged too. |
| **Explicit expected vs. unexpected split** | Domain and infra errors are values; bugs are throws. The code shows which is which. |
| **Translation at the edge** | Library errors become domain or infra errors in one adapter, not in scattered `try/catch` blocks or a global handler that knows nothing about the domain. |
| **Composable pipelines** | `andThen` / `combine` / `orElse` / `combineWithAllErrors` make sequencing, parallelism, recovery and validation-accumulation explicit. |
| **Linear control flow** | No jumps to an unknown `catch`. Each step's failure path is local and visible. |
| **Error unions reach the client** | Combined with Pothos's ErrorsPlugin, the handler's error type maps 1:1 to the GraphQL union the React-Ink client switches on. |
| **Transferable skill** | Same model as Rust's `Result`, Go's `err`, Scala/Haskell `Either`, and TypeScript's Effect. |

### Cons

| | |
| --- | --- |
| **More code** | Wrappers, combinators, error classes, unions. A 4-line `await`/`if`/`throw` handler becomes a 6–10 line chain. |
| **It spreads** | Once a function returns `ResultAsync`, its callers must handle a `ResultAsync`. Partial adoption creates the mixed style in §8. |
| **The ecosystem throws** | Prisma, ioredis, Node APIs and GraphQL all throw. Every external call must be wrapped, and any forgotten wrap silently escapes the `Result`. |
| **Discipline, not enforcement** | The library doesn't stop you from using `Error` as the type, unwrapping early, or nesting promises. The rules in §12 do that work. |
| **Boundaries must rethrow anyway** | GraphQL (and Pothos ErrorsPlugin) expect throws, so every resolver needs `resolveResult`. |
| **Type-level friction** | Error unions can get long; the `Map`-based bus can't infer `E` (§5.4); `errors.types` on fields must be kept in sync manually (§5.6). |
| **Learning curve** | `map` vs `andThen` vs `asyncAndThen`, `safeTry` generators, and reading long chains take practice, for you and for anyone joining. |
| **Stack traces** | An `Err` created far from where it's handled has a less useful trace than an exception thrown at the failure site. Keep `cause` on `InfraError` to preserve the original. |

---

## 11. When to use it and when not to

### Use a `Result` when…

- The caller **branches on which error happened**: the projector runner (skip vs. retry), a client parser (different message per failure), a workflow that compensates differently per failure.
- The error union is **part of an API contract**, e.g. GraphQL error unions, a library's public API.
- You're composing **several fallible steps** and want the combined error type inferred.
- You want **all** validation failures, not just the first (`combineWithAllErrors`).

### Don't use a `Result` when…

- The function **can't fail** (pure formatting, mapping, arithmetic on valid input).
- The failure is a **defect**: missing handler registration, impossible state, broken invariant. `throw`.
- Every caller would just **pass it up unchanged** and nothing ever branches on it. This is the weakest case for neverthrow; it's only worth it if the whole layer uses it consistently, as `cqrs/` does.
- You're **outside `cqrs/`**: transport code, plugins, middleware. They work with throws; that's what `resolveResult` exists for.

### Decision checklist for a new function in `cqrs/`

```ASCII
Can it fail?
 ├─ No ─────────────────────────────────────────► plain return value
 └─ Yes ─► Is the failure a bug in our code?
           ├─ Yes ──────────────────────────────► throw
           └─ No ─► Does it call Prisma/Valkey/anything that throws?
                    ├─ Yes ─► wrap with fromPrisma/fromValkey, then chain
                    └─ No ──► return ok()/err() (or ResultAsync if async)
           Then: declare a specific error union in the signature. Never plain `Error`.
```

---

## 12. Rules checklist

Applies to everything under `src/server/cqrs/**`:

1. **Handlers return `ResultAsync<void, SpecificErrorUnion>`.** Never plain `Error`, never `Promise<ResultAsync<…>>`.
2. **Every external call is wrapped** with `fromPrisma` / `fromValkey` from `cqrs/_shared/result.ts`. No bare `await prisma…` or `await valkey…` in handlers.
3. **Errors are classified:** `DomainError` subclasses (client-safe), `InfraError` and its subclasses (masked), or a `throw` for defects. Nothing else.
4. **Promote infra errors to domain errors with `mapErr`** when the handler understands them (`UniqueViolation` → `UsernameTaken`).
5. **No `throw` inside a `Result` chain,** except for defects.
6. **Unwrap only at boundaries:** `resolveResult` in resolvers and `match` in the projector runner. The bus and handlers never unwrap.
7. **No promises inside `ok`/`okAsync`.** If the value is async, use `ResultAsync`/`andThen`.
8. **`fromNullable` uses `== null`,** never truthiness.
9. **`_unsafeUnwrap` / `_unsafeUnwrapErr` only in tests.**
10. **Don't import `src/utils/neverthrow.ts`** or other inherited helpers from `cqrs/`.
11. **When a handler's error union changes, update the resolver field's `errors.types`** and register any new error class as a GraphQL object.
12. **Lint:** enable `eslint-plugin-neverthrow`'s `must-use-result` rule for `src/server/cqrs/**` (check flat-config / ESLint 9 compatibility when adding it).

---

## 13. Further reading

- Scott Wlaschin, *Railway Oriented Programming*: <https://fsharpforfunandprofit.com/rop/> (the original talk and slides)
- Scott Wlaschin, *Against Railway-Oriented Programming*: <https://fsharpforfunandprofit.com/posts/against-railway-oriented-programming/> (when **not** to use it; read this one too)
- neverthrow README and API docs: <https://github.com/supermacro/neverthrow>
- Rust Book, *Recoverable Errors with `Result`*: <https://doc.rust-lang.org/book/ch09-02-recoverable-errors-with-result.html> (the same model, built into a language)
- Pothos ErrorsPlugin: <https://pothos-graphql.dev/docs/plugins/errors> (how thrown errors become GraphQL union members)
