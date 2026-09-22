import type { Prisma } from '@PrismaClient'
import z from 'zod'
import { builder } from '../../builder'
import { country } from 'brasilapi-js/dist/routes/ibge'

/* --- Interface Definitions --- */

type TypeAddress = Prisma.AddressGetPayload<Record<never, never>>

/* --- Object Definitions --- */

export const AddressRef = builder.objectRef<TypeAddress>('Address')

export const Address = AddressRef.implement({
  description: 'Address',
  fields: (t) => ({
    id: t.exposeString('id'),
    name: t.exposeString('name'),
    street: t.exposeString('street'),
    number: t.exposeString('number'),
    neighborhood: t.exposeString('neighborhood'),
    complement: t.exposeString('complement'),
    zipCode: t.exposeString('zipCode'),
    city: t.exposeString('city'),
    state: t.exposeString('state'),
    country: t.exposeString('country')
  })
})

/* --- Input Definitions --- */

export const AddressCreateInput = builder.inputType('AddressCreateInput', {
  fields: (t) => ({
    name: t.string(),
    street: t.string(),
    number: t.string(),
    neighborhood: t.string(),
    complement: t.string({ required: false }),
    zipCode: t.string(),
    city: t.string(),
    state: t.string(),
    country: t.string()
  })
})


export const AddressUpdateInputFields = builder.inputType('AddressUpdateInputFields', {
  fields: (t) => ({
    name: t.string({ required: false }),
    street: t.string({ required: false }),
    number: t.string({ required: false }),
    neighborhood: t.string({ required: false }),
    complement: t.string({ required: false }),
    zipCode: t.string({ required: false }),
    city: t.string({ required: false }),
    state: t.string({ required: false }),
    country: t.string({ required: false })
  })
})

export const AddressUpdateInput = builder.inputType('AddressUpdateInput', {
  fields: (t) => ({
    id: t.string().validate(z.uuid()),
    data: t.field({
      type: AddressUpdateInputFields,
      required: false
    })
  })
})
