import { buildHTTPExecutor } from '@graphql-tools/executor-http'
import { parse } from 'graphql'
import { createCommandBus } from 'src/server/cqrs'
import type { AppContext } from 'src/server/graphql/context'
import { prisma } from 'src/server/services/prismaService'
import { createTestServer } from 'src/utils/tests/createMockServer'
import { RecordingEventPublisher } from 'src/utils/tests/recordingEventPublisher'
import { resetWriteModel } from 'src/utils/tests/resetWriteModel'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'

type MutationResult = { __typename: string; data?: unknown; message?: string }

// One server for the file. The tests change this context object before each request.
const context: Partial<AppContext> = {}
let execute: (document: string) => Promise<Record<string, MutationResult>>

beforeAll(() => {
  const yoga = createTestServer(context)
  const executor = buildHTTPExecutor({ fetch: yoga.fetch })

  execute = async (document) => {
    const response = (await executor({ document: parse(document) })) as {
      data: Record<string, MutationResult>
    }
    return response.data
  }
})

beforeEach(async () => {
  await resetWriteModel(prisma)
  context.commandBus = createCommandBus(prisma, new RecordingEventPublisher())
  context.user = await prisma.user.create({
    data: { username: 'alice', email: 'alice@example.com', password: 'not-a-real-hash' }
  })
})

afterAll(async () => {
  await resetWriteModel(prisma)
  await prisma.$disconnect()
})

const RESULT_FIELDS = `__typename ... on Error { message }`

describe('write-path mutations', () => {
  test('connectUser returns the id of the new user', async () => {
    const { connectUser } = await execute(`mutation {
      connectUser(input: { username: "bob", email: "bob@example.com", password: "password123" }) {
        ${RESULT_FIELDS}
        ... on MutationConnectUserSuccess { data }
      }
    }`)

    expect(connectUser.__typename).toBe('MutationConnectUserSuccess')
    const user = await prisma.user.findUniqueOrThrow({ where: { username: 'bob' } })
    expect(connectUser.data).toBe(user.id)
  })

  test('createChannel, joinChannel and sendMessage write through the command bus', async () => {
    const { createChannel } = await execute(`mutation {
      createChannel(input: { name: "#general", topic: "General discussion" }) {
        ${RESULT_FIELDS}
        ... on MutationCreateChannelSuccess { data }
      }
    }`)
    expect(createChannel.__typename).toBe('MutationCreateChannelSuccess')
    const channel = await prisma.channel.findUniqueOrThrow({ where: { name: '#general' } })
    expect(createChannel.data).toBe(channel.id)

    const { joinChannel } = await execute(`mutation {
      joinChannel(input: { channel: "#general" }) {
        ${RESULT_FIELDS}
        ... on MutationJoinChannelSuccess { data }
      }
    }`)
    expect(joinChannel).toEqual({ __typename: 'MutationJoinChannelSuccess', data: true })

    const { sendMessage } = await execute(`mutation {
      sendMessage(input: { channel: "#general", content: "Hello" }) {
        ${RESULT_FIELDS}
        ... on MutationSendMessageSuccess { data }
      }
    }`)
    expect(sendMessage.__typename).toBe('MutationSendMessageSuccess')
    const message = await prisma.message.findUniqueOrThrow({
      where: { id: sendMessage.data as string }
    })
    expect(message).toMatchObject({
      content: 'Hello',
      channelId: channel.id,
      authorId: context.user!.id
    })
  })

  test('returns InputValidationError for an empty message', async () => {
    const { sendMessage } = await execute(`mutation {
      sendMessage(input: { channel: "#general", content: "   " }) { ${RESULT_FIELDS} }
    }`)

    expect(sendMessage.__typename).toBe('InputValidationError')
    expect(sendMessage.message).toContain('A message must not be empty.')
  })

  test('returns BusinessError for a duplicate channel name', async () => {
    const createGeneral = `mutation {
      createChannel(input: { name: "#general" }) { ${RESULT_FIELDS} }
    }`
    await execute(createGeneral)
    const { createChannel } = await execute(createGeneral)

    expect(createChannel.__typename).toBe('BusinessError')
  })

  test('returns AuthError when the request has no user', async () => {
    context.user = null

    const { createChannel } = await execute(`mutation {
      createChannel(input: { name: "#general" }) { ${RESULT_FIELDS} }
    }`)

    expect(createChannel.__typename).toBe('AuthError')
    expect(await prisma.channel.count()).toBe(0)
  })
})
