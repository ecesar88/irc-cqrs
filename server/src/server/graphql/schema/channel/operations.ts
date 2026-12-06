import { AuthScopes } from 'src/server/policies/authScopes'
import { builder } from '../../builder'
import {
  AuthError,
  BusinessError,
  InputValidationError,
  RecordNotFoundError
} from '../_errors/errors'
import { createChannel, joinChannel } from './resolvers'
import { CreateChannelSchema, JoinChannelSchema } from './schema'
import { CreateChannelInput, JoinChannelInput } from './types'

builder.mutationField('createChannel', (t) =>
  t.field({
    type: 'ID',
    description:
      'Creates a channel. The authenticated user becomes the owner and the first member. Returns the id of the new channel.',
    errors: { types: [AuthError, BusinessError, InputValidationError] },
    authScopes: AuthScopes.isAuthenticated,
    validate: CreateChannelSchema,
    args: {
      input: t.arg({ type: CreateChannelInput, required: true })
    },
    resolve: createChannel
  })
)

builder.mutationField('joinChannel', (t) =>
  t.field({
    type: 'Boolean',
    description:
      'Adds the authenticated user to a channel. If the user is already a member, nothing changes.',
    errors: { types: [AuthError, RecordNotFoundError, InputValidationError] },
    authScopes: AuthScopes.isAuthenticated,
    validate: JoinChannelSchema,
    args: {
      input: t.arg({ type: JoinChannelInput, required: true })
    },
    resolve: joinChannel
  })
)
