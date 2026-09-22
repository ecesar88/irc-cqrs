import { Prisma } from '@PrismaClient'
import z from 'zod'
import { builder } from '../../builder'
import { Contact, ContactCreateInput, ContactUpdateInput } from '../contact/types'
import { PaginatedResponseWithMetadata } from 'src/utils/types/shared'
import { PaginationMetadataObject } from '../_sharedTypes/paginationMetadata'

/* --- Interface Definitions --- */

type TypeCustomerCPF = Prisma.CustomerCPFGetPayload<{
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

export const CustomerCPFRef = builder.objectRef<TypeCustomerCPF>('CustomerCPF')

export const CustomerCPF = CustomerCPFRef.implement({
  description: 'An Customer CPF',
  fields: (t) => ({
    id: t.exposeString('id'),
    cpf: t.exposeString('cpf'),
    name: t.exposeString('name'),
    contact: t.field({
      type: Contact,
      resolve: (f) => f.contact
    })
  })
})

/* --- Input Definitions --- */

// 🔹 Input para criação (id não é necessário)
export const CustomerCPFCreateInput = builder.inputType('CustomerCPFCreateInput', {
  fields: (t) => ({
    cpf: t.string(),
    name: t.string(),
    contact: t.field({
      type: ContactCreateInput,
      required: true
    })
  })
})

// 🔹 Input para atualização (id + objeto de dados)
export const CustomerCPFUpdateInput = builder.inputType('CustomerCPFUpdateInput', {
  fields: (t) => ({
    id: t.string().validate(z.uuid()),
    name: t.string(),
    contact: t.field({
      type: ContactUpdateInput,
      required: false
    })
  })
})

export const CustomerCPFFilterInput = builder.inputType('CustomerCPFFilterInput', {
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

export const CustomerOrderByInput = builder.inputType('CustomerOrderByInput', {
  fields: (t) => ({
    field: t.string().validate(z.enum(['name', 'createdAt', 'updatedAt']).optional()),
    direction: t.string().validate(z.enum(['asc', 'desc']).optional()),
    take: t.int().validate(z.number().min(1).max(100).optional())
  })
})

export const CustomerCPFArgsInput = builder.inputType('CustomerCPFArgsInput', {
  fields: (t) => ({
    search: t.string({
      description: 'Search term to filter customers by name or cpf',
      required: false
    }),
    filter: t.field({
      description: 'Filtering options for customers',
      type: CustomerCPFFilterInput,
      required: false
    }),
    pageIndex: t.int({
      description: 'Page number for pagination',
      required: false
    }),
    orderBy: t.field({
      description: 'Ordering options for customers',
      type: CustomerOrderByInput,
      required: false
    })
  })
})

// Response with metadata
export const CustomerCPFResponseRef =
  builder.objectRef<PaginatedResponseWithMetadata<TypeCustomerCPF>>('CustomerCPFResponse')

export const CustomerCPFResponse = builder.objectType(CustomerCPFResponseRef, {
  description: 'Customer response with metadata',
  fields: (t) => ({
    data: t.field({
      type: [CustomerCPF],
      resolve: (f) => f.data
    }),
    metadata: t.field({
      type: PaginationMetadataObject,
      resolve: (f) => f.metadata
    })
  })
})
