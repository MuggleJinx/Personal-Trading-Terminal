import type { Candle, StockInfo, StockSnapshot, StockSymbol } from '../types/stock'

const DAY_MS = 24 * 60 * 60 * 1000

interface SeriesOptions {
  start: string
  startPrice: number
  drift: number
  wave: number
  volumeBase: number
  volumeStep: number
  phase: number
}

function roundPrice(value: number): number {
  return Number(value.toFixed(2))
}

function nextTradingDay(timestamp: number): number {
  let next = timestamp + DAY_MS
  while ([0, 6].includes(new Date(next).getUTCDay())) next += DAY_MS
  return next
}

function buildSeries(options: SeriesOptions): Candle[] {
  let timestamp = Date.parse(`${options.start}T14:30:00.000Z`)
  let previousClose = options.startPrice

  return Array.from({ length: 90 }, (_, index) => {
    if (index > 0) timestamp = nextTradingDay(timestamp)

    const open = roundPrice(
      previousClose + Math.sin(index * 0.61 + options.phase) * options.wave * 0.35
    )
    const close = roundPrice(
      open + options.drift + Math.sin(index * 0.29 + options.phase) * options.wave
    )
    const high = roundPrice(
      Math.max(open, close) +
        0.45 +
        Math.abs(Math.cos(index * 0.47)) * options.wave * 0.5
    )
    const low = roundPrice(
      Math.min(open, close) -
        0.45 -
        Math.abs(Math.sin(index * 0.43)) * options.wave * 0.5
    )
    const volume = Math.round(
      options.volumeBase +
        (index % 11) * options.volumeStep +
        Math.abs(Math.sin(index * 0.37)) * options.volumeStep * 8
    )

    previousClose = close
    return { timestamp, open, high, low, close, volume }
  })
}

const STOCKS: Record<StockSymbol, StockSnapshot> = {
  AAPL: {
    stock: { symbol: 'AAPL', name: 'Apple' },
    candles: buildSeries({
      start: '2026-03-30',
      startPrice: 198,
      drift: 0.18,
      wave: 1.65,
      volumeBase: 42_000_000,
      volumeStep: 620_000,
      phase: 0.2
    })
  },
  MSFT: {
    stock: { symbol: 'MSFT', name: 'Microsoft' },
    candles: buildSeries({
      start: '2026-03-30',
      startPrice: 425,
      drift: 0.31,
      wave: 2.4,
      volumeBase: 19_000_000,
      volumeStep: 410_000,
      phase: 1.4
    })
  },
  TSLA: {
    stock: { symbol: 'TSLA', name: 'Tesla' },
    candles: buildSeries({
      start: '2026-03-30',
      startPrice: 272,
      drift: -0.08,
      wave: 4.8,
      volumeBase: 78_000_000,
      volumeStep: 1_050_000,
      phase: 2.6
    })
  }
}

export const stockOrder: readonly StockSymbol[] = ['AAPL', 'MSFT', 'TSLA']
export const stockMocks: Readonly<Record<StockSymbol, StockSnapshot>> = STOCKS
