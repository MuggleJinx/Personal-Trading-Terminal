import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: join(tmpdir(), 'my-trading-playwright-results'),
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  expect: {
    timeout: 5_000
  },
  use: {
    trace: 'retain-on-failure',
    screenshot: 'off',
    video: 'off'
  }
})
