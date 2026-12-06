import type { User } from '@PrismaClient'
import type { createYoga, YogaInitialContext, YogaServerInstance } from 'graphql-yoga'
import { DEV_USERNAME } from 'src/constants'
import type { CommandBus } from 'src/cqrs/commandBus'
import { env } from 'src/environment/env'
import { LOG_LEVEL, logger } from '../../../utils/logger'
import { commandBus } from '../../cqrs'
import { prisma } from '../../services/prismaService'
import { AuthError } from '../schema/_errors/errors'
import { authenticateUser } from '../schema/auth/service'

// Resolvers get no database client.
// They dispatch commands through the bus (see docs/architecture.md).
export interface AppContext extends YogaInitialContext {
  commandBus: CommandBus
  user: User | null
}

export type GraphQLContext = YogaInitialContext & AppContext
export type Yoga = YogaServerInstance<GraphQLContext, YogaInitialContext>

export const getAuthHeader = (request: Request) => request.headers.get('authorization')
export const performAuthentication = async (request: Request) => {
  if (!env.ENABLE_AUTH) return

  const authHeader = getAuthHeader(request)
  if (authHeader) {
    try {
      return await authenticateUser(authHeader)
    } catch (error) {
      logger({
        level: LOG_LEVEL.ERROR,
        message: 'User authentication failed.',
        object: String(error)
      })

      throw new AuthError()
    }
  }
}

// Refer to: https://the-guild.dev/graphql/yoga-server/docs/features/context#default-context
export const context: Parameters<typeof createYoga>['0']['context'] = async (
  initialContext: YogaInitialContext
) => {
<<<<<<< HEAD:src/server/graphql/context/index.ts
  // let user: User | null | undefined = null
  // Placeholder until IRC auth exists: the CQRS user resolvers don't read ctx.user yet
  let user: User = {
    id: '00000000-0000-0000-0000-000000000000',
    username: 'dev',
    createdAt: new Date()
  }

  // user = await performAuthentication(initialContext.request)
=======
  // For local development, auth is a stub: every request runs as the seeded development user.
  // If the database has no seed data, the user is null and authenticated operations fail.
  // To use real JWT auth, replace this lookup with:
  // `await performAuthentication(initialContext.request)`
  const user = await prisma.user.findUnique({ where: { username: DEV_USERNAME } })
>>>>>>> 3750ab10a0f7302a5e041affaa75d8d855aa47f4:server/src/server/graphql/context/index.ts

  return {
    commandBus,
    user,
    req: initialContext?.request
  }
}
