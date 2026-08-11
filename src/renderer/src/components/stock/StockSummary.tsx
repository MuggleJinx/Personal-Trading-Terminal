import { deriveStockQuote } from '../../lib/stock'
import type { Candle, StockInfo, StockTrend } from '../../types/stock'

const formatPrice = (value: number | null) => (value === null ? '—' : `$${value.toFixed(2)}`)
const trendClass = (trend: StockTrend) =>
  trend === 'up' ? 'text-up' : trend === 'down' ? 'text-down' : 'text-secondary'

interface StockSummaryProps {
  stock: StockInfo
  candles: readonly Candle[]
}

export default function StockSummary({ stock, candles }: StockSummaryProps) {
  const quote = deriveStockQuote(candles)
  const comparison =
    quote.change === null || quote.changePct === null
      ? '—'
      : `${quote.change >= 0 ? '+' : ''}${quote.change.toFixed(2)} (${quote.changePct >= 0 ? '+' : ''}${quote.changePct.toFixed(2)}%)`

  return (
    <section className="flex flex-wrap items-end justify-between gap-4" aria-label="股票摘要">
      <div>
        <h1 className="text-xl font-medium text-primary">{stock.name}</h1>
        <div className="mt-1 font-mono text-xs text-tertiary">{stock.symbol}</div>
      </div>
      <div className="text-right">
        <div data-testid="stock-latest-price" className="font-mono text-2xl text-primary">
          {formatPrice(quote.latestClose)}
        </div>
        <div className={`mt-1 font-mono text-sm ${trendClass(quote.trend)}`}>{comparison}</div>
      </div>
    </section>
  )
}
