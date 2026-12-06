/// <reference types="vitest/config" />
import path from 'node:path'
import { LOG_LEVEL, logger } from './src/utils/logger'
import { defineConfig } from 'vitest/config'

logger({
  level: LOG_LEVEL.INFO,
  message: '[vitest] - config loaded.'
})

export default defineConfig({
  // Mirrors `paths` in tsconfig.json (tsx resolves those on its own; Vitest doesn't)
  resolve: {
    alias: [
      { find: /^@PrismaClient$/, replacement: path.resolve('src/prisma/generated') },
      { find: /^src\//, replacement: `${path.resolve('src')}/` }
    ]
  },
  test: {
    globalSetup: './src/utils/tests/setup.ts' // Path to the setup file
  }
})
