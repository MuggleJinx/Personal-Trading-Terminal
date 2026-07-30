# my-trading 个人交易工作台 — 外壳设计

日期：2026-07-30
状态：已与用户确认方向（React + Vite + TS + Tailwind / Python sidecar 架构 / 本轮只做外壳骨架 / pnpm 管理）

## 目标

在空白仓库搭建一个完全个人化的 Electron 交易工作台外壳。视觉风格移植 ainvest-desktop（`~/Repo/gitlab-outer/ainvest-desktop`）的暗色设计体系精简版，但架构远比它简单。本轮交付：应用能启动，三个 tab（Chat / 账户 / 日历）骨架可切换，全部使用占位数据，不接任何真实 API。

## 非目标（本轮不做）

- 不接 deepagents / LLM 后端（仅 UI 骨架 + 本地回显）
- 不接 Alpaca API（仅字段名对齐的假数据）
- 不接日历真实数据源
- 不做浅色主题（变量结构预留）
- 不引入测试框架（验证方式见下）
- 不做打包分发（只需 dev 模式跑起来）

## 技术栈

- 包管理：**pnpm**
- Electron + **electron-vite**（main / preload / renderer 三段式）
- 渲染层：React 19 + TypeScript + Tailwind CSS 3
- 状态：zustand（本轮仅存 `activeView`）
- 字体：Inter（UI）/ JetBrains Mono（数字与代码），system fallback

## 项目结构

```
my-trading/
├── package.json
├── electron.vite.config.ts
├── tailwind.config.js
├── src/
│   ├── main/index.ts        # 创建窗口；安全默认值（contextIsolation 开、nodeIntegration 关）
│   ├── preload/index.ts     # 类型化 IPC bridge，本轮为空壳
│   └── renderer/
│       ├── index.html
│       ├── src/
│       │   ├── App.tsx          # 布局：侧栏 + 内容区
│       │   ├── store.ts         # zustand：activeView
│       │   ├── styles/tokens.css # 设计变量（见下）
│       │   ├── components/Sidebar.tsx
│       │   └── views/
│       │       ├── ChatView.tsx
│       │       ├── AccountView.tsx
│       │       └── CalendarView.tsx
├── agent/README.md          # Python sidecar 占位：接口约定说明
└── docs/superpowers/specs/  # 本文档
```

## 视觉设计（移植 ainvest 精简版）

暗色为唯一主题（`:root` 即暗色基线，浅色以后用 `[data-theme="light"]` 覆盖，本轮不做）。CSS 变量 + Tailwind 主题映射：

- 表面阶梯：page `#1a1a1a` → shell `#17191C` → card `#242424` → card-hover `#2a2a2a` → elevated `#2c2c2c`
- 文字：primary `#FCFCFC`，secondary（fg 66%）、tertiary（fg 44%）、placeholder（fg 34%）
- 边框：透明度派生（default fg10%、strong fg18%）
- 语义色：accent `#0169CC` / `#3F9DFF`，danger `#FF747F`，success `#4FC58F`，warning `#F2B84B`
- 金融涨跌：up `#39BA86` / down `#EB6060`（与 UI 语义色分开，勿混用）
- 字号/圆角/间距：本轮采用 Tailwind 默认刻度（与 ainvest 精确刻度差异微小，截图验证视觉可接受）；ainvest 的 xs11/sm12/md14/lg15/xl18/2xl22 字号阶与圆角/间距 token 留待将来有需要时再引入
- Tailwind 中以语义名暴露（如 `bg-page`、`bg-card`、`text-secondary`、`text-up`）

## 布局与导航

- 无边框标题栏：mac `titleBarStyle: 'hiddenInset'`，顶部预留可拖拽区
- 左侧窄图标栏（宽约 56px）：Chat / 账户 / 日历 三个图标按钮，active 态高亮；底部预留设置图标位
- 内容区渲染当前视图；不用 router，zustand `activeView: 'chat' | 'account' | 'calendar'` 条件渲染

## 三个视图骨架

**ChatView**：消息数组渲染（user / assistant 两种气泡样式）+ 底部输入框。发送后 push 用户消息，本地回显一条占位 assistant 消息。组件结构按将来 SSE 流式追加设计（消息列表由数组驱动，assistant 消息内容可增量更新），换后端时 UI 不动。

**AccountView**：顶部四张指标卡 — 净值（equity）、现金（cash）、购买力（buying_power）、今日盈亏（equity - last_equity，带涨跌色）；下方持仓表格，列：symbol / qty / avg_entry_price / current_price / market_value / unrealized_pl(%)。字段名严格对齐 Alpaca Trading API 的 Account 与 Position 对象，接真数据时只换数据源。占位数据放独立 mock 文件。

**CalendarView**：月视图网格（周一起始或周日起始均可，默认周日），可前后翻月。每格显示日期 + 当日占位指标（SPY 涨跌百分比色块）；点击某天，下方/右侧面板展开该日关键事件列表（占位：如 FOMC、CPI、财报）。假数据同样放独立 mock 文件。

## 将来接口约定（本轮只写入 agent/README.md，不实现）

- Python sidecar：FastAPI + uvicorn，跑 deepagents
- `POST /chat`：请求含消息历史，响应 SSE 流式输出
- Alpaca 数据经 sidecar 代理（如 `GET /account`、`GET /positions`）；API key 只存 Python 侧（.env），渲染进程与主进程都不接触密钥
- Electron 渲染进程直接 fetch `http://127.0.0.1:<port>`（本地回环），跨域在 sidecar 侧放开

## 错误处理

本轮全为本地占位数据，无网络与 IPC 调用，无需错误处理设计。唯一要求：应用启动失败要在终端有清晰报错（electron-vite 默认行为已够）。

## 验证方式

1. `pnpm dev` 应用启动，出现暗色主窗口
2. 三个 tab 均可切换且各自骨架渲染正确
3. 视觉符合 token（页面 #1a1a1a、卡片 #242424、涨绿跌红）
4. `pnpm typecheck`（tsc --noEmit）通过
