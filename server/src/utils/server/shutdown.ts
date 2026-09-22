import type { Server as HttpServer } from 'node:http'
import { shutdownServices } from 'src/server/services/_manager'
import { LOG_LEVEL, logger } from '../logger'

let isShuttingDown = false

// Shutdown handler
export const shutdownServer = async (httpServer: HttpServer, signal: NodeJS.Signals) => {
  if (isShuttingDown) return
  isShuttingDown = true

  logger({ level: LOG_LEVEL.INFO, message: `Received ${signal}. Stopping the server...` })

  try {
    // 1. Stop the HTTP server
    httpServer.close()
    logger({ level: LOG_LEVEL.INFO, message: '🧹 The HTTP server stopped' })

    // 2. Stop the services
    await shutdownServices()
  } catch (err) {
    logger({ level: LOG_LEVEL.ERROR, message: `The server failed to stop: ${err}` })
  } finally {
    process.exitCode = 0
  }

  // 3. Exit the process
  process.exit(0)
}
