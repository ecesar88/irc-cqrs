import { builder } from '../../builder'

export const StringFilterOperator = builder.enumType('StringFilterOperator', {
  values: ['eq', 'contains', 'startsWith', 'endsWith'] as const
})

export const NumberFilterOperator = builder.enumType('NumberFilterOperator', {
  values: ['eq', 'gt', 'gte', 'lt', 'lte'] as const
})

export const DateFilterOperator = builder.enumType('DateFilterOperator', {
  values: ['eq', 'before', 'after'] as const
})

export type OperatorType<T> = T extends string
  ? 'string'
  : T extends number
    ? 'number'
    : T extends Date
      ? 'date'
      : never

export const operatorEnumMap = {
  string: StringFilterOperator,
  number: NumberFilterOperator,
  date: DateFilterOperator
}

export type Filterable<T> = {
  [K in keyof T]?: string[]
}

export function buildGenericFilterFields<T extends Record<string, any>>(
  t: any,
  schema: Record<keyof T, 'string' | 'number' | 'date'>
) {
  const fields: Record<string, any> = {}

  for (const key in schema) {
    const operatorType = schema[key]
    const enumType = operatorEnumMap[operatorType]

    fields[key] = t.field({
      type: [enumType],
      resolve: (parent: Filterable<T>) => parent[key]
    })
  }

  return fields
}

/** ********************************************************************************************* */

export const FilterOperatorEnum = builder.enumType('FilterOperator', {
  values: ['gt', 'lt', 'eq'] as const
})

export type FilterOperator = 'gt' | 'lt' | 'eq'
export type TypeFilterableField = FilterOperator[]

export type FilterableData<T> = Record<keyof T, TypeFilterableField>

export function buildFilterFields<T extends Record<string, unknown>>(t: any, keys: (keyof T)[]) {
  const fields: Record<string, any> = {}

  for (const key of keys) {
    fields[key as string] = t.field({
      type: [FilterOperatorEnum],
      resolve: (parent: FilterableData<T>) => parent[key]
    })
  }

  return fields
}
