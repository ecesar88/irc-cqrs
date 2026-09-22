import { LOG_LEVEL, logger } from '../../utils/logger'
import { initPrisma, shutdownPrisma } from './prismaService'

type Service = { name: string; init: () => Promise<void>; shutdown?: () => Promise<void> }
const services: Service[] = [{ name: 'Prisma', init: initPrisma, shutdown: shutdownPrisma }]

export async function initServices() {
  logger({
    level: LOG_LEVEL.INFO,
    message: `[🧩]: Initializing the services...`
  })

  for (const { name, init } of services) {
    try {
      logger({
        level: LOG_LEVEL.INFO,
        message: `[🧩]: Initializing the ${name} service`
      })

      await init()
    } catch (error) {
      logger({
        level: LOG_LEVEL.ERROR,
        message: `[🧩]: The ${name} service failed to initialize`,
        object: String(error)
      })
    }
  }

  logger({
    level: LOG_LEVEL.INFO,
    message: '[🧩]: All services are ready'
  })
}

export async function shutdownServices() {
  logger({
    level: LOG_LEVEL.INFO,
    message: `[🧩]: Stopping the services...`
  })

  for (const { name, shutdown } of services) {
    if (!shutdown) continue

    try {
      logger({
        level: LOG_LEVEL.INFO,
        message: `[🧩]: Stopping the ${name} service`
      })

      await shutdown()
    } catch (error) {
      logger({
        level: LOG_LEVEL.ERROR,
        message: `[🧩]: The ${name} service failed to stop`,
        object: String(error)
      })
    }
  }

  logger({
    level: LOG_LEVEL.INFO,
    message: '[🧩]: All services stopped'
  })
}
