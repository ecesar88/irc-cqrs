import type { Command, CommandHandler } from 'src/cqrs/command'
import type { EventPublisher } from 'src/cqrs/event'
import { channelCreated, userJoined } from 'src/events/channelEvents'
import { BusinessError } from 'src/server/graphql/schema/_errors/errors'
import type { WriteDb } from '../writeDb'

export class CreateChannelCommand implements Command {
  static readonly type = 'CreateChannelCommand'
  readonly type = CreateChannelCommand.type

  constructor(
    readonly payload: { channelId: string; name: string; topic: string | null; ownerId: string }
  ) {}
}

export class CreateChannelHandler implements CommandHandler<CreateChannelCommand> {
  constructor(
    private readonly db: WriteDb,
    private readonly events: EventPublisher
  ) {}

  async execute({ payload }: CreateChannelCommand): Promise<void> {
    const { channelId, name, topic, ownerId } = payload

    const existingChannel = await this.db.channel.findUnique({
      where: { name },
      select: { id: true }
    })

    if (existingChannel) {
      throw new BusinessError(false, [
        { name: 'channel_name_unique', failMessage: 'A channel with this name already exists.' }
      ])
    }

    // The owner becomes the first member, in the same transaction
    await this.db.$transaction([
      this.db.channel.create({ data: { id: channelId, name, topic, ownerId } }),
      this.db.channelMember.create({ data: { channelId, userId: ownerId } })
    ])

    await this.events.publish(channelCreated({ channelId, name, topic, ownerId }))
    await this.events.publish(userJoined({ channelId, channelName: name, userId: ownerId }))
  }
}
