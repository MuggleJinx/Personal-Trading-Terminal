// 字段名严格对齐 Alpaca Trading API（Account / Position 对象）。
// 数值为字符串，与 API 返回一致；接真数据时只换数据源，接口不变。
export interface Account {
  equity: string
  last_equity: string
  cash: string
  buying_power: string
}

export interface Position {
  symbol: string
  qty: string
  avg_entry_price: string
  current_price: string
  market_value: string
  unrealized_pl: string
  unrealized_plpc: string
}

export const mockAccount: Account = {
  equity: '128450.32',
  last_equity: '126902.11',
  cash: '23120.45',
  buying_power: '46240.90'
}

export const mockPositions: Position[] = [
  { symbol: 'AAPL', qty: '120', avg_entry_price: '182.35', current_price: '196.20', market_value: '23544.00', unrealized_pl: '1662.00', unrealized_plpc: '0.0760' },
  { symbol: 'NVDA', qty: '40', avg_entry_price: '512.10', current_price: '486.75', market_value: '19470.00', unrealized_pl: '-1014.00', unrealized_plpc: '-0.0495' },
  { symbol: 'SPY', qty: '35', avg_entry_price: '498.60', current_price: '512.30', market_value: '17930.50', unrealized_pl: '479.50', unrealized_plpc: '0.0275' },
  { symbol: 'TSLA', qty: '25', avg_entry_price: '244.80', current_price: '238.15', market_value: '5953.75', unrealized_pl: '-166.25', unrealized_plpc: '-0.0272' }
]
