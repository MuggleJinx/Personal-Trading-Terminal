# 交易工作台外壳 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在空白仓库搭建 Electron 交易工作台外壳：暗色主题 + 左侧图标导航 + Chat / 账户 / 日历三个骨架视图（全部占位数据）。

**Architecture:** electron-vite 三段式（main / preload / renderer）；渲染层 React 19 + Tailwind，设计 token 用 CSS 变量承载（移植自 ainvest-desktop 精简版）；导航用 zustand 单一 `activeView` 条件渲染，不用 router。

**Tech Stack:** pnpm · Electron · electron-vite · React 19 · TypeScript · Tailwind CSS 3 · zustand

**Spec:** `docs/superpowers/specs/2026-07-30-trading-workbench-shell-design.md`

## Global Constraints

- 包管理一律 **pnpm**（不用 npm/yarn）
- 暗色为唯一主题：`:root` 即暗色基线；页面 `#1a1a1a`、卡片 `#242424`
- 金融涨跌色 up `#39BA86` / down `#EB6060`，与 UI 语义色（success/danger）分开，勿混用
- Alpaca 字段名严格对齐 API：`equity`、`last_equity`、`cash`、`buying_power`、`positions[]` 的 `symbol/qty/avg_entry_price/current_price/market_value/unrealized_pl/unrealized_plpc`，数值为字符串（与 API 一致）
- 安全默认值：`contextIsolation: true`、`nodeIntegration: false`、`sandbox: true`
- 本轮无测试框架：每个任务的验证 = `pnpm typecheck` 通过 + `pnpm dev` 手动/截图确认
- 不接任何真实 API、不做浅色主题、不做打包

**验证 `pnpm dev` 的方法（每个任务通用）：** 用后台方式启动 `pnpm dev`，等窗口出现后用截图工具（如 `screencapture`）或肉眼确认，然后杀掉进程。终端不能有未处理的报错。

---

### Task 1: 脚手架 — pnpm + electron-vite 启动出暗色空窗口

**Files:**
- Create: `package.json`
- Create: `.npmrc`
- Create: `.gitignore`
- Create: `electron.vite.config.ts`
- Create: `tsconfig.node.json`
- Create: `tsconfig.web.json`
- Create: `src/main/index.ts`
- Create: `src/preload/index.ts`
- Create: `src/renderer/index.html`
- Create: `src/renderer/src/main.tsx`

**Interfaces:**
- Consumes: 无（第一个任务）
- Produces: 可运行的 Electron 外壳；`pnpm dev` / `pnpm typecheck` 脚本；渲染入口 `src/renderer/src/main.tsx`（后续任务在此挂载 App 与样式）

- [ ] **Step 1: 写 package.json**

```json
{
  "name": "my-trading",
  "version": "0.1.0",
  "private": true,
  "main": "out/main/index.js",
  "scripts": {
    "dev": "electron-vite dev",
    "build": "electron-vite build",
    "typecheck": "tsc --noEmit -p tsconfig.node.json && tsc --noEmit -p tsconfig.web.json"
  },
  "dependencies": {
    "react": "^19.2.0",
    "react-dom": "^19.2.0",
    "zustand": "^5.0.0"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^5.0.0",
    "autoprefixer": "^10.4.20",
    "electron": "^41.1.1",
    "electron-vite": "^4.0.0",
    "postcss": "^8.4.49",
    "tailwindcss": "^3.4.17",
    "typescript": "^5.7.0",
    "vite": "^7.0.0"
  }
}
```

注意：不加 `"type": "module"`，electron-vite 默认把 main/preload 打成 CJS，`__dirname` 可直接用。若 `pnpm install` 因版本组合报 peer 冲突，允许微调版本号（记录在 commit message 里），但大版本不动。

- [ ] **Step 2: 写 .npmrc（Electron 二进制走国内镜像，参考 ainvest 的做法）**

```
electron_mirror=https://npmmirror.com/mirrors/electron/
```

- [ ] **Step 3: 写 .gitignore**

```
node_modules/
out/
dist/
.DS_Store
*.local
.env
```

- [ ] **Step 4: 写 electron.vite.config.ts**

```ts
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    plugins: [react()]
  }
})
```

- [ ] **Step 5: 写两个 tsconfig**

