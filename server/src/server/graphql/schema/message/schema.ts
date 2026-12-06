import z from 'zod'
import { channelNameSchema } from '../channel/schema'

// The InputValidationPlugin parses the full args object.
// For this reason, the schema has the shape `{ input }`.
export const SendMessageSchema = z.object({
  input: z.object({
    channel: channelNameSchema,
    content: z
      .string()
      .trim()
      .min(1, 'A message must not be empty.')
      .max(1000, 'A message must have 1000 characters or fewer.')
  })
})
