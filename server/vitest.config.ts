/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import { LOG_LEVEL, logger } from './src/utils/logger'
import { configDefaults, defineConfig } from 'vitest/config'

logger({
  level: LOG_LEVEL.INFO,
  message: '[vitest] - config loaded.'
})

export default defineConfig({
  resolve: {
    // Same path aliases as tsconfig.json
    alias: {
      src: fileURLToPath(new URL('./src', import.meta.url)),
      '@PrismaClient': fileURLToPath(new URL('./src/prisma/generated', import.meta.url))
    }
  },
  test: {
    globalSetup: './src/utils/tests/setup.ts', // Path to the setup file
    exclude: [...configDefaults.exclude, 'reference/**'], // Do not run the legacy reference code
    // The write-path tests share one test database, so the test files must not run at the same time
    fileParallelism: false
  }
})
