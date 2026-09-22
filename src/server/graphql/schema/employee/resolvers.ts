import type { Contact, Prisma } from '@PrismaClient'
import type { Id, Resolver } from 'src/utils/types/shared'
import { logInfo, OPERATION_TYPE } from '../../../../utils/logger'
import { RecordNotFoundError } from '../_errors/errors'
import { create as createContact } from '../contact/resolvers'
import type { EmployeeArgsInput, EmployeeCreateInput, EmployeeUpdateInput } from './types'
import { employeeBusinessService } from './business'
import { unwrapResult } from 'src/utils/functions'
import { prismaPaginate } from 'src/utils/prisma'
import { DEFAULT_PAGE_SIZE } from 'src/constants'

const namespace = 'Employee'

const defaultIncludes: Prisma.EmployeeInclude = {
  contact: {
    include: {
      email: true,
      phone: true,
      address: true
    }
  },
  systemUser: true,
  jobPosition: true
}

export const create: Resolver<{
  input: (typeof EmployeeCreateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const {
    input: { contact, jobPositionId, ...employeeData }
  } = args

  logInfo({ operation: OPERATION_TYPE.CREATE, namespace, args })

  unwrapResult(await employeeBusinessService.validate(args.input))

  const storeBranch = await ctx.prisma.storeBranch.findFirst({
    where: {
      id: args.input.storeBranchId
    }
  })

  const jobPosition = await ctx.prisma.jobPosition.findFirst({
    where: {
      id: jobPositionId
    }
  })

  if (!storeBranch || !jobPosition) {
    throw new RecordNotFoundError('StoreBranch or JobPosition')
  }

  const createdContact: Contact = await createContact(_parent, { data: contact }, ctx, _info)

  return await ctx.prisma.employee.create({
    include: defaultIncludes,
    data: {
      ...employeeData,
      contactId: createdContact.id,
      jobPositionId: jobPosition.id,
      storeBranchId: storeBranch.id
    }
  })
}

export const queryOne: Resolver<Id> = async (_parent, args, ctx, _info) => {
  const { id } = args

  logInfo({ operation: OPERATION_TYPE.READ, namespace, id })

  const record = await ctx.prisma.employee.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  return await ctx.prisma.employee.findFirst({
    where: {
      id
    },
    include: {
      systemUser: true,
      contact: {
        include: {
          phone: true,
          email: true,
          address: true
        }
      }
    }
  })
}

export const getAll: Resolver<{
  input?: (typeof EmployeeArgsInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  logInfo({ operation: OPERATION_TYPE.READ, namespace })

  const { search, pageIndex, filter, orderBy } = args.input || {}
  console.log('\n\n\n\n\n\n FILTRO:', filter, '\n\n\n\n\n\n')

  const where: Prisma.EmployeeWhereInput = {}

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { cpf: { contains: search, mode: 'insensitive' } }
    ]
  }

  where.AND = []

  if (filter) {
    where.AND = [
      { createdAt: filter.createdAt ? { equals: filter.createdAt } : undefined },
      { entryDate: filter.entryDate ? { equals: filter.entryDate } : undefined },
      { updatedAt: filter.updatedAt ? { equals: filter.updatedAt } : undefined },
      {
        jobPosition: filter.jobPositionName
          ? { name: { equals: filter.jobPositionName, mode: 'insensitive' } }
          : undefined
      },
      {
        jobPosition: filter.departmentName
          ? { department: { equals: filter.departmentName, mode: 'insensitive' } }
          : undefined
      }
    ]
  }

  const [data, recordCount] = await Promise.all([
    ctx.prisma.employee.findMany({
      where,
      include: defaultIncludes,
      orderBy: orderBy?.field ? { [orderBy.field]: orderBy.direction || 'asc' } : { name: 'asc' },
      ...prismaPaginate(pageIndex, orderBy?.take)
    }),

    ctx.prisma.employee.count({ where })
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
  input: (typeof EmployeeUpdateInput)['$inferInput']
}> = async (_parent, args, ctx, _info) => {
  const { id } = args.input
  const { contact, jobPosition } = args.input || {}

  logInfo({ operation: OPERATION_TYPE.UPDATE, namespace, args })

  const record = await ctx.prisma.employee.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  if (contact?.address?.length) {
    await Promise.all(
      contact.address.map(async (addr: Prisma.AddressUpdateInput) => {
        await ctx.prisma.address.update({
          where: {
            id: record.contactId
          },
          data: addr
        })
      })
    )
  }

  if (contact?.email?.length) {
    await Promise.all(
      contact.email.map(async (count: Prisma.EmailUpdateInput) => {
        await ctx.prisma.email.update({
          where: {
            id: record.contactId
          },
          data: count
        })
      })
    )
  }

  if (contact?.phone?.length) {
    await Promise.all(
      contact.phone.map(async (ph: Prisma.PhoneUpdateInput) => {
        await ctx.prisma.phone.update({
          where: {
            id: record.contactId
          },
          data: ph
        })
      })
    )
  }

  // if (jobPosition) {
  //    const jobPos = await ctx.prisma.jobPosition.update({
  //     where: {

  //     }
  //   })

  return await ctx.prisma.employee.update({
    where: {
      id
    },
    data: {
      name: args.input.name ?? record.name,
      surname: args.input.surname ?? record.surname,
      entryDate: args.input.entryDate ?? record.entryDate,
      position: args.input.position ?? record.position
    }
  })

  // const updateDataClause: Prisma.EmployeeUpdateArgs['data'] = {}

  //   if (contact) {
  //     updateDataClause.contact = {
  //       update: {
  //         where: { id: record.contactId },
  //         data: contact as Prisma.ContactUpdateArgs
  //       }
  //     }
  //   }

  //   if (contact?.email?.length) {
  //     updateDataClause.contact.email = {
  //       updateMany: {
  //         where: { contactId: id },
  //         data: email.map((addr) => addr) as Prisma.EmailUpdateManyArgs[]
  //       }
  //     }
  //   }

  //   if (contact?.phone?.length) {
  //     updateDataClause.phone = {
  //       updateMany: {
  //         where: { contactId: id },
  //         data: phone.map((addr) => addr) as Prisma.PhoneUpdateArgs[]
  //       }
  //     }
  //   }

  //   return await ctx.prisma.contact.update({
  //     where: {
  //       id
  //     },
  //     data: updateDataClause,
  //     include: defaultIncludes
  //   })
}

export const remove: Resolver<Id> = async (_parent, args, ctx, _info) => {
  const { id } = args

  logInfo({ operation: OPERATION_TYPE.DELETE, namespace, args, id })

  const record = await ctx.prisma.employee.findFirst({
    where: {
      id
    }
  })

  if (!record) {
    throw new RecordNotFoundError(namespace)
  }

  return await ctx.prisma.employee.delete({
    where: {
      id
    }
  })
}
