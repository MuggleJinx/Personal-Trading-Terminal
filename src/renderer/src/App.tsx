import Sidebar from './components/Sidebar'
import ChatView from './views/ChatView'
import AccountView from './views/AccountView'
import CalendarView from './views/CalendarView'
import StockView from './views/StockView'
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
          {activeView === 'stock' && <StockView />}
        </main>
      </div>
    </div>
  )
}
