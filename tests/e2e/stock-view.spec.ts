import { type Locator, type Page } from '@playwright/test'
import { expect, test, type RendererErrors } from './electron.fixture'

interface StableBox {
  x: number
  y: number
  width: number
  height: number
}

function sameBox(left: StableBox, right: StableBox): boolean {
  return (
    left.x === right.x &&
    left.y === right.y &&
    left.width === right.width &&
    left.height === right.height
  )
}

async function waitForStableBox(locator: Locator): Promise<StableBox> {
  let previous: StableBox | null = null
  let stable: StableBox | null = null

  await expect
    .poll(async () => {
      const current = await locator.boundingBox()
      if (!current) return false
      if (previous && sameBox(previous, current)) {
        stable = current
        return true
      }
      previous = current
      return false
    })
    .toBe(true)

  if (!stable) throw new Error('Expected locator to have a stable bounding box')
  return stable
}

async function waitForStableViewport(page: Page): Promise<{ width: number; height: number }> {
  let previous: { width: number; height: number } | null = null
  let stable: { width: number; height: number } | null = null

  await expect
    .poll(async () => {
      const current = await page.evaluate(() => ({
        width: window.innerWidth,
        height: window.innerHeight
      }))
      if (
        previous &&
        previous.width === current.width &&
        previous.height === current.height
      ) {
        stable = current
        return true
      }
      previous = current
      return false
    })
    .toBe(true)

  if (!stable) throw new Error('Expected page to have a stable viewport')
  return stable
}

function assertRendererHealthy(rendererErrors: RendererErrors): void {
  expect(rendererErrors.pageErrors).toEqual([])
  expect(rendererErrors.consoleErrors).toEqual([])
}

async function assertVisibleChart(mainWindow: Page, symbol: string): Promise<Locator> {
  const charts = mainWindow.locator('[aria-label$="日 K 线与成交量"]')
  await expect(charts).toHaveCount(1)

  const chart = mainWindow.getByLabel(`${symbol} 日 K 线与成交量`)
  await expect(chart).toBeVisible()

  const canvases = chart.locator('canvas')
  await expect.poll(() => canvases.count()).toBeGreaterThan(0)

  const firstVisibleCanvas = canvases.filter({ visible: true }).first()
  await expect(firstVisibleCanvas).toBeVisible()
  await expect
    .poll(async () => {
      const box = await firstVisibleCanvas.boundingBox()
      return box ? box.width > 0 && box.height > 0 : false
    })
    .toBe(true)

  return chart
}

test('launches the production Electron renderer without a blank root', async ({
  mainWindow,
  rendererErrors
}) => {
  const root = mainWindow.locator('#root')

  await expect(root).toBeVisible()
  await expect(root).not.toBeEmpty()
  await expect(mainWindow.getByTitle('股票')).toBeVisible()
  assertRendererHealthy(rendererErrors)
})

test('opens the stock workspace with Apple and a laid-out chart', async ({
  mainWindow,
  rendererErrors
}) => {
  await mainWindow.getByTitle('股票').click()

  const summary = mainWindow.getByLabel('股票摘要')
  await expect(summary.getByRole('heading', { name: 'Apple' })).toBeVisible()
  await expect(summary.getByText('AAPL', { exact: true })).toBeVisible()
  await expect(summary.getByTestId('stock-latest-price')).not.toHaveText('—')
  await assertVisibleChart(mainWindow, 'AAPL')

  assertRendererHealthy(rendererErrors)
})

test('resizes the chart with the real Electron window', async ({
  electronApp,
  mainWindow,
  rendererErrors
}) => {
  await mainWindow.getByTitle('股票').click()
  const chart = await assertVisibleChart(mainWindow, 'AAPL')
  const browserWindow = await electronApp.browserWindow(mainWindow)

  await browserWindow.evaluate((window) => window.setSize(960, 600))
  const small = await waitForStableBox(chart)
  expect(small.width).toBeGreaterThan(0)
  expect(small.height).toBeGreaterThan(0)

  await browserWindow.evaluate((window) => window.setSize(1440, 900))
  const large = await waitForStableBox(chart)
  expect(large.width).toBeGreaterThan(small.width)
  expect(large.height).toBeGreaterThan(small.height)

  const viewport = await waitForStableViewport(mainWindow)
  expect(large.x + large.width).toBeLessThanOrEqual(viewport.width)
  expect(large.y + large.height).toBeLessThanOrEqual(viewport.height)
  await assertVisibleChart(mainWindow, 'AAPL')

  assertRendererHealthy(rendererErrors)
})

test('switches all built-in stocks without leaving duplicate charts', async ({
  mainWindow,
  rendererErrors
}) => {
  await mainWindow.getByTitle('股票').click()
  const summary = mainWindow.getByLabel('股票摘要')
  const prices = new Map<string, string>()

  const states = [
    { button: 'Apple AAPL', name: 'Apple', symbol: 'AAPL' },
    { button: 'Microsoft MSFT', name: 'Microsoft', symbol: 'MSFT' },
    { button: 'Tesla TSLA', name: 'Tesla', symbol: 'TSLA' }
  ] as const

  for (const state of states) {
    await mainWindow.getByRole('button', { name: state.button }).click()
    await expect(summary.getByRole('heading', { name: state.name })).toBeVisible()
    await expect(summary.getByText(state.symbol, { exact: true })).toBeVisible()
    await assertVisibleChart(mainWindow, state.symbol)

    const price = await summary.getByTestId('stock-latest-price').innerText()
    expect(price).not.toBe('—')
    prices.set(state.symbol, price)
  }

  expect(new Set(prices.values()).size).toBe(3)
  const initialAaplPrice = prices.get('AAPL')
  expect(initialAaplPrice).toBeDefined()

  await mainWindow.getByRole('button', { name: 'Apple AAPL' }).click()
  await expect(summary.getByRole('heading', { name: 'Apple' })).toBeVisible()
  await expect(summary.getByText('AAPL', { exact: true })).toBeVisible()
  const latestPrice = summary.getByTestId('stock-latest-price')
  await expect(latestPrice).not.toHaveText('—')
  await expect(latestPrice).toHaveText(initialAaplPrice!)
  await assertVisibleChart(mainWindow, 'AAPL')
  assertRendererHealthy(rendererErrors)
})
