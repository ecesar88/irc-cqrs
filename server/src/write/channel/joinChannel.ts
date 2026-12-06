import type { Command, CommandHandler } from 'src/cqrs/command'
import type { EventPublisher } from 'src/cqrs/event'
import { userJoined } from 'src/events/channelEvents'
import { RecordNotFoundError } from 'src/server/graphql/schema/_errors/errors'
import type { WriteDb } from '../writeDb'

export class JoinChannelCommand implements Command {
  static readonly type = 'JoinChannelCommand'
  readonly type = JoinChannelCommand.type

  constructor(readonly payload: { channelName: string; userId: string }) {}
}

export class JoinChannelHandler implements CommandHandler<JoinChannelCommand> {
  constructor(
    private readonly db: WriteDb,
    private readonly events: EventPublisher
  ) {}

  async execute({ payload }: JoinChannelCommand): Promise<void> {
    const { channelName, userId } = payload

    const channel = await this.db.channel.findUnique({
      where: { name: channelName },
      select: { id: true }
    })

    if (!channel) throw new RecordNotFoundError('channel')

    const membership = await this.db.channelMember.findUnique({
      where: { userId_channelId: { userId, channelId: channel.id } },
      select: { joinedAt: true }
    })

    // As in IRC, a JOIN to a channel that the user is already in does nothing
    if (membership) return

    await this.db.channelMember.create({ data: { userId, channelId: channel.id } })

    await this.events.publish(userJoined({ channelId: channel.id, channelName, userId }))
  }
}
