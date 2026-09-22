import { describe, expect, test } from 'vitest'
import type { Command, CommandHandler } from '../command'
import { CommandBus } from '../commandBus'

class PingCommand implements Command {
  static readonly type = 'PingCommand'
  readonly type = PingCommand.type

  constructor(readonly payload: { value: number }) {}
}

class RecordingPingHandler implements CommandHandler<PingCommand> {
  readonly received: PingCommand[] = []

  async execute(command: PingCommand): Promise<void> {
    this.received.push(command)
  }
}

class FailingPingHandler implements CommandHandler<PingCommand> {
  async execute(): Promise<void> {
    throw new Error('The handler failed.')
  }
}

describe('CommandBus', () => {
  test('sends a command to its registered handler', async () => {
    const bus = new CommandBus()
    const handler = new RecordingPingHandler()
    bus.register(PingCommand.type, handler)

    const command = new PingCommand({ value: 42 })
    await bus.dispatch(command)

    expect(handler.received).toEqual([command])
  })

  test('rejects a command that has no registered handler', async () => {
    const bus = new CommandBus()

    await expect(bus.dispatch(new PingCommand({ value: 1 }))).rejects.toThrow(
      'No handler is registered for the command type "PingCommand".'
    )
  })

  test('rejects a second handler for the same command type', () => {
    const bus = new CommandBus()
    bus.register(PingCommand.type, new RecordingPingHandler())

    expect(() => bus.register(PingCommand.type, new RecordingPingHandler())).toThrow(
      'A handler is already registered for the command type "PingCommand".'
    )
  })

  test('gives the handler error to the caller', async () => {
    const bus = new CommandBus()
    bus.register(PingCommand.type, new FailingPingHandler())

    await expect(bus.dispatch(new PingCommand({ value: 1 }))).rejects.toThrow('The handler failed.')
  })
})
