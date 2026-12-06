import { EventEmitter } from 'node:events'

/** `user:*:events` → /^user:.*:events$/ (only `*` is supported, which is all cqrs/ uses). */
function globToRegExp(pattern: string): RegExp {
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')
  return new RegExp(`^${escaped}$`)
}

/**
 * In-memory stand-in for the slice of ioredis that cqrs/ uses (GET/SET, PUBLISH, PSUBSCRIBE), so
 * the whole write → event → projection → read loop can be tested without a Valkey server.
 * Unlike real Valkey, one instance plays the pub, sub and store connections at once.
 */
export class FakeValkey extends EventEmitter {
  readonly data = new Map<string, string>()
  private readonly patterns = new Set<string>()

  async get(key: string): Promise<string | null> {
    return this.data.get(key) ?? null
  }

  async set(key: string, value: string): Promise<'OK'> {
    this.data.set(key, value)
    return 'OK'
  }

  async publish(channel: string, message: string): Promise<number> {
    let receivers = 0
    for (const pattern of this.patterns) {
      if (!globToRegExp(pattern).test(channel)) continue
      this.emit('pmessage', pattern, channel, message)
      receivers++
    }
    return receivers
  }

  async psubscribe(...patterns: string[]): Promise<number> {
    for (const pattern of patterns) this.patterns.add(pattern)
    return this.patterns.size
  }

  async punsubscribe(...patterns: string[]): Promise<number> {
    for (const pattern of patterns) this.patterns.delete(pattern)
    return this.patterns.size
  }
}
