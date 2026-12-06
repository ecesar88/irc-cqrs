import { randomUUID } from 'node:crypto'
import { err, ok, Result } from 'neverthrow'
import z from 'zod'
import { MalformedEvent } from '../errors'

/**
 * The envelope every event travels in, on Valkey pub/sub and into the projector.
 *
 * `stream` names the entity the event belongs to (`user:<id>`, `channel:<id>`). The event is
 * published on `<stream>:events`, which is what the projector and, later, GraphQL subscriptions
 * listen to.
 */
export interface DomainEvent<TType extends string = string, TData = unknown> {
  readonly eventId: string
  readonly type: TType
  readonly stream: string
  /** ISO-8601, so the envelope survives JSON round trips unchanged */
  readonly occurredAt: string
  readonly data: TData
}

export function createEvent<TType extends string, TData>(
  type: TType,
  stream: string,
  data: TData
): DomainEvent<TType, TData> {
  return { eventId: randomUUID(), type, stream, occurredAt: new Date().toISOString(), data }
}

/** The pub/sub channel an event stream is published on. */
export const eventsChannel = (stream: string) => `${stream}:events`

const DomainEventSchema = z.object({
  eventId: z.string(),
  type: z.string(),
  stream: z.string(),
  occurredAt: z.string(),
  data: z.unknown()
})

const parseJson = Result.fromThrowable(
  (raw: string): unknown => JSON.parse(raw),
  (e) => new MalformedEvent('Event is not valid JSON', e)
)

/**
 * Turns a raw pub/sub message back into a DomainEvent. Only the envelope is checked: the shape of
 * `data` is trusted to match `type`, because the only producer is our own command handlers.
 */
export function parseDomainEvent(raw: string): Result<DomainEvent, MalformedEvent> {
  return parseJson(raw).andThen((value) => {
    const parsed = DomainEventSchema.safeParse(value)
    return parsed.success
      ? ok(parsed.data as DomainEvent)
      : err(new MalformedEvent('Event envelope is invalid', parsed.error))
  })
}
