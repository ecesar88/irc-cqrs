import type { Contact, Prisma } from '@PrismaClient'
import type { Id, Resolver } from 'src/utils/types/shared'
import { logInfo, OPERATION_TYPE } from '../../../../utils/logger'
import { RecordNotFoundError } from '../_errors/errors'
import { create as createContact } from '../contact/resolvers'
import { CustomerCPFArgsInput, CustomerCPFCreateInput, CustomerCPFUpdateInput } from './types'
import { prismaPaginate } from 'src/utils/prisma'
import { DEFAULT_PAGE_SIZE } from 'src/constants'
import { customerBusinessService } from './business'
import { unwrapResult } from 'src/utils/neverthrow'

const namespace = 'Customer'

const defaultIncludes: Prisma.CustomerCPFInclude = {
  contact: {
    include: {
      email: true,
      phone: true,
      address: true
    }
  }
}

export const create: Resolver<{
  data: (typeof CustomerCPFCreateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const { contact, ...customerData } = args.data

  logInfo({ operation: OPERATION_TYPE.CREATE, namespace, args })

  unwrapResult(await customerBusinessService.validate(args.data))

  const createdContact: Contact = await createContact(_parent, { data: contact }, ctx, _info)

  return await ctx.prisma.customerCPF.create({
    include: defaultIncludes,
    data: {
      ...customerData,
      contactId: createdContact.id
    }
  })
}

export const getAll: Resolver<{
  input?: (typeof CustomerCPFArgsInput)['$inferInput'] | null
}> = async (_parent, args, ctx, _info) => {
  logInfo({ operation: OPERATION_TYPE.READ, namespace })

  const { search, pageIndex, filter, orderBy } = args.input || {}

  const where: Prisma.CustomerCPFWhereInput = {}

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { cpf: { contains: search, mode: 'insensitive' } }
    ]
  }
  if (filter) {
    where.AND = [
      { createdAt: filter.createdAt ? { equals: filter.createdAt } : undefined },
      { updatedAt: filter.updatedAt ? { equals: filter.updatedAt } : undefined }
    ]
  }
  const [data, recordCount] = await Promise.all([
    ctx.prisma.customerCPF.findMany({
      where,
      orderBy: orderBy?.field ? { [orderBy.field]: orderBy.direction || 'asc' } : { name: 'asc' },
      ...prismaPaginate(pageIndex, orderBy?.take)
    }),

    ctx.prisma.customerCPF.count({ where })
  ])

  const TAKE = orderBy?.take ?? DEFAULT_PAGE_SIZE
  const pageCount = Math.ceil(recordCount / TAKE)

  const metadata = {
    recordCount,
    currentPage: pageIndex || 1,
    pageCount
  }

  return {
    data,
    metadata
  }
}

export const getOne: Resolver<Id> = async (_parent, args, ctx, _info) => {
  const { id } = args

  logInfo({ operation: OPERATION_TYPE.READ, namespace, id })

  const record = await ctx.prisma.customerCPF.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  return await ctx.prisma.customerCPF.findFirst({
    where: {
      id
    },
    include: defaultIncludes
  })
}

export const update: Resolver<{
  input: (typeof CustomerCPFUpdateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const { id, contact, name } = args.input

  logInfo({ operation: OPERATION_TYPE.UPDATE, namespace, args })

  const record = await ctx.prisma.customerCPF.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  if (contact) {
    await ctx.prisma.contact.update({
      where: {
        id: record.contactId
      },
      data: contact
    })
  }

  return await ctx.prisma.customerCPF.update({
    where: {
      id
    },
    data: {
      name: name ?? record.name
    }
  })
}

export const remove: Resolver<Id> = async (_parent, args, ctx, _info) => {
  const { id } = args

  logInfo({ operation: OPERATION_TYPE.DELETE, namespace, args, id })

  const record = await ctx.prisma.customerCPF.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  return await ctx.prisma.customerCPF.delete({
    where: {
      id
    }
  })
}
