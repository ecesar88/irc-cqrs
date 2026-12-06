import { errAsync, okAsync, Result, ResultAsync } from 'neverthrow'
import { LOG_LEVEL, logger } from './logger'

/**
 * Wraps a promise in a ResultAsync<T, Error>
 */
export function wrapInResultAsync<T>(fn: Promise<T>): ResultAsync<T, Error> {
  return ResultAsync.fromPromise(fn, (e) => {
    logger({
      level: LOG_LEVEL.ERROR,
      message: `[wrapInResult] The wrapped promise rejected${e instanceof Error ? `: ${e.message}` : '.'}`,
      object: e instanceof Error ? e.stack : e
    })

    return e as Error
  })
}

export function fromAsyncResult<T>(promise: Promise<T>): ResultAsync<T, Error> {
  return ResultAsync.fromPromise(promise, (e) => e as Error)
}

export async function unwrapAsyncResult<T, E>(result: Promise<ResultAsync<T, E>>): Promise<T> {
  const r = await result

  if (r.isErr()) throw r.error
  return r.value
}

export function unwrapResult<T, E extends Error>(result: Result<T, E>): T {
  if (result.isErr()) throw result.error

  return result.value
}

// export function fromNullableAsync<T, E extends Error>(value: T | null | undefined) {
//   return (error: E) => (value ? okAsync(value) : errAsync(error))
// }

export function fromNullableAsync<T, E extends Error>(value: T | null | undefined, error: E) {
  return value ? okAsync(value) : errAsync(error)
}
