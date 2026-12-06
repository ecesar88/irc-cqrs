import type { Redis } from 'ioredis'
import type { ResultAsync } from 'neverthrow'
import type { InfraError } from '../errors'
import { fromValkey } from '../result'
import { type DomainEvent, eventsChannel } from './domainEvent'

export interface EventPublisher {
  publish(event: DomainEvent): ResultAsync<void, InfraError>
}

/** Publishes events on `<stream>:events`. Takes the client so tests can pass a fake. */
export function createEventPublisher(valkey: Pick<Redis, 'publish'>): EventPublisher {
  return {
    publish: (event) =>
      fromValkey(valkey.publish(eventsChannel(event.stream), JSON.stringify(event))).map(
        () => undefined
      )
  }
}
