export interface CalendarCell {
  date: string // YYYY-MM-DD
  day: number
  inMonth: boolean
}

export function toKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/** month: 0-11。周日起始，固定 6 行 × 7 列 = 42 格。 */
export function monthGrid(year: number, month: number): CalendarCell[] {
  const first = new Date(year, month, 1)
  const start = new Date(year, month, 1 - first.getDay())
  const cells: CalendarCell[] = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    cells.push({ date: toKey(d), day: d.getDate(), inMonth: d.getMonth() === month })
  }
  return cells
}
