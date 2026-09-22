import type { Prisma } from '@PrismaClient'
import bcrypt from 'bcrypt'
import { unwrapResult } from 'src/utils/neverthrow'
import type { Id, Resolver } from 'src/utils/types/shared'
import { logInfo, OPERATION_TYPE } from '../../../../utils/logger'
import { RecordNotFoundError } from '../_errors/errors'
import { userBusinessService } from './business'
import type { UserArgsInput, UserCreateInput, UserUpdateInput } from './types'
import { prismaPaginate } from 'src/utils/prisma'
import { DEFAULT_PAGE_SIZE } from 'src/constants'

const namespace = 'User'

const PASSWORD_SALT_ROUNDS = 10

export const create: Resolver<{
  input: (typeof UserCreateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const { employeeId, password, ...userData } = args.input

  logInfo({ operation: OPERATION_TYPE.CREATE, namespace, args })

  const passwordHash = bcrypt.hashSync(password as string, PASSWORD_SALT_ROUNDS)

  unwrapResult(await userBusinessService.validate(args.input))

  return await ctx.prisma.user.create({
    data: {
      employee: {
        connect: {
          id: employeeId
        }
      },
      password: passwordHash,
      ...userData
    }
  })
}

export const getAll: Resolver<{
  input?: (typeof UserArgsInput)['$inferInput'] | null
}> = async (_parent, args, ctx) => {
  logInfo({ operation: OPERATION_TYPE.READ, namespace })

  const { search, pageIndex, filter, orderBy } = args.input || {}
  const where: Prisma.UserWhereInput = {}

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { username: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { employee: { cpf: { contains: search } } }
    ]
  }
  if (filter) {
    where.AND = [
      { createdAt: filter.createdAt ? { equals: filter.createdAt } : undefined },
      { role: filter.role ? { equals: filter.role } : undefined }
    ]
  }

  const [data, recordCount] = await Promise.all([
    ctx.prisma.user.findMany({
      where,
      orderBy: orderBy?.field ? { [orderBy.field]: orderBy.direction || 'asc' } : { name: 'asc' },
      ...prismaPaginate(pageIndex, orderBy?.take)
    }),

    ctx.prisma.user.count({ where })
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

  const record = await ctx.prisma.user.findFirst({
    where: {
      id
    }
  })

  if (!record) throw new RecordNotFoundError(namespace)

  return record
}

export const update: Resolver<{
  input: (typeof UserUpdateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const { id } = args.input

  logInfo({ operation: OPERATION_TYPE.UPDATE, namespace, args })

  const record = await ctx.prisma.user.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  return await ctx.prisma.user.update({
    where: {
      id
    },
    data: args.input.data as Prisma.UserUpdateInput
  })
}

export const remove: Resolver<Id> = async (_parent, args, ctx, _info) => {
  const { id } = args

  logInfo({ operation: OPERATION_TYPE.DELETE, namespace, args, id })

  const record = await ctx.prisma.user.findFirst({
    where: {
      id
    }
  })

  if (!record) throw new RecordNotFoundError(namespace)

  return ctx.prisma.user.delete({
    where: {
      id
    }
  })
}

export const isUsernameAvailable: Resolver<{
  username: string
}> = async (_parent, args, ctx, _info) => {
  const { username } = args

  const user = await ctx.prisma.user.findFirst({
    where: {
      username
    }
  })

  return !user
}
