import { randomUUID } from 'node:crypto'
import type { Resolver } from 'src/utils/types/shared'
import { ConnectUserCommand } from 'src/write/user/connectUser'
import type { ConnectUserInput } from './types'

// Resolvers only dispatch commands. The resolver generates the id, so the command returns nothing.
export const connectUser: Resolver<{
  input: (typeof ConnectUserInput)['$inferInput']
}> = async (_parent, { input }, ctx) => {
  const userId = randomUUID()

  await ctx.commandBus.dispatch(
    new ConnectUserCommand({
      userId,
      username: input.username,
      email: input.email,
      password: input.password
    })
  )

  return userId
}