`tsconfig.node.json`（main / preload / 配置文件）：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "types": ["node"]
  },
  "include": ["src/main/**/*", "src/preload/**/*", "electron.vite.config.ts"]
}
```

`tsconfig.web.json`（renderer）：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"]
  },
  "include": ["src/renderer/src/**/*"]
}
```

- [ ] **Step 6: 写 src/main/index.ts**

```ts
import { app, BrowserWindow } from 'electron'
import { join } from 'node:path'

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#1a1a1a',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
```

- [ ] **Step 7: 写 src/preload/index.ts（空壳 bridge）**

```ts
import { contextBridge } from 'electron'

// 本轮无 IPC；将来类型化 API 从这里暴露
contextBridge.exposeInMainWorld('api', {})
```

- [ ] **Step 8: 写 src/renderer/index.html**

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <title>my-trading</title>
    <meta
      http-equiv="Content-Security-Policy"
      content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:"
    />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 9: 写 src/renderer/src/main.tsx（临时内容，Task 3 会替换为 App）**

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <div style={{ color: '#FCFCFC', padding: 24 }}>my-trading shell OK</div>
  </StrictMode>
)
```

- [ ] **Step 10: 安装依赖**

Run: `pnpm install`
Expected: 成功，无 ERR（peer warning 可接受）

- [ ] **Step 11: typecheck**

Run: `pnpm typecheck`
Expected: 通过，无输出错误

- [ ] **Step 12: 启动验证**

Run: 后台 `pnpm dev`，确认出现暗色窗口且渲染 "my-trading shell OK"，终端无报错，然后杀进程
Expected: 窗口背景 #1a1a1a

- [ ] **Step 13: Commit**

```bash
git add -A
git commit -m "feat: electron-vite 脚手架，暗色空窗口可启动"
```

---

### Task 2: 设计 token + Tailwind 接入

**Files:**
- Create: `tailwind.config.js`
- Create: `postcss.config.js`
- Create: `src/renderer/src/styles/tokens.css`
- Create: `src/renderer/src/styles/index.css`
- Modify: `src/renderer/src/main.tsx`（引入样式）

**Interfaces:**
- Consumes: Task 1 的渲染入口
- Produces: Tailwind 语义类供所有视图使用 — 背景 `bg-page/bg-shell/bg-card/bg-card-hover/bg-elevated`；文字 `text-primary/text-secondary/text-tertiary/placeholder:text-placeholder`；涨跌 `text-up/text-down`、`bg-up/bg-down`、色块底 `bg-up-faint/bg-down-faint`；语义 `bg-accent/text-accent-2/text-danger/text-success/text-warning`；边框默认色已全局生效（直接写 `border`/`border-t`），加强用 `border-strong`、弱化 `border-subtle`；字体 `font-ui/font-mono`

- [ ] **Step 1: 写 tailwind.config.js**

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        page: 'var(--bg-page)',
        shell: 'var(--bg-shell)',
        card: 'var(--bg-card)',
        'card-hover': 'var(--bg-card-hover)',
        elevated: 'var(--bg-elevated)',
        accent: 'var(--accent)',
        'accent-2': 'var(--accent-2)',
        danger: 'var(--danger)',
        success: 'var(--success)',
        warning: 'var(--warning)',
        up: 'var(--trading-up)',
        'up-faint': 'var(--trading-up-faint)',
        down: 'var(--trading-down)',
        'down-faint': 'var(--trading-down-faint)'
      },
      textColor: {
        primary: 'var(--text-primary)',
        secondary: 'var(--text-secondary)',
        tertiary: 'var(--text-tertiary)',
        placeholder: 'var(--text-placeholder)'
      },
      borderColor: {
        DEFAULT: 'var(--border-default)',
        subtle: 'var(--border-subtle)',
        strong: 'var(--border-strong)'
      },
      fontFamily: {
        ui: ['Inter', 'system-ui', 'PingFang SC', 'sans-serif'],
        mono: ['JetBrains Mono', 'SF Mono', 'Menlo', 'monospace']
      }
    }
  },
  plugins: []
}
```

- [ ] **Step 2: 写 postcss.config.js**

```js
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {}
  }
}
```

- [ ] **Step 3: 写 src/renderer/src/styles/tokens.css**

