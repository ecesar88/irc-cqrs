import { DEFAULT_PAGE_SIZE } from 'src/constants'
import { prismaPaginate } from 'src/utils/prisma'
import type { Id, Resolver } from 'src/utils/types/shared'
import type { Prisma } from '@PrismaClient'
import { logInfo, OPERATION_TYPE } from '../../../../utils/logger'
import { RecordNotFoundError } from '../_errors/errors'
import { CategoryArgsInput, CategoryCreateInput, CategoryUpdateInput } from './types'
import { Category } from '@PrismaClient'

const namespace = 'Category'

const DEFAULT_INCLUDES: Prisma.CategoryInclude = {
  subCategories: true
}

export const getAll: Resolver<{
  input?: (typeof CategoryArgsInput)['$inferInput'] | null
}> = async (_parent, args, ctx, _info) => {
  logInfo({ operation: OPERATION_TYPE.READ, namespace })
  const { search, pageIndex, filter, orderBy } = args.input || {}
  let where: any = {}

  if (search) {
    where.OR = [{ name: { contains: search, mode: 'insensitive' } }]
  }

  if (filter?.categoryId) {
    where.AND = [{ categoryId: filter.categoryId }]
  }

  // Se não tiver filtros, envia undefined
  if (Object.keys(where).length === 0) {
    where = undefined
  }

  const [data, recordCount] = await Promise.all([
    ctx.prisma.category.findMany({
      where,
      orderBy: orderBy?.field ? { [orderBy.field]: orderBy.direction ?? 'asc' } : { name: 'asc' },
      ...prismaPaginate(pageIndex, orderBy?.take)
    }),

    ctx.prisma.category.count({ where })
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

  const record = await ctx.prisma.category.findFirst({
    where: {
      id
    }
  })

  if (!record) throw new RecordNotFoundError(namespace)

  return record
}

export const remove: Resolver<Id> = async (_parent, args, ctx, _info) => {
  const { id } = args

  logInfo({
    operation: OPERATION_TYPE.DELETE,
    namespace,
    id
  })

  const record = await ctx.prisma.category.findFirst({
    where: {
      id
    }
  })

  if (!record) throw new RecordNotFoundError(namespace)

  await ctx.prisma.category.delete({
    where: {
      id
    }
  })
}

export const create: Resolver<{
  input: (typeof CategoryCreateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  logInfo({ operation: OPERATION_TYPE.CREATE, namespace })

  const category = await ctx.prisma.category.create({
    data: {
      name: args.input.name
    }
  })

  // Only create subcategories if they are provided
  const shouldCreateSubcategories = args.input.subCategories && args.input.subCategories.length > 0

  if (shouldCreateSubcategories) {
    const subCategoriesToCreate = args.input.subCategories

    const subCategoriesList = (
      await Promise.all(
        subCategoriesToCreate!.map(async (subCategoryName) => {
          const subCategoryExists = await ctx.prisma.subCategory.findFirst({
            where: { name: subCategoryName }
          })

          return subCategoryExists ? null : subCategoryName
        })
      )
    ).filter(Boolean) as string[]

    if (subCategoriesList.length > 0) {
      await ctx.prisma.subCategory.createMany({
        data: subCategoriesList.map((name) => ({
          name,
          categoryId: category.id
        })),
        skipDuplicates: true
      })
    }
  }

  const createdCategory = await ctx.prisma.category.findFirst({
    where: { id: category.id },
    include: DEFAULT_INCLUDES
  })

  return createdCategory
}

export const update: Resolver<{
  input: (typeof CategoryUpdateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const { id, data } = args.input

  logInfo({ operation: OPERATION_TYPE.UPDATE, namespace, args })

  const record = await ctx.prisma.category.findFirst({
    where: { id }
  })

  if (!record) throw new RecordNotFoundError(namespace)

  let updatedCategory: Category

  await ctx.prisma.$transaction(async (tx) => {
    await tx.subCategory.deleteMany({
      where: { categoryId: id }
    })
    const categoryUpdateInput: Prisma.CategoryUpdateInput = {
      name: data.name
    }

    const areThereSubcategoriesToUpdate = (
      subcategoryList: string[] | null | undefined
    ): subcategoryList is string[] => !!data?.subCategories && data.subCategories.length > 0

    if (areThereSubcategoriesToUpdate(data.subCategories)) {
      categoryUpdateInput.subCategories = {
        create: data.subCategories.map((subCategoryName) => ({
          name: subCategoryName
        }))
      }
    }

    updatedCategory = await tx.category.update({
      where: { id },
      data: categoryUpdateInput,
      include: DEFAULT_INCLUDES
    })
  })

  return updatedCategory!
}
