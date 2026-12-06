import z from 'zod'

const PORT = 3333

const environmentSchema = z.object({
  APP_NAME: z.string(),
  SERVER_PORT: z.coerce.number().default(PORT),
  SERVER_HOSTNAME: z.string(),
  DATABASE_URL: z.url(),
  VALKEY_URL: z.url().default('redis://127.0.0.1:6379'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  // stringbool: "true"/"1"/"yes"/"on" → true, "false"/"0"/"no"/"off" → false, other values fail validation
  ENABLE_AUTH: z.stringbool().default(false),
  JWT_SECRET: z.string()
})

export const env = environmentSchema.parse(process.env)
