import type { Prisma } from '@PrismaClient'
import { PaginatedResponseWithMetadata } from 'src/utils/types/shared'
import z from 'zod'
import { builder } from '../../builder'
import { PaginationMetadataObject } from '../_sharedTypes/paginationMetadata'
import { Contact, ContactCreateInput, ContactUpdateInput } from '../contact/types'
import { EmployeeUpdateInput } from '../employee/types'

/* --- Interface Definitions --- */

type TypeStoreBranch = Prisma.StoreBranchGetPayload<{
  include: {
    contact: {
      include: {
        email: true
        phone: true
        address: true
      }
    }
    employees: {
      include: {
        systemUser: true
        contact: {
          include: {
            email: true
            phone: true
            address: true
          }
        }
      }
    }
  }
}>

// model StoreBranch {
//   id          String     @id @default(uuid())
//   companyName String
//   fantasyName String
//   cpnj        String     @unique
//   isMatrix    Boolean    @default(false)
//   employees   Employee[]
//   // stock       Stock?
//   contact     Contact    @relation(fields: [contactId], references: [id])
//   // store       Store?     @relation(fields: [storeId], references: [id])

//   contactId String
//   storeId   String?
// }

/* --- Object Definitions --- */

export const StoreBranchRef = builder.objectRef<TypeStoreBranch>('StoreBranch')

export const StoreBranch = StoreBranchRef.implement({
  description: 'StoreBranch entry',
  fields: (t) => ({
    id: t.exposeString('id'),
    companyName: t.exposeString('companyName'),
    fantasyName: t.exposeString('fantasyName'),
    cnpj: t.exposeString('cnpj'),
    isMatrix: t.exposeBoolean('isMatrix'),
    contact: t.field({
      type: Contact,
      resolve: (f) => f.contact
    })
    // employees: t.field({
    //   type: [Employee],
    //   resolve: (f) => f.employees
    // })
  })
})

// Response Metadata

export const StoreBranchResponseRef =
  builder.objectRef<PaginatedResponseWithMetadata<TypeStoreBranch>>('StoreBranchResponse')

export const StoreBranchResponse = builder.objectType(StoreBranchResponseRef, {
  description: 'StoreBranch response with metadata',
  fields: (t) => ({
    data: t.field({
      type: [StoreBranch],
      resolve: (f) => f.data
    }),
    metadata: t.field({
      type: PaginationMetadataObject,
      resolve: (f) => f.metadata
    })
  })
})

/* --- Input Definitions --- */

export const StoreBranchCreateInput = builder.inputType('StoreBranchCreateInput', {
  fields: (t) => ({
    companyName: t.string(),
    fantasyName: t.string(),
    cnpj: t.string(),
    isMatrix: t.boolean(),
    contact: t.field({
      type: ContactCreateInput
    })
    // employees: t.field({
    //   type: [EmployeeCreateInput],
    //   required: false
    // })
  })
})

export const StoreBranchUpdateInput = builder.inputType('StoreBranchUpdateInput', {
  fields: (t) => ({
    id: t.string(),
    companyName: t.string(),
    fantasyName: t.string(),
    cnpj: t.string(),
    isMatrix: t.boolean(),
    contact: t.field({
      type: ContactUpdateInput,
      required: false
    }),
    employees: t.field({
      type: EmployeeUpdateInput,
      required: false
    })
  })
})

export const StoreBranchFilterInput = builder.inputType('StoreBranchFilterInput', {
  fields: (t) => ({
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

export const StoreBranchOrderByInput = builder.inputType('StoreBranchOrderByInput', {
  fields: (t) => ({
    field: t
      .string()
      .validate(z.enum(['fantasyName', 'createdAt', 'updatedAt', 'companyName']).optional()),
    direction: t.string().validate(z.enum(['asc', 'desc']).optional()),
    take: t.int().validate(z.number().min(1).max(100).optional())
  })
})

export const StoreBranchArgsInput = builder.inputType('StoreBranchArgsInput', {
  fields: (t) => ({
    search: t.string({
      description: 'Search term to filter store branches by company or fantasy name',
      required: false
    }),
    pageIndex: t.int({
      required: false,
      description: 'Page number for pagination'
    }),
    filter: t.field({
      type: StoreBranchFilterInput,
      required: false,
      description: 'Filter store branches by specific field'
    }),
    orderBy: t.field({
      type: StoreBranchOrderByInput,
      required: false,
      description: 'Order by field and direction'
    })
  })
})
