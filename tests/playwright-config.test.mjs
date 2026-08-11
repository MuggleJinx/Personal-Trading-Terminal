import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isAbsolute, relative } from 'node:path'

import playwrightConfig from '../playwright.config.ts'

test('stores Playwright output outside the repository', () => {
  assert.equal(typeof playwrightConfig.outputDir, 'string')
  assert.equal(isAbsolute(playwrightConfig.outputDir), true)

  const repositoryRelativeOutput = relative(process.cwd(), playwrightConfig.outputDir)
  assert.equal(
    repositoryRelativeOutput === '..' || repositoryRelativeOutput.startsWith(`..${process.platform === 'win32' ? '\\' : '/'}`),
    true
  )
})