```css
/* 设计 token — 移植自 ainvest-desktop 精简版。暗色为基线（:root）。
   将来加浅色主题时用 [data-theme="light"] 覆盖，勿在组件里写死 hex。 */
:root {
  /* 表面阶梯 */
  --bg-page: #1a1a1a;
  --bg-shell: #17191c;
  --bg-card: #242424;
  --bg-card-hover: #2a2a2a;
  --bg-elevated: #2c2c2c;

  /* 文字（fg 基色 #FCFCFC，透明度派生） */
  --text-primary: #fcfcfc;
  --text-secondary: rgb(252 252 252 / 0.66);
  --text-tertiary: rgb(252 252 252 / 0.44);
  --text-placeholder: rgb(252 252 252 / 0.34);

  /* 边框（透明度派生） */
  --border-default: rgb(252 252 252 / 0.1);
  --border-subtle: rgb(252 252 252 / 0.08);
  --border-strong: rgb(252 252 252 / 0.18);

  /* UI 语义色 */
  --accent: #0169cc;
  --accent-2: #3f9dff;
  --danger: #ff747f;
  --success: #4fc58f;
  --warning: #f2b84b;

  /* 金融涨跌（与 UI 语义色分开，勿混用）。
     faint 版给色块底色用：Tailwind 对 var() 颜色不支持 /opacity 修饰符，须显式派生 token。 */
  --trading-up: #39ba86;
  --trading-up-faint: rgb(57 186 134 / 0.15);
  --trading-down: #eb6060;
  --trading-down-faint: rgb(235 96 96 / 0.15);
}
```

- [ ] **Step 4: 写 src/renderer/src/styles/index.css**

```css
@import './tokens.css';

@tailwind base;
@tailwind components;
@tailwind utilities;

html,
body,
#root {
  height: 100%;
}

body {
  margin: 0;
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: Inter, system-ui, 'PingFang SC', sans-serif;
  font-size: 14px;
  -webkit-font-smoothing: antialiased;
}
```

- [ ] **Step 5: 在 main.tsx 顶部引入样式**

```tsx
import './styles/index.css'
```

同时把临时 div 的内联 style 删掉，换成 `className="p-6 text-sm"`（验证 Tailwind 生效）。

- [ ] **Step 6: 验证**

Run: `pnpm typecheck`；后台 `pnpm dev` 确认页面背景 #1a1a1a、文字浅色、无控制台报错，然后杀进程
Expected: 均通过

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: 设计 token（ainvest 精简版）+ Tailwind 接入"
```

---

### Task 3: 导航骨架 — store + Sidebar + App + 三个 stub 视图

**Files:**
- Create: `src/renderer/src/store.ts`
- Create: `src/renderer/src/components/Sidebar.tsx`
- Create: `src/renderer/src/App.tsx`
- Create: `src/renderer/src/views/ChatView.tsx`（stub，Task 4 替换）
- Create: `src/renderer/src/views/AccountView.tsx`（stub，Task 5 替换）
- Create: `src/renderer/src/views/CalendarView.tsx`（stub，Task 6 替换）
- Modify: `src/renderer/src/main.tsx`（渲染 App）

**Interfaces:**
- Consumes: Task 2 的 Tailwind 语义类
- Produces: `useAppStore`（`{ activeView: View; setActiveView(v: View): void }`，`type View = 'chat' | 'account' | 'calendar'`）；App 布局中每个视图占满 `main` 区域（父容器 `min-h-0 flex-1`），视图组件默认导出、无 props

- [ ] **Step 1: 写 src/renderer/src/store.ts**

```ts
import { create } from 'zustand'

export type View = 'chat' | 'account' | 'calendar'

interface AppState {
  activeView: View
  setActiveView: (v: View) => void
}

export const useAppStore = create<AppState>((set) => ({
  activeView: 'chat',
  setActiveView: (v) => set({ activeView: v })
}))
```

- [ ] **Step 2: 写三个 stub 视图（内容仅占位标题，文件路径见上）**

`ChatView.tsx`：

```tsx
export default function ChatView() {
  return <div className="p-6 text-secondary">Chat（待实现）</div>
}
```

`AccountView.tsx` 与 `CalendarView.tsx` 同样式，文案分别为 `账户（待实现）`、`日历（待实现）`。

- [ ] **Step 3: 写 src/renderer/src/components/Sidebar.tsx**

```tsx
import type { ReactNode } from 'react'
import { useAppStore, type View } from '../store'

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  )
}

function AccountIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
      <path d="M22 12A10 10 0 0 0 12 2v10z" />
    </svg>
  )
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  )
}

