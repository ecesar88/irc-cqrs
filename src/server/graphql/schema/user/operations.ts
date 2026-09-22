import { InputValidationError } from '@pothos/plugin-validation'
import z from 'zod'
import { authenticateResolver } from '../../../../utils/authenticateResolver'
import { builder } from '../../builder'
import { BusinessError, RecordNotFoundError } from '../_errors/errors'
import { create, getAll, getOne, isUsernameAvailable, remove, update } from './resolvers'
import { CreateUserValidationSchema, UpdateUserValidationSchema, UserArgsSchema } from './schemas'
import { User, UserArgsInput, UserCreateInput, UserResponse, UserUpdateInput } from './types'

builder.mutationField('createUser', (t) =>
  t.field({
    description: 'Creates a new user',
    type: User,
    errors: {
      types: [InputValidationError, BusinessError]
    },
    args: {
      input: t.arg({
        type: UserCreateInput,
        required: true,
      }).validate(CreateUserValidationSchema)
    },
    resolve: create
  })
)

builder.queryField('getUsers', (t) =>
  t.field({
    description: 'List all users',
    type: UserResponse,
    args: {
      input: t.arg({
        type: UserArgsInput,
        required: false,
        description: 'Arguments for filtering, searching and pagination',
      }).validate(UserArgsSchema)
    },
    //resolve: authenticateResolver(getAll, [Role.USER])
    resolve: getAll
  })
)

builder.queryField('getUser', (t) =>
  t.field({
    type: User,
    description: 'Get a user by id',
    errors: {
      types: [RecordNotFoundError]
    },
    args: {
      id: t.arg.string({
        required: true
      }).validate(z.uuid())
    },
    resolve: authenticateResolver(getOne)
  })
)

builder.mutationField('updateUser', (t) =>
  t.field({
    type: User,
    description: 'Update a specific user by id.',
    errors: {
      types: [RecordNotFoundError, InputValidationError]
    },
    args: {
      input: t.arg({
        type: UserUpdateInput,
        required: true,
      }).validate(UpdateUserValidationSchema)
    },
    resolve: authenticateResolver(update)
  })
)

builder.mutationField('deleteUser', (t) =>
  t.field({
    type: User,
    description: 'Delete a user',
    errors: {
      types: [RecordNotFoundError]
    },
    args: {
      id: t.arg.string({
        required: true,
      }).validate(z.uuid())
    },
    resolve: authenticateResolver(remove)
  })
)

builder.queryField('isUsernameAvailable', (t) =>
  t.field({
    type: 'Boolean',
    description: 'Check if the username is available.',
    args: {
      username: t.arg.string({
        required: true,
      }).validate(z.string().min(3).max(30))
    },
    resolve: isUsernameAvailable
  })
)
