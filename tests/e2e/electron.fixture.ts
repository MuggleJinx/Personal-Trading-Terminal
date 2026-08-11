import {
  _electron as electron,
  expect,
  test as base,
  type ConsoleMessage,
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

interface RendererErrorPage {
  on(event: 'pageerror', listener: (error: Error) => void): unknown
  on(event: 'console', listener: (message: ConsoleMessage) => void): unknown
  pageErrors(): Promise<Error[]>
  consoleMessages(): Promise<ConsoleMessage[]>
}

export async function collectRendererErrors(
  page: RendererErrorPage,
  errors: RendererErrors
): Promise<void> {
  const seenPageErrors = new WeakSet<Error>()
  const seenConsoleMessages = new WeakSet<ConsoleMessage>()

  const recordPageError = (error: Error): void => {
    if (seenPageErrors.has(error)) return
    seenPageErrors.add(error)
    errors.pageErrors.push(error.message)
  }
  const recordConsoleMessage = (message: ConsoleMessage): void => {
    if (message.type() !== 'error' || seenConsoleMessages.has(message)) return
    seenConsoleMessages.add(message)
    errors.consoleErrors.push(message.text())
  }

  page.on('pageerror', recordPageError)
  page.on('console', recordConsoleMessage)

  for (const error of await page.pageErrors()) recordPageError(error)
  for (const message of await page.consoleMessages()) recordConsoleMessage(message)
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

    await collectRendererErrors(mainWindow, rendererErrors)

    await mainWindow.locator('#root').waitFor({ state: 'visible' })
    await use(mainWindow)
  }
})

export { expect }
