/**
 * A command is a request to change state. It carries all the data that the change needs.
 * Give each command class a static, literal `type` and use the same value for the instance `type`.
 */
export interface Command {
  readonly type: string
}

/**
 * A command handler runs one command type. It enforces the business rules, writes the change,
 * and then publishes the events. It returns nothing: the read side serves all data.
 */
export interface CommandHandler<TCommand extends Command> {
  execute(command: TCommand): Promise<void>
}
