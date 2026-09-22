import { Customer } from '@PrismaClient'
import { runBusinessValidation } from 'src/utils/baseBusiness'
import { unwrapAsyncResult } from 'src/utils/neverthrow'
import { Id, PaginationParam, Resolver, SearchParam } from '../../../../utils/types/shared'
import { customerBusinessService } from './business'
import { customerService, UpdateCustomerQueryInput } from './service'
import { CustomerCreateInput, TypePaginatedCustomers } from './types'

export const getAllFilters: Resolver = async (_parent, _args, _ctx, _info) => {
  return customerService.getAllFilters()
}

export const queryAll: Resolver<SearchParam & PaginationParam> = async (
  _parent,
  args,
  ctx
): Promise<TypePaginatedCustomers> => {
  return unwrapAsyncResult(customerService.queryAll(ctx, args))
}

export const queryOne: Resolver<Id<number>> = async (_parent, args, ctx): Promise<Customer> => {
  return unwrapAsyncResult(customerService.queryOne(ctx, args))
}

type CustomerCreateInputType = { input: (typeof CustomerCreateInput)['$inferInput'] }

export const create: Resolver<CustomerCreateInputType> = async (
  _parent,
  args,
  ctx
): Promise<Customer> => {
  await runBusinessValidation(customerBusinessService, args.input)
  return unwrapAsyncResult(customerService.create(ctx, args.input))
}

export const update: Resolver<UpdateCustomerQueryInput> = async (
  _parent,
  args,
  ctx,
  _info
): Promise<Customer> => {
  await runBusinessValidation(customerBusinessService, args.input)
  return unwrapAsyncResult(customerService.update(ctx, args))
}

export const remove: Resolver<Id<number>> = async (
  _parent,
  args,
  ctx,
  _info
): Promise<Customer> => {
  return unwrapAsyncResult(customerService.remove(ctx, args))
}
