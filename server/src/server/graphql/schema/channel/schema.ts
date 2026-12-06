import z from 'zod'

export const channelNameSchema = z
  .string()
  .regex(
    /^#[a-z0-9_-]{1,49}$/,
    'A channel name must start with "#", followed by 1 to 49 lowercase letters, digits, "_" or "-".'
  )

// The InputValidationPlugin parses the full args object.
// For this reason, each schema has the shape `{ input }`.
export const CreateChannelSchema = z.object({
  input: z.object({
    name: channelNameSchema,
    topic: z.string().trim().max(200, 'A topic must have 200 characters or fewer.').nullish()
  })
})

export const JoinChannelSchema = z.object({
  input: z.object({
    channel: channelNameSchema
  })
})
