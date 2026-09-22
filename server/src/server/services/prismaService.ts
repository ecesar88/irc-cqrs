import { Prisma, PrismaClient } from '@PrismaClient'
import { log, PRISMA_ADAPTER } from 'src/config/prisma'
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
  adapter: PRISMA_ADAPTER,
  log
}).$extends(logMeasureTimeExtension)

/**
 * Initialize the Prisma client.
 * Connect to the database, then send a simple ping query.
 */
async function initPrisma() {
  await prisma.$connect()
  await prisma.$queryRaw`SELECT 1` // simple db ping
  logger({ level: LOG_LEVEL.INFO, message: '[💎]: Prisma Service: Connected' })
}

/**
 * Disconnect the Prisma client.
 */
async function shutdownPrisma() {
  await prisma.$disconnect()
  logger({ level: LOG_LEVEL.INFO, message: '[💎]: Prisma Service: Disconnected' })
}

export type ExtendedPrismaClient = typeof prisma

export { initPrisma, prisma, shutdownPrisma }
