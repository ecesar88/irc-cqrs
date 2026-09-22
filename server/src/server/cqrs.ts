import { CommandBus } from 'src/cqrs/commandBus'
import type { EventPublisher } from 'src/cqrs/event'
import { CreateChannelCommand, CreateChannelHandler } from 'src/write/channel/createChannel'
import { JoinChannelCommand, JoinChannelHandler } from 'src/write/channel/joinChannel'
import { SendMessageCommand, SendMessageHandler } from 'src/write/message/sendMessage'
import { ConnectUserCommand, ConnectUserHandler } from 'src/write/user/connectUser'
import type { WriteDb } from 'src/write/writeDb'
import { LogEventPublisher } from './events/logEventPublisher'
import { prisma } from './services/prismaService'

/**
 * Composition root of the CQRS core. It builds each handler with its dependencies
 * and registers the handler on the bus. Tests call this function with their own dependencies.
 */
export function createCommandBus(db: WriteDb, events: EventPublisher): CommandBus {
  const commandBus = new CommandBus()

  commandBus.register(ConnectUserCommand.type, new ConnectUserHandler(db, events))
  commandBus.register(CreateChannelCommand.type, new CreateChannelHandler(db, events))
  commandBus.register(JoinChannelCommand.type, new JoinChannelHandler(db, events))
  commandBus.register(SendMessageCommand.type, new SendMessageHandler(db, events))

  return commandBus
}

export const commandBus = createCommandBus(prisma, new LogEventPublisher())
