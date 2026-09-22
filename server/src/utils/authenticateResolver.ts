import { env } from 'src/environment/env'
import { Role } from '../constants/role'
import { AuthError } from '../server/graphql/schema/_errors/errors'
import { colorizeAsJSON, LOG_LEVEL, logger } from './logger'
import { Resolver } from './types/shared'

export function authenticateResolver<TArgs>(
  resolver: Resolver<TArgs>,
  allowedRoles?: Array<keyof typeof Role>
): Resolver<TArgs> {
  return (parent, args, context, info) => {
    const AUTH_DISABLED = env.ENABLE_AUTH === false
    if (AUTH_DISABLED) return resolver(parent, args, context, info)

    const { operation } = info
    const user = context?.user

    const operationType = operation?.operation
    const resolverName = operation.name?.value ?? info?.fieldName

    if (!user) {
      logger({
        level: LOG_LEVEL.ERROR,
        message: 'Authentication failed: the request has no user.',
        object: colorizeAsJSON({
          operation: operationType,
          resolverName,
          message: 'USER_NOT_AUTHENTICATED'
        })
      })

      throw new AuthError(`You must log in to run ${operationType}.${resolverName}.`)
    }

    const { role: userRole } = user

    if (allowedRoles?.length) {
      const hasPermissionToResolve = allowedRoles.includes(userRole)

      if (!hasPermissionToResolve) {
        throw new AuthError(`Your role does not allow ${operationType}.${resolverName}.`)
      }
    }

    return resolver(parent, args, context, info)
  }
}
