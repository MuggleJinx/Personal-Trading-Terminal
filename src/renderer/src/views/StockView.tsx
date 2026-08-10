import { useMemo, useState } from 'react'
import StockSelector from '../components/stock/StockSelector'
import StockSummary from '../components/stock/StockSummary'
import { getStockSnapshot, listStocks } from '../services/stockDataService'
import type { StockSymbol } from '../types/stock'

const stocks = listStocks()

export default function StockView() {
  const [symbol, setSymbol] = useState<StockSymbol>('AAPL')
  const snapshot = useMemo(() => getStockSnapshot(symbol), [symbol])

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 p-6">
      <div className="shrink-0 rounded-xl bg-card p-4">
        <StockSummary stock={snapshot.stock} candles={snapshot.candles} />
        <div className="mt-4">
          <StockSelector stocks={stocks} value={symbol} onChange={setSymbol} />
        </div>
      </div>
    </div>
  )
}
