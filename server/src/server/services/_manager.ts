import { projectorRunner } from '../cqrs/_shared/projection/projectorRunner'
import { initValkey, shutdownValkey, valkey } from '../cqrs/_shared/valkey'
import { LOG_LEVEL, logger } from '../../utils/logger'
import { initPrisma, shutdownPrisma } from './prismaService'

type Service = { name: string; init: () => Promise<void>; shutdown?: () => Promise<void> }

/** Started in this order and shut down in reverse, so the projector stops before Valkey closes. */
const services: Service[] = [
  { name: 'Prisma', init: initPrisma, shutdown: shutdownPrisma },
  { name: 'Valkey', init: initValkey, shutdown: shutdownValkey },
  { name: 'Projector', init: startProjector, shutdown: () => projectorRunner.stop() }
]

/**
 * Doesn't wait for the subscription: with Valkey down, PSUBSCRIBE stays queued until it's back, and
 * that mustn't keep the HTTP server from starting (commands still reach the write DB meanwhile).
 */
async function startProjector() {
  projectorRunner
    .start(valkey.sub)
    .catch((error) =>
      logger({ level: LOG_LEVEL.ERROR, message: '[📡]: Projector failed to start', object: error })
    )
}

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

  for (const { name, shutdown } of [...services].reverse()) {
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
