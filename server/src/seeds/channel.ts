import type { PrismaClient } from '@PrismaClient'
import { LOG_LEVEL, logger } from '../utils/logger'
import { DEV_USER } from './user'

const CHANNELS = [
  { name: '#general', topic: 'General discussion' },
  { name: '#random', topic: 'Anything goes' }
]

export async function seedChannels(prisma: PrismaClient) {
  logger({ level: LOG_LEVEL.INFO, message: 'Creating the channels...' })

  const owner = await prisma.user.findUniqueOrThrow({ where: { username: DEV_USER.username } })
  const users = await prisma.user.findMany({ select: { id: true } })

  for (const { name, topic } of CHANNELS) {
    const channel = await prisma.channel.upsert({
      where: { name },
      update: {},
      create: { name, topic, ownerId: owner.id }
    })

    await prisma.channelMember.createMany({
      data: users.map(({ id }) => ({ userId: id, channelId: channel.id })),
      skipDuplicates: true
    })
  }
}
