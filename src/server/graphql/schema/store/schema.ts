import z from "zod"
import { CreateStoreBranchValidationSchema } from "../storeBranch/schema"

export const CreateStoreValidationSchema = z.object({
  name: z.string().min(3),
})

export const UpdateStoreValidationSchema = z.object({
  id: z.uuid(),
  // data: CreateStoreValidationSchema.partial()
  name: z.string().min(3)
})

