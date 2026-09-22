import { Prisma } from '@PrismaClient'
import { ResultAsync } from 'neverthrow'
import { DEFAULT_PAGE_SIZE } from '../constants'

export const prismaPaginate = (pageNumber?: number | null, pageSize?: number | null) => {
  return {
    ...(pageNumber && pageNumber > 0
      ? {
          skip: pageNumber === 1 ? 0 : (pageNumber - 1) * DEFAULT_PAGE_SIZE
        }
      : {}),
    take: pageSize ?? DEFAULT_PAGE_SIZE
  }
}

function isPrismaKnownRequestError(error: unknown): error is Prisma.PrismaClientKnownRequestError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as any).code === 'string'
  )
}

export function fromPrismaOrNotFound<T>(promise: Promise<T>, createNotFoundError: () => Error) {
  return ResultAsync.fromPromise(promise, (error: unknown) => {
    if (isPrismaKnownRequestError(error)) {
      if (error.code === 'P2025') {
        return createNotFoundError()
      }
    }

    if (error instanceof Error) {
      return error
    }

    // Handle thrown values that are not errors (a string, a number or other values)
    return new Error(`The code threw a value that is not an Error: ${String(error)}`)
  })
}
