import { BaseBusinessTemplate, type Validation } from '../../../../utils/baseBusiness'
import { prisma } from '../../../services/prismaService'
import { UserCreateInput } from './types'

type Input = (typeof UserCreateInput)['$inferInput']

export class UserBusinessService extends BaseBusinessTemplate<Input> {
  /**
   * Client should only be able to create a new user if an employee exists for it
   * All system users must be employees
   */
  private async validateEmployeeExistsFirst(input: Input) {
    const employee = await prisma.employee.findFirst({
      where: {
        id: input.employeeId
      }
    })

    return !!employee
  }

  private async validateUsernameIsUnique(input: Input) {
    const user = await prisma.user.findFirst({
      where: {
        username: input.username
      }
    })

   return !user
  }

  validationsToBeRun: Validation<Input>[] = [
    {
      validate: this.validateEmployeeExistsFirst,
      failMessage: 'Employee with specified id does not exist.'
    },
    {
      validate: this.validateUsernameIsUnique,
      failMessage: 'Username is existing. Please choose another one.'
    }
  ]
}

export const userBusinessService = new UserBusinessService()
