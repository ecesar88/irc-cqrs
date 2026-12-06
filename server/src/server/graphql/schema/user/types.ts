import { builder } from '../../builder'

export const ConnectUserInput = builder.inputType('ConnectUserInput', {
  description: 'The data for a new user account.',
  fields: (t) => ({
    username: t.string({ description: 'A unique name with 3 to 20 letters, digits or "_".' }),
    email: t.string({ description: 'A unique email address.' }),
    password: t.string({ description: 'A password with 8 to 72 characters.' })
  })
})
