import { logInfo, OPERATION_TYPE } from 'src/utils/logger'
import type { Id, Resolver } from 'src/utils/types/shared'
import { RecordNotFoundError } from '../_errors/errors'
import { StoreBranchAddInput, StoreCreateInput, StoreUpdateInput } from './types'
import { Prisma } from '@PrismaClient'


const namespace = 'Store'

export const create: Resolver<{
  input: (typeof StoreCreateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  logInfo({ operation: OPERATION_TYPE.CREATE, namespace, args })

  return await ctx.prisma.store.create({
    data: {
      ...(args.input as Prisma.StoreCreateInput)
    }
  })
}

export const queryOne: Resolver<Id> = async (_parent, args, ctx, _info) => {
  const { id } = args

  logInfo({ operation: OPERATION_TYPE.READ, namespace, id })

  const record = await ctx.prisma.store.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  const countStoreBranchesForStore = await ctx.prisma.storeBranch.count({
    where: {
      storeId: id
    }
  })

  const store = await ctx.prisma.store.findFirst({
    where: {
      id
    },
    include: {
      branches: {
        include: {
          contact: {
            include: {
              phone: true,
              email: true,
              address: true
            }
          }
        }
      }
    }
  })

  return { store, countStoreBranchesForStore }
}

export const update: Resolver<{
  input: (typeof StoreUpdateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const { id, name } = args.input

  logInfo({ operation: OPERATION_TYPE.UPDATE, namespace, args })

  const record = await ctx.prisma.store.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  return await ctx.prisma.store.update({
    where: { id },
    data: { name }
  })
}

export const addStoreBranch: Resolver<{
  input: (typeof StoreBranchAddInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const { storeId, storeBranchId } = args.input

  logInfo({ operation: OPERATION_TYPE.UPDATE, namespace, args })

  const StoreRecord = await ctx.prisma.store.findFirst({
    where: {
      id: storeId
    }
  })

  if (!StoreRecord) {
    throw new RecordNotFoundError(namespace)
  }

  const StoreBranchRecord = await ctx.prisma.storeBranch.findFirst({
    where: {
      id: storeBranchId
    }
  })

  if (!StoreBranchRecord) {
    throw new RecordNotFoundError(namespace)
  }

  return await ctx.prisma.store.update({
    where: {
      id: storeId
    },
    data: {
      branches: {
        connect: { id: storeBranchId }
      }
    }
  })
}
