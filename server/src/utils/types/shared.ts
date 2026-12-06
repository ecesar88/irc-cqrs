import { GraphQLResolveInfo } from 'graphql'
import { Result } from 'neverthrow'
import { builder } from 'src/server/graphql/builder'
import type { AppContext } from 'src/server/graphql/context'

/**
 * @deprecated Make this type generic
 */
export type PothosFields = Parameters<typeof builder.inputType>['1']['fields']

// Make all properties of T required
export type RequiredAll<T> = {
  [P in keyof T]-?: T[P]
}

// Make all properties of T required and not nullable
export type NonNullableRequired<T> = {
  [P in keyof T]-?: Exclude<T[P], null | undefined>
}

export type OkValue<R> = R extends Result<infer T, any> ? T : never
export type ErrValue<R> = R extends Result<any, infer E> ? E : never
export type UnwrapResult<T> = Awaited<T> extends Result<infer V, any> ? V : never

export type Resolver<TArgs = object> = (
  parent: object,
  args: TArgs,
  ctx: AppContext,
  info: GraphQLResolveInfo
) => any

// export type Resolver<TArgs = object, Type = object, Return = unknown> = PothosNativeResolver<
//   object,
//   TArgs,
//   AppContext,
//   Type,
//   Return
// >

export type PaginationParam = { page?: number | null; pageSize?: number | null }
export type Id<T extends string | number = string> = { id: T }
export type SearchParam = { search?: string | null }

export type PaginationMetadata = {
  currentPage: number
  totalPages: number
  totalRecords: number
}

export type PaginatedResponseWithMetadata<T> = {
  data: T[]
  metadata: PaginationMetadata
}
