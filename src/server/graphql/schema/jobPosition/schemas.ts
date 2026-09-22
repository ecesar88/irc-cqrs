import { PHONE_REGEX } from '../../../../constants/regex'
import z from 'zod'
import { Role } from '@PrismaClient'

/* --- Validation Schemas --- */

export const JobPositionNameIsAvaliableSchema = z.object({
  name: z.string().min(3),
  department: z.string().min(3),
})

export const CreateJobPositionValidationSchema = z.object({
  name: z.string().min(3),
  description: z.string().min(3).optional(),
  seniority: z.string().min(3).optional(),
  baseWage: z.number().positive(),
  bonus: z.number().positive().optional(),
  department: z.string().min(3),
})

export const UpdateJobPositionValidationSchema = z.object({
  id: z.uuid(),
  data: CreateJobPositionValidationSchema.partial(),
})

export const JobPositionAllowedFiltersSchema = z.object({
  seniority: z.string().optional().nullable(),
  department: z.string().optional().nullable(),
  createdAt: z.date().optional().nullable(),
  updatedAt: z.date().optional().nullable(),
})

export const JobPositionAllowedOrderBySchema = z.object({
  field: z.enum(['name','seniority', 'department', 'createdAt', 'updatedAt']).optional().nullable(),
  direction: z.enum(['asc', 'desc']).optional().nullable(),
  take: z.number().positive().min(10).max(100).optional().nullable(),
})

export const JobPositionArgsSchema = z.object({
  search: z.string().min(2).nullable().optional(),
  pageIndex: z.number().min(1).positive().optional().nullable(),
  filter: JobPositionAllowedFiltersSchema.optional().nullable(),
  orderBy: JobPositionAllowedOrderBySchema.optional().nullable(),
})
