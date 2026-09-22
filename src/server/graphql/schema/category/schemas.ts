import z from 'zod'

export const CreateCategoryValidationSchema = z.object({
  name: z.string().min(3),
  subCategories: z.array(z.string()).optional().default([])
})

export const UpdateCategoryValidationSchema = z.object({
  id: z.uuid(),
  data: CreateCategoryValidationSchema
})

export const AllowedOrderBySchema = z.object({
  field: z.enum(['name', 'createdAt', 'updatedAt']).optional().nullish(),
  direction: z.enum(['asc', 'desc']).optional().nullish(),
  take: z.int().positive().min(10).max(100).optional().nullish()
})

export const AllowedFilterSchema = z.object({
  categoryId: z.uuid().optional()
})

export const CategoryArgsSchema = z.object({
  search: z.string().min(2).nullable().optional(),
  pageIndex: z.number().min(1).positive().nullable().optional().default(1),
  orderBy: AllowedOrderBySchema.optional().nullable(),
  filter: AllowedFilterSchema.optional().nullable()
})