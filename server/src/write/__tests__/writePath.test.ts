import { compare } from 'bcrypt'
import { randomUUID } from 'node:crypto'
import type { CommandBus } from 'src/cqrs/commandBus'
import { createCommandBus } from 'src/server/cqrs'
import { BusinessError, RecordNotFoundError } from 'src/server/graphql/schema/_errors/errors'
import { prisma } from 'src/server/services/prismaService'
import { RecordingEventPublisher } from 'src/utils/tests/recordingEventPublisher'
import { resetWriteModel } from 'src/utils/tests/resetWriteModel'
import { afterAll, beforeEach, describe, expect, test } from 'vitest'
import { CreateChannelCommand } from '../channel/createChannel'
import { JoinChannelCommand } from '../channel/joinChannel'
import { SendMessageCommand } from '../message/sendMessage'
import { ConnectUserCommand } from '../user/connectUser'

let events: RecordingEventPublisher
let bus: CommandBus

beforeEach(async () => {
  await resetWriteModel(prisma)
  events = new RecordingEventPublisher()
  bus = createCommandBus(prisma, events)
})

afterAll(async () => {
  await resetWriteModel(prisma)
  await prisma.$disconnect()
})

async function connectUser(username: string): Promise<string> {
  const userId = randomUUID()
  await bus.dispatch(
    new ConnectUserCommand({
      userId,
      username,
      email: `${username}@example.com`,
      password: 'password123'
    })
  )
  return userId
}

async function createChannel(name: string, ownerId: string): Promise<string> {
  const channelId = randomUUID()
  await bus.dispatch(new CreateChannelCommand({ channelId, name, topic: null, ownerId }))
  return channelId
}

describe('ConnectUserCommand', () => {
  test('creates the user with a hashed password and publishes UserConnectedEvent', async () => {
    const userId = await connectUser('alice')

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } })
    expect(user.username).toBe('alice')
    expect(user.role).toBe('USER')
    expect(user.password).not.toBe('password123')
    expect(await compare('password123', user.password)).toBe(true)

    expect(events.types()).toEqual(['UserConnectedEvent'])
    expect(events.events[0].data).toEqual({ userId, username: 'alice' })
  })

  test('rejects a username that already exists', async () => {
    await connectUser('alice')

    const duplicate = new ConnectUserCommand({
      userId: randomUUID(),
      username: 'alice',
      email: 'other@example.com',
      password: 'password123'
    })

    await expect(bus.dispatch(duplicate)).rejects.toBeInstanceOf(BusinessError)
    expect(await prisma.user.count()).toBe(1)
    expect(events.types()).toEqual(['UserConnectedEvent'])
  })
})

describe('CreateChannelCommand', () => {
  test('creates the channel, adds the owner as a member, and publishes two events', async () => {
    const ownerId = await connectUser('alice')
    const channelId = await createChannel('#general', ownerId)

    const channel = await prisma.channel.findUniqueOrThrow({ where: { id: channelId } })
    expect(channel).toMatchObject({ name: '#general', ownerId })

    const members = await prisma.channelMember.findMany({ where: { channelId } })
    expect(members.map((member) => member.userId)).toEqual([ownerId])

    expect(events.types()).toEqual(['UserConnectedEvent', 'ChannelCreatedEvent', 'UserJoinedEvent'])
  })

  test('rejects a channel name that already exists', async () => {
    const ownerId = await connectUser('alice')
    await createChannel('#general', ownerId)

    await expect(createChannel('#general', ownerId)).rejects.toBeInstanceOf(BusinessError)
    expect(await prisma.channel.count()).toBe(1)
  })
})

describe('JoinChannelCommand', () => {
  test('adds the user to the channel and publishes UserJoinedEvent', async () => {
    const ownerId = await connectUser('alice')
    const userId = await connectUser('bob')
    const channelId = await createChannel('#general', ownerId)

    await bus.dispatch(new JoinChannelCommand({ channelName: '#general', userId }))

    const membership = await prisma.channelMember.findUnique({
      where: { userId_channelId: { userId, channelId } }
    })
    expect(membership).not.toBeNull()
    expect(events.events.at(-1)).toMatchObject({
      type: 'UserJoinedEvent',
      data: { channelId, channelName: '#general', userId }
    })
  })

  test('does nothing when the user is already a member', async () => {
    const ownerId = await connectUser('alice')
    await createChannel('#general', ownerId)
    const eventCount = events.events.length

    await bus.dispatch(new JoinChannelCommand({ channelName: '#general', userId: ownerId }))

    expect(await prisma.channelMember.count()).toBe(1)
    expect(events.events.length).toBe(eventCount)
  })

  test('rejects a channel that does not exist', async () => {
    const userId = await connectUser('bob')

    await expect(
      bus.dispatch(new JoinChannelCommand({ channelName: '#missing', userId }))
    ).rejects.toBeInstanceOf(RecordNotFoundError)
  })
})

describe('SendMessageCommand', () => {
  test('stores the message and publishes MessageSentEvent', async () => {
    const ownerId = await connectUser('alice')
    const channelId = await createChannel('#general', ownerId)
    const messageId = randomUUID()

    await bus.dispatch(
      new SendMessageCommand({
        messageId,
        channelName: '#general',
        authorId: ownerId,
        content: 'Hello'
      })
    )

    const message = await prisma.message.findUniqueOrThrow({ where: { id: messageId } })
    expect(message).toMatchObject({ content: 'Hello', channelId, authorId: ownerId })

    expect(events.events.at(-1)).toMatchObject({
      type: 'MessageSentEvent',
      data: {
        messageId,
        channelId,
        channelName: '#general',
        authorId: ownerId,
        content: 'Hello',
        createdAt: message.createdAt.toISOString()
      }
    })
  })

  test('rejects a message from a user who is not a member', async () => {
    const ownerId = await connectUser('alice')
    const outsiderId = await connectUser('mallory')
    await createChannel('#general', ownerId)

    const command = new SendMessageCommand({
      messageId: randomUUID(),
      channelName: '#general',
      authorId: outsiderId,
      content: 'Hello'
    })

    await expect(bus.dispatch(command)).rejects.toBeInstanceOf(BusinessError)
    expect(await prisma.message.count()).toBe(0)
  })
})
