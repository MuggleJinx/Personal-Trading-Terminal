import type { Candle, StockQuoteSummary, StockTrend } from '../types/stock'

export function deriveStockQuote(candles: readonly Candle[]): StockQuoteSummary {
  const latest = candles.at(-1)
  if (!latest) {
    return { latestClose: null, change: null, changePct: null, trend: 'unavailable' }
  }

  const previous = candles.at(-2)
  if (!previous) {
    return { latestClose: latest.close, change: null, changePct: null, trend: 'unavailable' }
  }

  const change = latest.close - previous.close
  const trend: StockTrend = change > 0 ? 'up' : change < 0 ? 'down' : 'flat'

  return {
    latestClose: latest.close,
    change,
    changePct: previous.close === 0 ? null : (change / previous.close) * 100,
    trend
  }
}
