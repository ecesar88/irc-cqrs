import { createEvent, type DomainEvent } from '../_shared/events/domainEvent'

/** Events of one user are published on `user:<id>:events`. */
export const userStream = (userId: string) => `user:${userId}`
export const USER_EVENTS_PATTERN = 'user:*:events'

export const USER_CONNECTED = 'UserConnected'

export type UserConnectedEvent = DomainEvent<
  typeof USER_CONNECTED,
  { userId: string; username: string; connectedAt: string }
>

/** Every event the user feature emits. Its projection handlers are typed against this union. */
export type UserEvent = UserConnectedEvent

export function userConnected(user: {
  id: string
  username: string
  createdAt: Date
}): UserConnectedEvent {
  return createEvent(USER_CONNECTED, userStream(user.id), {
    userId: user.id,
    username: user.username,
    connectedAt: user.createdAt.toISOString()
  })
}
