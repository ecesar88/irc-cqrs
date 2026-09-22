import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import chalk from 'chalk'
import { env } from 'src/environment/env'
import { LogDefinition } from 'src/prisma/generated/internal/prismaNamespace'
import { LOG_LEVEL, logger } from 'src/utils/logger'

export const PRISMA_SQLITE_ADAPTER = new PrismaBetterSqlite3({
  url: env.DATABASE_URL,
  fileMustExist: false,
  verbose: (queryMsg: any) => {
    const message = `${chalk.bgYellow.black('[PrismaBetterSqlite3]')} ${chalk.blue('prisma:query')}\n${queryMsg}`

    logger({
      level: LOG_LEVEL.DEBUG,
      message
    })

    return queryMsg
  }
})

// export const PRISMA_POSTGRES_ADAPTER = new PrismaPg({
//   connectionString: env.DATABASE_URL
// })

export const log: LogDefinition[] = [
  { emit: 'event', level: 'query' },
  { emit: 'event', level: 'info' },
  { emit: 'event', level: 'warn' },
  { emit: 'event', level: 'error' }
]
