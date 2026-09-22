import type { Prisma } from '@PrismaClient'
import type { Id, Resolver } from 'src/utils/types/shared'
import { logInfo, OPERATION_TYPE } from '../../../../utils/logger'
import { RecordNotFoundError } from '../_errors/errors'
import { prismaPaginate } from 'src/utils/prisma'
import { DEFAULT_PAGE_SIZE } from 'src/constants'
import {
  JobPositionArgsInput,
  JobPositionCreateInput,
  JobPositionNameIsAvaliableInput,
  JobPositionUpdateInput
} from './types'

const namespace = 'JobPosition'

export const create: Resolver<{
  input: (typeof JobPositionCreateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  logInfo({ operation: OPERATION_TYPE.CREATE, namespace, args })

  const isNameAvaliable = await ctx.prisma.jobPosition.findFirst({
    where: {
      name: { equals: args.input.name, mode: 'insensitive' },
      department: { equals: args.input.department, mode: 'insensitive' }
    }
  })

  if (isNameAvaliable) {
    throw new RecordNotFoundError(`${args.input.name} name already in use`)
  }

  return await ctx.prisma.jobPosition.create({
    data: {
      ...(args.input as Prisma.JobPositionCreateInput)
    }
  })
}

export const getAll: Resolver<{
  input?: (typeof JobPositionArgsInput)['$inferInput'] | null
}> = async (_parent, args, ctx) => {
  logInfo({ operation: OPERATION_TYPE.READ, namespace })

  const { search, pageIndex, filter, orderBy } = args.input || {}
  const where: Prisma.JobPositionWhereInput = {}

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { department: { contains: search, mode: 'insensitive' } },
      { seniority: { contains: search, mode: 'insensitive' } }
    ]
  }
  if (filter) {
    where.AND = [
      { createdAt: filter.createdAt ? { equals: filter.createdAt } : undefined },
      { updatedAt: filter.updatedAt ? { equals: filter.updatedAt } : undefined },
      { seniority: filter.seniority ? { equals: filter.seniority } : undefined },
      { department: filter.department ? { equals: filter.department } : undefined }
    ]
  }

  const [data, recordCount] = await Promise.all([
    ctx.prisma.jobPosition.findMany({
      where,
      orderBy: orderBy?.field ? { [orderBy.field]: orderBy.direction || 'asc' } : { name: 'asc' },
      ...prismaPaginate(pageIndex, orderBy?.take)
    }),

    ctx.prisma.jobPosition.count({ where })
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

  logInfo({
    operation: OPERATION_TYPE.READ,
    namespace,
    id
  })

  const record = await ctx.prisma.jobPosition.findFirst({
    where: {
      id
    }
  })

  if (!record) throw new RecordNotFoundError(namespace)

  return record
}

export const update: Resolver<{
  input: (typeof JobPositionUpdateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const { id } = args.input

  logInfo({ operation: OPERATION_TYPE.UPDATE, namespace, args })

  const record = await ctx.prisma.jobPosition.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  return await ctx.prisma.jobPosition.update({
    where: {
      id
    },
    data: args.input.data as Prisma.JobPositionUpdateInput
  })
}

export const remove: Resolver<Id> = async (_parent, args, ctx, _info) => {
  const { id } = args

  logInfo({ operation: OPERATION_TYPE.DELETE, namespace, args, id })

  const record = await ctx.prisma.jobPosition.findFirst({
    where: {
      id
    }
  })

  if (!record) throw new RecordNotFoundError(namespace)

  return ctx.prisma.jobPosition.delete({
    where: {
      id
    }
  })
}

export const isJobPositionNameAvailable: Resolver<{
  input: (typeof JobPositionNameIsAvaliableInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const { name, department } = args.input

  logInfo({ operation: OPERATION_TYPE.READ, namespace, id: name })

  const record = await ctx.prisma.jobPosition.findFirst({
    where: {
      name: { equals: name, mode: 'insensitive' },
      department: { equals: department, mode: 'insensitive' }
    }
  })

  return !record
}
