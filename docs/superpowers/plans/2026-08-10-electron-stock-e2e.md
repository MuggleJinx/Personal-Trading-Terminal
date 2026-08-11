# Electron 股票视图功能 E2E 自动化验收 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 使用 Playwright 启动生产构建后的真实 Electron 应用，自动验收股票视图的启动健康、三股切换、Canvas 布局、窗口尺寸适配、重复进出和 renderer 错误状态。

**Architecture:** Playwright 配置只负责串行执行和失败 trace；`electron.fixture.ts` 独占 Electron 启停、首窗口获取和 renderer 错误收集；`stock-view.spec.ts` 只通过稳定的可访问接口和一个最新价 test id 驱动用户流程。E2E 使用 `out/main/index.js` 生产构建，不依赖 Vite dev server、网络行情、截图基线或 KLineChart 私有实现。

**Tech Stack:** Electron 41、React 19、TypeScript 5.7、Playwright Test 1.62、KLineChart 10、pnpm。

## Global Constraints

- 使用 `@playwright/test` 和 `_electron.launch({ args: ['.'] })` 启动真实生产构建。
- `test:e2e` 必须先执行 `pnpm build`，不得使用 `pnpm dev`、HMR 或 `ELECTRON_RENDERER_URL`。
- Playwright 使用 `testDir: './tests/e2e'`、`workers: 1`、`fullyParallel: false` 和 `trace: 'retain-on-failure'`。
- 每个测试独立启动并关闭 Electron，不共享 Zustand 或图表状态。
- 自动覆盖 Electron 窗口创建、`#root` 渲染、股票入口、默认 AAPL、AAPL/MSFT/TSLA 切换、单一图表容器、可见非零 Canvas、`960 × 600` 与 `1440 × 900` 尺寸适配、股票页/聊天页往返三次。
- 每个场景都必须断言没有 renderer `pageerror` 和 error 级别 console 消息。
- 不设置 console 错误白名单。
- 测试不得依赖 Tailwind class、KLineChart 内部 class、Canvas 精确数量、Canvas 像素、私有实例或 ResizeObserver 数量。
- 等待使用可见性、aria label、Canvas bounding box 或连续稳定 bounding box；禁止用固定多秒 sleep 作为主要同步方式。
- 只允许为稳定选择器增加语义明确、无行为影响的 `data-testid="stock-latest-price"`。
- 不增加截图基线、滚轮/拖动/十字光标截图比较、图表调试 API、运行时依赖或范围外产品功能。
- `test:acceptance` 必须串联 `pnpm test`、`pnpm test:csp`、`pnpm typecheck`、`pnpm test:e2e`。
- 完成前必须通过 `pnpm test:e2e` 和 `pnpm test:acceptance`，且测试启动的 Electron 进程全部关闭。

---

## File Map

### New files

- `playwright.config.ts`：E2E 目录、串行度、超时和失败 trace 配置。
- `tests/e2e/electron.fixture.ts`：启动/关闭 Electron，提供 `mainWindow` 和 renderer 错误数组。
- `tests/e2e/stock-view.spec.ts`：四个真实 Electron 股票视图验收场景和共享断言 helpers。

### Modified files

- `package.json`：加入 `@playwright/test`、`test:e2e` 和 `test:acceptance`。
- `pnpm-lock.yaml`：锁定 Playwright 依赖。
- `src/renderer/src/components/stock/StockSummary.tsx`：仅为最新价格增加 `data-testid="stock-latest-price"`。
- `src/renderer/src/components/stock/StockSummary.test.tsx`：锁定最新价测试标识，不改变摘要行为测试。

---

### Task 1: 配置 Playwright 并提供 Electron 生命周期 fixture

