import { type Prisma } from '@PrismaClient'
import { PaginatedResponseWithMetadata } from 'src/utils/types/shared'
import z from 'zod'
import { builder } from '../../builder'
import { PaginationMetadataObject } from '../_sharedTypes/paginationMetadata'

/* --- Interface Definitions --- */

type TypeSubCategory = Prisma.SubCategoryGetPayload<Record<never, never>>

/* --- Object Definitions --- */

export const SubCategoryRef = builder.objectRef<TypeSubCategory>('SubCategory')

export const SubCategory = SubCategoryRef.implement({
  description: 'A SubCategory',
  fields: (t) => ({
    id: t.exposeString('id'),
    name: t.exposeString('name')
  })
})

/* --- Input Definitions --- */
export const subCategoryIsNameAvailableInput = builder.inputType(
  'SubCategoryIsNameAvailableInput',
  {
    fields: (t) => ({
      name: t.string(),
      categoryId: t.string()
    })
  }
)

export const SubCategoryCreateInput = builder.inputType('SubCategoryCreateInput', {
  fields: (t) => ({
    // name: t.string().validate(z.string().min(3)),
    name: t.stringList().validate(z.array(z.string().min(3).min(1))),
    categoryId: t.string().validate(z.uuid())
  })
})

export const SubCategoryUpdateInput = builder.inputType('SubCategoryUpdateInput', {
  fields: (t) => ({
    id: t.string().validate(z.uuid()),
    name: t.string().validate(z.string().min(3).optional()),
    categoryId: t.string().validate(z.uuid().optional())
  })
})

export const SubCategoryFilterInput = builder.inputType('SubCategoryFilterInput', {
  fields: (t) => ({
    categoryId: t.string().validate(z.uuid().optional())
  })
})

export const SubCategoryOrderByInput = builder.inputType('SubCategoryOrderByInput', {
  fields: (t) => ({
    field: t.string().validate(z.enum(['name', 'createdAt', 'updatedAt']).optional().nullish()),
    direction: t.string().validate(z.enum(['asc', 'desc']).optional().nullish()),
    take: t.int().validate(z.int().positive().min(10).max(100).optional().nullish())
  })
})

export const SubCategoryArgsInput = builder.inputType('SubCategoryArgsInput', {
  fields: (t) => ({
    search: t.string().validate(z.string().min(2).nullish().optional()),
    pageIndex: t.int().validate(z.number().min(1).positive().nullish().optional().default(1)),
    filter: t.field({
      type: SubCategoryFilterInput,
      required: false
    }),
    orderBy: t.field({
      type: SubCategoryOrderByInput,
      required: false
    })
  })
})

/* --- Response Definitions --- */

export const SubCategoryResponseRef =
  builder.objectRef<PaginatedResponseWithMetadata<TypeSubCategory>>('SubCategoryResponse')

export const SubCategoryResponse = builder.objectType(SubCategoryResponseRef, {
  description: 'SubCategory response whit metadata',
  fields: (t) => ({
    data: t.field({
      type: [SubCategory],
      resolve: (f) => f.data
    }),
    metadata: t.field({
      type: PaginationMetadataObject,
      resolve: (f) => f.metadata
    })
  })
})
