import { stockMocks, stockOrder } from '../mocks/stocks'
import type { StockInfo, StockSnapshot, StockSymbol } from '../types/stock'

export function listStocks(): StockInfo[] {
  return stockOrder.map((symbol) => ({ ...stockMocks[symbol].stock }))
}

export function getStockSnapshot(symbol: StockSymbol): StockSnapshot {
  const snapshot = stockMocks[symbol]
  if (!snapshot) throw new Error(`Unknown stock symbol: ${symbol}`)

  return {
    stock: { ...snapshot.stock },
    candles: snapshot.candles.map((candle) => ({ ...candle }))
  }
}
