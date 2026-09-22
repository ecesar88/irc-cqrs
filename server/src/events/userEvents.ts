import { createEvent, type DomainEvent } from '../cqrs/event'

export type UserConnectedEvent = DomainEvent<
  'UserConnectedEvent',
  { userId: string; username: string }
>

export const userConnected = (data: UserConnectedEvent['data']): UserConnectedEvent =>
  createEvent('UserConnectedEvent', data)
