import { create } from 'zustand'

export type View = 'chat' | 'account' | 'calendar' | 'stock'

interface AppState {
  activeView: View
  setActiveView: (v: View) => void
}

export const useAppStore = create<AppState>((set) => ({
  activeView: 'chat',
  setActiveView: (v) => set({ activeView: v })
}))
