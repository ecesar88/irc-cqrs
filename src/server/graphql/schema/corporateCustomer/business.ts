import { BaseBusinessTemplate, type Validation } from '../../../../utils/baseBusiness'
import { prisma } from '../../../services/prismaService'
import { CustomerCNPJCreateInput } from './types'
import { validatorCNPJ } from 'src/utils/validations/CNPJ'

type Input = (typeof CustomerCNPJCreateInput)['$inferInput']

export class CustomerBusinessService extends BaseBusinessTemplate<Input> {
  /**
   * Client should only be able to create a new user if an employee exists for it
   * All system users must be employees
   */
  private async validateCustomerCNPJExists(input: Input) {
    const customer = await prisma.customerCNPJ.findFirst({
      where: {
        cnpj: input.cnpj
      }
    })

    // se achar retorna true, se não achar retorna false
    return !!customer
  }

  private async customerIsCNPJValid(input: Input) {
    const isValid = validatorCNPJ(input.cnpj)

    return isValid
  }

  validationsToBeRun: Validation<Input>[] = [
    {
      validate: this.validateCustomerCNPJExists,
      failMessage: 'Customer with specified CNPJ already exist.'
    },
    {
      validate: this.customerIsCNPJValid,
      failMessage: 'The CNPJ provided is not valid.'
    }
  ]
}

export const customerBusinessService = new CustomerBusinessService()
