import type { DomainEvent, EventPublisher } from 'src/cqrs/event'

// Test publisher: it keeps the published events in memory, so tests can check them
export class RecordingEventPublisher implements EventPublisher {
  readonly events: DomainEvent[] = []

  async publish(event: DomainEvent): Promise<void> {
    this.events.push(event)
  }

  types(): string[] {
    return this.events.map((event) => event.type)
  }
}
