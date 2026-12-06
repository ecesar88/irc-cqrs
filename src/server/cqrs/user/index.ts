import { prisma } from 'src/server/services/prismaService'
import { commandBus } from '../_shared/bus/commandBus'
import { queryBus } from '../_shared/bus/queryBus'
import { createEventPublisher } from '../_shared/events/eventPublisher'
import { projectorRunner } from '../_shared/projection/projectorRunner'
import { valkey } from '../_shared/valkey'
import { ConnectUserCommand, ConnectUserHandler } from './commands/connectUser'
import { createUserProjection } from './projection'
import { GetUserHandler, GetUserQuery } from './queries/getUser'

/**
 * Composition root of the user feature: wires real infrastructure into its handlers and registers
 * them. Importing this module (from bootstrap.ts) is all it takes to enable the feature.
 */
commandBus.register(
  ConnectUserCommand.type,
  new ConnectUserHandler({ db: prisma, publisher: createEventPublisher(valkey.pub) })
)

queryBus.register(GetUserQuery.type, new GetUserHandler(valkey.store))

projectorRunner.register(createUserProjection(valkey.store))
