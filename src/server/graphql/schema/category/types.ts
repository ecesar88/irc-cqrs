import z from 'zod'
import { type Prisma } from '@PrismaClient'
import { builder } from '../../builder'
import { SubCategory } from '../subCategory/types'
import { PaginatedResponseWithMetadata } from 'src/utils/types/shared'
import { PaginationMetadataObject } from '../_sharedTypes/paginationMetadata'

/* --- Interface Definitions --- */

type TypeCategory = Prisma.CategoryGetPayload<{ include: { subCategories: true } }>

/* --- Object Definitions --- */

// model Category {
//   id            String        @id @default(uuid())
//   name          String        @unique
//   subCategories subCategory[]
//}

export const CategoryRef = builder.objectRef<TypeCategory>('Category')

export const Category = CategoryRef.implement({
  description: 'A Category',
  fields: (t) => ({
    id: t.exposeString('id'),
    name: t.exposeString('name'),
    subCategories: t.field({
      type: [SubCategory],
      resolve: (f) => f.subCategories ?? []
    })
  })
})

/* --- Input Definitions --- */

export const CategoryCreateInput = builder.inputType('CategoryCreateInput', {
  fields: (t) => ({
    name: t.string(),
    subCategories: t.stringList({ required: false })
  })
})

export const CategoryUpdateInput = builder.inputType('CategoryUpdateInput', {
  fields: (t) => ({
    id: t.string().validate(z.uuid()),
    data: t.field({
      type: CategoryCreateInput
    })
  })
})

export const CategoryOrderByInput = builder.inputType('CategoryOrderByInput', {
  fields: (t) => ({
    field: t.string().validate(z.enum(['name', 'createdAt', 'updatedAt']).optional().nullable()),
    direction: t.string().validate(z.enum(['asc', 'desc']).optional().nullable()),
    take: t.int().validate(z.number().positive().min(10).max(100).optional().nullable())
  })
})

export const CategoryFilterInput = builder.inputType('CategoryFilterInput', {
  fields: (t) => ({
    categoryId: t.string({ required: false })
  })
})

export const CategoryArgsInput = builder.inputType('CategoryArgsInput', {
  fields: (t) => ({
    search: t.string({ required: false }),
    pageIndex: t.int({ required: false }),
    orderBy: t.field({
      type: CategoryOrderByInput,
      required: false
    }),
    filter: t.field({
      type: CategoryFilterInput,
      required: false
    })
  })
})

// Response with metadata
export const CategoryResponseRef =
  builder.objectRef<PaginatedResponseWithMetadata<TypeCategory>>('CategoryResponse')

export const CategoryResponse = builder.objectType(CategoryResponseRef, {
  description: 'Category response with metadata',
  fields: (t) => ({
    data: t.field({
      type: [Category],
      resolve: (f) => f.data
    }),
    metadata: t.field({
      type: PaginationMetadataObject,
      resolve: (f) => f.metadata
    })
  })
})
