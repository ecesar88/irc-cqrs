import { validatorCPF } from 'src/utils/validations/CPF'
import { BaseBusinessTemplate, type Validation } from '../../../../utils/baseBusiness'
import { prisma } from '../../../services/prismaService'
import { CustomerCPFCreateInput } from './types'

type Input = (typeof CustomerCPFCreateInput)['$inferInput']

export class CustomerBusinessService extends BaseBusinessTemplate<Input> {
  /**
   * Client should only be able to create a new user if an employee exists for it
   * All system users must be employees
   */
  private async validateCustomerExists(input: Input) {
    const customer = await prisma.customerCPF.findFirst({
      where: {
        cpf: input.cpf
      }
    })

    // se achar retorna true, se não achar retorna false
    return !!customer
  }

  private async customerIsCPFValid(input: Input) {
    const isValid = validatorCPF(input.cpf)

    return isValid
  }

  validationsToBeRun: Validation<Input>[] = [
    {
      validate: this.validateCustomerExists,
      failMessage: 'Customer with specified CPF already exist.'
    },
    {
      validate: this.customerIsCPFValid,
      failMessage: 'The CPF provided is not valid.'
    }
  ]
}

export const customerBusinessService = new CustomerBusinessService()
