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
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) send()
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
