export type StockSymbol = 'AAPL' | 'MSFT' | 'TSLA'

export interface Candle {
  timestamp: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface StockInfo {
  symbol: StockSymbol
  name: string
}

export interface StockSnapshot {
  stock: StockInfo
  candles: Candle[]
}

export type StockTrend = 'up' | 'down' | 'flat' | 'unavailable'

export interface StockQuoteSummary {
  latestClose: number | null
  change: number | null
  changePct: number | null
  trend: StockTrend
}
