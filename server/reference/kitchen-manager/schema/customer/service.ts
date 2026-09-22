import { Customer, Prisma } from '@PrismaClient'
import { errAsync, okAsync, ResultAsync } from 'neverthrow'
import { formatPaginationResponse, getTotalPages } from 'src/utils/functions'
import { fromNullableAsync, wrapInResultAsync } from 'src/utils/neverthrow'
import { Id, PaginationParam, SearchParam } from 'src/utils/types/shared'
import { colorizeAsJSON, LOG_LEVEL, logger } from '../../../../utils/logger'
import { prismaPaginate } from '../../../../utils/prisma'
import { AppContext } from '../../context'
import { RecordNotFoundError } from '../_errors/errors'
import { CustomerCreateInput, TypeCustomerFilters, TypePaginatedCustomers } from './types'

export type UpdateCustomerQueryInput = {
  id: number
  input: (typeof CustomerCreateInput)['$inferInput']
}

export class CustomerService {
  filters: TypeCustomerFilters = {
    id: ['eq'],
    name: ['contains'],
    phone: ['eq']
  }

  defaultIncludes = {
    orders: true
  } satisfies Prisma.CustomerInclude

  getAllFilters(): TypeCustomerFilters {
    return this.filters
  }

  async queryAll(
    ctx: AppContext,
    args: SearchParam & PaginationParam
  ): Promise<ResultAsync<TypePaginatedCustomers, Error>> {
    const { page, pageSize, search } = args ?? { page: 1 }

    logger({
      level: LOG_LEVEL.INFO,
      message: `Fetching all customers`,
      object: colorizeAsJSON(args)
    })

    const where: Prisma.CustomerWhereInput = {}

    if (search?.length) {
      const searchTerm = search?.toLowerCase()
      where.OR = [{ name: { contains: searchTerm } }, { phone: { contains: searchTerm } }]
    }

    return wrapInResultAsync(
      Promise.all([
        ctx.prisma.customer.findMany({
          include: this.defaultIncludes,
          where,
          orderBy: {
            id: 'asc'
          },
          ...prismaPaginate(page, pageSize)
        }),
        ctx.prisma.customer.count({ where })
      ])
    ).andThen(([customers, totalRecords]) => {
      const totalPages = getTotalPages(totalRecords, pageSize)

      return okAsync(
        formatPaginationResponse<TypePaginatedCustomers['data']>(customers, {
          currentPage: page as number,
          totalPages,
          totalRecords
        })
      )
    })
  }

  queryOne(ctx: AppContext, args: Id<number>): ResultAsync<Customer, Error> {
    const { id } = args

    return wrapInResultAsync(
      ctx.prisma.customer.findUnique({
        where: { id },
        include: this.defaultIncludes
      })
    ).andThen((customer) =>
      fromNullableAsync(customer, new RecordNotFoundError(`Customer with id ${id}`))
    )
  }

  async create(
    ctx: AppContext,
    args: (typeof CustomerCreateInput)['$inferInput']
  ): Promise<ResultAsync<Customer, Error>> {
    const { name, phone } = args

    logger({
      level: LOG_LEVEL.INFO,
      message: 'Creating new customer with data:',
      object: colorizeAsJSON(args)
    })

    return wrapInResultAsync(
      ctx.prisma.customer.create({
        data: {
          name: name as string,
          phone
        }
      })
    )
  }

  async update(
    ctx: AppContext,
    args: UpdateCustomerQueryInput
  ): Promise<ResultAsync<Customer, Error>> {
    const { id, input } = args
    logger({
      level: LOG_LEVEL.INFO,
      message: `Updating new customer with id '${id}' with data: `,
      object: colorizeAsJSON(args)
    })

    return wrapInResultAsync(ctx.prisma.customer.findUnique({ where: { id } })).andThen(
      (customer) => {
        if (!customer) return fromNullableAsync(customer, new RecordNotFoundError('Customer'))

        const updatedCustomer = ctx.prisma.customer.update({
          where: { id: customer.id },
          include: this.defaultIncludes,
          data: input
        })

        return okAsync(updatedCustomer)
      }
    )
  }

  async remove(ctx: AppContext, args: Id<number>): Promise<ResultAsync<Customer, Error>> {
    const { id } = args

    logger({
      level: LOG_LEVEL.INFO,
      message: `Deleting customer with id: ${id}`,
      object: colorizeAsJSON(args)
    })

    return wrapInResultAsync(async () => {
      const customerToRemove: Customer | null = await ctx.prisma.customer.findUnique({
        where: { id }
      })

      if (!customerToRemove) throw new RecordNotFoundError(`Customer with id ${id}`)

      return await ctx.prisma.customer.delete({
        where: { id: customerToRemove.id },
        include: this.defaultIncludes
      })
    })
  }
}

export const customerService = new CustomerService()
