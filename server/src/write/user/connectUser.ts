import { hash } from 'bcrypt'
import { Role } from 'src/constants/role'
import type { Command, CommandHandler } from 'src/cqrs/command'
import type { EventPublisher } from 'src/cqrs/event'
import { userConnected } from 'src/events/userEvents'
import { BusinessError } from 'src/server/graphql/schema/_errors/errors'
import type { WriteDb } from '../writeDb'

const PASSWORD_HASH_ROUNDS = 10

// Registers a new user account
export class ConnectUserCommand implements Command {
  static readonly type = 'ConnectUserCommand'
  readonly type = ConnectUserCommand.type

  constructor(
    readonly payload: { userId: string; username: string; email: string; password: string }
  ) {}
}

export class ConnectUserHandler implements CommandHandler<ConnectUserCommand> {
  constructor(
    private readonly db: WriteDb,
    private readonly events: EventPublisher
  ) {}

  async execute({ payload }: ConnectUserCommand): Promise<void> {
    const { userId, username, email, password } = payload

    const existingUsers = await this.db.user.findMany({
      where: { OR: [{ username }, { email }] },
      select: { username: true, email: true }
    })

    const failures: { name: string; failMessage: string }[] = []

    if (existingUsers.some((user) => user.username === username)) {
      failures.push({
        name: 'username_unique',
        failMessage: 'A user with this username already exists.'
      })
    }

    if (existingUsers.some((user) => user.email === email)) {
      failures.push({
        name: 'email_unique',
        failMessage: 'A user with this email address already exists.'
      })
    }

    if (failures.length) throw new BusinessError(false, failures)

    await this.db.user.create({
      data: {
        id: userId,
        username,
        email,
        password: await hash(password, PASSWORD_HASH_ROUNDS),
        role: Role.USER
      }
    })

    // The event never contains the password
    await this.events.publish(userConnected({ userId, username }))
  }
}
