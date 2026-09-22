import type { Contact, Prisma } from '@PrismaClient'
import { DEFAULT_PAGE_SIZE } from 'src/constants'
import { unwrapResult } from 'src/utils/neverthrow'
import { prismaPaginate } from 'src/utils/prisma'
import type { Id, Resolver } from 'src/utils/types/shared'
import { logInfo, OPERATION_TYPE } from '../../../../utils/logger'
import { RecordNotFoundError } from '../_errors/errors'
import { create as createContact } from '../contact/resolvers'
import { customerBusinessService } from './business'
import { CustomerCNPJArgsInput, CustomerCNPJCreateInput, CustomerCNPJUpdateInput } from './types'

const namespace = 'Customer'

const defaultIncludes: Prisma.CustomerCNPJInclude = {
  contact: {
    include: {
      email: true,
      phone: true,
      address: true
    }
  }
}

export const create: Resolver<{
  data: (typeof CustomerCNPJCreateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const { contact, ...customerData } = args.data

  logInfo({ operation: OPERATION_TYPE.CREATE, namespace, args })

  unwrapResult(await customerBusinessService.validate(args.data))

  const createdContact: Contact = await createContact(_parent, { data: contact }, ctx, _info)

  return await ctx.prisma.customerCNPJ.create({
    include: defaultIncludes,
    data: {
      ...customerData,
      contactId: createdContact.id
    }
  })
}

export const getAll: Resolver<{
  input?: (typeof CustomerCNPJArgsInput)['$inferInput'] | null
}> = async (_parent, args, ctx, _info) => {
  logInfo({ operation: OPERATION_TYPE.READ, namespace })
  const { search, pageIndex, filter, orderBy } = args.input || {}

  const where: Prisma.CustomerCNPJWhereInput = {}

  if (search) {
    where.OR = [
      { companyName: { contains: search, mode: 'insensitive' } },
      { cnpj: { contains: search, mode: 'insensitive' } },
      { fantasyName: { contains: search, mode: 'insensitive' } }
    ]
  }

  if (filter) {
    where.AND = [
      { createdAt: filter.createdAt ? { equals: filter.createdAt } : undefined },
      { updatedAt: filter.updatedAt ? { equals: filter.updatedAt } : undefined }
    ]
  }
  const [data, recordCount] = await Promise.all([
    ctx.prisma.customerCNPJ.findMany({
      where,
      orderBy: orderBy?.field
        ? { [orderBy.field]: orderBy.direction ?? 'asc' }
        : { companyName: 'asc' },
      ...prismaPaginate(pageIndex, orderBy?.take)
    }),

    ctx.prisma.customerCNPJ.count({ where })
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

  const record = await ctx.prisma.customerCNPJ.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  return await ctx.prisma.customerCNPJ.findFirst({
    where: {
      id
    },
    include: defaultIncludes
  })
}

export const update: Resolver<{
  input: (typeof CustomerCNPJUpdateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const { id } = args.input

  logInfo({ operation: OPERATION_TYPE.UPDATE, namespace, args })

  const record = await ctx.prisma.customerCNPJ.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  return await ctx.prisma.customerCNPJ.update({
    where: {
      id
    },
    data: args.input.data as Prisma.CustomerCNPJUpdateInput
  })
}

export const remove: Resolver<Id> = async (_parent, args, ctx, _info) => {
  const { id } = args

  logInfo({ operation: OPERATION_TYPE.DELETE, namespace, args, id })

  const record = await ctx.prisma.customerCNPJ.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  return await ctx.prisma.customerCNPJ.delete({
    where: {
      id
    }
  })
}
