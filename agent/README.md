# agent — Python sidecar（未实现，接口约定）

将来在此目录实现 deepagents（LangChain 系）的 FastAPI 服务。约定：

- 运行：`uvicorn`，监听 `127.0.0.1:8787`
- `POST /chat`：body `{ "messages": [{ "role": "user" | "assistant", "content": string }] }`，SSE 流式返回增量文本
- `GET /account`、`GET /positions`：代理 Alpaca Trading API，原样返回字段
- Alpaca API key 只存本目录 `.env`（已在根 .gitignore 排除），Electron 渲染进程与主进程都不接触密钥
- CORS：放开 Electron dev 源（`http://localhost:5173`）；生产 file:// 场景届时再定
- 注意：渲染进程 CSP 目前为 default-src 'self'，接入 sidecar 时需在 src/renderer/index.html 的 CSP 中加 connect-src http://127.0.0.1:8787
- Electron 渲染进程直接 `fetch('http://127.0.0.1:8787/...')`