const items: { view: View; label: string; icon: ReactNode }[] = [
  { view: 'chat', label: '聊天', icon: <ChatIcon /> },
  { view: 'account', label: '账户', icon: <AccountIcon /> },
  { view: 'calendar', label: '日历', icon: <CalendarIcon /> }
]

export default function Sidebar() {
  const activeView = useAppStore((s) => s.activeView)
  const setActiveView = useAppStore((s) => s.setActiveView)
  return (
    <nav className="flex w-14 shrink-0 flex-col items-center border-r bg-shell">
      {/* 顶部拖拽区，给 mac 红绿灯留位 */}
      <div className="h-10 w-full shrink-0 [-webkit-app-region:drag]" />
      <div className="flex flex-col gap-1 pt-2">
        {items.map((it) => (
          <button
            key={it.view}
            title={it.label}
            onClick={() => setActiveView(it.view)}
            className={
              'flex h-10 w-10 items-center justify-center rounded-lg transition-colors ' +
              (activeView === it.view
                ? 'bg-card text-primary'
                : 'text-tertiary hover:bg-card-hover hover:text-secondary')
            }
          >
            {it.icon}
          </button>
        ))}
      </div>
    </nav>
  )
}
```

- [ ] **Step 4: 写 src/renderer/src/App.tsx**

```tsx
import Sidebar from './components/Sidebar'
import ChatView from './views/ChatView'
import AccountView from './views/AccountView'
import CalendarView from './views/CalendarView'
import { useAppStore } from './store'

