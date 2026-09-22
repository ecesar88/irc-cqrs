import { InputValidationError } from '@pothos/plugin-validation'
import { builder } from '../../builder'
import {
  CustomerCNPJ,
  CustomerCNPJArgsInput,
  CustomerCNPJCreateInput,
  CustomerCNPJResponse,
  CustomerCNPJUpdateInput
} from './types'
import {
  CreateCustomerCNPJValidationSchema,
  CustomerCNPJArgsSchema,
  UpdateCustomerCNPJValidationSchema
} from './schemas'
import { authenticateResolver } from 'src/utils/authenticateResolver'
import { BusinessError, RecordNotFoundError } from '../_errors/errors'
import z from 'zod'
import { getAll, getOne, remove, update, create } from './resolvers'

builder.mutationField('createCustomerCNPJ', (t) =>
  t.field({
    type: CustomerCNPJ,
    description: 'Create a new customer',
    errors: {
      types: [InputValidationError, BusinessError]
    },
    args: {
      data: t
        .arg({
          type: CustomerCNPJCreateInput
        })
        .validate(CreateCustomerCNPJValidationSchema)
    },
    // resolve: authenticateResolver(create)
    resolve: create
  })
)

builder.queryField('getCustomerCNPJ', (t) =>
  t.field({
    type: CustomerCNPJ,
    description: 'Get a customer by id',
    errors: {
      types: [RecordNotFoundError]
    },
    args: {
      id: t.arg.string({
        validate: z.uuid(),
        required: true
      })
    },
    resolve: authenticateResolver(getOne)
  })
)

builder.queryField('getCustomersCNPJ', (t) =>
  t.field({
    type: CustomerCNPJResponse,
    description: 'Get all customers',
    args: {
      input: t.arg({
        type: CustomerCNPJArgsInput,
        required: false,
        description: 'Arguments for filtering, searching and pagination'
      }).validate(CustomerCNPJArgsSchema)
    },
    resolve: getAll
  })
)

builder.mutationField('updateCustomerCNPJ', (t) =>
  t.field({
    type: CustomerCNPJ,
    description: 'Updates a customer by id.',
    errors: {
      types: [InputValidationError, RecordNotFoundError]
    },
    args: {
      input: t
        .arg({
          type: CustomerCNPJUpdateInput,
          required: true
        })
        .validate(UpdateCustomerCNPJValidationSchema)
    },
    resolve: authenticateResolver(update)
  })
)

builder.mutationField('deleteCustomerCNPJ', (t) =>
  t.field({
    type: CustomerCNPJ,
    description: 'Delete a customer',
    errors: {
      types: [RecordNotFoundError]
    },
    args: {
      id: t.arg.string({
        required: true
      }).validate(z.uuid())
    },
    resolve: authenticateResolver(remove)
  })
)
