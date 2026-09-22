import { BaseBusinessTemplate, type Validation } from '../../../../utils/baseBusiness'
import { prisma } from '../../../services/prismaService'
import { SubCategoryCreateInput } from './types'

type Input = (typeof SubCategoryCreateInput)['$inferInput']

export class SubCategoriesBusinessService extends BaseBusinessTemplate<Input> {
  /**
   * Client should only be able to create a new user if an employee exists for it
   * All system users must be employees
   */
  private async validateCategoryExists(input: Input) {
    const category = await prisma.category.findFirst({
      where: {
        id: input.categoryId
      }
    })

    return !category
  }

  validationsToBeRun: Validation<Input>[] = [
    {
      validate: this.validateCategoryExists,
      failMessage: 'Category with specified id does not exist. Necessary specify a valid category.'
    }
  ]
}

export const subCategoriesBusinessService = new SubCategoriesBusinessService()
