import { UsernameTaken, UserNotFound } from 'src/server/cqrs/user/errors'
import type { UserView } from 'src/server/cqrs/user/readModel'
import { builder } from '../../builder'
import { ErrorInterface } from '../_errors/objects'

/* --- Object Definitions --- */

export const User = builder.objectRef<UserView>('User').implement({
  description: 'An IRC user, served from the read model',
  fields: (t) => ({
    id: t.exposeID('id'),
    username: t.exposeString('username'),
    connectedAt: t.field({ type: 'DateTime', resolve: (user) => new Date(user.connectedAt) })
  })
})

/* --- Domain errors (union members of the fields that list them in `errors.types`) --- */

builder.objectType(UsernameTaken, {
  name: 'UsernameTaken',
  interfaces: [ErrorInterface],
  fields: (t) => ({
    code: t.exposeString('code'),
    username: t.exposeString('username')
  })
})

builder.objectType(UserNotFound, {
  name: 'UserNotFound',
  interfaces: [ErrorInterface],
  fields: (t) => ({
    code: t.exposeString('code'),
    username: t.exposeString('username')
  })
})
