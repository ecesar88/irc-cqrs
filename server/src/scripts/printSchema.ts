import { schema } from '../server/graphql/schema'
import { SCHEMA_FILE_PATH, writeSchemaFile } from '../server/graphql/writeSchemaFile'
import { LOG_LEVEL, logger } from '../utils/logger'

// Write schema.graphql without a server start. The dev server also writes it at startup
writeSchemaFile(schema)

logger({ level: LOG_LEVEL.INFO, message: `[📄]: Wrote the schema to ${SCHEMA_FILE_PATH}` })

process.exit(0)
