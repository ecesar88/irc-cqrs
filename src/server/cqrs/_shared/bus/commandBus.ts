import type { ResultAsync } from 'neverthrow'

/** Plain data describing what the caller wants to do. No logic, no dependencies. */
export interface Command {
  readonly type: string
}

/** Where the business rules for one command live. Commands return no data: read it with a query. */
export interface CommandHandler<TCommand extends Command, E extends Error> {
  execute(command: TCommand): ResultAsync<void, E>
}

export class CommandBus {
  private readonly handlers = new Map<string, CommandHandler<any, any>>()

  register<TCommand extends Command, E extends Error>(
    type: string,
    handler: CommandHandler<TCommand, E>
  ): void {
    // Registering twice is a wiring bug (a defect), not an expected failure
    if (this.handlers.has(type)) throw new Error(`A handler is already registered for ${type}`)
    this.handlers.set(type, handler)
  }

  /**
   * Routes the command to its handler and hands back the handler's Result untouched: the bus
   * never unwraps.
   *
   * Known limitation: a Map can't infer `E` from the command, so the caller states it
   * (`dispatch<ConnectUserError>(cmd)`). That's an unchecked assertion. A typed registry
   * (command type → { command, error }) would make it checked.
   */
  dispatch<E extends Error>(command: Command): ResultAsync<void, E> {
    const handler = this.handlers.get(command.type)
    // A missing handler is a wiring bug (a defect), so throw instead of returning an Err
    if (!handler) throw new Error(`No handler registered for ${command.type}`)
    return handler.execute(command)
  }
}

export const commandBus = new CommandBus()
