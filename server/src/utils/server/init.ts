import { Application } from 'express-serve-static-core'
import figlet from 'figlet'
import nodeColorLog from 'node-color-log'
import { Server } from 'node:http'
import { env } from 'src/environment/env'
import {
  initializeMiddlewares,
  MiddlewareInitializerDependencies
} from 'src/server/middleware/initializeMiddlewares'
import { initializerRouter } from 'src/server/routes/initializerRouter'
import { LOG_LEVEL, logger } from '../logger'
import { printRouteTable } from '../printRouteTable'
import { initServices } from 'src/server/services/_manager'

export async function initServer(
  express: Application,
  middlewares: MiddlewareInitializerDependencies
): Promise<Server> {
  const SERVER_PORT = env.SERVER_PORT
  const SERVER_HOSTNAME = env.SERVER_HOSTNAME
  const APP_NAME = env.APP_NAME

  // Initialize the standalone and integration services
  await initServices()

  initializeMiddlewares(express, middlewares)
  initializerRouter(express)

  return express.listen(SERVER_PORT, SERVER_HOSTNAME, () => {
    figlet(
      APP_NAME,
      {
        width: 80,
        whitespaceBreak: true
      },
      (_, fig) => {
        logger({
          level: LOG_LEVEL.INFO,
          message: `[🚀]: The server is ready on ${SERVER_HOSTNAME}:${SERVER_PORT}`
        })

        nodeColorLog.color('yellow').log(fig)

        printRouteTable(express)
      }
    )
  })
}
