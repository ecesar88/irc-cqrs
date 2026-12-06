import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { type GraphQLSchema, printSchema } from 'graphql'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// SDL snapshot of the schema. graphql-codegen uses it to generate the client-side types
export const SCHEMA_FILE_PATH = path.join(__dirname, 'schema.graphql')

export function writeSchemaFile(schema: GraphQLSchema) {
  writeFileSync(SCHEMA_FILE_PATH, printSchema(schema))
}
