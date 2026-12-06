import { Prisma } from '@PrismaClient'
import { errAsync, okAsync } from 'neverthrow'
import { describe, expect, it, vi } from 'vitest'
import { InfraError } from '../../_shared/errors'
import type { EventPublisher } from '../../_shared/events/eventPublisher'
import {
  ConnectUserCommand,
  type ConnectUserDeps,
  ConnectUserHandler
} from '../commands/connectUser'
import { UsernameTaken } from '../errors'
import { USER_CONNECTED } from '../events'

const createdAt = new Date('2026-12-06T12:00:00.000Z')

function setup(create: () => Promise<unknown>) {
  const db = { user: { create: vi.fn(create) } } as unknown as ConnectUserDeps['db']
  const publish = vi.fn<EventPublisher['publish']>(() => okAsync(undefined))
  const handler = new ConnectUserHandler({ db, publisher: { publish } })
  return { db, publish, handler }
}

describe('ConnectUserHandler', () => {
  it('stores the user and publishes UserConnected on its stream', async () => {
    const { db, publish, handler } = setup(async () => ({ id: 'u1', username: 'alice', createdAt }))

    const result = await handler.execute(new ConnectUserCommand('alice'))

    expect(result.isOk()).toBe(true)
    expect(db.user.create).toHaveBeenCalledWith({ data: { username: 'alice' } })
    expect(publish).toHaveBeenCalledWith(
      expect.objectContaining({
        type: USER_CONNECTED,
        stream: 'user:u1',
        data: { userId: 'u1', username: 'alice', connectedAt: createdAt.toISOString() }
      })
    )
  })

  it('promotes a unique violation to UsernameTaken and publishes nothing', async () => {
    const { publish, handler } = setup(async () => {
      throw new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '7.4.2'
      })
    })

    const error = (await handler.execute(new ConnectUserCommand('alice')))._unsafeUnwrapErr()

    expect(error).toBeInstanceOf(UsernameTaken)
    expect((error as UsernameTaken).username).toBe('alice')
    expect(publish).not.toHaveBeenCalled()
  })

  it('returns other DB failures as InfraError (masked for the client)', async () => {
    const { handler } = setup(async () => {
      throw new Error('SQLITE_BUSY')
    })

    const error = (await handler.execute(new ConnectUserCommand('alice')))._unsafeUnwrapErr()

    expect(error).toBeInstanceOf(InfraError)
    expect(error).not.toBeInstanceOf(UsernameTaken)
  })

  it('returns a publish failure as InfraError', async () => {
    const { publish, handler } = setup(async () => ({ id: 'u1', username: 'alice', createdAt }))
    publish.mockReturnValue(errAsync(new InfraError('Valkey down')))

    const error = (await handler.execute(new ConnectUserCommand('alice')))._unsafeUnwrapErr()

    expect(error).toBeInstanceOf(InfraError)
  })
})
