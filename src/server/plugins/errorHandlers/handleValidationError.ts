import type { Response } from 'express'
import { InputValidationError } from 'src/server/graphql/schema/_errors/errors'
import { colorizeAsJSON, LOG_LEVEL, logger } from '../../../utils/logger'
import { BaseErrorHandler } from './_baseErrorHandler'

export class InputValidationErrorHandler extends BaseErrorHandler<InputValidationError> {
  handle(error: InputValidationError, _res?: Response) {
    console.log('>> ', error)
    const isValidationError = error instanceof InputValidationError

    // Log validation errors
    if (isValidationError) {
      logger({
        level: LOG_LEVEL.ERROR,
        message: '[InputValidationError] [PothosValidationError]',
        object: colorizeAsJSON(JSON.stringify(error?.errors ?? []))
      })

      return true
    }

    return false
  }
}
