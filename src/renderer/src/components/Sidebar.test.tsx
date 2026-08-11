import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAppStore } from '../store'
import Sidebar from './Sidebar'

beforeEach(() => useAppStore.setState({ activeView: 'chat' }))

describe('Sidebar', () => {
  it('switches to the stock view', () => {
    render(<Sidebar />)
    fireEvent.click(screen.getByTitle('股票'))
    expect(useAppStore.getState().activeView).toBe('stock')
  })
})
