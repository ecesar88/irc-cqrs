<<<<<<< HEAD:src/server/graphql/schema/user/operations.ts
import { commandBus } from 'src/server/cqrs/_shared/bus/commandBus'
import { queryBus } from 'src/server/cqrs/_shared/bus/queryBus'
import {
  ConnectUserCommand,
  type ConnectUserError
} from 'src/server/cqrs/user/commands/connectUser'
import { UsernameTaken, UserNotFound } from 'src/server/cqrs/user/errors'
import { type GetUserError, GetUserQuery } from 'src/server/cqrs/user/queries/getUser'
import type { UserView } from 'src/server/cqrs/user/readModel'
import { builder } from '../../builder'
import { resolveResult } from '../../utils/resolveResult'
import { InputValidationError } from '../_errors/errors'
import { UsernameArgsSchema } from './schemas'
import { User } from './types'
=======
import z from 'zod'
import { authenticateResolver } from '../../../../utils/authenticateResolver'
import { builder } from '../../builder'
import { BusinessError, InputValidationError, RecordNotFoundError } from '../_errors/errors'
import { create, getAll, getOne, isUsernameAvailable, remove, update } from './resolvers'
import { CreateUserValidationSchema, UpdateUserValidationSchema, UserArgsSchema } from './schemas'
import { User, UserArgsInput, UserCreateInput, UserResponse, UserUpdateInput } from './types'
>>>>>>> 3750ab10a0f7302a5e041affaa75d8d855aa47f4:server/reference/kitchen-manager/schema/user/operations.ts

/*
 * Resolvers only translate: GraphQL args → Command/Query → bus → resolveResult. No business rules
 * and no database access here.
 *
 * Keep `errors.types` in sync with the handler's error union by hand: a DomainError missing from
 * it reaches the client as a generic error instead of a union member.
 */

builder.mutationField('connectUser', (t) =>
  t.boolean({
    description:
      'Registers a nick. Returns true once the user is stored; read the user with getUser.',
    errors: { types: [UsernameTaken, InputValidationError] },
    args: { username: t.arg.string() },
    validate: UsernameArgsSchema,
    resolve: (_parent, args) =>
      resolveResult(
        commandBus.dispatch<ConnectUserError>(new ConnectUserCommand(args.username)).map(() => true)
      )
  })
)

builder.queryField('getUser', (t) =>
  t.field({
    type: User,
    description: 'Looks a user up by nick, from the Valkey read model only.',
    errors: { types: [UserNotFound, InputValidationError] },
    args: { username: t.arg.string() },
    validate: UsernameArgsSchema,
    resolve: (_parent, args) =>
      resolveResult(queryBus.execute<UserView, GetUserError>(new GetUserQuery(args.username)))
  })
)
