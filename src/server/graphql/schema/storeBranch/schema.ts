import { CPNJ_LENGTH } from 'src/constants'
import z from 'zod'
import { CreateContactValidationSchema } from '../contact/schemas'
import { CreateEmployeeValidationSchema } from '../employee/schema'

export const CreateStoreBranchValidationSchema = z.object({
  companyName: z.string().min(3),
  fantasyName: z.string().min(3),
  cnpj: z.string().min(CPNJ_LENGTH).max(CPNJ_LENGTH),
  isMatrix: z.boolean().default(false),
  // employees: z.array(CreateEmployeeValidationSchema).optional(),
  contact: CreateContactValidationSchema
})

export const UpdateStoreBranchValidationSchema = z.object({
  id: z.uuid(),
  data: CreateStoreBranchValidationSchema.partial()
})

export const StoreBranchAllowedFiltersSchema = z.object({
  createdAt: z.date().optional().nullable(),
  updatedAt: z.date().optional().nullable()
})

export const StoreBranchAllowedOrderBySchema = z.object({
  field: z.enum(['companyName', 'createdAt', 'updatedAt', 'fantasyName']).optional().nullable(),
  direction: z.enum(['asc', 'desc']).optional().nullable(),
  take: z.number().positive().min(10).max(100).optional().nullable()
})

export const StoreBranchArgsSchema = z.object({
  search: z.string().min(2).nullable().optional(),
  pageIndex: z.number().min(1).positive().nullable().optional().default(1),
  filter: StoreBranchAllowedFiltersSchema.optional().nullable(),
  orderBy: StoreBranchAllowedOrderBySchema.optional().nullable()
})
