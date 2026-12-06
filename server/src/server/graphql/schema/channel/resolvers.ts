import { randomUUID } from 'node:crypto'
import { requireUser } from 'src/utils/requireUser'
import type { Resolver } from 'src/utils/types/shared'
import { CreateChannelCommand } from 'src/write/channel/createChannel'
import { JoinChannelCommand } from 'src/write/channel/joinChannel'
import type { CreateChannelInput, JoinChannelInput } from './types'

// Resolvers only dispatch commands. The resolver generates the id, so the command returns nothing.
export const createChannel: Resolver<{
  input: (typeof CreateChannelInput)['$inferInput']
}> = async (_parent, { input }, ctx) => {
  const user = requireUser(ctx)
  const channelId = randomUUID()

  await ctx.commandBus.dispatch(
    new CreateChannelCommand({
      channelId,
      name: input.name,
      topic: input.topic ?? null,
      ownerId: user.id
    })
  )

  return channelId
}

export const joinChannel: Resolver<{
  input: (typeof JoinChannelInput)['$inferInput']
}> = async (_parent, { input }, ctx) => {
  const user = requireUser(ctx)

  await ctx.commandBus.dispatch(
    new JoinChannelCommand({ channelName: input.channel, userId: user.id })
  )

  return true
}
