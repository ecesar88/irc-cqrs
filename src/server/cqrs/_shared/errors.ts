/**
 * Failure classes for everything under cqrs/. See docs/impl/error-handling-with-neverthrow.md §3.
 *
 * - DomainError: an expected business failure. Its message is safe to show the client, and each
 *   subclass becomes a GraphQL error union member (Pothos ErrorsPlugin `errors.types`).
 * - InfraError: an expected technical failure (DB down, Valkey timeout). Logged in full, masked
 *   for the client.
 * - Defects (bugs) are not modelled here: they `throw`.
 */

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

  constructor(
    message: string,
    readonly cause?: unknown
  ) {
    super(message)
    this.name = new.target.name
  }
}

/**
 * Adapter-level refinements of InfraError. A handler that doesn't care about them gets them for
 * free as InfraError; a handler that does narrows with `instanceof` and promotes them to a
 * DomainError with `mapErr` (UniqueViolation → UsernameTaken).
 */
export class UniqueViolation extends InfraError {
  readonly code = 'UNIQUE_VIOLATION'

  constructor(
    readonly fields: string[],
    cause?: unknown
  ) {
    super(`Unique constraint violated on: ${fields.join(', ') || 'unknown fields'}`, cause)
  }
}

export class RecordNotFound extends InfraError {
  readonly code = 'RECORD_NOT_FOUND'
}

/**
 * A message on the event bus that isn't a valid DomainEvent. Retrying it can never succeed, so the
 * projector runner logs and skips it instead of treating it like a transient InfraError.
 */
export class MalformedEvent extends InfraError {
  readonly code = 'MALFORMED_EVENT'
}
