import {
  _electron as electron,
  expect,
  test as base,
  type ElectronApplication,
  type Page
} from '@playwright/test'

export interface RendererErrors {
  pageErrors: string[]
  consoleErrors: string[]
}

interface ElectronFixtures {
  electronApp: ElectronApplication
  mainWindow: Page
  rendererErrors: RendererErrors
}

export const test = base.extend<ElectronFixtures>({
  electronApp: async ({}, use) => {
    const electronApp = await electron.launch({ args: ['.'] })
    try {
      await use(electronApp)
    } finally {
      await electronApp.close()
    }
  },

  rendererErrors: async ({}, use) => {
    await use({ pageErrors: [], consoleErrors: [] })
  },

  mainWindow: async ({ electronApp, rendererErrors }, use) => {
    const mainWindow = await electronApp.firstWindow()

    mainWindow.on('pageerror', (error) => {
      rendererErrors.pageErrors.push(error.message)
    })
    mainWindow.on('console', (message) => {
      if (message.type() === 'error') rendererErrors.consoleErrors.push(message.text())
    })

    await mainWindow.locator('#root').waitFor({ state: 'visible' })
    await use(mainWindow)
  }
})

export { expect }
