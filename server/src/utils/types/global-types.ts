import '@pothos/core'
import { SchemaTypes } from '@pothos/core'
import { InputValidationPlugin } from 'src/server/graphql/plugins/InputValidationPlugin/plugin'

declare global {
  export namespace PothosSchemaTypes {
    export interface Plugins<Types extends SchemaTypes> {
      InputValidationPlugin: InputValidationPlugin<Types>
    }
  }
}
