import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '../../_shared/errors'
import { createEventPublisher } from '../../_shared/events/eventPublisher'
import { ProjectorRunner } from '../../_shared/projection/projectorRunner'
import { FakeValkey } from '../../_shared/testing/fakeValkey'
import {
  ConnectUserCommand,
  type ConnectUserDeps,
  ConnectUserHandler
} from '../commands/connectUser'
import { UserNotFound } from '../errors'
import { createUserProjection } from '../projection'
import { GetUserHandler, GetUserQuery } from '../queries/getUser'
import { userViewKey } from '../readModel'

vi.mock('src/utils/logger', () => ({
  LOG_LEVEL: { ERROR: 'ERROR', WARN: 'WARN', INFO: 'INFO', DEBUG: 'DEBUG' },
  logger: vi.fn()
}))

/**
 * The whole user loop, wired like cqrs/user/index.ts but with an in-memory write DB and Valkey:
 *
 *   ConnectUserCommand → handler → DB → UserConnected on `user:<id>:events`
 *     → projector → `user:<username>` in Valkey → GetUserQuery
 */
describe('user CQRS pipeline', () => {
  let valkey: FakeValkey
  let projector: ProjectorRunner
  let connectUser: ConnectUserHandler
  let getUser: GetUserHandler

  beforeEach(async () => {
    valkey = new FakeValkey()

    const db = {
      user: {
        create: vi.fn(async ({ data }: { data: { username: string } }) => ({
          id: 'u1',
          username: data.username,
          createdAt: new Date('2026-12-06T12:00:00.000Z')
        }))
      }
    } as unknown as ConnectUserDeps['db']

    connectUser = new ConnectUserHandler({ db, publisher: createEventPublisher(valkey) })
    getUser = new GetUserHandler(valkey)

    projector = new ProjectorRunner()
    projector.register(createUserProjection(valkey))
    await projector.start(valkey)
  })

  it('makes a connected user readable through the query, once projected', async () => {
    expect((await connectUser.execute(new ConnectUserCommand('alice'))).isOk()).toBe(true)
    await projector.drain()

    const user = (await getUser.execute(new GetUserQuery('alice')))._unsafeUnwrap()

    expect(user).toEqual({ id: 'u1', username: 'alice', connectedAt: '2026-12-06T12:00:00.000Z' })
  })

  it('returns UserNotFound for a nick that never connected', async () => {
    const error = (await getUser.execute(new GetUserQuery('nobody')))._unsafeUnwrapErr()

    expect(error).toBeInstanceOf(UserNotFound)
  })

  it('treats a corrupt read model entry as InfraError, not UserNotFound', async () => {
    await valkey.set(userViewKey('alice'), '{oops')

    const error = (await getUser.execute(new GetUserQuery('alice')))._unsafeUnwrapErr()

    expect(error).toBeInstanceOf(InfraError)
  })

  it('stops projecting after the projector is stopped', async () => {
    await projector.stop()

    await connectUser.execute(new ConnectUserCommand('alice'))

    expect(valkey.data.has(userViewKey('alice'))).toBe(false)
  })
})
