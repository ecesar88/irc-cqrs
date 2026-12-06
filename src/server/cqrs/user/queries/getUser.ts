import type { Redis } from 'ioredis'
import type { ResultAsync } from 'neverthrow'
import type { Query, QueryHandler } from '../../_shared/bus/queryBus'
import type { InfraError } from '../../_shared/errors'
import { fromNullable, fromValkey } from '../../_shared/result'
import { UserNotFound } from '../errors'
import { parseUserView, type UserView, userViewKey } from '../readModel'

export type GetUserError = UserNotFound | InfraError

export class GetUserQuery implements Query {
  static readonly type = 'GetUserQuery'
  readonly type = GetUserQuery.type

  constructor(readonly username: string) {}
}

/**
 * Reads only from the Valkey read model, so it keeps working with the write DB down. The flip side
 * is eventual consistency: right after connectUser succeeds, this can briefly return UserNotFound
 * until the projector has applied UserConnected.
 */
export class GetUserHandler implements QueryHandler<GetUserQuery, UserView, GetUserError> {
  constructor(private readonly valkey: Pick<Redis, 'get'>) {}

  execute(query: GetUserQuery): ResultAsync<UserView, GetUserError> {
    return fromValkey(this.valkey.get(userViewKey(query.username)))
      .andThen((raw) => fromNullable(raw, () => new UserNotFound(query.username)))
      .andThen(parseUserView)
  }
}
