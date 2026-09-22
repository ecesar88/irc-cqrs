import z from 'zod'

// bcrypt uses only the first 72 bytes of a password, so 72 is the maximum length
export const PASSWORD_MAX_LENGTH = 72

export const passwordSchema = z
  .string()
  .min(8, 'A password must have at least 8 characters.')
  .max(PASSWORD_MAX_LENGTH, `A password must have ${PASSWORD_MAX_LENGTH} characters or fewer.`)

// The InputValidationPlugin parses the full args object.
// For this reason, the schema has the shape `{ input }`.
export const ConnectUserSchema = z.object({
  input: z.object({
    username: z
      .string()
      .regex(/^\w{3,20}$/, 'A username must have 3 to 20 letters, digits or "_".'),
    email: z.email('The email address is not valid.'),
    password: passwordSchema
  })
})
