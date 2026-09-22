import z from 'zod'
import { CreateContactValidationSchema } from '../contact/schemas'
import { CPNJ_LENGTH } from 'src/constants'

export const CreateCustomerCNPJValidationSchema = z.object({
  companyName: z.string().min(3),
  cnpj: z.string().min(CPNJ_LENGTH).max(CPNJ_LENGTH),
  stateRegistration: z.string(),
  municipalRegistration: z.string(),
  fantasyName: z.string().min(3),
  contact: CreateContactValidationSchema
})

export const UpdateCustomerCNPJValidationSchema = z.object({
  id: z.uuid(),
  companyName: z.string().min(3).optional(),
  stateRegistration: z.string().optional(),
  municipalRegistration: z.string().optional(),
  fantasyName: z.string().optional(),
  contact: CreateContactValidationSchema.optional()
})

export const AllowedFiltersSchema = z.object({
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
})

export const AllowedOrderBySchema = z.object({
  field: z.enum(['companyName', 'createdAt', 'updatedAt', 'fantasyName']).optional(),
  direction: z.enum(['asc', 'desc']).optional(),
  take: z.number().positive().min(10).max(100).optional().nullable(),
})

export const CustomerCNPJArgsSchema = z.object({
  search: z.string().min(2).nullable().optional(),
  pageIndex: z.number().min(1).positive().optional().nullable(),
  filter: AllowedFiltersSchema.optional().nullable(),
  orderBy: AllowedOrderBySchema.optional().nullable(),
})
