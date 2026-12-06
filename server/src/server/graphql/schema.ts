import { builder } from './builder'

import './schema/_errors/errors'
import './schema/_errors/objects'

import './schema/auth/operations'
import './schema/auth/types'

import './schema/user/operations'
import './schema/user/types'

import './schema/channel/operations'
import './schema/channel/types'

import './schema/message/operations'
import './schema/message/types'

import './schema/healthcheck/types'

builder.queryType({ description: 'The root type for all queries.' })
builder.mutationType({ description: 'The root type for all mutations.' })

export const schema = builder.toSchema()
