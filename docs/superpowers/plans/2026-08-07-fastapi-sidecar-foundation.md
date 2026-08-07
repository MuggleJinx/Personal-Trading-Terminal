# FastAPI Sidecar 基础服务与健康检查 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 `agent/` 中建立一个使用 uv 管理、仅监听本机的 FastAPI sidecar，并提供经过自动化测试的 `GET /health` 与开发环境 CORS。

**Architecture:** Python 子项目采用 `src` 布局，发行名为 `agent-core`，导入包名为 `agent_core`。`agent_core.main.create_app()` 构造 FastAPI 应用，模块级 `app` 供 Uvicorn 加载；`agent_core.settings` 集中保存本地监听与 CORS 常量。实现按 TDD 顺序先完成应用与健康检查，再加入 CORS，最后补齐环境示例、运行文档和真实进程验收。

**Tech Stack:** Python 3.11+ · uv · FastAPI · Uvicorn · pytest · HTTPX/TestClient · hatchling

**Spec:** `docs/superpowers/specs/2026-08-07-fastapi-sidecar-foundation-design.md`

## Global Constraints

- Python 最低版本必须是 3.11。
- 依赖管理必须使用 uv，并提交 `agent/uv.lock`。
- Python 项目发行名称必须是 `agent-core`，导入包必须是 `agent_core`。
- 服务文档与验收命令必须绑定 `127.0.0.1:8787`，不得默认绑定 `0.0.0.0`。
- `GET /health` 必须返回 HTTP 200，且 JSON 严格等于 `{"status": "ok"}`。
- CORS 只允许 `http://localhost:5173` 与 `http://127.0.0.1:5173`，不得使用来源通配符，不启用跨域凭据。
- `.env.example` 只能包含环境变量名称和空值；不得提交真实或仿真的 API key、token、secret。
- 不实现 `/chat`、SSE、Alpaca 代理、Deep Agents 或 Electron sidecar 进程管理。
- 不增加输出环境变量、授权头或密钥值的日志。

## File Map

- Create `agent/pyproject.toml`：Python 元数据、运行/开发依赖、构建后端和 pytest 配置。
- Create `agent/uv.lock`：uv 生成的依赖锁文件。
- Create `agent/src/agent_core/__init__.py`：声明 `agent_core` 包。
- Create `agent/src/agent_core/main.py`：`create_app() -> FastAPI`、模块级 `app`、`GET /health` 和 CORS 中间件。
- Create `agent/src/agent_core/settings.py`：`HOST`、`PORT`、`CORS_ORIGINS` 非敏感常量。
- Create `agent/tests/test_health.py`：应用导入、健康检查、配置与 CORS 行为测试。
- Create `agent/.env.example`：未来 Alpaca 凭据变量名的空值模板。
- Modify `agent/README.md`：替换占位说明，记录安装、启动、测试、安全边界与后续接口范围。

---

### Task 1: 初始化 Python 项目并实现健康检查

**Files:**
- Create: `agent/pyproject.toml`
- Create: `agent/uv.lock`
- Create: `agent/src/agent_core/__init__.py`
- Create: `agent/src/agent_core/main.py`
- Create: `agent/tests/test_health.py`

**Interfaces:**
- Consumes: 无。
- Produces: `agent_core.main.create_app() -> fastapi.FastAPI`；`agent_core.main.app: fastapi.FastAPI`；`GET /health -> {"status": "ok"}`。Task 2 将在 `create_app()` 中注册 CORS 中间件。

- [ ] **Step 1: 创建可安装但尚无应用模块的 uv 项目骨架**

创建 `agent/pyproject.toml`：

```toml
[project]
name = "agent-core"
version = "0.1.0"
description = "Local FastAPI sidecar for the Chimaera trading terminal"
readme = "README.md"
requires-python = ">=3.11"
dependencies = [
    "fastapi>=0.115,<1",
    "uvicorn[standard]>=0.34,<1",
]

[dependency-groups]
dev = [
    "httpx>=0.28,<1",
    "pytest>=8.3,<10",
]

[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[tool.pytest.ini_options]
testpaths = ["tests"]
```

创建空的 `agent/src/agent_core/__init__.py`，然后安装并锁定依赖：

```bash
cd agent
uv sync --dev
```

