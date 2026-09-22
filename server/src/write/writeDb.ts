import type { ExtendedPrismaClient } from 'src/server/services/prismaService'

// The Prisma client that the command handlers use.
// Only the write side can use it. Resolvers and the read side must not import it.
export type WriteDb = ExtendedPrismaClient
