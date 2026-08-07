# agent-core

Chimaera 桌面应用的本地 Python sidecar。当前只提供 FastAPI 基础服务、健康检查和 Electron/Vite 开发环境 CORS；聊天、Alpaca 代理与 Electron 进程管理尚未实现。

## 要求

- Python 3.11+
- [uv](https://docs.astral.sh/uv/)

## 安装

从仓库根目录执行：

```bash
cd agent
uv sync --dev
```

uv 会根据 `pyproject.toml` 和 `uv.lock` 创建本地虚拟环境并安装运行、测试依赖。

## 开发启动

```bash
cd agent
uv run uvicorn agent_core.main:app \
  --host 127.0.0.1 \
  --port 8787 \
  --reload
```

服务只绑定本机 IPv4 回环地址，不应将默认 host 改为 `0.0.0.0`。

## 健康检查

```bash
curl http://127.0.0.1:8787/health
```

预期响应：

```json
{"status":"ok"}
```

开发环境 CORS 允许以下来源访问服务：

- `http://localhost:5173`
- `http://127.0.0.1:5173`

浏览器访问还同时受 renderer 的 Content Security Policy (CSP) 约束。CSP 配置位于
`src/renderer/index.html`，其中 `connect-src` 已允许连接
`http://127.0.0.1:8787`。修改 sidecar 访问地址时必须同时检查 CORS 与 CSP 两层约束。

## 测试

```bash
cd agent
uv run pytest -v
```

## 环境变量与密钥

复制示例文件后再填写本地凭据：

```bash
cp agent/.env.example agent/.env
```

如果当前目录已经是 `agent/`，使用：

```bash
cp .env.example .env
```

`agent/.env` 已被仓库根目录的 `.gitignore` 忽略。不得把 Alpaca API key、secret、token 或其他凭据提交到 Git，也不得在应用日志中输出这些值。Issue #1 尚不读取这些变量；它们只为后续 Alpaca 集成保留名称约定。

## 后续接口

以下能力不属于当前实现：

- `POST /chat` 的 SSE 流式 Agent 对话
- `GET /account` 与 `GET /positions` 的 Alpaca API 代理
- Electron 对 sidecar 的启动、停止与状态管理

后续实现仍应保持密钥只由 Python sidecar 读取，Electron 主进程和渲染进程不接触密钥。
