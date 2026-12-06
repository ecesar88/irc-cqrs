import { Redis } from 'ioredis'
import { env } from 'src/environment/env'
import { LOG_LEVEL, logger } from 'src/utils/logger'

/**
 * Valkey connections. They're separate on purpose: a connection that has run (P)SUBSCRIBE is in
 * subscriber mode and can't run normal commands like SET or LPUSH.
 *
 * - pub:   publishes domain events (command handlers)
 * - sub:   pattern-subscribes to events (projector runner; later, GraphQL subscriptions)
 * - store: reads and writes the read model (projections write, query handlers read)
 *
 * `lazyConnect` means importing this file opens no sockets; initValkey() connects at startup.
 */
function createClient(name: string, options: { failFast: boolean }): Redis {
  const client = new Redis(env.VALKEY_URL, {
    lazyConnect: true,
    connectionName: `irc-cqrs:${name}`,
    // Request-path clients fail fast so a Valkey outage surfaces as an InfraError within a couple
    // of reconnect attempts. The subscriber waits indefinitely instead: its PSUBSCRIBE is queued
    // and sent as soon as Valkey is reachable, and ioredis re-subscribes after every reconnect.
    maxRetriesPerRequest: options.failFast ? 2 : null
  })

  // Without an 'error' listener ioredis prints "Unhandled error event" on every reconnect attempt.
  // Log once per outage instead.
  let reported = false
  client.on('error', (error) => {
    if (reported) return
    reported = true
    logger({
      level: LOG_LEVEL.WARN,
      message: `[🟥]: Valkey (${name}) unavailable, reconnecting: ${error.message}`
    })
  })
  client.on('ready', () => {
    if (reported) logger({ level: LOG_LEVEL.INFO, message: `[🟥]: Valkey (${name}) reconnected` })
    reported = false
  })

  return client
}

export const valkey = {
  pub: createClient('pub', { failFast: true }),
  sub: createClient('sub', { failFast: false }),
  store: createClient('store', { failFast: true })
}

export async function initValkey(): Promise<void> {
  const clients = Object.values(valkey)
  await Promise.all(clients.map((client) => client.connect()))
  await valkey.store.ping()
  logger({ level: LOG_LEVEL.INFO, message: '[🟥]: Valkey: Connected' })
}

export async function shutdownValkey(): Promise<void> {
  await Promise.all(
    Object.values(valkey).map(async (client) => {
      // QUIT is a command: on a client that isn't connected it would sit in the offline queue
      // (forever, for the subscriber), so just drop the socket and stop reconnecting
      if (client.status === 'ready') await client.quit()
      else client.disconnect()
    })
  )
  logger({ level: LOG_LEVEL.INFO, message: '[🟥]: Valkey: Disconnected' })
}
