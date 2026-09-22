import { validatorCPF } from 'src/utils/validations/CPF'
import { BaseBusinessTemplate, type Validation } from '../../../../utils/baseBusiness'
import { prisma } from '../../../services/prismaService'
import { EmployeeCreateInput } from './types'

type Input = (typeof EmployeeCreateInput)['$inferInput']

export class EmployeeBusinessService extends BaseBusinessTemplate<Input> {
  /**
   * Client should only be able to create a new user if an employee exists for it
   * All system users must be employees
   */
  private async validateEmployeeExists(input: Input) {
    const employee = await prisma.employee.findFirst({
      where: {
        cpf: input.cpf
      }
    })

    return !employee
  }

  private async employeeIsCPFValid(input: Input) {
    const isValid = validatorCPF(input.cpf)

    return isValid
  }

  validationsToBeRun: Validation<Input>[] = [
    {
      validate: this.validateEmployeeExists,
      failMessage: 'Employee with specified CPF already exist.'
    },
    {
      validate: this.employeeIsCPFValid,
      failMessage: 'The CPF provided is not valid.'
    }
  ]
}

export const employeeBusinessService = new EmployeeBusinessService()
