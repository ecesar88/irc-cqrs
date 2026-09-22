import z from 'zod'
import { CreateContactValidationSchema } from '../contact/schemas'
import { CPF_LENGTH } from 'src/constants'

export const CreateCustomerCPFValidationSchema = z.object({
  name: z.string().min(3),
  cpf: z.string().min(CPF_LENGTH).max(CPF_LENGTH),
  contact: CreateContactValidationSchema
})

export const UpdateCustomerCPFValidationSchema = z.object({
  id: z.uuid(),
  name: z.string().min(3).optional(),
  contact: CreateContactValidationSchema.optional()
})

export const AllowedFiltersSchema = z.object({
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
})

export const AllowedOrderBySchema = z.object({
  field: z.enum(['name', 'createdAt', 'updatedAt']).optional(),
  direction: z.enum(['asc', 'desc']).optional(),
  take: z.number().positive().min(10).max(100).optional().nullable(),
})

export const CustomerCPFArgsSchema = z.object({
  search: z.string().min(2).nullable().optional(),
  pageIndex: z.number().min(1).positive().optional().nullable(),
  filter: AllowedFiltersSchema.optional().nullable(),
  orderBy: AllowedOrderBySchema.optional().nullable(),
})
