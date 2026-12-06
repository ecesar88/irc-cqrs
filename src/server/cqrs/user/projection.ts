import type { Redis } from 'ioredis'
import type { Projection, ProjectionHandlers } from '../_shared/projection/projectorRunner'
import { fromValkey } from '../_shared/result'
import { USER_CONNECTED, USER_EVENTS_PATTERN, type UserEvent } from './events'
import { type UserView, userViewKey } from './readModel'

/** How user events update the read model. Registered on the projector runner in ./index.ts. */
export function createUserProjection(valkey: Pick<Redis, 'set'>): Projection {
  const handlers: ProjectionHandlers<UserEvent> = {
    [USER_CONNECTED]: (event) => {
      const view: UserView = {
        id: event.data.userId,
        username: event.data.username,
        connectedAt: event.data.connectedAt
      }

      // SET is idempotent, so applying the same event twice is harmless
      return fromValkey(valkey.set(userViewKey(view.username), JSON.stringify(view))).map(
        () => undefined
      )
    }
  }

  return { pattern: USER_EVENTS_PATTERN, handlers }
}
