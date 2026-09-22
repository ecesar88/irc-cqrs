import { builder } from '../../builder'

export const CreateChannelInput = builder.inputType('CreateChannelInput', {
  description: 'The data for a new channel. The user who creates the channel becomes its owner.',
  fields: (t) => ({
    name: t.string({ description: 'A unique IRC-style name, for example "#general".' }),
    topic: t.string({
      required: false,
      description: 'An optional topic of 200 characters or fewer.'
    })
  })
})

export const JoinChannelInput = builder.inputType('JoinChannelInput', {
  description: 'The channel to join.',
  fields: (t) => ({
    channel: t.string({ description: 'The channel name, for example "#general".' })
  })
})
