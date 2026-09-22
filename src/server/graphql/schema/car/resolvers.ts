import type { Prisma } from '@PrismaClient'
import { unwrapResult } from '../../../../utils/neverthrow'
import type { Resolver } from '../../../../utils/types/shared'
import { logInfo, OPERATION_TYPE } from '../../../../utils/logger'
import { carBusinessService } from './business'
import type { CarCreateInput } from './types'
import { RecordNotFoundError } from '../_errors/errors'

const namespace = 'Car'

export const queryAll: Resolver = (_parent, _args, ctx, _info) => {
  logInfo({ operation: OPERATION_TYPE.READ, namespace })

  return new RecordNotFoundError('teste')

  return ctx.prisma.car.findMany({
    orderBy: {
      id: 'desc'
    }
  })
}

export const create: Resolver<{
  data: (typeof CarCreateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const { data } = args

  unwrapResult(await carBusinessService.validate(args.data))

  logInfo({ operation: OPERATION_TYPE.CREATE, namespace, args })

  return await ctx.prisma.car.create({
    data: data as Prisma.CarCreateInput
  })
}
