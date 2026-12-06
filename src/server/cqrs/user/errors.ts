import { DomainError } from '../_shared/errors'

export class UsernameTaken extends DomainError {
  readonly code = 'USERNAME_TAKEN'

  constructor(readonly username: string) {
    super(`Username "${username}" is already taken`)
  }
}

export class UserNotFound extends DomainError {
  readonly code = 'USER_NOT_FOUND'

  constructor(readonly username: string) {
    super(`User "${username}" was not found`)
  }
}
