import { randomUUID } from 'node:crypto'

/**
 * The envelope of every domain event. Command handlers publish events after the write succeeds.
 * `occurredAt` lets the read side measure the delay from the write to the projection.
 */
export interface DomainEvent<TType extends string = string, TData = unknown> {
  readonly eventId: string
  readonly type: TType
  readonly occurredAt: string
  readonly data: TData
}

/**
 * Sends domain events to the read side. Month 1 uses a publisher that only logs the events.
 * Month 2 adds a Valkey publisher. The command handlers do not change.
 */
export interface EventPublisher {
  publish(event: DomainEvent): Promise<void>
}

export function createEvent<TType extends string, TData>(
  type: TType,
  data: TData
): DomainEvent<TType, TData> {
  return {
    eventId: randomUUID(),
    type,
    occurredAt: new Date().toISOString(),
    data
  }
}
