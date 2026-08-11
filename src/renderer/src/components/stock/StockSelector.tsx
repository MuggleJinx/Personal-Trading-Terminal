import type { StockInfo, StockSymbol } from '../../types/stock'

interface StockSelectorProps {
  stocks: readonly StockInfo[]
  value: StockSymbol
  onChange: (symbol: StockSymbol) => void
}

export default function StockSelector({ stocks, value, onChange }: StockSelectorProps) {
  return (
    <div className="flex gap-2" aria-label="股票选择">
      {stocks.map((stock) => {
        const selected = stock.symbol === value
        return (
          <button
            key={stock.symbol}
            type="button"
            aria-label={`${stock.name} ${stock.symbol}`}
            aria-pressed={selected}
            onClick={() => onChange(stock.symbol)}
            className={
              'rounded-md px-3 py-1.5 font-mono text-xs transition-colors ' +
              (selected
                ? 'bg-accent text-white'
                : 'bg-card text-secondary hover:bg-card-hover hover:text-primary')
            }
          >
            {stock.symbol}
          </button>
        )
      })}
    </div>
  )
}
