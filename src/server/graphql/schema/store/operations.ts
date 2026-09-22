import { InputValidationError } from '@pothos/plugin-validation'
import { builder } from '../../builder'
import { BusinessError, RecordNotFoundError } from '../_errors/errors'
import { Store, StoreCreateInput, StoreUpdateInput } from './types'
import { CreateStoreValidationSchema, UpdateStoreValidationSchema } from './schema'
import { create, queryOne, update } from './resolvers'
import z from 'zod'

builder.mutationField('createStore', (t) =>
  t.field({
    type: Store,
    description: 'Create a new Store',
    errors: {
      types: [InputValidationError, BusinessError]
    },
    args: {
      input: t
        .arg({
          type: StoreCreateInput
        })
        .validate(CreateStoreValidationSchema)
    },
    // resolve: authenticateResolver(create)
    resolve: create
  })
)

builder.queryField('getStore', (t) =>
  t.field({
    type: Store,
    description: 'Get a store  by id',
    errors: {
      types: [RecordNotFoundError]
    },
    args: {
      id: t.arg
        .string({
          required: true
        })
        .validate(z.uuid())
    },
    resolve: queryOne
  })
)

builder.mutationField('updateStore', (t) =>
  t.field({
    type: Store,
    description: 'Updates a Store by id.',
    errors: {
      types: [InputValidationError, RecordNotFoundError]
    },
    args: {
      input: t
        .arg({
          type: StoreUpdateInput,
          required: true
        })
        .validate(UpdateStoreValidationSchema)
    },
    // resolve: authenticateResolver(update)
    resolve: update
  })
)
