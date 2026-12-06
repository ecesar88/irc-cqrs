import { Result } from 'neverthrow'
import { InfraError } from '../_shared/errors'

/**
 * The user read model in Valkey, shared by its writer (projection.ts) and its reader
 * (queries/getUser.ts).
 *
 * It's keyed by username, not by id, because that's how clients look users up (an IRC nick). The
 * write model and the event stream are keyed by id. Read models are shaped for their queries, not
 * copied from the write model, and that's one of the points of CQRS.
 */
export interface UserView {
  id: string
  username: string
  /** ISO-8601 */
  connectedAt: string
}

/** `user:<username>` → JSON-encoded UserView */
export const userViewKey = (username: string) => `user:${username}`

/** A value the projection wrote that no longer parses is a technical failure, not a domain one. */
export const parseUserView = Result.fromThrowable(
  (raw: string): UserView => JSON.parse(raw),
  (e) => new InfraError('User read model entry is corrupt', e)
)
