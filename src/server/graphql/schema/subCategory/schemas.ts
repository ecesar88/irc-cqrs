import z from 'zod'

export const subCategoryNameIsAvailableSchema = z.object({
  name: z.string().min(3),
  categoryId: z.string().uuid()
})

export const CreateSubCategoryValidationSchema = z.object({
  name: z.array(z.string().min(3)).min(1),
  categoryId: z.uuid()
})

export const UpdateSubCategoryValidationSchema = z.object({
  id: z.uuid(),
  data: CreateSubCategoryValidationSchema.partial()
})

export const AllowedFiltersSchema = z.object({
  categoryId: z.uuid().optional().nullish()
})

export const AllowedOrderBySchema = z.object({
  field: z.enum(['name', 'createdAt', 'updatedAt']).optional().nullish(),
  direction: z.enum(['asc', 'desc']).optional().nullish(),
  take: z.int().positive().min(10).max(100).optional().nullish()
})

export const SubCategoryArgsSchema = z.object({
  search: z.string().min(2).nullish().optional(),
  pageIndex: z.number().min(1).positive().nullish().optional().default(1),
  filter: AllowedFiltersSchema.optional().nullish(),
  orderBy: AllowedOrderBySchema.optional().nullish()
})
