import { okAsync, type ResultAsync } from 'neverthrow'
import { LOG_LEVEL, logger } from 'src/utils/logger'
import { type InfraError, MalformedEvent } from '../errors'
import { type DomainEvent, parseDomainEvent } from '../events/domainEvent'

/** Updates the read model for one event type. */
export type ProjectionHandler<E extends DomainEvent = DomainEvent> = (
  event: E
) => ResultAsync<void, InfraError>

/** Typed handler map for a feature's event union: each key gets its own narrowed event. */
export type ProjectionHandlers<E extends DomainEvent> = {
  [K in E['type']]?: ProjectionHandler<Extract<E, { type: K }>>
}

/** What each feature's projection.ts exports and its index.ts registers. */
export interface Projection {
  /** Valkey pattern the runner pattern-subscribes to, e.g. `user:*:events` */
  readonly pattern: string
  /**
   * `any` is the trust boundary: the runner only knows `event.type` is a key here, and relies on
   * the producer having put the matching `data` shape in (see parseDomainEvent).
   */
  readonly handlers: Readonly<Partial<Record<string, ProjectionHandler<any>>>>
}

type PMessageListener = (pattern: string, channel: string, message: string) => void

/** The slice of an ioredis connection the runner uses. A real `Redis` satisfies it. */
export interface Subscriber {
  psubscribe(...patterns: string[]): Promise<unknown>
  punsubscribe(...patterns: string[]): Promise<unknown>
  on(event: 'pmessage', listener: PMessageListener): unknown
  off(event: 'pmessage', listener: PMessageListener): unknown
}

/**
 * The async projector: one pattern subscription per registered feature, routing each event to the
 * projection registered for its type. Adding a feature means registering its Projection, never
 * editing a central switch.
 *
 * This is one of the two boundaries where Results are unwrapped (`match` in handle()); the other is
 * resolveResult in the GraphQL resolvers.
 */
export class ProjectorRunner {
  private readonly handlers = new Map<string, ProjectionHandler<any>>()
  private readonly patterns = new Set<string>()
  private subscriber?: Subscriber
  /** Events are applied one at a time, in arrival order (matters for e.g. LPUSH of history). */
  private queue: Promise<void> = Promise.resolve()

  register(projection: Projection): void {
    this.patterns.add(projection.pattern)

    for (const [type, handler] of Object.entries(projection.handlers)) {
      if (!handler) continue
      // Two read models fighting over one event type is a wiring bug (a defect)
      if (this.handlers.has(type)) throw new Error(`A projection is already registered for ${type}`)
      this.handlers.set(type, handler)
    }
  }

  async start(subscriber: Subscriber): Promise<void> {
    if (this.subscriber) throw new Error('ProjectorRunner is already started')
    if (this.patterns.size === 0) return

    this.subscriber = subscriber
    subscriber.on('pmessage', this.onMessage)
    await subscriber.psubscribe(...this.patterns)

    logger({
      level: LOG_LEVEL.INFO,
      message: `[📡]: Projector subscribed to ${[...this.patterns].join(', ')}`
    })
  }

  async stop(): Promise<void> {
    if (!this.subscriber) return

    this.subscriber.off('pmessage', this.onMessage)
    await this.subscriber.punsubscribe(...this.patterns)
    this.subscriber = undefined
    await this.queue
  }

  /** Resolves once every event received so far has been projected (used by tests). */
  drain(): Promise<void> {
    return this.queue
  }

  private onMessage = (_pattern: string, _channel: string, raw: string): void => {
    this.queue = this.queue
      .then(() => this.handle(raw))
      // handle() never rejects; this only catches defects (a projection that throws), so one bug
      // doesn't leave the queue rejected and silently stop every later event
      .catch((defect) =>
        logger({
          level: LOG_LEVEL.ERROR,
          message: '[Projector] Defect in projection',
          object: defect
        })
      )
  }

  /** Parses, routes and projects one raw pub/sub message. Never rejects on an expected failure. */
  handle(raw: string): Promise<void> {
    return parseDomainEvent(raw)
      .asyncAndThen((event) => this.project(event))
      .match(
        () => undefined,
        (error) => {
          if (error instanceof MalformedEvent) {
            // Retrying would fail forever: skip it
            logger({
              level: LOG_LEVEL.WARN,
              message: '[Projector] Skipping malformed event',
              object: raw
            })
            return
          }

          // Pub/sub doesn't redeliver, so this read model entry stays stale until something
          // rebuilds it. A retry / dead-letter / rebuild strategy is a follow-up.
          logger({
            level: LOG_LEVEL.ERROR,
            message: '[Projector] Projection failed; read model is stale',
            object: { raw, error: error.message, cause: String(error.cause) }
          })
        }
      )
  }

  private project(event: DomainEvent): ResultAsync<void, InfraError> {
    const handler = this.handlers.get(event.type)
    // Not every event has a read model (some only feed subscriptions): nothing to do
    if (!handler) return okAsync(undefined)
    return handler(event)
  }
}

export const projectorRunner = new ProjectorRunner()
