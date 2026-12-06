import { Prisma } from '@PrismaClient'
import { err, ok, type Result, ResultAsync } from 'neverthrow'
import { InfraError, RecordNotFound, UniqueViolation } from './errors'

/**
 * neverthrow adapters: the ONLY places in cqrs/ where code that throws (Prisma, ioredis) is turned
 * into a Result. Handlers never inspect library errors themselves.
 */

/**
 * Columns of a P2002. Classic Prisma puts them in `meta.target`. With a driver adapter (Prisma 7 +
 * better-sqlite3 / pg) `target` is absent and they're in `meta.driverAdapterError.cause.constraint`.
 */
function uniqueViolationFields(meta: Record<string, unknown> | undefined): string[] {
  if (Array.isArray(meta?.target)) return meta.target.map(String)

  const adapterError = meta?.driverAdapterError as
    | { cause?: { constraint?: { fields?: unknown } } }
    | undefined
  const fields = adapterError?.cause?.constraint?.fields
  return Array.isArray(fields) ? fields.map(String) : []
}

export function mapPrismaError(e: unknown): InfraError {
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === 'P2002') return new UniqueViolation(uniqueViolationFields(e.meta), e)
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
export function fromValkey<T>(op: PromiseLike<T>): ResultAsync<T, InfraError> {
  return ResultAsync.fromPromise(op, (e) => new InfraError('Valkey operation failed', e))
}

/** null/undefined → Err. Uses `== null`, NOT truthiness: 0, '' and false are valid values. */
export function fromNullable<T, E>(value: T | null | undefined, onMissing: () => E): Result<T, E> {
  return value == null ? err(onMissing()) : ok(value)
}
