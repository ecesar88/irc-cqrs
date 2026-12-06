import { createYoga } from 'graphql-yoga'
import { errAsync, okAsync } from 'neverthrow'
import { commandBus } from 'src/server/cqrs/_shared/bus/commandBus'
import { queryBus } from 'src/server/cqrs/_shared/bus/queryBus'
import { InfraError } from 'src/server/cqrs/_shared/errors'
import { ConnectUserCommand } from 'src/server/cqrs/user/commands/connectUser'
import { UsernameTaken } from 'src/server/cqrs/user/errors'
import { GetUserQuery } from 'src/server/cqrs/user/queries/getUser'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { builder } from '../../../builder'

import '../../_errors/errors'
import '../../_errors/objects'
import '../operations'
import '../types'

vi.mock('src/utils/logger', () => ({
  LOG_LEVEL: { ERROR: 'ERROR', WARN: 'WARN', INFO: 'INFO', DEBUG: 'DEBUG' },
  logger: vi.fn(),
  colorizeAsJSON: (value: unknown) => value
}))

/*
 * Exercises the transport contract only: the buses get stub handlers, so no DB or Valkey. What's
 * checked is how resolvers translate args and how Results come out as GraphQL.
 */

const connectUser = vi.fn((cmd: ConnectUserCommand) =>
  cmd.username === 'taken' ? errAsync(new UsernameTaken(cmd.username)) : okAsync(undefined)
)
const getUser = vi.fn((query: GetUserQuery) =>
  query.username === 'broken'
    ? errAsync(new InfraError('Valkey down', new Error('ECONNREFUSED')))
    : okAsync({ id: 'u1', username: query.username, connectedAt: '2026-12-06T12:00:00.000Z' })
)

let yoga: ReturnType<typeof createYoga>

beforeAll(() => {
  commandBus.register(ConnectUserCommand.type, { execute: connectUser })
  queryBus.register(GetUserQuery.type, { execute: getUser })

  builder.queryType({})
  builder.mutationType({})
  yoga = createYoga({ schema: builder.toSchema(), maskedErrors: true, logging: false })
})

async function graphql(query: string, variables: Record<string, unknown>) {
  const response = await yoga.fetch('http://localhost/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables })
  })
  return response.json()
}

const CONNECT_USER = /* GraphQL */ `
  mutation ($username: String!) {
    connectUser(username: $username) {
      __typename
      ... on MutationConnectUserSuccess {
        data
      }
      ... on UsernameTaken {
        code
        message
        username
      }
      ... on InputValidationError {
        message
      }
    }
  }
`

const GET_USER = /* GraphQL */ `
  query ($username: String!) {
    getUser(username: $username) {
      __typename
      ... on QueryGetUserSuccess {
        data {
          id
          username
          connectedAt
        }
      }
      ... on UserNotFound {
        code
        username
      }
    }
  }
`

describe('connectUser', () => {
  it('dispatches ConnectUserCommand and returns true', async () => {
    const { data } = await graphql(CONNECT_USER, { username: 'alice' })

    expect(data.connectUser).toEqual({ __typename: 'MutationConnectUserSuccess', data: true })
    expect(connectUser).toHaveBeenLastCalledWith(expect.objectContaining({ username: 'alice' }))
  })

  it('returns UsernameTaken as a union member', async () => {
    const { data } = await graphql(CONNECT_USER, { username: 'taken' })

    expect(data.connectUser).toEqual({
      __typename: 'UsernameTaken',
      code: 'USERNAME_TAKEN',
      message: 'Username "taken" is already taken',
      username: 'taken'
    })
  })

  it('rejects a malformed nick before it reaches the bus', async () => {
    connectUser.mockClear()

    const { data } = await graphql(CONNECT_USER, { username: 'No Spaces!' })

    expect(data.connectUser.__typename).toBe('InputValidationError')
    expect(connectUser).not.toHaveBeenCalled()
  })
})

describe('getUser', () => {
  it('returns the user from the query handler', async () => {
    const { data } = await graphql(GET_USER, { username: 'alice' })

    expect(data.getUser).toEqual({
      __typename: 'QueryGetUserSuccess',
      data: { id: 'u1', username: 'alice', connectedAt: '2026-12-06T12:00:00.000Z' }
    })
  })

  it('masks an InfraError instead of leaking it to the client', async () => {
    const body = await graphql(GET_USER, { username: 'broken' })

    expect(body.data).toEqual({ getUser: null })
    expect(body.errors[0].message).toBe('Unexpected error.')
    expect(JSON.stringify(body)).not.toContain('ECONNREFUSED')
  })
})
