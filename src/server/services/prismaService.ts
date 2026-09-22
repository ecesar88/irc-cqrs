import { Prisma, PrismaClient } from '@PrismaClient'
import { log, PRISMA_SQLITE_ADAPTER } from 'src/config/prisma'
import { LOG_LEVEL, logger } from '../../utils/logger'

const logMeasureTimeExtension = Prisma.defineExtension({
  name: 'log-measure-time',
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        const start = Date.now()
        const result = await query(args)

        console.log(`[LOGGING] ${model}.${operation}: ${Date.now() - start}ms`)
        return result
      }
    }
  }
})

const prisma = new PrismaClient({
  // adapter: shouldUseSqlite ? PRISMA_SQLITE_ADAPTER : PRISMA_POSTGRES_ADAPTER,
  adapter: PRISMA_SQLITE_ADAPTER,
  log
}).$extends(logMeasureTimeExtension)

/**
 * Initialize the Prisma client.
 * Connects to the database and performs a simple ping.
 */
async function initPrisma() {
  await prisma.$connect()
  await prisma.$queryRaw`SELECT 1` // simple db ping
  logger({ level: LOG_LEVEL.INFO, message: '[💎]: Prisma Service: Connected' })
}

/**
 * Shutdown the Prisma client.
 */
async function shutdownPrisma() {
  await prisma.$disconnect()
  logger({ level: LOG_LEVEL.INFO, message: '[💎]: Prisma Service: Disconnected' })
}

export type ExtendedPrismaClient = typeof prisma

export { initPrisma, prisma, shutdownPrisma }
