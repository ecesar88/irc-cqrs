import { faker } from '@faker-js/faker'
import type { PrismaClient } from '@PrismaClient'
import { hashSync } from 'bcrypt'
import { DEV_USERNAME } from '../constants'
import { Role } from '../constants/role'
import { LOG_LEVEL, logger } from '../utils/logger'

export const DEV_USER = {
  username: DEV_USERNAME,
  email: 'dev@example.com',
  password: 'devpassword'
}

// All generated users have this password. Use any of them to log in locally
export const SEEDED_USERS_PASSWORD = 'password'

const AMOUNT_OF_USERS_TO_CREATE = 20

async function createDevelopmentUser(prisma: PrismaClient) {
  logger({ level: LOG_LEVEL.INFO, message: 'Creating the development user...' })

  return prisma.user.upsert({
    where: { username: DEV_USER.username },
    update: {},
    create: {
      username: DEV_USER.username,
      email: DEV_USER.email,
      password: hashSync(DEV_USER.password, 10),
      role: Role.DEVELOPER
    }
  })
}

async function createUsers(prisma: PrismaClient) {
  const existingUsers = await prisma.user.count({
    where: { role: { not: Role.DEVELOPER } }
  })

  if (existingUsers) {
    logger({ level: LOG_LEVEL.INFO, message: 'Users already exist. Skipping the user creation.' })
    return
  }

  const password = hashSync(SEEDED_USERS_PASSWORD, 10)
  const usernames = faker.helpers.uniqueArray(
    () => faker.internet.username().toLowerCase(),
    AMOUNT_OF_USERS_TO_CREATE
  )

  await prisma.user.createMany({
    data: usernames.map((username) => ({
      username,
      email: `${username}@example.com`,
      password,
      role: Role.USER
    })),
    skipDuplicates: true
  })
}

export async function seedUsers(prisma: PrismaClient) {
  logger({ level: LOG_LEVEL.INFO, message: 'Creating the users...' })

  await createDevelopmentUser(prisma)
  await createUsers(prisma)
}
