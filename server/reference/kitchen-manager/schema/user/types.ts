import { Role, type Prisma } from '@PrismaClient'
import { PaginatedResponseWithMetadata } from 'src/utils/types/shared'
import z from 'zod'
import { builder } from '../../builder'
import { PaginationMetadataObject } from '../_sharedTypes/paginationMetadata'

/* --- Interface Definitions --- */

type TypeUser = Prisma.UserGetPayload<Record<never, never>>

/* --- Object Definitions --- */

export const RoleEnum = builder.enumType(Role, {
  name: 'Role'
})

export const UserRef = builder.objectRef<TypeUser>('User')

export const User = UserRef.implement({
  description: 'An User',
  fields: (t) => ({
    id: t.exposeString('id'),
    name: t.exposeString('name'),
    username: t.exposeString('username'),
    role: t.field({
      type: RoleEnum,
      resolve: (f) => f.role
    }),
    email: t.exposeString('email'),
    phone: t.exposeString('phone'),
    createdAt: t.field({
      type: 'DateTime',
      resolve: (f) => f.createdAt
    }),
    updatedAt: t.field({
      type: 'DateTime',
      resolve: (f) => f.updatedAt
    })
  })
})

// Response with metadata

export const UserResponseRef =
  builder.objectRef<PaginatedResponseWithMetadata<TypeUser>>('UserResponse')

export const UserResponse = builder.objectType(UserResponseRef, {
  description: 'User response whit metadata',
  fields: (t) => ({
    data: t.field({
      type: [User],
      resolve: (f) => f.data
    }),
    metadata: t.field({
      type: PaginationMetadataObject,
      resolve: (f) => f.metadata
    })
  })
})

/* --- Input Definitions --- */

export const UserCreateInput = builder.inputType('UserCreateInput', {
  fields: (t) => ({
    name: t.string(),
    username: t.string(),
    employeeId: t.string(),
    role: t.field({
      type: RoleEnum
    }),
    email: t.string(),
    phone: t.string(),
    password: t.string()
  })
})

export const UserUpdateInput = builder.inputType('UserUpdateInput', {
  fields: (t) => ({
    id: t.string().validate(z.uuid()),
    data: t.field({
      type: UserCreateInput
    })
  })
})

export const UserFilterInput = builder.inputType('UserFilterInput', {
  fields: (t) => ({
    role: t.field({
      type: RoleEnum,
      required: false
    }),
    createdAt: t.field({
      type: 'DateTime',
      required: false
    }),
    updatedAt: t.field({
      type: 'DateTime',
      required: false
    })
  })
})

export const UserOrderByInput = builder.inputType('UserOrderByInput', {
  fields: (t) => ({
    field: t.string().validate(z.enum(['name', 'createdAt', 'updatedAt']).optional()),
    direction: t.string().validate(z.enum(['asc', 'desc']).optional()),
    take: t.int().validate(z.number().min(1).max(100).optional())
  })
})

export const UserArgsInput = builder.inputType('UserArgsInput', {
  fields: (t) => ({
    search: t.string({
      required: false
    }),
    pageIndex: t.int({
      required: false,
      description: 'Page number for pagination'
    }),
    filter: t.field({
      type: UserFilterInput,
      required: false,
      description: 'Filter users by specific field'
    }),
    orderBy: t.field({
      type: UserOrderByInput,
      required: false,
      description: 'Order by field and direction'
    })
  })
})
