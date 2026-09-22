// import { InputValidationError } from '@pothos/plugin-validation'
import { authenticateResolver } from 'src/utils/authenticateResolver'
import z from 'zod'
import { builder } from '../../builder'
import { BusinessError, RecordNotFoundError } from '../_errors/errors'
import { create, queryOne, remove, getAll, update } from './resolvers'
import { CreateStoreBranchValidationSchema, StoreBranchArgsSchema, UpdateStoreBranchValidationSchema } from './schema'
import { StoreBranch, StoreBranchArgsInput, StoreBranchCreateInput, StoreBranchResponse, StoreBranchUpdateInput } from './types'

builder.mutationField('createStoreBranch', (t) =>
  t.field({
    type: StoreBranch,
    description: 'Create a new StoreBranch',
    // errors: {
    //   types: [InputValidationError, BusinessError]
    // },
    args: {
      input: t
        .arg({
          type: StoreBranchCreateInput
        })
        // .validate(CreateStoreBranchValidationSchema)
    },
    // resolve: authenticateResolver(create)
    resolve: create
  })
)

builder.queryField('getStoreBranches', (t) =>
  t.field({
    description: 'List all store branches',
    type: StoreBranchResponse,
    args: {
      input: t
        .arg({
          type: StoreBranchArgsInput,
          required: false,
          description: 'Arguments for filtering, searching and pagination'
        })
        // .validate(StoreBranchArgsSchema)
    },
    resolve: getAll
  })
)

builder.queryField('getStoreBranch', (t) =>
  t.field({
    type: StoreBranch,
    description: 'Get a store branch by id',
    errors: {
      types: [RecordNotFoundError]
    },
    args: {
      id: t.arg.string({
        required: true
      })
      // .validate(z.uuid())
    },
    resolve: authenticateResolver(queryOne)
  })
)


builder.mutationField('updateStoreBranch', (t) =>
  t.field({
    type: StoreBranch,
    description: 'Updates a StoreBranch by id.',
    errors: {
      // types: [InputValidationError, RecordNotFoundError]
      types: [RecordNotFoundError]
    },
    args: {
      input: t
        .arg({
          type: StoreBranchUpdateInput,
          required: true
        })
        // .validate(UpdateStoreBranchValidationSchema)
    },
    resolve: authenticateResolver(update)
  })
)

builder.mutationField('deleteStoreBranch', (t) =>
  t.field({
    type: StoreBranch,
    description: 'Delete a store branch',
    errors: {
      types: [RecordNotFoundError]
    },
    args: {
      id: t.arg.string({
        required: true
      })
      // .validate(z.uuid())
    },
    resolve: authenticateResolver(remove)
  })
)
