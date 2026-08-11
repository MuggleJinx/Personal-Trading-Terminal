import { expect, test, type ConsoleMessage } from '@playwright/test'
import { collectRendererErrors, type RendererErrors } from './electron.fixture'

class FakeRendererPage {
  private pageErrorListener?: (error: Error) => void
  private consoleListener?: (message: ConsoleMessage) => void

  constructor(
    private readonly bufferedPageErrors: Error[],
    private readonly bufferedConsoleMessages: ConsoleMessage[]
  ) {}

  on(event: 'pageerror', listener: (error: Error) => void): this
  on(event: 'console', listener: (message: ConsoleMessage) => void): this
  on(
    event: 'pageerror' | 'console',
    listener: ((error: Error) => void) | ((message: ConsoleMessage) => void)
  ): this {
    if (event === 'pageerror') this.pageErrorListener = listener as (error: Error) => void
    else this.consoleListener = listener as (message: ConsoleMessage) => void
    return this
  }

  async pageErrors(): Promise<Error[]> {
    for (const error of this.bufferedPageErrors) this.pageErrorListener?.(error)
    return this.bufferedPageErrors
  }

  async consoleMessages(): Promise<ConsoleMessage[]> {
    for (const message of this.bufferedConsoleMessages) this.consoleListener?.(message)
    return this.bufferedConsoleMessages
  }
}

function consoleMessage(type: 'error' | 'warning', text: string): ConsoleMessage {
  return {
    type: () => type,
    text: () => text
  } as ConsoleMessage
}

test('collects buffered renderer errors after registering live listeners', async () => {
  const errors: RendererErrors = { pageErrors: [], consoleErrors: [] }
  const page = new FakeRendererPage(
    [new Error('early page failure')],
    [consoleMessage('error', 'early console failure'), consoleMessage('warning', 'not an error')]
  )

  await collectRendererErrors(page, errors)

  expect(errors).toEqual({
    pageErrors: ['early page failure'],
    consoleErrors: ['early console failure']
  })
})
