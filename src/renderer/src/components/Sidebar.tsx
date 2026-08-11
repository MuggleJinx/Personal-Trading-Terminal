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

function StockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19V5M4 19h16" />
      <path d="m7 15 3-4 3 2 4-6" />
    </svg>
  )
}

const items: { view: View; label: string; icon: ReactNode }[] = [
  { view: 'chat', label: '聊天', icon: <ChatIcon /> },
  { view: 'account', label: '账户', icon: <AccountIcon /> },
  { view: 'calendar', label: '日历', icon: <CalendarIcon /> },
  { view: 'stock', label: '股票', icon: <StockIcon /> }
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