export default function App() {
  const activeView = useAppStore((s) => s.activeView)
  return (
    <div className="flex h-full font-ui">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        {/* 顶部拖拽条（无边框标题栏） */}
        <div className="h-10 shrink-0 [-webkit-app-region:drag]" />
        <main className="min-h-0 flex-1">
          {activeView === 'chat' && <ChatView />}
          {activeView === 'account' && <AccountView />}
          {activeView === 'calendar' && <CalendarView />}
        </main>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: 改 main.tsx 渲染 App**

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
```

- [ ] **Step 6: 验证**

Run: `pnpm typecheck`；后台 `pnpm dev`：侧栏三个图标可点击切换、active 态高亮、顶部拖拽条可拖动窗口，然后杀进程
Expected: 均通过

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: 侧栏导航 + 三视图骨架切换"
```

---

### Task 4: ChatView — 消息列表 + 输入框 + 本地回显

**Files:**
- Modify: `src/renderer/src/views/ChatView.tsx`（整体替换 stub）

**Interfaces:**
- Consumes: Task 2 语义类；App 提供的满高容器
- Produces: 无对外接口。内部 `Message { id: number; role: 'user' | 'assistant'; content: string }`，列表由数组驱动（将来 SSE 增量更新只改数据层）

- [ ] **Step 1: 整体替换 ChatView.tsx**

```tsx
import { useRef, useState } from 'react'

interface Message {
  id: number
  role: 'user' | 'assistant'
  content: string
}

export default function ChatView() {
  const [messages, setMessages] = useState<Message[]>([
    { id: 0, role: 'assistant', content: '你好，我是你的交易助手。（占位回复，deepagents 后端尚未接入）' }
  ])
  const [input, setInput] = useState('')
  const nextId = useRef(1)

  function send() {
    const text = input.trim()
    if (!text) return
    const userMsg: Message = { id: nextId.current++, role: 'user', content: text }
    const reply: Message = {
      id: nextId.current++,
      role: 'assistant',
      content: `（占位回复）已收到：${text}`
    }
    setMessages((prev) => [...prev, userMsg, reply])
    setInput('')
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto px-6 py-4">
        {messages.map((m) => (
          <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
            <div
              className={
                'max-w-[70%] rounded-xl px-4 py-2 text-sm leading-relaxed ' +
                (m.role === 'user' ? 'bg-accent text-white' : 'bg-card text-primary')
              }
            >
              {m.content}
            </div>
          </div>
        ))}
      </div>
      <div className="shrink-0 border-t px-6 py-4">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') send()
            }}
            placeholder="问点什么…"
            className="flex-1 rounded-lg border bg-card px-3 py-2 text-sm text-primary outline-none placeholder:text-placeholder focus:border-strong"
          />
          <button
            onClick={send}
            className="rounded-lg bg-accent px-4 py-2 text-sm text-white transition-colors hover:opacity-90"
          >
            发送
          </button>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: 验证**

Run: `pnpm typecheck`；后台 `pnpm dev`：输入文字回车/点发送 → 右侧蓝色用户气泡 + 左侧卡片色占位回复；空输入不发送，然后杀进程
Expected: 均通过

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: ChatView 消息列表与本地回显"
```

---

### Task 5: AccountView — 指标卡 + 持仓表（Alpaca 字段对齐的假数据）

**Files:**
- Create: `src/renderer/src/mocks/account.ts`
- Modify: `src/renderer/src/views/AccountView.tsx`（整体替换 stub）

**Interfaces:**
- Consumes: Task 2 语义类（含 `text-up/text-down`、`font-mono`）
- Produces: `mocks/account.ts` 导出 `Account`、`Position` 接口与 `mockAccount`、`mockPositions`（字段名即 Alpaca API 字段，数值为字符串）。将来接真数据时只替换此文件的数据来源。

- [ ] **Step 1: 写 src/renderer/src/mocks/account.ts**

```ts
// 字段名严格对齐 Alpaca Trading API（Account / Position 对象）。
// 数值为字符串，与 API 返回一致；接真数据时只换数据源，接口不变。
export interface Account {
  equity: string
  last_equity: string
  cash: string
  buying_power: string
}

export interface Position {
  symbol: string
  qty: string
  avg_entry_price: string
  current_price: string
  market_value: string
  unrealized_pl: string
  unrealized_plpc: string
}

export const mockAccount: Account = {
  equity: '128450.32',
  last_equity: '126902.11',
  cash: '23120.45',
  buying_power: '46240.90'
}

export const mockPositions: Position[] = [
  { symbol: 'AAPL', qty: '120', avg_entry_price: '182.35', current_price: '196.20', market_value: '23544.00', unrealized_pl: '1662.00', unrealized_plpc: '0.0760' },
  { symbol: 'NVDA', qty: '40', avg_entry_price: '512.10', current_price: '486.75', market_value: '19470.00', unrealized_pl: '-1014.00', unrealized_plpc: '-0.0495' },
  { symbol: 'SPY', qty: '35', avg_entry_price: '498.60', current_price: '512.30', market_value: '17930.50', unrealized_pl: '479.50', unrealized_plpc: '0.0275' },
  { symbol: 'TSLA', qty: '25', avg_entry_price: '244.80', current_price: '238.15', market_value: '5953.75', unrealized_pl: '-166.25', unrealized_plpc: '-0.0272' }
]
```

- [ ] **Step 2: 整体替换 AccountView.tsx**

```tsx
import { mockAccount, mockPositions } from '../mocks/account'

const fmt = (v: string) =>
  Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const pnlColor = (n: number) => (n >= 0 ? 'text-up' : 'text-down')

function StatCard({ label, value, sub, subColor }: { label: string; value: string; sub?: string; subColor?: string }) {
  return (
    <div className="rounded-xl bg-card p-4">
      <div className="text-xs text-tertiary">{label}</div>
      <div className="mt-1 font-mono text-xl text-primary">{value}</div>
      {sub && <div className={'mt-0.5 font-mono text-xs ' + (subColor ?? 'text-secondary')}>{sub}</div>}
    </div>
  )
}

export default function AccountView() {
  const a = mockAccount
  const dayPnl = Number(a.equity) - Number(a.last_equity)
  const dayPnlPct = (dayPnl / Number(a.last_equity)) * 100
  const sign = dayPnl >= 0 ? '+' : ''

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="净值 equity" value={`$${fmt(a.equity)}`} />
        <StatCard label="现金 cash" value={`$${fmt(a.cash)}`} />
        <StatCard label="购买力 buying_power" value={`$${fmt(a.buying_power)}`} />
        <StatCard
          label="今日盈亏"
          value={`${sign}$${fmt(String(Math.abs(dayPnl)))}`}
          sub={`${sign}${dayPnlPct.toFixed(2)}%`}
          subColor={pnlColor(dayPnl)}
        />
      </div>

      <div className="mt-6 rounded-xl bg-card">
        <div className="border-b px-4 py-3 text-sm font-medium text-primary">持仓</div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-tertiary">
              <th className="px-4 py-2 font-normal">代码</th>
              <th className="px-4 py-2 text-right font-normal">数量</th>
              <th className="px-4 py-2 text-right font-normal">成本价</th>
              <th className="px-4 py-2 text-right font-normal">现价</th>
              <th className="px-4 py-2 text-right font-normal">市值</th>
              <th className="px-4 py-2 text-right font-normal">浮动盈亏</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {mockPositions.map((p) => {
              const pl = Number(p.unrealized_pl)
              const plpc = Number(p.unrealized_plpc) * 100
              const s = pl >= 0 ? '+' : ''
              return (
                <tr key={p.symbol} className="border-t border-subtle">
                  <td className="px-4 py-2.5 font-ui font-medium text-primary">{p.symbol}</td>
                  <td className="px-4 py-2.5 text-right text-secondary">{p.qty}</td>
                  <td className="px-4 py-2.5 text-right text-secondary">{fmt(p.avg_entry_price)}</td>
                  <td className="px-4 py-2.5 text-right text-primary">{fmt(p.current_price)}</td>
                  <td className="px-4 py-2.5 text-right text-primary">{fmt(p.market_value)}</td>
                  <td className={'px-4 py-2.5 text-right ' + pnlColor(pl)}>
                    {s}{fmt(p.unrealized_pl)} ({s}{plpc.toFixed(2)}%)
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: 验证**

Run: `pnpm typecheck`；后台 `pnpm dev`：账户 tab 显示 4 张指标卡（今日盈亏为绿色 +1548.21 / +1.22%），持仓表 NVDA/TSLA 为红色负盈亏，然后杀进程
Expected: 均通过

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: AccountView 指标卡与持仓表（Alpaca 字段假数据）"
```

---

### Task 6: CalendarView — 月视图网格 + 当日事件面板

**Files:**
- Create: `src/renderer/src/lib/calendar.ts`
- Create: `src/renderer/src/mocks/calendar.ts`
- Modify: `src/renderer/src/views/CalendarView.tsx`（整体替换 stub）

**Interfaces:**
- Consumes: Task 2 语义类
- Produces: `lib/calendar.ts` 导出 `monthGrid(year: number, month: number): CalendarCell[]`（month 0–11，周日起始，固定返回 42 格）与 `toKey(d: Date): string`（`YYYY-MM-DD`）；`mocks/calendar.ts` 导出 `DayInfo { spyChangePct?: number; events?: string[] }` 与 `mockCalendar: Record<string, DayInfo>`

- [ ] **Step 1: 写 src/renderer/src/lib/calendar.ts**

```ts
export interface CalendarCell {
  date: string // YYYY-MM-DD
  day: number
  inMonth: boolean
}

export function toKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/** month: 0-11。周日起始，固定 6 行 × 7 列 = 42 格。 */
export function monthGrid(year: number, month: number): CalendarCell[] {
  const first = new Date(year, month, 1)
  const start = new Date(year, month, 1 - first.getDay())
  const cells: CalendarCell[] = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    cells.push({ date: toKey(d), day: d.getDate(), inMonth: d.getMonth() === month })
  }
  return cells
}
```

- [ ] **Step 2: 写 src/renderer/src/mocks/calendar.ts**

```ts
export interface DayInfo {
  /** 当日 SPY 涨跌 %（正=涨） */
  spyChangePct?: number
  /** 当日关键事件 */
  events?: string[]
}

// key: YYYY-MM-DD。示例数据集中在 2026-07 / 2026-08。
export const mockCalendar: Record<string, DayInfo> = {
  '2026-07-28': { spyChangePct: 0.42, events: ['MSFT 财报（盘后）'] },
  '2026-07-29': { spyChangePct: -0.18, events: ['FOMC 利率决议', 'META 财报（盘后）'] },
  '2026-07-30': { spyChangePct: 0.85, events: ['初请失业金人数', 'AAPL 财报（盘后）'] },
  '2026-07-31': { spyChangePct: -0.6, events: ['PCE 物价指数'] },
  '2026-08-07': { spyChangePct: 0.12, events: ['非农就业报告'] },
  '2026-08-12': { events: ['CPI 公布'] }
}
```

- [ ] **Step 3: 整体替换 CalendarView.tsx**

```tsx
import { useState } from 'react'
import { monthGrid, toKey } from '../lib/calendar'
import { mockCalendar } from '../mocks/calendar'

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

export default function CalendarView() {
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [selected, setSelected] = useState(toKey(today))

  function shiftMonth(delta: number) {
    const d = new Date(year, month + delta, 1)
    setYear(d.getFullYear())
    setMonth(d.getMonth())
  }

  const cells = monthGrid(year, month)
  const info = mockCalendar[selected]

  return (
    <div className="flex h-full flex-col p-6">
      <div className="mb-4 flex items-center gap-3">
        <button
          onClick={() => shiftMonth(-1)}
          className="flex h-8 w-8 items-center justify-center rounded-md text-secondary hover:bg-card-hover"
        >
          ‹
        </button>
        <div className="w-32 text-center text-lg font-medium text-primary">
          {year} 年 {month + 1} 月
        </div>
        <button
          onClick={() => shiftMonth(1)}
          className="flex h-8 w-8 items-center justify-center rounded-md text-secondary hover:bg-card-hover"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs text-tertiary">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>

      <div className="grid flex-1 grid-cols-7 grid-rows-6 gap-1">
        {cells.map((c) => {
          const d = mockCalendar[c.date]
          const pct = d?.spyChangePct
          const isSelected = c.date === selected
          return (
            <button
              key={c.date}
              onClick={() => setSelected(c.date)}
              className={
                'flex flex-col items-start rounded-lg border p-2 text-left transition-colors ' +
                (isSelected ? 'border-strong bg-card' : 'border-subtle hover:bg-card-hover') +
                (c.inMonth ? '' : ' opacity-35')
              }
            >
              <span className="text-xs text-secondary">{c.day}</span>
              {pct !== undefined && (
                <span
                  className={
                    'mt-1 rounded px-1 py-0.5 font-mono text-[11px] ' +
                    (pct >= 0 ? 'bg-up-faint text-up' : 'bg-down-faint text-down')
                  }
                >
                  SPY {pct >= 0 ? '+' : ''}
                  {pct.toFixed(2)}%
                </span>
              )}
              {d?.events && d.events.length > 0 && (
                <span className="mt-auto h-1.5 w-1.5 rounded-full bg-warning" />
              )}
            </button>
          )
        })}
      </div>

      <div className="mt-4 shrink-0 rounded-xl bg-card p-4">
        <div className="text-sm font-medium text-primary">{selected}</div>
        {info?.events && info.events.length > 0 ? (
          <ul className="mt-2 space-y-1">
            {info.events.map((e) => (
              <li key={e} className="text-sm text-secondary">
                · {e}
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-2 text-sm text-tertiary">当日暂无关键事件</div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: 验证**

Run: `pnpm typecheck`；后台 `pnpm dev`：日历 tab 显示当月网格，2026-07-30 有绿色 SPY +0.85% 色块与事件圆点；点击该日下方面板列出两条事件；‹ › 可翻月，然后杀进程
Expected: 均通过

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: CalendarView 月视图与当日事件面板"
```

---

### Task 7: agent sidecar 占位说明 + 收尾验证

**Files:**
- Create: `agent/README.md`

**Interfaces:**
- Consumes: 无
- Produces: 将来 Python sidecar 的接口约定文档（供下一轮实现时遵循）

- [ ] **Step 1: 写 agent/README.md**

```markdown
# agent — Python sidecar（未实现，接口约定）

将来在此目录实现 deepagents（LangChain 系）的 FastAPI 服务。约定：

- 运行：`uvicorn`，监听 `127.0.0.1:8787`
- `POST /chat`：body `{ "messages": [{ "role": "user" | "assistant", "content": string }] }`，SSE 流式返回增量文本
- `GET /account`、`GET /positions`：代理 Alpaca Trading API，原样返回字段
- Alpaca API key 只存本目录 `.env`（已在根 .gitignore 排除），Electron 渲染进程与主进程都不接触密钥
- CORS：放开 Electron dev 源（`http://localhost:5173`）；生产 file:// 场景届时再定
- Electron 渲染进程直接 `fetch('http://127.0.0.1:8787/...')`
```

- [ ] **Step 2: 收尾全量验证（对照 spec 验证节）**

Run: `pnpm typecheck` 通过；后台 `pnpm dev`：
1. 应用启动出暗色主窗口
2. 三个 tab 均可切换且骨架渲染正确
3. 页面 #1a1a1a、卡片 #242424、涨绿跌红
Expected: 全部通过，控制台无报错

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "docs: agent sidecar 接口约定占位"
```
