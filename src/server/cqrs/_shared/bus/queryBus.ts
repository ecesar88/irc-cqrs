import type { ResultAsync } from 'neverthrow'

/** Plain data describing what the caller wants to read. */
export interface Query {
  readonly type: string
}

/** Reads from the Valkey read model only, never from the write DB. */
export interface QueryHandler<TQuery extends Query, TResult, E extends Error> {
  execute(query: TQuery): ResultAsync<TResult, E>
}

export class QueryBus {
  private readonly handlers = new Map<string, QueryHandler<any, any, any>>()

  register<TQuery extends Query, TResult, E extends Error>(
    type: string,
    handler: QueryHandler<TQuery, TResult, E>
  ): void {
    if (this.handlers.has(type)) throw new Error(`A handler is already registered for ${type}`)
    this.handlers.set(type, handler)
  }

  /** Same known limitation as CommandBus.dispatch: `TResult` and `E` are stated by the caller. */
  execute<TResult, E extends Error>(query: Query): ResultAsync<TResult, E> {
    const handler = this.handlers.get(query.type)
    if (!handler) throw new Error(`No handler registered for ${query.type}`)
    return handler.execute(query)
  }
}

export const queryBus = new QueryBus()
