import type { Contact, Prisma } from '@PrismaClient'
import type { Id, Resolver } from 'src/utils/types/shared'
import { logInfo, OPERATION_TYPE } from '../../../../utils/logger'
import { RecordNotFoundError } from '../_errors/errors'
import { create as createContact, update as updateContact } from '../contact/resolvers'
import type { StoreBranchArgsInput, StoreBranchCreateInput, StoreBranchUpdateInput } from './types'
import { unwrapResult } from 'src/utils/functions'
import { prismaPaginate } from 'src/utils/prisma'
import { DEFAULT_PAGE_SIZE } from 'src/constants'

const namespace = 'StoreBranch'

const defaultIncludes: Prisma.StoreBranchInclude = {
  contact: {
    include: {
      email: true,
      phone: true,
      address: true
    }
  },
  employees: {
    include: {
      systemUser: true,
      contact: {
        include: {
          email: true,
          phone: true,
          address: true
        }
      }
    }
  }
}

export const create: Resolver<{
  input: (typeof StoreBranchCreateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const {
    input: { contact, ...storeBranchData }
  } = args

  logInfo({ operation: OPERATION_TYPE.CREATE, namespace, args })

  const createdContact: Contact = await createContact(_parent, { data: contact }, ctx, _info)

  return await ctx.prisma.storeBranch.create({
    include: defaultIncludes,
    data: {
      ...storeBranchData,
      contact: {
        connect: {
          id: createdContact.id
        }
      }
    }
  })
}

export const queryOne: Resolver<Id> = async (_parent, args, ctx, _info) => {
  const { id } = args

  logInfo({ operation: OPERATION_TYPE.READ, namespace, id })

  const record = await ctx.prisma.storeBranch.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  const countEmployeesForStore = await ctx.prisma.employee.count({
    where: {
      storeBranchId: id
    }
  })

  const storeBrach = await ctx.prisma.storeBranch.findFirst({
    where: {
      id
    },
    orderBy: {
      companyName: 'asc'
    },
    include: {
      contact: {
        include: {
          phone: true,
          email: true,
          address: true
        }
      },
      employees: {
        include: {
          systemUser: true
        }
      }
    }
  })

  return { storeBrach, countEmployeesForStore }
}

export const getAll: Resolver<{
  input?: (typeof StoreBranchArgsInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  logInfo({ operation: OPERATION_TYPE.READ, namespace })

  const { search, pageIndex, filter, orderBy } = args.input || {}

  const where: Prisma.StoreBranchWhereInput = {}

  if (search) {
    where.OR = [
      { companyName: { contains: search, mode: 'insensitive' } },
      { fantasyName: { contains: search, mode: 'insensitive' } },
      { cnpj: { contains: search, mode: 'insensitive' } }
    ]
  }

  if (filter) {
    where.AND = [
      { createdAt: filter.createdAt ? { equals: filter.createdAt } : undefined },
      { updatedAt: filter.updatedAt ? { equals: filter.updatedAt } : undefined }
    ]
  }

  const [data, recordCount] = await Promise.all([
    ctx.prisma.storeBranch.findMany({
      where,
      orderBy: orderBy?.field ? { [orderBy.field]: orderBy.direction || 'asc' } : { companyName: 'asc' },
      ...prismaPaginate(pageIndex, orderBy?.take)
    }),

    ctx.prisma.storeBranch.count({ where })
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

export const update: Resolver<{
  input: (typeof StoreBranchUpdateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const { id } = args.input
  const { contact } = args.input || {}

  logInfo({ operation: OPERATION_TYPE.UPDATE, namespace, args })

  const record = await ctx.prisma.storeBranch.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  let updatedContact = null

  if (contact) {
    updatedContact = await updateContact(_parent, { input: contact }, ctx, _info)
  }

  return await ctx.prisma.storeBranch.update({
    where: {
      id
    },
    data: {
      companyName: args.input.companyName ?? record.companyName,
      fantasyName: args.input.fantasyName ?? record.fantasyName,
      isMatrix: args.input.isMatrix ?? record.isMatrix,
      contact: updatedContact ? { connect: { id: updatedContact.id } } : undefined
    }
  })
}

export const remove: Resolver<Id> = async (_parent, args, ctx, _info) => {
  const { id } = args

  logInfo({ operation: OPERATION_TYPE.DELETE, namespace, args, id })

  const record = await ctx.prisma.storeBranch.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  return await ctx.prisma.storeBranch.delete({
    where: {
      id
    }
  })
}
