import type { Command, CommandHandler } from './command'

/**
 * In-memory registry that sends each command to exactly one handler.
 * Register every handler at startup (see src/server/cqrs.ts).
 */
export class CommandBus {
  private readonly handlers = new Map<string, CommandHandler<Command>>()

  register<TCommand extends Command>(
    type: TCommand['type'],
    handler: CommandHandler<TCommand>
  ): void {
    if (this.handlers.has(type)) {
      throw new Error(`A handler is already registered for the command type "${type}".`)
    }

    this.handlers.set(type, handler as CommandHandler<Command>)
  }

  async dispatch(command: Command): Promise<void> {
    const handler = this.handlers.get(command.type)

    if (!handler) {
      throw new Error(`No handler is registered for the command type "${command.type}".`)
    }

    await handler.execute(command)
  }
}