**Files:**
- Create: `playwright.config.ts`
- Create: `tests/e2e/electron.fixture.ts`
- Create: `tests/e2e/stock-view.spec.ts`
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`

**Interfaces:**
- Produces: `RendererErrors { pageErrors: string[]; consoleErrors: string[] }`
- Produces fixtures: `electronApp: ElectronApplication`, `mainWindow: Page`, `rendererErrors: RendererErrors`
- Produces helper export: `test` and `expect` from `tests/e2e/electron.fixture.ts`
- The initial `stock-view.spec.ts` consumes only `mainWindow` and `rendererErrors`; later tasks extend the same file.

- [ ] **Step 1: 安装 Playwright Test 并增加脚本**

Run:

```bash
pnpm add -D @playwright/test@^1.62.1
```

Modify `package.json` scripts to include:

```json
"test:e2e": "pnpm build && playwright test",
"test:acceptance": "pnpm test && pnpm test:csp && pnpm typecheck && pnpm test:e2e"
```

Expected: `package.json` and `pnpm-lock.yaml` change; `pnpm exec playwright --version` prints `Version 1.62.x`.

- [ ] **Step 2: 写第一个启动健康 E2E 测试，先让它因缺少 fixture 失败**

Create `tests/e2e/stock-view.spec.ts`:

```ts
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
```

- [ ] **Step 3: 运行测试确认 fixture 缺失产生 RED**

Run:

```bash
pnpm build
pnpm exec playwright test tests/e2e/stock-view.spec.ts
```

Expected: FAIL with an import resolution error for `./electron.fixture`.

- [ ] **Step 4: 配置 Playwright 串行执行和失败 trace**

Create `playwright.config.ts`:

```ts
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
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
```

- [ ] **Step 5: 实现 Electron fixture 和错误收集器**

Create `tests/e2e/electron.fixture.ts`:

```ts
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
```

- [ ] **Step 6: 运行启动健康场景确认 GREEN**

Run:

```bash
pnpm exec playwright test tests/e2e/stock-view.spec.ts
```

Expected: 1 test PASS; Electron closes after the test and the command exits without hanging.

- [ ] **Step 7: 运行静态验证**

Run:

```bash
pnpm typecheck
pnpm test
```

Expected: TypeScript and all existing Vitest tests PASS. If `tsconfig.web.json` does not include `tests/e2e`, Playwright compiles the E2E types during its own test command; do not expand renderer tsconfig to Node/Electron test files.

- [ ] **Step 8: 提交 Playwright 基础**

```bash
git add package.json pnpm-lock.yaml playwright.config.ts tests/e2e/electron.fixture.ts tests/e2e/stock-view.spec.ts
git commit -m "test: add electron e2e harness"
```

---

### Task 2: 自动验收默认 AAPL 和三只股票同步切换

**Files:**
- Modify: `tests/e2e/stock-view.spec.ts`
- Modify: `src/renderer/src/components/stock/StockSummary.tsx`
- Modify: `src/renderer/src/components/stock/StockSummary.test.tsx`

**Interfaces:**
- Consumes fixture: `{ mainWindow, rendererErrors }`
- Produces helper: `assertRendererHealthy(rendererErrors: RendererErrors): void`
- Produces helper: `assertVisibleChart(mainWindow: Page, symbol: string): Promise<Locator>`
- Produces stable selector: `[data-testid="stock-latest-price"]`

- [ ] **Step 1: 先为最新价格标识写失败的组件测试**

Modify `src/renderer/src/components/stock/StockSummary.test.tsx`. In the existing upward-summary test, add:

```ts
expect(screen.getByTestId('stock-latest-price')).toHaveTextContent('$105.00')
```

Use the existing candle setup and expected price from that test; do not add a duplicate render.

- [ ] **Step 2: 运行组件测试确认缺少 test id 的 RED**

Run:

```bash
pnpm test -- src/renderer/src/components/stock/StockSummary.test.tsx
```

Expected: FAIL because no element matches `[data-testid="stock-latest-price"]`.

- [ ] **Step 3: 给最新价增加唯一稳定标识**

Modify the latest-price element in `src/renderer/src/components/stock/StockSummary.tsx`:

```tsx
<div data-testid="stock-latest-price" className="font-mono text-2xl text-primary">
  {formatPrice(quote.latestClose)}
