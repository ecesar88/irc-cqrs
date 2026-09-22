import { Customer, Prisma } from '@PrismaClient'
import type { PaginatedResponseWithMetadata } from 'src/utils/types/shared'
import { builder } from '../../builder'
import { buildGenericFilterFields, Filterable } from '../_sharedTypes/filterableField'
import { PaginationMetadataObject } from '../_sharedTypes/paginationMetadata'
import { CustomerCreateSchema, CustomerUpdateSchema } from './schema'

/* --- Interface Definitions --- */

export type TypeCustomer = Prisma.CustomerGetPayload<{ include: { orders: true } }>
export type TypePaginatedCustomers = PaginatedResponseWithMetadata<TypeCustomer>

export type TypeCustomerFilters = Filterable<Customer>

/* --- Object Definitions --- */

const customerFilterSchema = {
  id: 'string',
  name: 'string',
  phone: 'string'
} as const

export const FilterableFieldsRef = builder.objectRef<TypeCustomerFilters>('FilterableFields')
export const FilterableFieldsObject = FilterableFieldsRef.implement({
  description: 'The fields that can be filtered on for this type',
  fields: (t) => buildGenericFilterFields<Customer>(t, customerFilterSchema)
})

export const CustomerRef = builder.objectRef<TypeCustomer>('Customer')
export const CustomerObject = CustomerRef.implement({
  description: 'A customer on the application',
  fields: (t) => ({
    id: t.exposeInt('id', { description: 'The id on the database' }),
    name: t.exposeString('name', { description: "The customer's name" }),
    phone: t.exposeString('phone', { nullable: true })
  })
})

export const PaginatedCustomersRef = builder.objectRef<TypePaginatedCustomers>('PaginatedCustomers')
export const PaginatedCustomersObject = PaginatedCustomersRef.implement({
  description: 'A paginated list of all the customers in the system',
  fields: (t) => ({
    data: t.field({
      description: 'List of customers',
      type: [CustomerObject],
      resolve: (t) => t.data
    }),
    metadata: t.field({
      description: 'Pagination metadata',
      type: PaginationMetadataObject,
      resolve: (t) => t.metadata
    })
  })
})

/* --- Inputs Definitions --- */

export const CustomerCreateInput = builder.inputType('CustomerCreateInput', {
  fields: (t) => ({
    name: t.string(),
    phone: t.string()
  }),
  // validate: CustomerCreateSchema
})

export const CustomerUpdateInput = builder.inputType('CustomerUpdateInput', {
  fields: (t) => ({
    name: t.string({ required: false }),
    phone: t.string({ required: false })
  }),
  validate: CustomerUpdateSchema
})
