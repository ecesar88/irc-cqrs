import { Prisma } from '@PrismaClient'
import z from 'zod'
import { builder } from '../../builder'
import { Contact, ContactCreateInput } from '../contact/types'
import { PaginatedResponseWithMetadata } from 'src/utils/types/shared'
import { PaginationMetadataObject } from '../_sharedTypes/paginationMetadata'

/* --- Interface Definitions --- */

type TypeCustomerCNPJ = Prisma.CustomerCNPJGetPayload<{
  include: {
    contact: {
      include: {
        email: true
        phone: true
        address: true
      }
    }
  }
}>

/* --- Object Definitions --- */

// model CustomerCNPJ {
//   id                    String @id @default(uuid())
//   cnpj                  String @unique
//   companyName           String
//   fantasyName           String
//   stateRegistration     String
//   municipalRegistration String

//   contact   Contact @relation(fields: [contactId], references: [id], onDelete: Cascade)
//   contactId String

//   createdAt DateTime @default(now())
//   updatedAt DateTime @updatedAt
// }

export const CustomerCNPJRef = builder.objectRef<TypeCustomerCNPJ>('CustomerCNPJ')

export const CustomerCNPJ = CustomerCNPJRef.implement({
  description: 'An Customer CNPJ',
  fields: (t) => ({
    id: t.exposeString('id'),
    cnpj: t.exposeString('cnpj'),
    companyName: t.exposeString('companyName'),
    stateRegistration: t.exposeString('stateRegistration'),
    municipalRegistration: t.exposeString('municipalRegistration'),
    fantasyName: t.exposeString('fantasyName'),
    contact: t.field({
      type: Contact,
      resolve: (f) => f.contact
    })
  })
})

/* --- Input Definitions --- */

// 🔹 Input para criação (id não é necessário)
export const CustomerCNPJCreateInput = builder.inputType('CustomerCNPJCreateInput', {
  fields: (t) => ({
    cnpj: t.string(),
    companyName: t.string(),
    fantasyName: t.string(),
    stateRegistration: t.string(),
    municipalRegistration: t.string(),
    contact: t.field({
      type: ContactCreateInput,
      required: true
    })
  })
})

// 🔹 Input para atualização (id + objeto de dados)
export const CustomerCNPJUpdateInput = builder.inputType('CustomerCNPJUpdateInput', {
  fields: (t) => ({
    id: t.string().validate(z.uuid()),
    data: t.field({
      type: CustomerCNPJCreateInput
    })
  })
})

export const CustomerCNPJFilterInput = builder.inputType('CustomerCNPJFilterInput', {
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

export const CustomerCNPJOrderByInput = builder.inputType('CustomerCNPJOrderByInput', {
  fields: (t) => ({
    field: t
      .string()
      .validate(z.enum(['companyName', 'createdAt', 'updatedAt', 'fantasyName']).optional()),
    direction: t.string().validate(z.enum(['asc', 'desc']).optional()),
    take: t.int().validate(z.number().min(1).max(100).optional())
  })
})

export const CustomerCNPJArgsInput = builder.inputType('CustomerCNPJArgsInput', {
  fields: (t) => ({
    search: t.string({ required: false }),
    pageIndex: t.int({ required: false }),
    filter: t.field({
      type: CustomerCNPJFilterInput,
      required: false
    }),
    orderBy: t.field({
      type: CustomerCNPJOrderByInput,
      required: false
    })
  })
})

// Response with metadata
export const CustomerCNPJResponseRef =
  builder.objectRef<PaginatedResponseWithMetadata<TypeCustomerCNPJ>>('CustomerCNPJResponse')

export const CustomerCNPJResponse = builder.objectType(CustomerCNPJResponseRef, {
  description: 'Customer response with metadata',
  fields: (t) => ({
    data: t.field({
      type: [CustomerCNPJ],
      resolve: (f) => f.data
    }),
    metadata: t.field({
      type: PaginationMetadataObject,
      resolve: (f) => f.metadata
    })
  })
})
