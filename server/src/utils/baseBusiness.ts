import { err, ok, type Result } from 'neverthrow'
import { BusinessError } from '../server/graphql/schema/_errors/errors'
import { unwrapResult } from './neverthrow'

export type Validation<T extends object> = {
  name: string
  failMessage?: string
  validate: (this: unknown, entity: T) => Promise<boolean> | boolean
}

export type ValidationResult = Array<{
  failMessage?: string
  success: boolean
  name: string
}>

// Possible addition: a "runIf" condition, for example:
// {
//   name: 'customer_phone_unique',
//   validate: this.validateCustomerPhoneIsUnique,
//   failMessage: 'Customer already exists',
//   runIf: (input) => input.phone != null
// }

export interface BaseBusinessService<T extends object> {
  validationsToBeRun: Array<Validation<T>>
  validate(entity: T): Promise<Result<true, BusinessError>>
}

export abstract class BaseBusinessTemplate<T extends object> implements BaseBusinessService<T> {
  abstract validationsToBeRun: Array<Validation<T>>



  async validate(entity: T): Promise<Result<true, BusinessError>> {
    const validationsRun = await Promise.all(
      this.validationsToBeRun.map(async (validation) => {
        const result = await validation.validate.call(this, entity)

        return {
          name: validation.name ?? 'anonymous_validation',
          success: result,
          failMessage: validation.failMessage ?? 'The input does not satisfy this validation rule.'
        }
      })
    )

    const allvalidationsPassed = validationsRun.every((vl) => vl.success)

    if (!allvalidationsPassed) {
      const failures = validationsRun.filter((vl) => !vl.success)
      return err(new BusinessError(false, failures))
    }

    return ok(true)
  }
}

export async function runBusinessValidation<T extends object>(
  service: BaseBusinessTemplate<T>,
  input: T
) {
  return unwrapResult(await service.validate(input))
}
