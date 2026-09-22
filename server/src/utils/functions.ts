import { AuthScopeFailureType, type AuthFailure } from '@pothos/plugin-scope-auth'
import { DEFAULT_PAGE_SIZE } from 'src/constants'
import { env } from '../environment/env'

export const isDev = () => env.NODE_ENV === 'development'

// export const shouldUseSqlite = () => {
//   return env.DATABASE_TO_USE === 'postgres' ? 'Postgres' : 'SQLite'
// }

// src/server/graphql/builder.ts
// Refer to: https://pothos-graphql.dev/docs/plugins/scope-auth#surfacing-errors-thrown-in-authorization-checks
// Find the first error and throw it again
export function throwFirstError(failure: AuthFailure) {
  // If the failure has an error, throw that error again
  if ('error' in failure && failure.error) {
    throw failure.error
  }

  // For "any" and "all" scope failures, look for an error in the child failures
  if (
    failure.kind === AuthScopeFailureType.AnyAuthScopes ||
    failure.kind === AuthScopeFailureType.AllAuthScopes
  ) {
    for (const child of failure.failures) {
      throwFirstError(child)
    }
  }
}

export function getRandomInteger(start: number, end: number): number {
  if (!Number.isInteger(start) || !Number.isInteger(end)) {
    throw new Error('start and end must both be integers.')
  }

  if (start > end) {
    throw new Error('start must be less than or equal to end.')
  }

  return Math.floor(Math.random() * (end - start + 1)) + start
}

export const firstCharToLowercase = (str: string) => `${str.charAt(0).toLowerCase()}${str.slice(1)}`

export const getTotalPages = (totalRecords: number, pageSize?: number | null) =>
  Math.ceil(totalRecords / (pageSize ?? DEFAULT_PAGE_SIZE))

export const formatPaginationResponse = <T>(
  data: T,
  meta: { currentPage: number; totalPages: number; totalRecords: number }
) => ({
  data,
  metadata: {
    currentPage: meta.currentPage,
    totalPages: meta.totalPages,
    totalRecords: meta.totalRecords
  }
})
