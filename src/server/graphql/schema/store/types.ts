import type { Prisma } from '@PrismaClient'
import { builder } from '../../builder'

type TypeStore = Prisma.StoreGetPayload<{}>

// Object Type Store definition

export const StoreRef = builder.objectRef<TypeStore>('Store')

export const Store = StoreRef.implement({
  description: 'Store entry',
  fields: (t) => ({
    id: t.exposeString('id'),
    name: t.exposeString('name'),
  })
})

// Input Types definition

export const StoreCreateInput = builder.inputType('StoreCreateInput', {
  description: 'Store create input',
  fields: (t) => ({
    name: t.string(),
  })
})

export const StoreUpdateInput = builder.inputType('StoreUpdateInput', {
  description: 'Store update input',
  fields: (t) => ({
    id: t.string(),
    name: t.string({ required: true }),
  })
})


export const StoreBranchAddInput = builder.inputType('StoreBranchAddInput', {
  description: 'StoreBranch input add in a Store',
  fields: (t) => ({
    storeId: t.string({
      required: true
    }),
    storeBranchId: t.string({
      required: true
    })
  })
})
