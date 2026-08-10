import { describe, expect, it } from 'vitest'
import type { Candle } from '../types/stock'
import { deriveStockQuote } from './stock'

const candle = (timestamp: number, close: number): Candle => ({
  timestamp,
  open: close,
  high: close,
  low: close,
  close,
  volume: 100
})

describe('deriveStockQuote', () => {
  it('returns placeholders for no candles', () => {
    expect(deriveStockQuote([])).toEqual({
      latestClose: null,
      change: null,
      changePct: null,
      trend: 'unavailable'
    })
  })

  it('returns the latest close but no comparison for one candle', () => {
    expect(deriveStockQuote([candle(1, 100)])).toEqual({
      latestClose: 100,
      change: null,
      changePct: null,
      trend: 'unavailable'
    })
  })

  it('derives an upward change from the last two closes', () => {
    expect(deriveStockQuote([candle(1, 100), candle(2, 105)])).toEqual({
      latestClose: 105,
      change: 5,
      changePct: 5,
      trend: 'up'
    })
  })

  it('derives down and flat trends', () => {
    expect(deriveStockQuote([candle(1, 100), candle(2, 95)]).trend).toBe('down')
    expect(deriveStockQuote([candle(1, 100), candle(2, 100)]).trend).toBe('flat')
  })

  it('does not divide by a zero previous close', () => {
    expect(deriveStockQuote([candle(1, 0), candle(2, 1)])).toEqual({
      latestClose: 1,
      change: 1,
      changePct: null,
      trend: 'up'
    })
  })
})
