import { useErrorHandler } from '@envelop/core'
import { createYoga } from 'graphql-yoga'
import { builder } from '../../server/graphql/builder'
import type { AppContext } from '../../server/graphql/context'

import '../../server/graphql/schema/auth/operations'
import '../../server/graphql/schema/auth/types'

import '../../server/graphql/schema/user/operations'
import '../../server/graphql/schema/user/types'

import '../../server/graphql/schema/channel/operations'
import '../../server/graphql/schema/channel/types'

import '../../server/graphql/schema/message/operations'
import '../../server/graphql/schema/message/types'

import '../../server/graphql/schema/_errors/objects'
import '../../server/graphql/schema/_errors/errors'

import '../../server/graphql/schema/healthcheck/types'

// Create a Yoga server that runs the GraphQL test queries.
// Give a context (for example a command bus and a user) to test the resolvers.
export const createTestServer = (context: Partial<AppContext> = {}) => {
  builder.queryType({})
  builder.mutationType({})

  const schema = builder.toSchema()

  return createYoga({
    schema,
    context: () => context,
    plugins: [
      useErrorHandler((error) => {
        console.error('Error:', error)
      })
    ]
  })
}
