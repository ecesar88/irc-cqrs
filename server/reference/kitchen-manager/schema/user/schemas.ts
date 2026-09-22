import { PHONE_REGEX } from '../../../../constants/regex'
import z from 'zod'
import { Role } from '@PrismaClient'

/* --- Validation Schemas --- */

export const CreateUserValidationSchema = z.object({
  employeeId: z.uuid(),
  name: z.string().min(3),
  username: z.string().min(3),
  email: z.email(),
  role: z.enum(Role),
  phone: z.string().regex(PHONE_REGEX, 'Invalid phone number'),
  password: z.string().min(8).max(32),
})

export const UpdateUserValidationSchema = z.object({
  id: z.uuid(),
  data: CreateUserValidationSchema.partial(),
})

export const UserAllowedFiltersSchema = z.object({
  role: z.enum(Role).optional().nullable(),
  createdAt: z.date().optional().nullable(),
  updatedAt: z.date().optional().nullable(),
})

export const UserAllowedOrderBySchema = z.object({
  field: z.enum(['name', 'createdAt', 'updatedAt']).optional().nullable(),
  direction: z.enum(['asc', 'desc']).optional().nullable(),
  take: z.number().positive().min(10).max(100).optional().nullable(),
})

export const UserArgsSchema = z.object({
  search: z.string().min(2).nullable().optional(),
  pageIndex: z.number().min(1).positive().optional().nullable(),
  filter: UserAllowedFiltersSchema.optional().nullable(),
  orderBy: UserAllowedOrderBySchema.optional().nullable(),
})
