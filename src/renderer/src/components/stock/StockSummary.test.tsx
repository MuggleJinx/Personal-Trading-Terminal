import '@testing-library/jest-dom/vitest'
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Candle, StockInfo } from '../../types/stock'
import StockSummary from './StockSummary'

const stock: StockInfo = { symbol: 'AAPL', name: 'Apple' }

const candle = (close: number, timestamp: number): Candle => ({
  timestamp,
  open: close,
  high: close,
  low: close,
  close,
  volume: 1
})

describe('StockSummary', () => {
  it('shows unavailable placeholders for empty candles', () => {
    render(<StockSummary stock={stock} candles={[]} />)

    const summary = screen.getByLabelText('股票摘要')
    expect(within(summary).getAllByText('—')).toHaveLength(2)
  })

  it('shows the latest price and unavailable comparison for a single candle', () => {
    render(<StockSummary stock={stock} candles={[candle(123.45, 1)]} />)

    const summary = screen.getByLabelText('股票摘要')
    expect(within(summary).getByText('$123.45')).toHaveClass('font-mono')
    expect(within(summary).getByText('—')).toHaveClass('font-mono')
  })

  it('styles an upward price and change with monospace quote text', () => {
    render(<StockSummary stock={stock} candles={[candle(100, 1), candle(110, 2)]} />)

    const summary = screen.getByLabelText('股票摘要')
    expect(within(summary).getByTestId('stock-latest-price')).toHaveTextContent('$110.00')
    expect(within(summary).getByText('$110.00')).toHaveClass('font-mono')
    expect(within(summary).getByText('+10.00 (+10.00%)')).toHaveClass('font-mono', 'text-up')
  })

  it('styles a downward change with text-down', () => {
    render(<StockSummary stock={stock} candles={[candle(100, 1), candle(90, 2)]} />)

    expect(screen.getByText('-10.00 (-10.00%)')).toHaveClass('font-mono', 'text-down')
  })
})
