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
