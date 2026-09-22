import type { Command, CommandHandler } from 'src/cqrs/command'
import type { EventPublisher } from 'src/cqrs/event'
import { messageSent } from 'src/events/messageEvents'
import { BusinessError, RecordNotFoundError } from 'src/server/graphql/schema/_errors/errors'
import type { WriteDb } from '../writeDb'

export class SendMessageCommand implements Command {
  static readonly type = 'SendMessageCommand'
  readonly type = SendMessageCommand.type

  constructor(
    readonly payload: { messageId: string; channelName: string; authorId: string; content: string }
  ) {}
}

export class SendMessageHandler implements CommandHandler<SendMessageCommand> {
  constructor(
    private readonly db: WriteDb,
    private readonly events: EventPublisher
  ) {}

  async execute({ payload }: SendMessageCommand): Promise<void> {
    const { messageId, channelName, authorId, content } = payload

    const channel = await this.db.channel.findUnique({
      where: { name: channelName },
      select: { id: true }
    })

    if (!channel) throw new RecordNotFoundError('channel')

    const membership = await this.db.channelMember.findUnique({
      where: { userId_channelId: { userId: authorId, channelId: channel.id } },
      select: { joinedAt: true }
    })

    if (!membership) {
      throw new BusinessError(false, [
        {
          name: 'author_is_member',
          failMessage: 'Join the channel before you send a message to it.'
        }
      ])
    }

    const message = await this.db.message.create({
      data: { id: messageId, content, channelId: channel.id, authorId },
      select: { createdAt: true }
    })

    await this.events.publish(
      messageSent({
        messageId,
        channelId: channel.id,
        channelName,
        authorId,
        content,
        createdAt: message.createdAt.toISOString()
      })
    )
  }
}
