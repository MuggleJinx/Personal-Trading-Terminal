import { StrictMode } from 'react'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Candle } from '../../types/stock'
import StockChart from './StockChart'

const { chart, init, dispose } = vi.hoisted(() => {
  const chart = {
    setSymbol: vi.fn(),
    setPeriod: vi.fn(),
    setDataLoader: vi.fn(),
    createIndicator: vi.fn(() => 'VOL_1'),
    resetData: vi.fn()
  }
  return {
    chart,
    init: vi.fn<() => typeof chart | null>(() => chart),
    dispose: vi.fn()
  }
})

vi.mock('klinecharts', () => ({ init, dispose }))

const candles: Candle[] = [
  { timestamp: 1, open: 10, high: 12, low: 9, close: 11, volume: 100 }
]

beforeEach(() => {
  Object.values(chart).forEach((mock) => mock.mockClear())
  init.mockClear()
  dispose.mockClear()
})

describe('StockChart', () => {
  it('initializes one daily chart with a volume pane and supplies current bars', () => {
    render(<StockChart symbol="AAPL" candles={candles} />)

    expect(init).toHaveBeenCalledOnce()
    expect(chart.setSymbol).toHaveBeenCalledWith({
      ticker: 'AAPL', pricePrecision: 2, volumePrecision: 0
    })
    expect(chart.setPeriod).toHaveBeenCalledWith({ span: 1, type: 'day' })
    expect(chart.createIndicator).toHaveBeenCalledWith('VOL')

    const loader = chart.setDataLoader.mock.calls[0][0]
    const callback = vi.fn()
    loader.getBars({ type: 'init', timestamp: null, symbol: {}, period: {}, callback })
    expect(callback).toHaveBeenCalledWith(candles, { backward: false, forward: false })
  })

  it('resets data when the selected stock changes and the existing loader returns current bars', () => {
    const { rerender } = render(<StockChart symbol="AAPL" candles={candles} />)
    const loader = chart.setDataLoader.mock.calls[0][0]
    const next = [{ ...candles[0], timestamp: 2, close: 20 }]

    rerender(<StockChart symbol="MSFT" candles={next} />)

    expect(chart.setSymbol).toHaveBeenLastCalledWith({
      ticker: 'MSFT', pricePrecision: 2, volumePrecision: 0
    })
    expect(chart.resetData).toHaveBeenCalledOnce()

    const callback = vi.fn()
    loader.getBars({ type: 'init', timestamp: null, symbol: {}, period: {}, callback })
    expect(callback).toHaveBeenCalledWith(next, { backward: false, forward: false })
  })

  it('returns an empty list safely', () => {
    render(<StockChart symbol="AAPL" candles={[]} />)
    const loader = chart.setDataLoader.mock.calls[0][0]
    const callback = vi.fn()

    loader.getBars({ type: 'init', timestamp: null, symbol: {}, period: {}, callback })
    expect(callback).toHaveBeenCalledWith([], { backward: false, forward: false })
  })

  it('disposes the exact chart instance on unmount', () => {
    const { unmount } = render(<StockChart symbol="AAPL" candles={candles} />)
    unmount()
    expect(dispose).toHaveBeenCalledOnce()
    expect(dispose).toHaveBeenCalledWith(chart)
  })

  it('shows a local fallback when initialization returns null', () => {
    init.mockReturnValueOnce(null)
    render(<StockChart symbol="AAPL" candles={candles} />)
    expect(screen.getByText('图表暂时不可用')).toBeInTheDocument()
  })

  it('shows a local fallback when initialization throws', () => {
    const error = new Error('init failed')
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    init.mockImplementationOnce(() => { throw error })

    render(<StockChart symbol="AAPL" candles={candles} />)

    expect(screen.getByText('图表暂时不可用')).toBeInTheDocument()
    expect(consoleError).toHaveBeenCalledWith('Unable to initialize stock chart', error)
    consoleError.mockRestore()
  })

  it('recovers when StrictMode replays a failed initialization and disposes the successful chart', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    init.mockReturnValueOnce(null).mockReturnValueOnce(chart)

    const { unmount } = render(
      <StrictMode>
        <StockChart symbol="AAPL" candles={candles} />
      </StrictMode>
    )

    expect(init).toHaveBeenCalledTimes(2)
    expect(screen.queryByText('图表暂时不可用')).not.toBeInTheDocument()
    expect(screen.getByLabelText('AAPL 日 K 线与成交量')).toBeInTheDocument()
    expect(dispose).not.toHaveBeenCalled()

    unmount()
    expect(dispose).toHaveBeenCalledOnce()
    expect(dispose).toHaveBeenCalledWith(chart)
    consoleError.mockRestore()
  })
})
