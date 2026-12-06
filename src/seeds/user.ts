import type { PrismaClient } from '@PrismaClient'
import { LOG_LEVEL, logger } from '../utils/logger'

const USERNAMES = ['dev_user', 'alice', 'bob', 'carol']

/**
 * Seeds IRC users straight into the write DB.
 *
 * This bypasses the command bus, so no UserConnected events are published and the Valkey read
 * model won't know these users (getUser returns UserNotFound for them). To get them into the read
 * model, call the connectUser mutation instead.
 */
export async function seedUsers(prisma: PrismaClient) {
  logger({ level: LOG_LEVEL.INFO, message: 'Seeding IRC users...' })

  for (const username of USERNAMES) {
    await prisma.user.upsert({ where: { username }, update: {}, create: { username } })
  }

  logger({ level: LOG_LEVEL.INFO, message: `Seeded ${USERNAMES.length} IRC users` })
}
