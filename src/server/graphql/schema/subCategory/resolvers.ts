import type { Id, Resolver } from 'src/utils/types/shared'
import { logInfo, OPERATION_TYPE } from '../../../../utils/logger'
import { RecordNotFoundError } from '../_errors/errors'
import { SubCategoryCreateInput, subCategoryIsNameAvailableInput, SubCategoryUpdateInput } from './types'
import { prismaPaginate } from 'src/utils/prisma'
import { DEFAULT_PAGE_SIZE } from 'src/constants'
import z from 'zod'
import { SubCategoryArgsSchema } from './schemas'
import { unwrapResult } from 'src/utils/neverthrow'
import { subCategoriesBusinessService } from './business'

const namespace = 'SubCategory'

export const getAll: Resolver<{
  input?: z.infer<typeof SubCategoryArgsSchema> | null
}> = async (_parent, args, ctx) => {
  const { search, pageIndex, filter, orderBy } = args.input || {}
  const categoryId = filter?.categoryId

  logInfo({ operation: OPERATION_TYPE.READ, namespace, args })

  let where: any = {}

  if (search) {
    where.OR = [{ name: { contains: search, mode: 'insensitive' } }]
  }

  if (categoryId) {
    where.AND = [{ categoryId: categoryId }]
  }

  // Se não tiver filtros, envia undefined
  if (Object.keys(where).length === 0) {
    where = undefined
  }

  const [data, recordCount] = await Promise.all([
    ctx.prisma.subCategory.findMany({
      where,
      orderBy: orderBy?.field ? { [orderBy.field]: orderBy.direction || 'asc' } : { name: 'asc' },
      ...prismaPaginate(pageIndex, orderBy?.take)
    }),

    ctx.prisma.subCategory.count({ where })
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

export const getOne: Resolver<Id> = async (_parent, args, ctx) => {
  const { id } = args

  logInfo({
    operation: OPERATION_TYPE.READ,
    namespace,
    id
  })

  const record = await ctx.prisma.subCategory.findFirst({
    where: {
      id
    }
  })

  if (!record) throw new RecordNotFoundError(namespace)

  return record
}

export const getSubCategoriesByCategoryId: Resolver<{ categoryId: string }> = async (
  _parent,
  args,
  ctx
) => {
  const { categoryId } = args

  logInfo({ operation: OPERATION_TYPE.READ, namespace, id: categoryId })

  const record = await ctx.prisma.subCategory.findMany({
    where: {
      categoryId: categoryId
    },
    orderBy: {
      name: 'asc'
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }
  return record
}

export const create: Resolver<{
  input: (typeof SubCategoryCreateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  logInfo({ operation: OPERATION_TYPE.CREATE, namespace })
  const { categoryId } = args.input

  unwrapResult(await subCategoriesBusinessService.validate(args.input))

  const record = await ctx.prisma.subCategory.findFirst({
    where: {
      categoryId: categoryId
    }
  })

 if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  const listSubCategories = await Promise.all(
    args.input.name.map(async (subCategoryName) => {
      const exists = await ctx.prisma.subCategory.findFirst({
        where: { name: subCategoryName }
      })

      if (!exists) {
        return subCategoryName
      }

      return null
    })
  )

  const filteredSubCategories = listSubCategories.filter((name): name is string => Boolean(name))

  if (filteredSubCategories.length > 0) {
    await ctx.prisma.subCategory.createMany({
      data: filteredSubCategories.map((name) => ({
        name,
        categoryId: record.id
      })),
      skipDuplicates: true
    })
  }
}

export const update: Resolver<{
  input: (typeof SubCategoryUpdateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const { id } = args.input

  logInfo({ operation: OPERATION_TYPE.UPDATE, namespace, args })

  const record = await ctx.prisma.subCategory.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  return ctx.prisma.subCategory.update({
    where: {
      id
    },
    data: {
      name: args.input.name ?? record.name,
      categoryId: args.input.categoryId ?? record.categoryId
    }
  })
}

export const remove: Resolver<Id> = async (_parent, args, ctx, _info) => {
  const { id } = args

  logInfo({ operation: OPERATION_TYPE.DELETE, namespace, args, id })

  const record = await ctx.prisma.subCategory.findFirst({
    where: {
      id
    }
  })

  if (!record) throw new RecordNotFoundError(namespace)

  return ctx.prisma.subCategory.delete({
    where: {
      id
    }
  })
}

export const isSubCategoryNameAvailable: Resolver<{
  input: (typeof subCategoryIsNameAvailableInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const { name, categoryId } = args.input

  logInfo({ operation: OPERATION_TYPE.READ, namespace, id: name })

  const record = await ctx.prisma.subCategory.findFirst({
    where: {
      name: { equals: name, mode: 'insensitive' },
      categoryId
    }
  })

  return !record
}
