import { contextBridge } from 'electron'

// 本轮无 IPC；将来类型化 API 从这里暴露
contextBridge.exposeInMainWorld('api', {})
