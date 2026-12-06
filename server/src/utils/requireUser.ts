import type { User } from '@PrismaClient'
import { AuthError } from 'src/server/graphql/schema/_errors/errors'
import type { AppContext } from 'src/server/graphql/context'

// Returns the authenticated user, or throws AuthError if the request has no user
export function requireUser(ctx: AppContext): User {
  if (!ctx.user) throw new AuthError('You must log in to do this operation.')

  return ctx.user
}
