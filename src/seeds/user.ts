import { fakerPT_BR as faker } from '@faker-js/faker'
import { PrismaClient } from '@PrismaClient'
import { hashSync } from 'bcrypt'
import { nanoid } from 'nanoid'
import { randomInt } from 'node:crypto'
import { prisma } from 'src/server/services/prismaService'
import { Role } from '../constants/role'
import { LOG_LEVEL, logger } from '../utils/logger'

async function createDevelopmentUser(prisma: PrismaClient) {
  logger({ level: LOG_LEVEL.INFO, message: 'Creating development user...' })

  const developerUserExists = await prisma.user.findFirst({
    where: {
      role: Role.DEVELOPER
    }
  })

  if (developerUserExists) {
    logger({ level: LOG_LEVEL.INFO, message: 'Developer user already exists, skipping...' })
    return developerUserExists
  }

  return await prisma.user.create({
    data: {
      name: 'Admin',
      email: 'admin@admin.com',
      password: hashSync('devpassword', 10),
      phone: '+5500000000000',
      username: 'dev_user',
      createdAt: new Date(),
      role: Role.DEVELOPER
    }
  })
}

/**
 *
 * ????????????????????????????????????????????????????
 *
 */
function normalizeString(str: string) {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z]/g, '')
    .toLowerCase()
}

function sortedRole() {
  const number = randomInt(0, 2)
  switch (number) {
    case 0:
      return Role.MANAGER
    case 1:
      return Role.USER
  }
}

async function generatedNameAndSurname(): Promise<{
  first_name: string
  last_name: string
  username: string
} | null> {
  let userNameExists
  let first_name = ''
  let last_name = ''
  let username = ''
  let attempts = 0
  const MAX_ATTEMPTS = 10

  while (attempts < MAX_ATTEMPTS) {
    first_name = normalizeString(faker.person.firstName().toString())
    last_name = normalizeString(faker.person.lastName().toString())

    username = `${first_name}_${last_name}_${nanoid(5)}`

    userNameExists = await prisma.user.findUnique({
      where: {
        username
      }
    })
    if (!userNameExists) {
      return { first_name, last_name, username }
    }
    attempts++
  }
  return null
}

async function createUsers(prisma: PrismaClient) {

  const userExists = await prisma.user.findFirst({
    where: {
      role: {
        not: Role.DEVELOPER
      }
    }
  })

  if (userExists) {
    logger({ level: LOG_LEVEL.INFO, message: 'Developer user already exist, skipping...' })
  }

  const AMOUNT_OF_USERS_TO_CREATE = 20

  await Promise.all(
    Array.from({ length: AMOUNT_OF_USERS_TO_CREATE }).map(async (_) => {
      const userData = await generatedNameAndSurname()

      if (!userData) {
        logger({
          level: LOG_LEVEL.WARN,
          message:
            'Could not generate a unique username after maximum attempts. Skipping user creation.'
        })
        return
      }

      const { first_name, last_name, username } = userData

      try {
        return await prisma.user.create({
          data: {
            name: `${first_name} ${last_name}`,
            email: faker.internet.email({ firstName: first_name, lastName: last_name }).toString(),
            password: hashSync(first_name, 10),
            phone: faker.phone.number(),
            username: username,
            createdAt: new Date(),
            role: sortedRole()
          }
        })
      } catch (error: any) {
        if (error.code === 'P2002') {
          logger({
            level: LOG_LEVEL.WARN,
            message: 'Username already exists (race condition). Skipping.'
          })
          return
        }
      }
    })
  )
}

export async function seedUsers(prisma: PrismaClient) {
  logger({ level: LOG_LEVEL.INFO, message: 'Creating users...' })

  await createDevelopmentUser(prisma)
  await createUsers(prisma)
}
