import type { ResultAsync } from 'neverthrow'
import type { ExtendedPrismaClient } from 'src/server/services/prismaService'
import type { Command, CommandHandler } from '../../_shared/bus/commandBus'
import { type InfraError, UniqueViolation } from '../../_shared/errors'
import type { EventPublisher } from '../../_shared/events/eventPublisher'
import { fromPrisma } from '../../_shared/result'
import { UsernameTaken } from '../errors'
import { userConnected } from '../events'

/** Every way this command can fail, visible in the type. */
export type ConnectUserError = UsernameTaken | InfraError

export class ConnectUserCommand implements Command {
  static readonly type = 'ConnectUserCommand'
  readonly type = ConnectUserCommand.type

  constructor(readonly username: string) {}
}

export interface ConnectUserDeps {
  db: Pick<ExtendedPrismaClient, 'user'>
  publisher: EventPublisher
}

/**
 * Registers a nick: writes the user to the write DB (Postgres/SQLite via Prisma), then publishes
 * UserConnected so the projector can update the read model.
 *
 * Dependencies come in through the constructor (wired in ../index.ts) so this file imports no
 * infrastructure, and tests can pass fakes.
 */
export class ConnectUserHandler implements CommandHandler<ConnectUserCommand, ConnectUserError> {
  constructor(private readonly deps: ConnectUserDeps) {}

  execute(cmd: ConnectUserCommand): ResultAsync<void, ConnectUserError> {
    // No "does it exist?" query first: the UNIQUE constraint IS the check, and mapErr promotes the
    // violation into a domain error. One round trip, and no check-then-insert race.
    return (
      fromPrisma(this.deps.db.user.create({ data: { username: cmd.username } }))
        .mapErr((e) => (e instanceof UniqueViolation ? new UsernameTaken(cmd.username) : e))
        // Known gap (dual write): if publishing fails, the user exists in the DB but no event was
        // sent, so the read model never learns about them. The transactional outbox pattern is the
        // usual fix, and it's out of scope for this example.
        .andThen((user) => this.deps.publisher.publish(userConnected(user)))
    )
  }
}
