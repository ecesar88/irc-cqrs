/** biome-ignore-all lint/suspicious/noExplicitAny: dont wan't to explain */
import SchemaBuilder from '@pothos/core'
import ErrorsPlugin from '@pothos/plugin-errors'
import ScopeAuthPlugin from '@pothos/plugin-scope-auth'
import { isRootField, wrapResolver } from '@pothos/plugin-tracing'
// import ValidationPlugin from '@pothos/plugin-validation'
import { DateTimeResolver } from 'graphql-scalars'
import { LOG_LEVEL, logger } from '../../utils/logger'
import '../../utils/types/global-types'
import type { AppContext } from './context'
import { InputValidationPlugin } from './plugins/InputValidationPlugin/plugin'
import { AuthError } from './schema/_errors/errors'

export type SchemaType = {
  DefaultInputFieldRequiredness: true
  Scalars: {
    ID: {
      Output: number | string
      Input: string
    }
    DateTime: {
      Output: Date
      Input: Date
    }
    JSONObject: {
      Output: any
      Input: any
    }
  }
  Context: AppContext
  AuthScopes: {
    isAuthenticated: true
  }
}

SchemaBuilder.registerPlugin('InputValidationPlugin', InputValidationPlugin)

export const builder = new SchemaBuilder<SchemaType>({
  plugins: [ErrorsPlugin, ScopeAuthPlugin, 'InputValidationPlugin'],
  defaultInputFieldRequiredness: true, // Make all input fields required by default
  errors: { unsafelyHandleInputErrors: true },
  // Refer to: https://pothos-graphql.dev/docs/plugins/scope-auth#customizing-error-messages
  scopeAuth: {
    treatErrorsAsUnauthorized: true,
    runScopesOnType: true,
    unauthorizedError: (_parent, _context, info, _result) => {
      const { operation } = info

      const operationType = operation.operation
      const resolverName = operation.name?.value ?? info.fieldName

      logger({
        level: LOG_LEVEL.WARN,
        message: `Authorization failed for ${operationType}.${resolverName}.`
      })

      return new AuthError(`You are not authorized to run ${operationType}.${resolverName}.`)
    },
    // Recommended for subscriptions. Without this option, the auth checks run when each event resolves, not when the subscription starts
    authorizeOnSubscribe: true,
    authScopes: async (context) => ({
      isAuthenticated: !!context?.user?.id
      // customPerm: (perm) => context.permissionService.hasPermission(context.User, perm) // scope loader with argument // RBAC
    })
  },
  tracing: {
    // Trace the root fields by default. Other fields must enable tracing explicitly
    default: (config) => isRootField(config),
    // Log the time that each resolver takes
    wrap: (resolver, _options, config) =>
      wrapResolver(resolver, (error, duration) => {
        if (error) {
          logger({
            level: LOG_LEVEL.ERROR,
            message: (error as Error)?.message ?? ''
          })
        }

        logger({
          level: LOG_LEVEL.INFO,
          message: `Executed resolver ${config.parentType}.${
            config.name
          } in ${duration.toFixed(2)}ms`
        })
      })
  }
})

builder.addScalarType('DateTime', DateTimeResolver)
