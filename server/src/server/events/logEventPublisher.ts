import type { DomainEvent, EventPublisher } from 'src/cqrs/event'
import { colorizeAsJSON, LOG_LEVEL, logger } from 'src/utils/logger'

// Month 1 publisher: it logs each event. Month 2 replaces it with a Valkey publisher.
export class LogEventPublisher implements EventPublisher {
  async publish(event: DomainEvent): Promise<void> {
    logger({
      level: LOG_LEVEL.INFO,
      message: `[📣]: Published ${event.type}`,
      object: colorizeAsJSON({ ...event })
    })
  }
}
