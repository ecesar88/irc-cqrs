import type { PaginationMetadata as PaginationMetadataType } from 'src/utils/types/shared'
import { builder } from '../../builder'

export const PaginationMetadataRef = builder.objectRef<PaginationMetadataType>('PaginationMetadata')

export const PaginationMetadataObject = PaginationMetadataRef.implement({
  description: 'Pagination Metadata',
  fields: (t) => ({
    totalRecords: t.exposeInt('totalRecords', {
      description: 'Total number of records'
    }),
    currentPage: t.exposeInt('currentPage', {
      description: 'Current page number'
    }),
    totalPages: t.exposeInt('totalPages', {
      description: 'Total number of pages'
    })
  })
})
