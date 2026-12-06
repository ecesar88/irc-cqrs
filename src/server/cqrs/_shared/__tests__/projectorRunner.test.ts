import { errAsync, okAsync, ResultAsync } from 'neverthrow'
import { describe, expect, it, vi } from 'vitest'
import { InfraError } from '../errors'
import { createEvent, eventsChannel } from '../events/domainEvent'
import { ProjectorRunner } from '../projection/projectorRunner'
import { FakeValkey } from '../testing/fakeValkey'

vi.mock('src/utils/logger', () => ({
  LOG_LEVEL: { ERROR: 'ERROR', WARN: 'WARN', INFO: 'INFO', DEBUG: 'DEBUG' },
  logger: vi.fn()
}))

const event = (type: string, data: unknown = {}) =>
  JSON.stringify(createEvent(type, 'thing:1', data))

describe('ProjectorRunner', () => {
  it('routes each event to the projection registered for its type', async () => {
    const runner = new ProjectorRunner()
    const onA = vi.fn(() => okAsync(undefined))
    const onB = vi.fn(() => okAsync(undefined))
    runner.register({ pattern: 'thing:*:events', handlers: { A: onA, B: onB } })

    await runner.handle(event('B', { n: 1 }))

    expect(onA).not.toHaveBeenCalled()
    expect(onB).toHaveBeenCalledWith(expect.objectContaining({ type: 'B', data: { n: 1 } }))
  })

  it('ignores event types that have no projection', async () => {
    const runner = new ProjectorRunner()
    await expect(runner.handle(event('Unprojected'))).resolves.toBeUndefined()
  })

  it.each([
    ['invalid JSON', '{not json'],
    ['an invalid envelope', JSON.stringify({ type: 'A' })]
  ])('skips %s without calling any projection', async (_label, raw) => {
    const runner = new ProjectorRunner()
    const onA = vi.fn(() => okAsync(undefined))
    runner.register({ pattern: 'thing:*:events', handlers: { A: onA } })

    await expect(runner.handle(raw)).resolves.toBeUndefined()
    expect(onA).not.toHaveBeenCalled()
  })

  it('does not reject when a projection fails with an InfraError', async () => {
    const runner = new ProjectorRunner()
    runner.register({
      pattern: 'thing:*:events',
      handlers: { A: () => errAsync(new InfraError('Valkey down')) }
    })

    await expect(runner.handle(event('A'))).resolves.toBeUndefined()
  })

  it('refuses two projections for the same event type (a wiring defect)', () => {
    const runner = new ProjectorRunner()
    runner.register({ pattern: 'a:*:events', handlers: { A: () => okAsync(undefined) } })

    expect(() =>
      runner.register({ pattern: 'b:*:events', handlers: { A: () => okAsync(undefined) } })
    ).toThrow(/already registered/)
  })

  it('applies events from pub/sub one at a time, in arrival order', async () => {
    const valkey = new FakeValkey()
    const runner = new ProjectorRunner()
    const applied: number[] = []
    runner.register({
      pattern: 'thing:*:events',
      handlers: {
        // The first event is the slowest: without the queue it would finish last
        A: (e) => {
          const { n } = e.data as { n: number }
          return ResultAsync.fromSafePromise(
            new Promise((resolve) => setTimeout(resolve, 30 - n * 10))
          ).map(() => void applied.push(n))
        }
      }
    })
    await runner.start(valkey)

    for (const n of [0, 1, 2]) await valkey.publish(eventsChannel('thing:1'), event('A', { n }))
    await runner.drain()

    expect(applied).toEqual([0, 1, 2])
  })

  it('keeps processing after a projection throws (a defect)', async () => {
    const valkey = new FakeValkey()
    const runner = new ProjectorRunner()
    const after = vi.fn(() => okAsync(undefined))
    runner.register({
      pattern: 'thing:*:events',
      handlers: {
        Broken: () => {
          throw new Error('bug')
        },
        After: after
      }
    })
    await runner.start(valkey)

    await valkey.publish(eventsChannel('thing:1'), event('Broken'))
    await valkey.publish(eventsChannel('thing:1'), event('After'))
    await runner.drain()

    expect(after).toHaveBeenCalledOnce()
  })
})
