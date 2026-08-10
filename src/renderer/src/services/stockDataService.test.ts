import { describe, expect, it } from 'vitest'
import type { StockSymbol } from '../types/stock'
import { getStockSnapshot, listStocks } from './stockDataService'

const symbols: StockSymbol[] = ['AAPL', 'MSFT', 'TSLA']

describe('stockDataService', () => {
  it('lists the three built-in stocks in selector order', () => {
    expect(listStocks()).toEqual([
      { symbol: 'AAPL', name: 'Apple' },
      { symbol: 'MSFT', name: 'Microsoft' },
      { symbol: 'TSLA', name: 'Tesla' }
    ])
  })

  it.each(symbols)('%s has 60-120 valid ascending candles', (symbol) => {
    const { stock, candles } = getStockSnapshot(symbol)
    expect(stock.symbol).toBe(symbol)
    expect(candles.length).toBeGreaterThanOrEqual(60)
    expect(candles.length).toBeLessThanOrEqual(120)

    candles.forEach((bar, index) => {
      expect(bar.timestamp).toBeGreaterThan(0)
      expect(bar.low).toBeLessThanOrEqual(Math.min(bar.open, bar.close))
      expect(bar.high).toBeGreaterThanOrEqual(Math.max(bar.open, bar.close))
      expect(bar.volume).toBeGreaterThanOrEqual(0)
      if (index > 0) expect(bar.timestamp).toBeGreaterThan(candles[index - 1].timestamp)
    })
  })

  it('returns defensive copies instead of exposing mock state', () => {
    const first = getStockSnapshot('AAPL')
    first.stock.name = 'Changed'
    first.candles[0].close = -1

    const second = getStockSnapshot('AAPL')
    expect(second.stock.name).toBe('Apple')
    expect(second.candles[0].close).toBeGreaterThan(0)
  })

  it('throws a clear error for an unknown symbol', () => {
    expect(() => getStockSnapshot('NFLX' as StockSymbol)).toThrow(
      'Unknown stock symbol: NFLX'
    )
  })
})
