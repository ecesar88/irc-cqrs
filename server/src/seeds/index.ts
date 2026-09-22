import { PrismaClient } from '@PrismaClient'
import { log, PRISMA_ADAPTER } from 'src/config/prisma'
import { seedChannels as createChannels } from './channel'
import { seedUsers as createUsers } from './user'

async function main(): Promise<void> {
  const prisma = new PrismaClient({
    adapter: PRISMA_ADAPTER,
    log
  })

  await createUsers(prisma)
  await createChannels(prisma)

  await prisma.$disconnect()
}

main()
