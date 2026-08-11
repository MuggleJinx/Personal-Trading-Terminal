import { useEffect, useRef, useState } from 'react'
import { dispose, init, type Chart, type KLineData } from 'klinecharts'
import type { Candle, StockSymbol } from '../../types/stock'

interface StockChartProps {
  symbol: StockSymbol
  candles: readonly Candle[]
}

export default function StockChart({ symbol, candles }: StockChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<Chart | null>(null)
  const candlesRef = useRef(candles)
  const renderedRef = useRef({ symbol, candles })
  const [unavailable, setUnavailable] = useState(false)

  candlesRef.current = candles

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let chart: Chart | null = null
    try {
      chart = init(container, {
        locale: 'zh-CN',
        timezone: 'America/New_York',
        styles: 'dark',
        zoomAnchor: 'last_bar'
      })
      if (!chart) throw new Error('KLineChart init returned null')

      chartRef.current = chart
      chart.setSymbol({ ticker: symbol, pricePrecision: 2, volumePrecision: 0 })
      chart.setPeriod({ span: 1, type: 'day' })
      chart.setDataLoader({
        getBars: ({ callback }) => {
          callback([...candlesRef.current] as KLineData[], { backward: false, forward: false })
        }
      })
      if (!chart.createIndicator('VOL')) throw new Error('Unable to create VOL indicator')
      setUnavailable(false)
    } catch (error) {
      console.error('Unable to initialize stock chart', error)
      if (chart) dispose(chart)
      if (chartRef.current === chart) chartRef.current = null
      chart = null
      setUnavailable(true)
    }

    return () => {
      if (chart) dispose(chart)
      if (chartRef.current === chart) chartRef.current = null
    }
  }, [])

  useEffect(() => {
    const previous = renderedRef.current
    renderedRef.current = { symbol, candles }
    if (previous.symbol === symbol && previous.candles === candles) return

    const chart = chartRef.current
    if (!chart) return
    chart.setSymbol({ ticker: symbol, pricePrecision: 2, volumePrecision: 0 })
    chart.resetData()
  }, [symbol, candles])

  return (
    <section className="relative min-h-[360px] min-w-0 flex-1 overflow-hidden rounded-xl bg-card">
      {unavailable ? (
        <div className="flex h-full min-h-[360px] items-center justify-center text-sm text-tertiary">
          图表暂时不可用
        </div>
      ) : (
        <div ref={containerRef} className="h-full min-h-[360px] w-full" aria-label={`${symbol} 日 K 线与成交量`} />
      )}
    </section>
  )
}
