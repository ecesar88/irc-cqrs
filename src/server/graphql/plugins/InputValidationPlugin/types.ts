import '@pothos/core'
import { FieldNullability, InputFieldMap, SchemaTypes, TypeParam } from '@pothos/core'
import { InputValidationPlugin } from 'src/server/graphql/plugins/InputValidationPlugin/plugin'
import { z } from 'zod'
// import { AuthenticationMiddlewarePlugin } from 'src/server/graphql/plugins/auth'
// import { NeverthrowPlugin } from 'src/server/graphql/plugins/neverthrow'

declare global {
  export namespace PothosSchemaTypes {
    export interface FieldOptions<
      Types extends SchemaTypes = SchemaTypes,
      ParentShape = unknown,
      Type extends TypeParam<Types> = TypeParam<Types>,
      Nullable extends FieldNullability<Type> = FieldNullability<Type>,
      Args extends InputFieldMap = InputFieldMap,
      ResolveShape = unknown,
      ResolveReturnShape = unknown
    > {
      validate?: z.ZodType
    }
  }
}
