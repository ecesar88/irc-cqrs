import z from 'zod'
import { builder } from '../../builder'
import {
  CreateSubCategoryValidationSchema,
  SubCategoryArgsSchema,
  subCategoryNameIsAvailableSchema,
  UpdateSubCategoryValidationSchema
} from './schemas'
import {
  SubCategory,
  SubCategoryArgsInput,
  SubCategoryCreateInput,
  subCategoryIsNameAvailableInput,
  SubCategoryResponse,
  SubCategoryUpdateInput
} from './types'
import { InputValidationError } from '@pothos/plugin-validation'
import { getAll, create, remove, update, getOne, isSubCategoryNameAvailable } from './resolvers'
import { RecordNotFoundError } from '../_errors/errors'

builder.mutationField('createSubCategory', (t) =>
  t.field({
    description: 'Creates a new SubCategory',
    type: SubCategory,
    errors: {
      types: [InputValidationError]
    },
    args: {
      input: t
        .arg({
          type: SubCategoryCreateInput,
          required: true
        })
        .validate(CreateSubCategoryValidationSchema)
    },
    resolve: create
  })
)

builder.queryField('getSubCategories', (t) =>
  t.field({
    description: 'List all SubCategories',
    type: SubCategoryResponse,
    args: {
      input: t.arg({
        type: SubCategoryArgsInput,
        required: false,
      }).validate(SubCategoryArgsSchema)
    },
    resolve: getAll
  })
)

builder.queryField('getSubcategory', (t) =>
  t.field({
    type: SubCategory,
    description: 'Get a subCategory by id',
    errors: {
      types: [RecordNotFoundError]
    },
    args: {
      id: t.arg.string({
      }).validate(z.uuid())
    },
    resolve: getOne
  })
)

builder.mutationField('updateSubCategory', (t) =>
  t.field({
    type: SubCategory,
    description: 'Update a specific SubCategory by id.',
    errors: {
      types: [RecordNotFoundError, InputValidationError]
    },
    args: {
      input: t
        .arg({
          type: SubCategoryUpdateInput,
          required: true
        })
        .validate(UpdateSubCategoryValidationSchema)
    },
    resolve: update
  })
)

builder.mutationField('deleteSubCategory', (t) =>
  t.field({
    type: SubCategory,
    description: 'Delete a SubCategory',
    errors: {
      types: [RecordNotFoundError]
    },
    args: {
      id: t.arg.string({
        required: true
      }).validate(z.uuid())
    },
    resolve: remove
  })
)

builder.queryField('isSubCategoryNameAvailable', (t) =>
  t.field({
    type: 'Boolean',
    args: {
      input: t.arg({
        type: subCategoryIsNameAvailableInput,
        required: true
      }).validate(subCategoryNameIsAvailableSchema)
    },
    resolve: isSubCategoryNameAvailable
  })
)