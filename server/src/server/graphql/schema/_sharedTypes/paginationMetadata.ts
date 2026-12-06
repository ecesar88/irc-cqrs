import type { PaginationMetadata as PaginationMetadataType } from 'src/utils/types/shared'
import { builder } from '../../builder'

export const PaginationMetadataRef = builder.objectRef<PaginationMetadataType>('PaginationMetadata')

export const PaginationMetadataObject = PaginationMetadataRef.implement({
  description: 'Pagination data for a list of records.',
  fields: (t) => ({
    totalRecords: t.exposeInt('totalRecords', {
      description: 'The total number of records.'
    }),
    currentPage: t.exposeInt('currentPage', {
      description: 'The number of the current page.'
    }),
    totalPages: t.exposeInt('totalPages', {
      description: 'The total number of pages.'
    })
  })
})
