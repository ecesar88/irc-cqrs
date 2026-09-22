import z from 'zod'
import { PASSWORD_MAX_LENGTH } from '../user/schema'

// The InputValidationPlugin parses the full args object.
// For this reason, the schema has the shape `{ input }`.
export const LoginSchema = z.object({
  input: z.object({
    email: z.email(),
    password: z
      .string()
      .max(PASSWORD_MAX_LENGTH, `A password must have ${PASSWORD_MAX_LENGTH} characters or fewer.`)
  })
})
