import { BasePlugin, PothosOutputFieldConfig, SchemaTypes } from '@pothos/core'
import { GraphQLFieldResolver } from 'graphql'
import { colorizeAsJSON, LOG_LEVEL, logger } from 'src/utils/logger'
import { z as zod } from 'zod'
import { createErrorMap, fromError } from 'zod-validation-error'
import { InputValidationError } from '../../schema/_errors/errors'

const pluginName = 'InputValidationPlugin'
export default pluginName

export class InputValidationPlugin<Types extends SchemaTypes> extends BasePlugin<Types> {
  wrapResolve(
    resolver: GraphQLFieldResolver<unknown, Types['Context'], object>,
    fieldConfig: PothosOutputFieldConfig<Types>
  ): GraphQLFieldResolver<unknown, Types['Context'], object> {
    // Make Zod use the error map from zod-validation-error
    // Reference: https://github.com/causaly/zod-validation-error
    zod.config({ customError: createErrorMap() })

    return async (parent, args, context, info) => {
      const schema = fieldConfig?.pothosOptions?.validate as zod.ZodType

      // If the field has no validation schema, run the resolver without validation
      if (!schema) return resolver?.(parent, args, context, info)

      try {
        const parsedArgsData = schema.parse(args) as any
        return resolver?.(parent, parsedArgsData, context, info)
      } catch (error) {
        const validationError = fromError(error)

        logger({
          level: LOG_LEVEL.ERROR,
          message: '[InputValidationError] The input failed validation:',
          object: colorizeAsJSON(JSON.stringify(validationError))
        })

        throw new InputValidationError(false, validationError.details, validationError.message)
      }
    }
  }
}
