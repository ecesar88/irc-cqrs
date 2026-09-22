import { AuthScopes } from 'src/server/policies/authScopes'
import { builder } from '../../builder'
import {
  AuthError,
  BusinessError,
  InputValidationError,
  RecordNotFoundError
} from '../_errors/errors'
import { sendMessage } from './resolvers'
import { SendMessageSchema } from './schema'
import { SendMessageInput } from './types'

builder.mutationField('sendMessage', (t) =>
  t.field({
    type: 'ID',
    description:
      'Sends a message to a channel. The author must be a member of the channel. Returns the id of the new message.',
    errors: { types: [AuthError, BusinessError, RecordNotFoundError, InputValidationError] },
    authScopes: AuthScopes.isAuthenticated,
    validate: SendMessageSchema,
    args: {
      input: t.arg({ type: SendMessageInput, required: true })
    },
    resolve: sendMessage
  })
)
