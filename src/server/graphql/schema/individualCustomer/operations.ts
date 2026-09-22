import { InputValidationError } from '@pothos/plugin-validation'
import { builder } from '../../builder'
import {
  CustomerCPF,
  CustomerCPFArgsInput,
  CustomerCPFCreateInput,
  CustomerCPFUpdateInput,
  CustomerCPFResponse
} from './types'
import {
  CreateCustomerCPFValidationSchema,
  CustomerCPFArgsSchema,
  UpdateCustomerCPFValidationSchema
} from './schemas'
import { authenticateResolver } from 'src/utils/authenticateResolver'
import { BusinessError, RecordNotFoundError } from '../_errors/errors'
import z from 'zod'
import { getAll, getOne, remove, update, create } from './resolvers'

builder.mutationField('createCustomerCPF', (t) =>
  t.field({
    type: CustomerCPF,
    description: 'Create a new customer',
    errors: {
      types: [InputValidationError, BusinessError]
    },
    args: {
      data: t
        .arg({
          type: CustomerCPFCreateInput
        })
        .validate(CreateCustomerCPFValidationSchema)
    },
    // resolve: authenticateResolver(create)
    resolve: create
  })
)

builder.queryField('getCustomerCPF', (t) =>
  t.field({
    type: CustomerCPF,
    description: 'Get a customer by id',
    errors: {
      types: [RecordNotFoundError]
    },
    args: {
      id: t.arg.string({
        required: true
      }).validate(z.uuid())
    },
    resolve: authenticateResolver(getOne)
  })
)

builder.queryField('getCustomersCPF', (t) =>
  t.field({
    type: CustomerCPFResponse,
    description: 'Get all customers',
    args: {
      input: t
        .arg({
          type: CustomerCPFArgsInput,
          required: false,
        }).validate(CustomerCPFArgsSchema)
    },
    resolve: getAll
  })
)

builder.mutationField('updateCustomerCPF', (t) =>
  t.field({
    type: CustomerCPF,
    description: 'Updates a customer by id.',
    errors: {
      types: [InputValidationError, RecordNotFoundError]
    },
    args: {
      input: t
        .arg({
          type: CustomerCPFUpdateInput,
          required: true
        })
        .validate(UpdateCustomerCPFValidationSchema)
    },
    resolve: authenticateResolver(update)
  })
)

builder.mutationField('deleteCustomerCPF', (t) =>
  t.field({
    type: CustomerCPF,
    description: 'Delete a customer',
    errors: {
      types: [RecordNotFoundError]
    },
    args: {
      id: t.arg.string({
        required: true,
      }).validate(z.uuid())
    },
    resolve: authenticateResolver(remove)
  })
)
