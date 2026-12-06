import type { Prisma } from '@PrismaClient'
import { PrismaPg } from '@prisma/adapter-pg'
import { env } from 'src/environment/env'

export const PRISMA_ADAPTER = new PrismaPg({
  connectionString: env.DATABASE_URL
})

export const log: Prisma.LogDefinition[] = [
  { emit: 'event', level: 'query' },
  { emit: 'event', level: 'info' },
  { emit: 'event', level: 'warn' },
  { emit: 'event', level: 'error' }
]
