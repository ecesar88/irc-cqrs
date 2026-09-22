import { createEvent, type DomainEvent } from '../cqrs/event'

export type ChannelCreatedEvent = DomainEvent<
  'ChannelCreatedEvent',
  { channelId: string; name: string; topic: string | null; ownerId: string }
>

export type UserJoinedEvent = DomainEvent<
  'UserJoinedEvent',
  { channelId: string; channelName: string; userId: string }
>

export const channelCreated = (data: ChannelCreatedEvent['data']): ChannelCreatedEvent =>
  createEvent('ChannelCreatedEvent', data)

export const userJoined = (data: UserJoinedEvent['data']): UserJoinedEvent =>
  createEvent('UserJoinedEvent', data)
