import { mockAccount, mockPositions } from '../mocks/account'

const fmt = (v: string) =>
  Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const pnlColor = (n: number) => (n >= 0 ? 'text-up' : 'text-down')

function StatCard({ label, value, sub, subColor }: { label: string; value: string; sub?: string; subColor?: string }) {
  return (
    <div className="rounded-xl bg-card p-4">
      <div className="text-xs text-tertiary">{label}</div>
      <div className="mt-1 font-mono text-xl text-primary">{value}</div>
      {sub && <div className={'mt-0.5 font-mono text-xs ' + (subColor ?? 'text-secondary')}>{sub}</div>}
    </div>
  )
}

export default function AccountView() {
  const a = mockAccount
  const dayPnl = Number(a.equity) - Number(a.last_equity)
  const dayPnlPct = (dayPnl / Number(a.last_equity)) * 100
  const sign = dayPnl >= 0 ? '+' : ''

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="净值 equity" value={`$${fmt(a.equity)}`} />
        <StatCard label="现金 cash" value={`$${fmt(a.cash)}`} />
        <StatCard label="购买力 buying_power" value={`$${fmt(a.buying_power)}`} />
        <StatCard
          label="今日盈亏"
          value={`${sign}$${fmt(String(Math.abs(dayPnl)))}`}
          sub={`${sign}${dayPnlPct.toFixed(2)}%`}
          subColor={pnlColor(dayPnl)}
        />
      </div>

      <div className="mt-6 rounded-xl bg-card">
        <div className="border-b px-4 py-3 text-sm font-medium text-primary">持仓</div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-tertiary">
              <th className="px-4 py-2 font-normal">代码</th>
              <th className="px-4 py-2 text-right font-normal">数量</th>
              <th className="px-4 py-2 text-right font-normal">成本价</th>
              <th className="px-4 py-2 text-right font-normal">现价</th>
              <th className="px-4 py-2 text-right font-normal">市值</th>
              <th className="px-4 py-2 text-right font-normal">浮动盈亏</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {mockPositions.map((p) => {
              const pl = Number(p.unrealized_pl)
              const plpc = Number(p.unrealized_plpc) * 100
              const s = pl >= 0 ? '+' : ''
              return (
                <tr key={p.symbol} className="border-t border-subtle">
                  <td className="px-4 py-2.5 font-ui font-medium text-primary">{p.symbol}</td>
                  <td className="px-4 py-2.5 text-right text-secondary">{p.qty}</td>
                  <td className="px-4 py-2.5 text-right text-secondary">{fmt(p.avg_entry_price)}</td>
                  <td className="px-4 py-2.5 text-right text-primary">{fmt(p.current_price)}</td>
                  <td className="px-4 py-2.5 text-right text-primary">{fmt(p.market_value)}</td>
                  <td className={'px-4 py-2.5 text-right ' + pnlColor(pl)}>
                    {s}{fmt(p.unrealized_pl)} ({s}{plpc.toFixed(2)}%)
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
