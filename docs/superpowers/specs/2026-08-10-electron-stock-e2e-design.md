# Electron 股票视图功能 E2E 自动化验收设计

日期：2026-08-10

状态：已与用户确认方案 A（功能 E2E，不含截图回归）

## 目标

为现有 Electron 股票视图增加 Playwright Electron 端到端验收。测试必须启动构建后的真实 Electron 应用，覆盖启动健康、股票导航、AAPL/MSFT/TSLA 同步切换、K 线 Canvas 有效渲染、窗口尺寸适配、重复进出视图和 renderer 错误监控。

该测试层用于替代当前只能人工完成的大部分 Task 6 验收，但不承担主观视觉质量和鼠标交互手感判断。

## 本轮范围

- 引入 `@playwright/test`。
- 新增 Playwright 配置和 Electron 测试 fixture。
- 测试真实构建产物 `out/main/index.js`，不连接开发服务器。
- 自动覆盖：
  - Electron 窗口创建和 renderer 根节点渲染。
  - renderer `pageerror` 与 error 级别 console 消息收集。
  - 左侧“股票”入口可见并可进入股票视图。
  - 默认展示 Apple / AAPL。
  - AAPL、MSFT、TSLA 切换时名称、代码、最新价格和图表同步更新。
  - 每个状态下只有一个股票图表容器。
  - 图表内至少存在一个可见且尺寸非零的 Canvas。
  - 将真实窗口调整为 `960 × 600` 与 `1440 × 900` 后，图表随可用空间变化且不超出 viewport。
  - 股票页与聊天页往返三次后仍只有一个图表，Canvas 仍有效。
  - 测试结束后关闭 Electron 应用，不遗留测试启动的应用进程。
- 增加统一自动验收脚本，串联单元测试、CSP、类型检查、构建和 Electron E2E。

## 非目标

本轮不实现：

- 截图或像素级视觉回归。
- AAPL、MSFT、TSLA 的截图基线。
- 鼠标滚轮缩放、拖动和十字光标的截图比较。
- KLineChart 内部实例、私有字段或 ResizeObserver 数量的测试专用调试 API。
- 多操作系统截图一致性。
- 自动判断配色、密度、布局美观度或交互手感。
- 改造应用生产架构或引入新的运行时依赖。

## 技术方案

### 测试运行方式

使用 Playwright 提供的 Electron API：

```ts
import { _electron as electron } from '@playwright/test'
```

测试前先执行生产构建，再用项目根目录启动 Electron：

```ts
const app = await electron.launch({ args: ['.'] })
const window = await app.firstWindow()
```

`package.json` 的 `main` 已指向 `out/main/index.js`，因此 `args: ['.']` 会启动刚生成的真实主进程、preload 和 renderer 构建产物。

测试不得依赖 `pnpm dev`、Vite renderer URL 或外部服务。

### 文件结构

```text
playwright.config.ts                # Playwright 串行、超时、trace 和测试目录配置
tests/e2e/
├── electron.fixture.ts             # 启动/关闭 Electron，提供窗口和错误收集器
└── stock-view.spec.ts              # 股票视图用户流程和窗口生命周期验收
```

如果测试所需的稳定选择器无法通过当前语义化角色和 aria label 获得，可在对应 renderer 组件增加少量语义明确的 `data-testid`。测试不得依赖 Tailwind class、KLineChart 生成的内部类名、具体 Canvas 数量或易变化的 DOM 层级。

## Fixture 设计

`electron.fixture.ts` 扩展 Playwright 的基础 `test`，向测试提供：

```ts
interface RendererErrors {
  pageErrors: string[]
  consoleErrors: string[]
}

interface ElectronFixtures {
  electronApp: ElectronApplication
  mainWindow: Page
  rendererErrors: RendererErrors
}
```

Fixture 职责：

1. 使用 `_electron.launch({ args: ['.'] })` 启动应用。
2. 获取首个窗口并等待 `#root` 出现。
3. 从窗口创建时开始监听：
   - `pageerror`
   - `console`，仅收集 `message.type() === 'error'`
4. 将错误原文保存到当前测试独立的数组，测试之间不共享。
5. teardown 中始终调用 `electronApp.close()`，即使断言失败也执行。
6. 如果应用启动失败或没有创建窗口，让测试明确失败，不吞掉异常。

第一版不设置 console 错误白名单。任何 error 级别 console 或 pageerror 都应使对应 E2E 场景失败；如果未来确认第三方库存在无害但不可消除的日志，再以精确字符串或正则增加最小白名单。

## 测试场景

### 场景 1：启动健康与股票默认视图

步骤：

1. 启动 Electron。
2. 断言 `#root` 可见且包含已渲染内容。
3. 断言 title 为“股票”的侧栏按钮可见。
4. 点击股票入口。
5. 断言 Apple 标题和 AAPL 代码可见。
6. 断言 `aria-label="AAPL 日 K 线与成交量"` 的图表容器可见。
7. 在图表容器内查找 Canvas；只要求至少一个 Canvas 可见，且 bounding box 的宽和高均大于 0。
8. 断言当前没有 pageerror 或 console error。

该场景不读取 Canvas 像素，也不假设 KLineChart 会生成固定数量的 Canvas。

### 场景 2：三只股票同步切换

按以下顺序操作并验证：

```text
Apple AAPL → Microsoft MSFT → Tesla TSLA → Apple AAPL
```

每一步断言：

- 对应股票名称可见。
- 摘要区域中的代码正确。
- 图表 aria label 更新为当前 symbol。
- 页面中只有一个以“日 K 线与成交量”结尾的图表容器。
- 图表中至少有一个可见、非零尺寸 Canvas。
- 最新价格不是占位符。

