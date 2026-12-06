import { createEvent, type DomainEvent } from '../cqrs/event'

export type MessageSentEvent = DomainEvent<
  'MessageSentEvent',
  {
    messageId: string
    channelId: string
    channelName: string
    authorId: string
    content: string
    createdAt: string
  }
>

export const messageSent = (data: MessageSentEvent['data']): MessageSentEvent =>
  createEvent('MessageSentEvent', data)
