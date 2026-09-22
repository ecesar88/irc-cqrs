import type { Prisma } from '@PrismaClient'
import z from 'zod'
import { builder } from '../../builder'
import { Contact, ContactCreateInput } from '../contact/types'
import { PaginatedResponseWithMetadata } from 'src/utils/types/shared'
import { JobPosition, JobPositionCreateInput } from '../jobPosition/types'
import { PaginationMetadataObject } from '../_sharedTypes/paginationMetadata'

/* --- Interface Definitions --- */

type TypeEmployee = Prisma.EmployeeGetPayload<{
  include: {
    systemUser: true
    jobPosition: true
    contact: {
      include: {
        email: true
        phone: true
        address: true
      }
    }
  }
}>

// id         String   @id @default(uuid())
//   name       String
//   surname    String
//   cpf        String
//   systemUser User?    @relation(fields: [userId], references: [id], onDelete: Cascade)
//   contact    Contact  @relation(fields: [contactId], references: [id], onDelete: Cascade)
//   // workLocation StoreBranch @relation(fields: [storeBranchId], references: [id], onDelete: Cascade)
//   entryDate  DateTime
//   position   String

//   userId        String?      @unique
//   contactId     String
//   // storeBranchId String
//   //storeBranch   StoreBranch? @relation(fields: [storeBranchId], references: [id])
//   //storeBranchId String?
//   createdAt     DateTime     @default(now())
//   updatedAt     DateTime     @updatedAt
//   storeBranch   StoreBranch? @relation(fields: [storeBranchId], references: [id])
//   storeBranchId String?

/* --- Object Definitions --- */

export const EmployeeRef = builder.objectRef<TypeEmployee>('Employee')

export const Employee = EmployeeRef.implement({
  description: 'Employee entry',
  fields: (t) => ({
    id: t.exposeString('id'),
    name: t.exposeString('name'),
    surname: t.exposeString('surname'),
    cpf: t.exposeString('cpf'),
    contact: t.field({
      type: Contact,
      resolve: (f) => f.contact
    }),
    entryDate: t.field({
      type: 'DateTime',
      resolve: (f) => f.entryDate
    }),
    jobPosition: t.field({
      type: JobPosition,
      resolve: (f) => f.jobPosition
    })
  })
})

// Response Metadata

export const EmployeeResponseRef =
  builder.objectRef<PaginatedResponseWithMetadata<TypeEmployee>>('EmployeeResponse')

export const EmployeeResponse = builder.objectType(EmployeeResponseRef, {
  description: 'Employee response with metadata',
  fields: (t) => ({
    data: t.field({
      type: [Employee],
      resolve: (f) => f.data
    }),
    metadata: t.field({
      type: PaginationMetadataObject,
      resolve: (f) => f.metadata
    })
  })
})

/* --- Input Definitions --- */

export const EmployeeCreateInput = builder.inputType('EmployeeCreateInput', {
  fields: (t) => ({
    name: t.string(),
    surname: t.string(),
    cpf: t.string(),
    contact: t.field({
      type: ContactCreateInput
    }),
    jobPositionId: t.string(),
    storeBranchId: t.string(),
    entryDate: t.field({
      type: 'DateTime'
    })
  })
})

export const EmployeeUpdateInput = builder.inputType('EmployeeUpdateInput', {
  fields: (t) => ({
    id: t.string(),
    surname: t.string(),
    cpf: t.string(),
    contact: t.field({
      type: ContactCreateInput,
      required: false
    }),
    jobPosition: t.field({
      type: JobPositionCreateInput,
      required: false
    }),
    entryDate: t.field({
      type: 'DateTime',
      required: false
    })

  })
})

export const EmployeeFilterInput = builder.inputType('EmployeeFilterInput', {
  fields: (t) => ({
    createdAt: t.field({
      type: 'DateTime',
      required: false
    }),
    entryDate: t.field({
      type: 'DateTime',
      required: false
    }),
    updatedAt: t.field({
      type: 'DateTime',
      required: false
    }),
    jobPositionName: t.string({ required: false }),
    departmentName: t.string({ required: false })
  })
})

export const EmployeeOrderByInput = builder.inputType('EmployeeOrderByInput', {
  fields: (t) => ({
    field: t.string().validate(z.enum(['name', 'createdAt', 'updatedAt', 'entryDate']).optional()),
    direction: t.string().validate(z.enum(['asc', 'desc']).optional()),
    take: t.int().validate(z.number().min(1).max(100).optional())
  })
})

export const EmployeeArgsInput = builder.inputType('EmployeeArgsInput', {
  fields: (t) => ({
    search: t.string({
      required: false
    }),
    pageIndex: t.int({
      required: false,
      description: 'Page number for pagination'
    }),
    filter: t.field({
      type: EmployeeFilterInput,
      required: false,
      description: 'Filter employees by specific field'
    }),
    orderBy: t.field({
      type: EmployeeOrderByInput,
      required: false,
      description: 'Order by field and direction'
    })
  })
})