同时记录 AAPL、MSFT、TSLA 的最新价格文本，断言三个值互不相同，以防选择器只更新名称而未更新行情快照。

为避免摘要和选择器中的 symbol 文本重复，测试应将代码和价格查询限定到 `aria-label="股票摘要"` 的 section。若当前最新价格没有稳定可查询标识，可给价格元素增加 `data-testid="stock-latest-price"`；不得通过 `text-2xl` 等样式 class 查询。

### 场景 3：真实窗口尺寸适配

通过 Playwright 的 Electron `browserWindow` 访问真实 `BrowserWindow`，依次设置：

```text
960 × 600
1440 × 900
```

每次调整后等待图表 bounding box 稳定：连续两次读取的 `x/y/width/height` 相同，且中间经过一次短轮询间隔；不得用单个固定长 sleep 代替稳定条件。

断言：

- 小窗口下图表可见且宽高大于 0。
- 大窗口下图表宽度和高度均大于小窗口结果。
- 图表右边界不超过 viewport 宽度。
- 图表下边界不超过 viewport 高度。
- 调整后 Canvas 仍可见且尺寸非零。
- 全程没有 renderer 错误。

应用主窗口已有 `minWidth: 960`、`minHeight: 600`，所以小尺寸使用这两个精确下限。

### 场景 4：重复进出股票页

从股票页开始，重复三次：

1. 点击 title 为“聊天”的侧栏入口。
2. 确认股票图表容器不存在。
3. 点击 title 为“股票”的入口。
4. 确认默认 AAPL 图表重新出现。
5. 确认页面只有一个股票图表容器。
6. 确认至少一个 Canvas 可见且尺寸非零。

循环结束后断言没有 pageerror 或 console error。

该场景验证用户可见的单实例效果和重复挂载稳定性，但不尝试读取 KLineChart 私有实例数量。

## 稳定性要求

- Playwright 配置使用 `workers: 1`，Electron E2E 串行执行。
- 每个测试独立启动和关闭 Electron，避免场景之间共享 Zustand 或图表状态。
- 测试使用生产构建，不使用 HMR。
- 等待应基于可见性、aria label、Canvas bounding box 或稳定 bounding box 条件。
- 禁止使用依赖机器性能的固定多秒等待作为主要同步手段。
- 不断言 KLineChart 内部 DOM class、Canvas 精确数量、绘制像素或私有状态。
- 失败时保留 Playwright trace；成功时不保留 trace、视频或截图。
- E2E 测试不能依赖互联网或真实行情 API。

## Playwright 配置

`playwright.config.ts` 应包含：

- `testDir: './tests/e2e'`
- `workers: 1`
- `fullyParallel: false`
- 合理的单测试超时和 expect 超时
- `trace: 'retain-on-failure'`
- 不配置浏览器 project；测试直接使用 Electron API
- 不启动 `webServer`

CI 环境如需 Linux 系统依赖，应在 CI 配置中使用 Playwright 官方安装命令；本轮只要求仓库脚本和本地运行路径完整，不额外设计 CI provider 文件。

## package scripts

增加：

```json
{
  "test:e2e": "pnpm build && playwright test",
  "test:acceptance": "pnpm test && pnpm test:csp && pnpm typecheck && pnpm test:e2e"
}
```

`test:e2e` 自己执行 build，确保单独运行时不会使用过期构建产物。

`test:acceptance` 不再额外直接调用 `pnpm build`，因为最后的 `test:e2e` 已执行构建。

## 错误处理

- Electron 无法启动：测试失败并输出 launch 错误。
- 未创建首个窗口：测试失败，不返回空 fixture。
- renderer 出现 pageerror：场景末尾统一断言失败，并保留完整错误文本。
- renderer 输出 error 级别 console：场景末尾统一断言失败。
- Canvas 不存在或尺寸为零：当前场景失败，表明图表未完成有效布局。
- 切换后出现多个图表容器：场景失败，表明卸载或重新初始化边界异常。
- teardown 关闭应用失败：不得掩盖原始测试失败；若没有原始失败，则关闭失败应使测试失败。

## 测试策略

新增 E2E 测试本身应按 TDD 实施：

1. 先增加 Playwright 测试和脚本，在缺少依赖、fixture 或稳定选择器时观察预期失败。
2. 安装依赖并补齐 fixture。
3. 如测试揭示生产缺陷，先保留失败 E2E，再做最小生产修复。
4. 如只缺稳定选择器，仅添加语义明确、无行为影响的 `data-testid`。
5. 运行 `pnpm test:e2e` 验证真实 Electron 场景。
6. 最后运行 `pnpm test:acceptance` 验证所有自动验收层。

不使用 E2E 替代现有纯函数、服务和组件测试；E2E 只验证跨层用户流程和真实 Electron 生命周期。

## 完成标准

满足以下条件即认为本轮自动验收完成：

1. `pnpm test:e2e` 构建并启动真实 Electron，所有 E2E 场景通过。
2. 启动健康、股票导航、默认 AAPL、三股切换、Canvas 非零尺寸、窗口适配和重复进出均有自动测试。
3. 每个场景都断言没有 pageerror 和 error 级别 console 消息。
4. 测试无论成功或失败都会关闭自己启动的 Electron 应用。
5. `pnpm test:acceptance` 串联现有单元测试、CSP、类型检查和 Electron E2E，并全部通过。
6. 不引入截图基线、图表私有调试接口或范围外生产功能。
7. Task 6 中仍保留人工检查的项目仅限主观视觉质量和交互手感。
