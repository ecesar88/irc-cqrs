import type { Prisma } from '@PrismaClient'
import { PaginatedResponseWithMetadata } from 'src/utils/types/shared'
import z from 'zod'
import { builder } from '../../builder'
import { PaginationMetadataObject } from '../_sharedTypes/paginationMetadata'

// Object Definitions => JobPosition

type TypeJobPosition = Prisma.JobPositionGetPayload<{}>

export const JobPositionRef = builder.objectRef<TypeJobPosition>('JobPosition')

export const JobPosition = JobPositionRef.implement({
  description: 'Job Position entry',
  fields: (t) => ({
    id: t.exposeString('id'),
    name: t.exposeString('name'),
    description: t.exposeString('description', { nullable: true }),
    seniority: t.exposeString('seniority', { nullable: true }),
    baseWage: t.exposeFloat('baseWage'),
    bonus: t.exposeFloat('bonus', { nullable: true }),
    department: t.exposeString('department')
  })
})

// Paginated Response Type JobPosition definition

export const JobPositionResponseRef =
  builder.objectRef<PaginatedResponseWithMetadata<TypeJobPosition>>('JobPositionResponse')

export const JobPositionResponse = builder.objectType(JobPositionResponseRef, {
  description: 'JobPosition response with metadata',
  fields: (t) => ({
    data: t.field({
      type: [JobPosition],
      resolve: (f) => f.data
    }),
    metadata: t.field({
      type: PaginationMetadataObject,
      resolve: (f) => f.metadata
    })
  })
})

// Input Types definition

export const JobPositionNameIsAvaliableInput = builder.inputType(
  'JobPositionNameIsAvaliableInput',
  {
    description: 'Job Position name is avaliable input',
    fields: (t) => ({
      name: t.string(),
      department: t.string()
    })
  }
)

export const JobPositionCreateInput = builder.inputType('JobPositionCreateInput', {
  description: 'Job Position create input',
  fields: (t) => ({
    name: t.string(),
    description: t.string({ required: false }),
    seniority: t.string({ required: false }),
    baseWage: t.float(),
    bonus: t.float({ required: false }),
    department: t.string()
  })
})

export const JobPositionUpdateInput = builder.inputType('JobPositionUpdateInput', {
  description: 'Job Position update input',
  fields: (t) => ({
    id: t.string(),
    data: t.field({
      type: JobPositionCreateInput
    })
  })
})

export const JobPositionFilterInput = builder.inputType('JobPositionFilterInput', {
  description: 'Job Position filter input',
  fields: (t) => ({
    department: t.string({
      required: false
    }),
    seniority: t.string({
      required: false
    }),
    createdAt: t.field({
      type: 'DateTime',
      required: false
    }),
    updatedAt: t.field({
      type: 'DateTime',
      required: false
    })
  })
})

export const JobPositionOrderByFilterInput = builder.inputType('JobPositionOrderByFilterInput', {
  description: 'Job Position order by filter input',
  fields: (t) => ({
    field: t
      .string()
      .validate(z.enum(['name', 'createdAt', 'updatedAt', 'seniority', 'department']).optional()),
    direction: t.string().validate(z.enum(['asc', 'desc']).optional()),
    take: t.int().validate(z.number().min(1).max(100).optional())
  })
})

export const JobPositionArgsInput = builder.inputType('JobPositionArgsInput', {
  fields: (t) => ({
    search: t.string({
      description: 'Search term to filter job position by name company',
      required: false
    }),
    pageIndex: t.int({
      required: false,
      description: 'Page number for pagination'
    }),
    filter: t.field({
      type: JobPositionFilterInput,
      required: false,
      description: 'Filter job position by specific field'
    }),
    orderBy: t.field({
      type: JobPositionOrderByFilterInput,
      required: false,
      description: 'Order by field and direction'
    })
  })
})