预期：命令成功，生成 `agent/uv.lock` 和本地 `.venv`；根 `.gitignore` 的 `.env` 规则与本任务无冲突。

- [ ] **Step 2: 编写应用导入和健康检查的失败测试**

创建 `agent/tests/test_health.py`：

```python
from fastapi import FastAPI
from fastapi.testclient import TestClient

from agent_core.main import app, create_app


def test_module_exports_fastapi_app() -> None:
    assert isinstance(app, FastAPI)
    assert isinstance(create_app(), FastAPI)


def test_health_returns_ok() -> None:
    response = TestClient(create_app()).get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
```

- [ ] **Step 3: 运行测试，确认因应用模块不存在而失败**

Run:

```bash
cd agent
uv run pytest tests/test_health.py -v
```

Expected: FAIL during collection with `ModuleNotFoundError: No module named 'agent_core.main'`。

- [ ] **Step 4: 实现最小 FastAPI 应用与健康检查**

创建 `agent/src/agent_core/main.py`：

```python
from fastapi import FastAPI


def create_app() -> FastAPI:
    application = FastAPI()

    @application.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return application


app = create_app()
```

- [ ] **Step 5: 运行健康检查测试并确认通过**

Run:

```bash
cd agent
uv run pytest tests/test_health.py -v
```

Expected: `2 passed`。

- [ ] **Step 6: 检查锁文件与项目元数据**

Run:

```bash
cd agent
uv lock --check
uv run python -c 'from agent_core.main import app; print(app.title)'
```

Expected: `uv lock --check` 成功，Python 命令输出 FastAPI 默认标题 `FastAPI`。

- [ ] **Step 7: 提交项目基础与健康检查**

```bash
git add agent/pyproject.toml agent/uv.lock agent/src/agent_core/__init__.py agent/src/agent_core/main.py agent/tests/test_health.py
git commit -m "feat: add FastAPI sidecar health endpoint"
```

---

### Task 2: 增加本地配置与开发环境 CORS

**Files:**
- Create: `agent/src/agent_core/settings.py`
- Modify: `agent/src/agent_core/main.py`
- Modify: `agent/tests/test_health.py`

**Interfaces:**
- Consumes: Task 1 的 `create_app() -> FastAPI` 与模块级 `app`。
- Produces: `agent_core.settings.HOST: str`、`PORT: int`、`CORS_ORIGINS: tuple[str, ...]`；`create_app()` 创建的每个应用均允许两个指定 Vite 来源的跨域 GET/预检请求。

- [ ] **Step 1: 为固定配置和 CORS 行为添加失败测试**

在 `agent/tests/test_health.py` 的 import 区增加：

```python
import pytest

from agent_core.settings import CORS_ORIGINS, HOST, PORT
```

在文件末尾增加：

```python
def test_local_server_defaults() -> None:
    assert HOST == "127.0.0.1"
    assert PORT == 8787
    assert CORS_ORIGINS == (
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    )


@pytest.mark.parametrize("origin", CORS_ORIGINS)
def test_cors_preflight_allows_vite_development_origins(origin: str) -> None:
    response = TestClient(create_app()).options(
        "/health",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == origin
    assert "GET" in response.headers["access-control-allow-methods"]
    assert response.headers.get("access-control-allow-credentials") is None


def test_cors_does_not_allow_unknown_origin() -> None:
    response = TestClient(create_app()).options(
        "/health",
        headers={
            "Origin": "http://example.com",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert "access-control-allow-origin" not in response.headers
```

- [ ] **Step 2: 运行新增测试并确认失败**

Run:

```bash
cd agent
uv run pytest tests/test_health.py -v
```

Expected: FAIL during collection with `ModuleNotFoundError: No module named 'agent_core.settings'`。

- [ ] **Step 3: 实现非敏感配置常量**

创建 `agent/src/agent_core/settings.py`：

```python
HOST = "127.0.0.1"
PORT = 8787
CORS_ORIGINS = (
    "http://localhost:5173",
    "http://127.0.0.1:5173",
)
```

- [ ] **Step 4: 运行测试并确认仅 CORS 行为仍失败**

Run:

```bash
cd agent
uv run pytest tests/test_health.py -v
```

Expected: 本地默认配置测试通过；两个允许来源的预检测试因缺少 `access-control-allow-origin` 而失败。未知来源测试通过。

- [ ] **Step 5: 在应用工厂中注册最小 CORS 中间件**

