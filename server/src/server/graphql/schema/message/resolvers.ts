import { randomUUID } from 'node:crypto'
import { requireUser } from 'src/utils/requireUser'
import type { Resolver } from 'src/utils/types/shared'
import { SendMessageCommand } from 'src/write/message/sendMessage'
import type { SendMessageInput } from './types'

// Resolvers only dispatch commands. The resolver generates the id, so the command returns nothing.
export const sendMessage: Resolver<{
  input: (typeof SendMessageInput)['$inferInput']
}> = async (_parent, { input }, ctx) => {
  const user = requireUser(ctx)
  const messageId = randomUUID()

  await ctx.commandBus.dispatch(
    new SendMessageCommand({
      messageId,
      channelName: input.channel,
      authorId: user.id,
      content: input.content
    })
  )

  return messageId
}
