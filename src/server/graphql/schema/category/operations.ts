import { builder } from '../../builder'
// import { InputValidationError } from '@pothos/plugin-validation'
import { create, getAll, getOne, remove, update } from './resolvers'
import { Category, CategoryArgsInput, CategoryCreateInput, CategoryResponse, CategoryUpdateInput } from './types'
import { CategoryArgsSchema, CreateCategoryValidationSchema, UpdateCategoryValidationSchema } from './schemas'
import z from 'zod'

builder.mutationField('createCategory', (t) =>
  t.field({
    description: 'Creates a new category',
    type: Category,
    // errors: {
    //   types: [InputValidationError]
    // },
    args: {
      input: t.arg({
        type: CategoryCreateInput,
        required: true
      })
      // .validate(CreateCategoryValidationSchema)
    },
    resolve: create
  })
)

builder.queryField('getCategories', (t) =>
  t.field({
    description: 'List all categories',
    type: CategoryResponse,
    args: {
      input: t.arg({
        type: CategoryArgsInput,
        required: false
      })
      // .validate(CategoryArgsSchema)
    },
    // resolve: authenticateResolver(getAll, [Role.USER])
    resolve: getAll
  })
)

builder.queryField('getCategory', (t) =>
  t.field({
    type: Category,
    description: 'Get a category by id',
    args: {
      id: t.arg.string({
        required: true
      })
      // .validate(z.uuid())
    },
    resolve: getOne
  })
)

builder.mutationField('updateCategory', (t) =>
  t.field({
    type: Category,
    description: 'Update a specific category by id.',
    args: {
      input: t
        .arg({
          type: CategoryUpdateInput,
          required: true
        })
        // .validate(UpdateCategoryValidationSchema)
    },
    // resolve: authenticateResolver(update)
    resolve: update
  })
)

builder.mutationField('deleteCategory', (t) =>
  t.field({
    type: Category,
    description: 'Delete a category',
    args: {
      id: t.arg.string({
        required: true
      })
      // .validate(z.uuid())
    },
    // resolve: authenticateResolver(remove)
    resolve: remove
  })
)