</div>
```

Do not alter formatting, classes, quote calculation or comparison rendering.

- [ ] **Step 4: 运行组件测试确认 GREEN**

Run:

```bash
pnpm test -- src/renderer/src/components/stock/StockSummary.test.tsx
pnpm typecheck
```

Expected: StockSummary tests and typecheck PASS.

- [ ] **Step 5: 为 E2E 文件增加共享的 renderer 和图表断言**

Replace `tests/e2e/stock-view.spec.ts` with the following imports and helpers, preserving the startup-health test:

```ts
import { type Locator, type Page } from '@playwright/test'
import { expect, test, type RendererErrors } from './electron.fixture'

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
  await expect.poll(async () => {
    const box = await firstVisibleCanvas.boundingBox()
    return box ? box.width > 0 && box.height > 0 : false
  }).toBe(true)

  return chart
}
```

If Playwright 1.62 does not support `locator.filter({ visible: true })`, use this exact compatibility helper instead:

```ts
const firstVisibleCanvas = canvases.locator('visible=true').first()
```

If neither syntax is accepted by Playwright types, iterate `canvases.count()` and return the first canvas whose `isVisible()` is true; keep the external helper signature unchanged.

- [ ] **Step 6: 写默认 AAPL 的 E2E 场景**

Add:

```ts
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
```

- [ ] **Step 7: 写 AAPL/MSFT/TSLA/AAPL 同步切换场景**

Add:

```ts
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

  await mainWindow.getByRole('button', { name: 'Apple AAPL' }).click()
  await expect(summary.getByRole('heading', { name: 'Apple' })).toBeVisible()
  await assertVisibleChart(mainWindow, 'AAPL')
  assertRendererHealthy(rendererErrors)
})
```

- [ ] **Step 8: 运行 E2E 场景并根据真实 Playwright API 做最小兼容修正**

Run:

```bash
pnpm test:e2e
```

Expected: startup health, default AAPL and three-stock switch tests PASS. If the Canvas visibility selector is unsupported, implement the iteration fallback from Step 5; do not weaken the visible/nonzero Canvas assertions.

- [ ] **Step 9: 运行现有测试和类型检查**

Run:

```bash
pnpm test
pnpm typecheck
```

Expected: all existing and modified unit tests PASS; typecheck PASS.

- [ ] **Step 10: 提交股票流程 E2E**

```bash
git add src/renderer/src/components/stock/StockSummary.tsx \
  src/renderer/src/components/stock/StockSummary.test.tsx tests/e2e/stock-view.spec.ts
