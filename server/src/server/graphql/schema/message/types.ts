import { builder } from '../../builder'

export const SendMessageInput = builder.inputType('SendMessageInput', {
  description: 'A message to send to a channel.',
  fields: (t) => ({
    channel: t.string({ description: 'The channel name, for example "#general".' }),
    content: t.string({ description: 'The message text, with 1 to 1000 characters.' })
  })
})
