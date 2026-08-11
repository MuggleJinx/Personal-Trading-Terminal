import { type Locator, type Page } from '@playwright/test'
import { expect, test, type RendererErrors } from './electron.fixture'

interface StableViewport {
  width: number
  height: number
}

interface StableBox extends StableViewport {
  x: number
  y: number
}

type SamplePredicate<T> = (sample: T) => boolean

type SameSample<T> = (left: T, right: T) => boolean

function sameViewport(left: StableViewport, right: StableViewport): boolean {
  return left.width === right.width && left.height === right.height
}

function sameBox(left: StableBox, right: StableBox): boolean {
  return left.x === right.x && left.y === right.y && sameViewport(left, right)
}

async function waitForStableSample<T>(
  sample: () => Promise<T | null>,
  condition: SamplePredicate<T>,
  sameSample: SameSample<T>,
  errorMessage: string
): Promise<T> {
  let previous: T | null = null
  let stable: T | null = null

  await expect
    .poll(async () => {
      const current = await sample()
      if (!current || !condition(current)) {
        previous = null
        return false
      }
      if (previous && sameSample(previous, current)) {
        stable = current
        return true
      }
      previous = current
      return false
    })
    .toBe(true)

  if (!stable) throw new Error(errorMessage)
  return stable
}

async function waitForStableBox(
  locator: Locator,
  condition: SamplePredicate<StableBox>
): Promise<StableBox> {
  return waitForStableSample(
    () => locator.boundingBox(),
    condition,
    sameBox,
    'Expected locator to have a stable bounding box satisfying the resize condition'
  )
}

async function readViewport(page: Page): Promise<StableViewport> {
  return page.evaluate(() => ({
    width: window.innerWidth,
    height: window.innerHeight
  }))
}

async function waitForStableViewport(
  page: Page,
  condition: SamplePredicate<StableViewport>
): Promise<StableViewport> {
  return waitForStableSample(
    () => readViewport(page),
    condition,
    sameViewport,
    'Expected page to have a stable viewport satisfying the resize condition'
  )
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

test('stable sample helper waits for a changed value before accepting stability', async () => {
  const initial = { width: 1280, height: 772 }
  const resized = { width: 960, height: 572 }
  const samples = [initial, initial, resized, resized]
  let reads = 0

  const stable = await waitForStableSample(
    async () => samples[Math.min(reads++, samples.length - 1)],
    (current) => current.width < initial.width && current.height < initial.height,
    sameViewport,
    'Expected viewport to shrink and stabilize'
  )

  expect(stable).toEqual(resized)
  expect(reads).toBe(4)
})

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

  const initialViewport = await readViewport(mainWindow)
  const initialBox = await chart.boundingBox()
  expect(initialBox).not.toBeNull()

  await browserWindow.evaluate((window) => window.setSize(960, 600))
  const smallViewport = await waitForStableViewport(
    mainWindow,
    (current) =>
      current.width < initialViewport.width && current.height < initialViewport.height
  )
  const small = await waitForStableBox(
    chart,
    (current) =>
      current.width > 0 &&
      current.height > 0 &&
      current.width < initialBox!.width &&
      current.height < initialBox!.height &&
      current.x + current.width <= smallViewport.width &&
      current.y + current.height <= smallViewport.height
  )

  const beforeLargeViewport = await readViewport(mainWindow)
  const beforeLargeBox = await chart.boundingBox()
  expect(beforeLargeBox).not.toBeNull()

  await browserWindow.evaluate((window) => window.setSize(1440, 900))
  const largeViewport = await waitForStableViewport(
    mainWindow,
    (current) =>
      current.width > beforeLargeViewport.width &&
      current.height > beforeLargeViewport.height &&
      current.width > smallViewport.width &&
      current.height > smallViewport.height
  )
  const large = await waitForStableBox(
    chart,
    (current) =>
      current.width > beforeLargeBox!.width &&
      current.height > beforeLargeBox!.height &&
      current.width > small.width &&
      current.height > small.height &&
      current.x + current.width <= largeViewport.width &&
      current.y + current.height <= largeViewport.height
  )

  expect(large.x + large.width).toBeLessThanOrEqual(largeViewport.width)
  expect(large.y + large.height).toBeLessThanOrEqual(largeViewport.height)
  await assertVisibleChart(mainWindow, 'AAPL')

  assertRendererHealthy(rendererErrors)
})

test('re-enters the stock workspace three times without duplicate charts', async ({
  mainWindow,
  rendererErrors
}) => {
  await mainWindow.getByTitle('股票').click()
  await assertVisibleChart(mainWindow, 'AAPL')

  for (let index = 0; index < 3; index += 1) {
    await mainWindow.getByTitle('聊天').click()
    await expect(mainWindow.locator('[aria-label$="日 K 线与成交量"]')).toHaveCount(0)

    await mainWindow.getByTitle('股票').click()
    await expect(
      mainWindow.getByLabel('股票摘要').getByText('AAPL', { exact: true })
    ).toBeVisible()
    await assertVisibleChart(mainWindow, 'AAPL')
  }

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
