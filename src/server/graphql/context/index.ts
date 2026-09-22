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
  let user: User & { isEmployee: boolean } = {
    id: '123-9jkasdpij',
    name: 'Erick',
    createdAt: new Date(),
    email: 'e.cesar88@gmail.com',
    password: '123456',
    phone: '61984670655',
    role: 'DEVELOPER',
    updatedAt: new Date(),
    username: 'erick',
    isEmployee: true
  }

  // user = await performAuthentication(initialContext.request)

  return {
    prisma,
    user,
    req: initialContext?.request
  }
}
