import z from 'zod'

/* --- Input shape validation (InputValidationPlugin) --- */

/** An IRC nick: 3–16 characters, lowercase letters, digits and underscores. */
export const UsernameSchema = z
  .string()
  .regex(/^[a-z0-9_]{3,16}$/, 'Username must be 3–16 characters of a-z, 0-9 or _')

export const UsernameArgsSchema = z.object({ username: UsernameSchema })
