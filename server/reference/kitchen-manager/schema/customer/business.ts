import { BaseBusinessTemplate, type Validation } from '../../../../utils/baseBusiness'
import { prisma } from '../../../services/prismaService'
import { CustomerCreateInput } from './types'

type Input = (typeof CustomerCreateInput)['$inferInput']

export class CustomerBusinessService extends BaseBusinessTemplate<Input> {
  /**
   * Enforce customer.phone uniqueness
   */
  private async validateCustomerPhoneIsUnique(input: Input) {
    const customer = await prisma.customer.findFirst({
      where: {
        phone: input.phone
      }
    })

    return !customer
  }

  validationsToBeRun: Validation<Input>[] = [
    {
      name: 'customer_phone_unique',
      validate: this.validateCustomerPhoneIsUnique,
      failMessage: 'Customer with specified phone already exist.'
    }
  ]
}

export const customerBusinessService = new CustomerBusinessService()
