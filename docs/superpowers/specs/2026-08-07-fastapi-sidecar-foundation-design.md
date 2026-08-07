# FastAPI Sidecar 基础服务与健康检查设计

日期：2026-08-07  
状态：已获用户批准

## 背景

当前仓库包含 Electron/React 桌面应用，以及 `agent/README.md` 中尚未实现的 Python sidecar 接口约定。后续聊天、Alpaca API 代理和 Electron 进程管理均需要一个可独立启动、可测试且仅在本机暴露的 Python 服务作为基础。

本设计对应 GitHub Issue #1：搭建 Python FastAPI sidecar 基础服务与健康检查。

## 目标

- 在现有 `agent/` 目录中初始化独立的 Python 项目。
- 使用 FastAPI 提供可供 Electron 开发页面访问的健康检查接口。
- 使用安全的本地监听和密钥管理默认值。
- 提供确定、可复现的安装、启动与测试流程。
- 建立足以承载后续聊天和 Alpaca 功能、但不过度分层的代码结构。

## 非目标

本 Issue 不实现：

- `/chat` 或 SSE 流式响应。
- Alpaca `/account`、`/positions` 等代理接口。
- Deep Agents、LangChain 或其他 Agent 运行时。
- Electron 对 sidecar 的启动、停止和进程监控。
- 生产环境 `file://` 来源的 CORS 策略。
- 对外网或局域网开放服务。

## 技术选择

- Python：3.11 或更高版本。
- 项目与依赖管理：uv。
- Web 框架：FastAPI。
- ASGI 服务：Uvicorn。
- 测试：pytest + FastAPI `TestClient`。
- 项目发行名称：`agent-core`。
- Python 导入包名：`agent_core`。

发行名称使用连字符，Python 包名使用下划线，以符合各自命名规则。

## 项目结构

```text
agent/
├── pyproject.toml
├── uv.lock
├── .env.example
├── README.md
├── src/
│   └── agent_core/
│       ├── __init__.py
│       ├── main.py
│       └── settings.py
└── tests/
    └── test_health.py
```

各部分职责如下：

- `agent/`：仓库内 Python sidecar 子项目根目录。
- `pyproject.toml`：声明 Python 版本、运行依赖、开发依赖和测试配置。
- `uv.lock`：锁定完整依赖解析结果，保证可复现安装。
- `.env.example`：仅列出可配置项名称和空值，不包含真实或仿真的凭据。
- `src/agent_core/`：可安装、可导入的应用源码包。
- `main.py`：创建 FastAPI 应用、注册 CORS 和健康检查路由。
- `settings.py`：集中保存当前需要的非敏感配置常量。
- `tests/`：从已安装的 `agent_core` 包测试公开行为。

使用 `src` 布局可避免测试意外从当前工作目录直接导入未正确安装的源码。

## 应用结构

`main.py` 提供两个应用入口：

- `create_app()`：创建并返回新的 FastAPI 实例，供测试和未来的应用配置扩展使用。
- 模块级 `app`：通过 `create_app()` 创建，供 Uvicorn 使用 `agent_core.main:app` 加载。

当前应用仅注册 CORS 中间件和 `/health` 路由。不提前创建空的 `api/`、`services/` 或 `clients/` 分层；待后续 Issue 出现真实职责边界时再拆分。

## 健康检查接口

请求：

```http
GET /health
```

成功响应：

```http
HTTP/1.1 200 OK
Content-Type: application/json
```

```json
{"status": "ok"}
```

响应 JSON 严格保持最小格式，不返回版本、运行时间、主机、环境变量或外部依赖信息。当前接口不访问数据库或外部 API，因此不需要额外的降级状态或自定义异常处理。

## 配置与 CORS

`settings.py` 定义：

- 默认监听地址：`127.0.0.1`。
- 默认端口：`8787`。
- 开发环境允许的 CORS 来源：
  - `http://localhost:5173`
  - `http://127.0.0.1:5173`

CORS 只允许明确列出的来源，不使用通配符。为了支持 Electron/Vite 开发页面的普通请求和预检请求，允许所需 HTTP 方法与请求头；本 Issue 不启用跨域凭据。

监听地址与端口会在文档的 Uvicorn 命令中显式指定。服务不得以 `0.0.0.0` 作为文档默认值。

## 安全设计

- 服务仅绑定 IPv4 回环地址 `127.0.0.1`。
- 根目录现有 `.gitignore` 中的 `.env` 规则继续保护 `agent/.env`；实现时还需验证该文件确实被 Git 忽略。
- `.env.example` 可提交，但只包含环境变量名和空值，例如：

  ```dotenv
  ALPACA_API_KEY=
  ALPACA_SECRET_KEY=
  ```

- Issue 1 不需要读取 Alpaca 凭据；示例文件仅建立未来配置约定。
- 使用 FastAPI/Uvicorn 默认日志，不增加输出环境变量、请求授权头或凭据值的日志。
- 不将任何密钥传递给 Electron 主进程或渲染进程。

## 安装与运行

在仓库根目录执行：

```bash
cd agent
uv sync --dev
```

开发启动命令：

```bash
uv run uvicorn agent_core.main:app \
  --host 127.0.0.1 \
  --port 8787 \
  --reload
```

非热重载启动验证命令：

```bash
uv run uvicorn agent_core.main:app \
  --host 127.0.0.1 \
  --port 8787
```

健康检查：

```bash
curl http://127.0.0.1:8787/health
```

预期响应：

```json
{"status":"ok"}
```

`agent/README.md` 将由占位接口说明更新为上述实际安装、启动、验证和测试流程，同时保留未实现接口属于后续工作的说明。

## 测试设计

测试使用 pytest 和 FastAPI `TestClient`，常规测试不启动真实网络端口。

`tests/test_health.py` 覆盖：

1. `agent_core.main` 的模块级 `app` 可被正常导入，验证 Uvicorn 使用的应用路径有效。
2. `GET /health` 返回 HTTP 200。
3. 健康检查响应 JSON 严格等于 `{"status": "ok"}`。
4. 分别以 `http://localhost:5173` 和 `http://127.0.0.1:5173` 发起 CORS 预检请求时，响应允许对应来源。
5. 白名单外来源不会获得 `Access-Control-Allow-Origin` 响应头。

自动化测试命令：

```bash
cd agent
uv run pytest
```

实现完成前还需进行一次真实进程验证：启动 Uvicorn，通过 `curl` 检查 `/health`，然后正常终止服务。该验证证明应用不仅能被 `TestClient` 加载，也能由文档命令监听预期地址与端口。

## 验收标准映射

- 文档命令可在 `127.0.0.1:8787` 启动服务：由真实 Uvicorn 启动验证覆盖。
- `GET /health` 返回成功状态和机器可读 JSON：由接口测试与 `curl` 验证覆盖。
- Electron/Vite 开发页面可访问健康检查：由两个允许来源的 CORS 预检测试覆盖。
- `.env` 被 Git 忽略且仓库不存在真实密钥：由 `.gitignore` 检查、示例文件审查和仓库敏感信息检查覆盖。
- Python 基础测试通过：由 `uv run pytest` 覆盖。
- `agent/README.md` 使用实际运行方式：实现时更新并按文档逐条验证。

## 后续扩展边界

后续 Issue 可在 `agent_core` 中按实际职责增加路由、服务和外部客户端模块，例如聊天 SSE 和 Alpaca API 客户端。新增功能应继续通过 `create_app()` 注册，并保持密钥只由 Python sidecar 读取。本设计不预先规定这些模块的具体分层，以避免在尚无实现需求时过度设计。
