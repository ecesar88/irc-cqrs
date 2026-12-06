import { useEngine, useErrorHandler, usePayloadFormatter } from '@envelop/core'
import { useRateLimiter } from '@envelop/rate-limiter'
import { renderGraphiQL } from '@graphql-yoga/render-graphiql'
import dotenv from 'dotenv'
import Express from 'express'
import { execute, parse, specifiedRules, subscribe, validate } from 'graphql'
import { createYoga, useLogger } from 'graphql-yoga'
import 'reflect-metadata'
// CQRS features: importing a feature registers its handlers on the buses and the projector
import './server/cqrs/user'
import { AppContext, context } from './server/graphql/context'
import { schema } from './server/graphql/schema'
import { gqlLogger } from './server/plugins/gqlLogger'
import { handleError } from './server/plugins/handleError'
import { payloadFormatter } from './server/plugins/payloadFormatter'
import { isDev } from './utils/functions'
import { initServer } from './utils/server/init'
import { shutdownServer } from './utils/server/shutdown'

dotenv.config()
;(async function bootstrap() {
  const express = Express()
  const yoga = createYoga<AppContext>({
    batching: true,
    renderGraphiQL,
    logging: 'debug',
    schema,
    context,
    disposeOnProcessTerminate: true,
    maskedErrors: !isDev(),
    plugins: [
      useEngine({
        parse,
        validate,
        specifiedRules,
        execute,
        subscribe
      }),
      useLogger(gqlLogger),
      useErrorHandler(handleError),
      usePayloadFormatter(payloadFormatter),
      useRateLimiter({
        identifyFn: (ctx) =>
          (ctx as AppContext).request.headers.get('x-forwarded-for') || 'anonymous'
      })
    ]
  })

  // Init server
  const httpServer = await initServer(express, { yoga })

  // Shutdown
  process.once('SIGINT', () => shutdownServer(httpServer, 'SIGINT'))
  process.once('SIGTERM', () => shutdownServer(httpServer, 'SIGTERM'))
})()
