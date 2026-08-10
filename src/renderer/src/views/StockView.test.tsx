import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import StockView from './StockView'

describe('StockView', () => {
  it('shows AAPL by default', () => {
    render(<StockView />)
    const summary = screen.getByLabelText('股票摘要')
    expect(within(summary).getByRole('heading', { name: 'Apple' })).toBeInTheDocument()
    expect(within(summary).getByText('AAPL')).toBeInTheDocument()
  })

  it('updates the summary when each other stock is selected', () => {
    render(<StockView />)
    fireEvent.click(screen.getByRole('button', { name: 'Microsoft MSFT' }))

    const summary = screen.getByLabelText('股票摘要')
    expect(within(summary).getByRole('heading', { name: 'Microsoft' })).toBeInTheDocument()
    expect(within(summary).getByText('MSFT')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Tesla TSLA' }))
    expect(within(summary).getByRole('heading', { name: 'Tesla' })).toBeInTheDocument()
    expect(within(summary).getByText('TSLA')).toBeInTheDocument()
  })
})
