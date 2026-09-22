import { AuthScopeFailureType, type AuthFailure } from '@pothos/plugin-scope-auth'
import { DEFAULT_PAGE_SIZE } from 'src/constants'
import { env } from '../environment/env'

export const isDev = () => env.NODE_ENV === 'development'

// export const shouldUseSqlite = () => {
//   return env.DATABASE_TO_USE === 'postgres' ? 'Postgres' : 'SQLite'
// }

// src/server/graphql/builder.ts
// Refer to: https://pothos-graphql.dev/docs/plugins/scope-auth#surfacing-errors-thrown-in-authorization-checks
// Find the first error and re-throw it
export function throwFirstError(failure: AuthFailure) {
  // Check if the failure has an error attached to it and re-throw it
  if ('error' in failure && failure.error) {
    throw failure.error
  }

  // Loop over any/all scopes and see if one of their children has an error to throw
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
    throw new Error('Both start and end must be integers')
  }

  if (start > end) {
    throw new Error('Start must be less than or equal to end')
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