git commit -m "test: automate stock workspace flows"
```

---

### Task 3: 自动验收窗口尺寸适配

**Files:**
- Modify: `tests/e2e/stock-view.spec.ts`

**Interfaces:**
- Consumes: `electronApp`, `mainWindow`, `rendererErrors`, `assertVisibleChart`
- Produces: `waitForStableBox(locator: Locator): Promise<BoundingBox>` where `BoundingBox` is Playwright's non-null box shape

- [ ] **Step 1: 增加稳定 bounding box helper**

Add to `tests/e2e/stock-view.spec.ts`:

```ts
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

  await expect.poll(async () => {
    const current = await locator.boundingBox()
    if (!current) return false
    if (previous && sameBox(previous, current)) {
      stable = current
      return true
    }
    previous = current
    return false
  }).toBe(true)

  if (!stable) throw new Error('Expected locator to have a stable bounding box')
  return stable
}
```

This short poll is the synchronization mechanism; do not add a fixed multi-second timeout.

- [ ] **Step 2: 写真实 BrowserWindow 尺寸适配场景**

Add:

```ts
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

  const viewport = mainWindow.viewportSize()
  expect(viewport).not.toBeNull()
  expect(large.x + large.width).toBeLessThanOrEqual(viewport!.width)
  expect(large.y + large.height).toBeLessThanOrEqual(viewport!.height)
  await assertVisibleChart(mainWindow, 'AAPL')

  assertRendererHealthy(rendererErrors)
})
```

- [ ] **Step 3: 运行尺寸场景观察真实行为**

Run:

```bash
pnpm test:e2e -- --grep "resizes the chart"
```

Expected: PASS. If macOS window frame causes `viewportSize()` to lag, wait with `expect.poll(() => mainWindow.viewportSize())` until it matches the new content viewport; do not add arbitrary sleep or loosen overflow assertions.

- [ ] **Step 4: 运行全部 E2E**

Run:

```bash
pnpm test:e2e
```

Expected: all E2E tests PASS and command exits without a lingering Electron process.

- [ ] **Step 5: 提交尺寸验收**

```bash
git add tests/e2e/stock-view.spec.ts
git commit -m "test: verify stock chart window resizing"
```

---

### Task 4: 自动验收重复进出和统一 acceptance 命令

**Files:**
- Modify: `tests/e2e/stock-view.spec.ts`
- Modify only if verification exposes a real defect: the smallest owning renderer file and its focused unit test

**Interfaces:**
- Consumes: `assertVisibleChart`, `assertRendererHealthy`
- Produces: final `pnpm test:acceptance` acceptance entrypoint

- [ ] **Step 1: 写股票页和聊天页往返三次场景**

Add:

```ts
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
    await expect(mainWindow.getByLabel('股票摘要').getByText('AAPL', { exact: true })).toBeVisible()
    await assertVisibleChart(mainWindow, 'AAPL')
  }

  assertRendererHealthy(rendererErrors)
})
```

- [ ] **Step 2: 运行重复进出场景**

Run:

```bash
pnpm test:e2e -- --grep "re-enters the stock workspace"
```

Expected: PASS, exactly one chart after every re-entry, no renderer errors, and the test process exits normally.

- [ ] **Step 3: 运行全部 Electron E2E**

Run:

```bash
pnpm test:e2e
```

Expected: all startup, stock switching, window resize and re-entry scenarios PASS.

- [ ] **Step 4: 运行统一自动验收**

Run:

```bash
pnpm test:acceptance
```

Expected sequence and result:

```text
vitest run                         PASS
node --test tests/renderer-csp... PASS
tsc --noEmit ...                  PASS
electron-vite build               PASS
playwright test                   PASS
```

The command must exit 0 and leave no Electron test process running.

- [ ] **Step 5: 若 E2E 暴露生产缺陷，按 TDD 做最小修复**

For any real failure:

1. Preserve the failing E2E as the regression test.
2. If the defect is component-local, add or extend the matching Vitest test before changing production code.
3. Modify only the smallest owning renderer file.
4. Re-run the focused unit test, focused E2E grep, full `pnpm test:e2e`, then `pnpm test:acceptance`.

Do not weaken renderer-error, single-chart, Canvas-size or viewport-overflow assertions to make a real defect pass.

- [ ] **Step 6: 检查范围和残留进程**

Run:

```bash
pgrep -fl "Electron|electron" || true
git diff --check
git status --short
```

Expected: no Electron process launched by the test remains. `git status --short` contains only intended Task 4 changes plus the pre-existing untracked `.pi-glla/`, `.pi-subagents/`, original stock plan and original stock design files.

- [ ] **Step 7: 提交最终 E2E 验收**

```bash
git add tests/e2e/stock-view.spec.ts package.json pnpm-lock.yaml playwright.config.ts \
  src/renderer/src/components/stock/StockSummary.tsx \
  src/renderer/src/components/stock/StockSummary.test.tsx
git commit -m "test: complete electron stock acceptance"
```

Only include renderer production files if Step 5 required a real defect fix. Do not add Playwright output directories, traces from passing tests, screenshots, `.pi-glla/`, `.pi-subagents/`, or unrelated design/plan files.
