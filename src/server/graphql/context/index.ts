import { User } from '@PrismaClient'
import type { createYoga, YogaInitialContext, YogaServerInstance } from 'graphql-yoga'
import { env } from 'src/environment/env'
import { LOG_LEVEL, logger } from '../../../utils/logger'
import { ExtendedPrismaClient, prisma } from '../../services/prismaService'
import { AuthError } from '../schema/_errors/errors'
import { authenticateUser } from '../schema/auth/service'

export interface AppContext extends YogaInitialContext {
  prisma: ExtendedPrismaClient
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
        message: 'Error authenticating user',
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
  // let user: User | null | undefined = null
  // Placeholder until IRC auth exists: the CQRS user resolvers don't read ctx.user yet
  let user: User = {
    id: '00000000-0000-0000-0000-000000000000',
    username: 'dev',
    createdAt: new Date()
  }

  // user = await performAuthentication(initialContext.request)

  return {
    prisma,
    user,
    req: initialContext?.request
  }
}