将 `agent/src/agent_core/main.py` 更新为：

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from agent_core.settings import CORS_ORIGINS


def create_app() -> FastAPI:
    application = FastAPI()
    application.add_middleware(
        CORSMiddleware,
        allow_origins=list(CORS_ORIGINS),
        allow_methods=["GET"],
        allow_headers=["*"],
        allow_credentials=False,
    )

    @application.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return application


app = create_app()
```

- [ ] **Step 6: 运行完整 Python 测试并确认通过**

Run:

```bash
cd agent
uv run pytest -v
```

Expected: `6 passed`（两个基础测试、一个配置测试、两个参数化允许来源用例、一个拒绝来源用例）。

- [ ] **Step 7: 提交配置与 CORS**

```bash
git add agent/src/agent_core/settings.py agent/src/agent_core/main.py agent/tests/test_health.py
git commit -m "feat: configure sidecar development CORS"
```

---

### Task 3: 补齐安全环境模板、运行文档和端到端验收

**Files:**
- Create: `agent/.env.example`
- Modify: `agent/README.md`

**Interfaces:**
- Consumes: Task 1/2 的 `agent_core.main:app`、`HOST = "127.0.0.1"`、`PORT = 8787` 和完整 pytest 套件。
- Produces: 可复制执行的安装、开发启动、健康检查和测试说明；仅含空值的 Alpaca 环境变量模板；真实 Uvicorn 进程验收证据。

- [ ] **Step 1: 创建无凭据的环境变量示例**

创建 `agent/.env.example`：

```dotenv
ALPACA_API_KEY=
ALPACA_SECRET_KEY=
```

- [ ] **Step 2: 将占位 README 替换为实际开发说明**

将 `agent/README.md` 完整更新为：

````markdown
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
````

- [ ] **Step 3: 验证 `.env` 忽略规则和示例文件内容**

Run from repository root:

```bash
git check-ignore -v agent/.env
test "$(cat agent/.env.example)" = $'ALPACA_API_KEY=\nALPACA_SECRET_KEY='
```

Expected: 第一条命令显示根 `.gitignore` 的 `.env` 规则；第二条命令退出码为 0。

- [ ] **Step 4: 运行锁文件检查与完整测试**

Run:

```bash
cd agent
uv lock --check
uv run pytest -v
```

Expected: 锁文件检查成功，pytest 报告 `6 passed`。

- [ ] **Step 5: 启动真实 Uvicorn 进程并通过 curl 验收**

Run from repository root:

```bash
cd agent
log_file="$(mktemp)"
uv run uvicorn agent_core.main:app --host 127.0.0.1 --port 8787 >"$log_file" 2>&1 &
server_pid=$!
cleanup() {
  kill "$server_pid" 2>/dev/null || true
  wait "$server_pid" 2>/dev/null || true
  rm -f "$log_file"
}
trap cleanup EXIT

for _ in $(seq 1 30); do
  if response="$(curl --silent --show-error --fail http://127.0.0.1:8787/health 2>/dev/null)"; then
    break
  fi
  sleep 0.2
done

test "$response" = '{"status":"ok"}'
grep -q 'Uvicorn running on http://127.0.0.1:8787' "$log_file"
printf '%s\n' "$response"
```

Expected: 输出 `{"status":"ok"}`；两个 `test`/`grep` 断言均成功；trap 终止服务且不遗留监听 8787 的进程。

- [ ] **Step 6: 检查变更、敏感值和仓库状态**

Run from repository root:

```bash
git diff --check
git grep -nE '(sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----)' -- . ':!pnpm-lock.yaml' || true
git status --short
```

Expected: `git diff --check` 无输出；敏感值扫描无匹配；状态只包含预期的 `.env.example` 与 README 变更。环境变量名称 `ALPACA_API_KEY`、`ALPACA_SECRET_KEY` 本身不是凭据，允许出现在模板和文档中。

- [ ] **Step 7: 提交环境模板与文档**

```bash
git add agent/.env.example agent/README.md
git commit -m "docs: add sidecar setup and security guidance"
```

- [ ] **Step 8: 最终验收工作区**

Run from repository root:

```bash
git status --short --branch
cd agent
uv lock --check
uv run pytest -v
```

Expected: Git 工作区干净；锁文件有效；pytest 报告 `6 passed`。
