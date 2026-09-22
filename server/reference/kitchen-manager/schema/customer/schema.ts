import { DEFAULT_PAGE_SIZE, Regex } from 'src/constants'
import z from 'zod'

export const CustomerGetAllSchema = z.object({
  page: z.number().nonnegative().default(1),
  pageSize: z.number().nonnegative().default(DEFAULT_PAGE_SIZE),
  search: z.string().min(3).optional()
})

export const CustomerCreateSchema = z.object({
  input: z.object({
    name: z.string(),
    phone: z.string().regex(Regex.PHONE_REGEX)
  })
})

export const CustomerUpdateSchema = z.object({
  id: z.number().nonnegative(),
  input: z.object({
    name: z.string().optional(),
    phone: z.string().regex(Regex.PHONE_REGEX).optional()
  })
})
