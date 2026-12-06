import { builder } from '../../builder'
import { BusinessError, InputValidationError } from '../_errors/errors'
import { connectUser } from './resolvers'
import { ConnectUserSchema } from './schema'
import { ConnectUserInput } from './types'

builder.mutationField('connectUser', (t) =>
  t.field({
    type: 'ID',
    description: 'Registers a new user account. Returns the id of the new user.',
    errors: { types: [BusinessError, InputValidationError] },
    validate: ConnectUserSchema,
    args: {
      input: t.arg({ type: ConnectUserInput, required: true })
    },
    resolve: connectUser
  })
)
