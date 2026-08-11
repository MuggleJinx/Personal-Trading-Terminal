import { expect, test } from './electron.fixture'

test('launches the production Electron renderer without a blank root', async ({
  mainWindow,
  rendererErrors
}) => {
  const root = mainWindow.locator('#root')

  await expect(root).toBeVisible()
  await expect(root).not.toBeEmpty()
  await expect(mainWindow.getByTitle('股票')).toBeVisible()
  expect(rendererErrors).toEqual({ pageErrors: [], consoleErrors: [] })
})
