import type { ResultAsync } from 'neverthrow'

/**
 * The single place where a cqrs Result becomes a GraphQL response.
 *
 * Err values are rethrown: Pothos ErrorsPlugin turns the DomainErrors listed in a field's
 * `errors.types` into union members, and anything else (InfraError) goes to the Envelop error
 * handlers and is masked for the client.
 */
export function resolveResult<T, E extends Error>(result: ResultAsync<T, E>): Promise<T> {
  return result.match(
    (value) => value,
    (error) => {
      throw error
    }
  )
}
