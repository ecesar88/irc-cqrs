import { DEFAULT_PAGE_SIZE } from 'src/constants'
import { AuthScopes } from 'src/server/policies/authScopes'
import { FindByIdSchema } from 'src/utils/schema'
import { builder } from '../../builder'
import {
  AuthError,
  BusinessError,
  InputValidationError,
  RecordNotFoundError
} from '../_errors/errors'
import { create, getAllFilters, queryAll, queryOne, remove, update } from './resolvers'
import { CustomerCreateSchema, CustomerGetAllSchema, CustomerUpdateSchema } from './schema'
import {
  CustomerCreateInput,
  CustomerObject,
  FilterableFieldsObject,
  PaginatedCustomersObject
} from './types'

builder.queryField('getCustomerFilters', (t) =>
  t.field({
    type: FilterableFieldsObject,
    errors: { types: [AuthError] },
    authScopes: AuthScopes.isAuthenticated,
    resolve: getAllFilters
  })
)

builder.queryField('getAllCustomers', (t) =>
  t.field({
    type: PaginatedCustomersObject,
    errors: { types: [AuthError] },
    validate: CustomerGetAllSchema,
    authScopes: AuthScopes.isAuthenticated,
    args: {
      page: t.arg({
        type: 'Int',
        defaultValue: 1
      }),
      pageSize: t.arg({
        type: 'Int',
        defaultValue: DEFAULT_PAGE_SIZE,
        required: false
      }),
      search: t.arg({
        type: 'String',
        required: false
      })
    },
    resolve: queryAll
  })
)

builder.queryField('getCustomerById', (t) =>
  t.field({
    type: CustomerObject,
    errors: { types: [AuthError, RecordNotFoundError] },
    validate: FindByIdSchema,
    authScopes: AuthScopes.isAuthenticated,
    args: {
      id: t.arg({
        type: 'Int',
        required: true
      })
    },
    resolve: queryOne
  })
)

builder.mutationField('createCustomer', (t) =>
  t.field({
    type: CustomerObject,
    errors: { types: [AuthError, BusinessError, InputValidationError] },
    validate: CustomerCreateSchema,
    authScopes: AuthScopes.isAuthenticated,
    args: {
      input: t.arg({
        type: CustomerCreateInput,
        required: true
      })
    },
    resolve: create
  })
)

builder.mutationField('updateCustomer', (t) =>
  t.field({
    type: CustomerObject,
    errors: { types: [AuthError, BusinessError, InputValidationError, RecordNotFoundError] },
    validate: CustomerUpdateSchema,
    authScopes: AuthScopes.isAuthenticated,
    args: {
      id: t.arg({
        type: 'Int',
        required: true
      }),
      input: t.arg({
        type: CustomerCreateInput,
        required: true
      })
    },
    resolve: update
  })
)

builder.mutationField('deleteCustomer', (t) =>
  t.field({
    type: CustomerObject,
    errors: { types: [AuthError, RecordNotFoundError] },
    validate: FindByIdSchema,
    authScopes: AuthScopes.isAuthenticated,
    args: {
      id: t.arg({
        type: 'Int',
        required: true
      })
    },
    resolve: remove
  })
)
