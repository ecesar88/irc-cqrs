import cors from 'cors'
import type { Application, RequestHandler } from 'express'
import express from 'express'
import { express as voyagerMiddleware } from 'graphql-voyager/middleware'
import { YogaServerInstance } from 'graphql-yoga'
import helmet from 'helmet'
import { PUBLIC_FOLDER_PATH } from 'src/constants'
import { helmetOptions } from 'src/constants/helmetConstants'
import { AppContext } from '../graphql/context'
import { ROUTES } from '../routes'
import { AuthMiddleware } from './AuthMiddleware'
import { HTTPLoggerMiddleware } from './HTTPLoggerMiddleware'

type Context = Record<never, never>

type MiddlewareConfig =
  | { path?: never; middleware: RequestHandler }
  | { path: string; middleware: RequestHandler }
  | { path: string; middleware: RequestHandler | YogaServerInstance<Context, AppContext> }

export type MiddlewareInitializerDependencies = {
  yoga: YogaServerInstance<any, any>
}

const getMiddlewares: (deps: MiddlewareInitializerDependencies) => MiddlewareConfig[] = (deps) => {
  const { yoga } = deps

  return [
    {
      middleware: cors({
        // origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'null'],
        origin: '*',
        credentials: true
      })
    },
    {
      middleware: helmet(helmetOptions)
    },
    { middleware: express.json() },
    {
      path: yoga.graphqlEndpoint,
      middleware: yoga
    },
    {
      path: `${ROUTES.INFO}${ROUTES.DOCS}`,
      middleware: express.static(PUBLIC_FOLDER_PATH)
    },
    {
      path: `${ROUTES.INFO}${ROUTES.DOCS}${ROUTES.VOYAGER}`,
      middleware: voyagerMiddleware({ endpointUrl: '/graphql' })
    },
    {
      middleware: HTTPLoggerMiddleware
    }
  ]
}

export function initializeMiddlewares(
  app: Application,
  middlewares: MiddlewareInitializerDependencies
) {
  getMiddlewares(middlewares).forEach(({ path, middleware: handler }) => {
    if (path) {
      app.use(path, handler)
    } else {
      app.use(handler)
    }
  })
}
