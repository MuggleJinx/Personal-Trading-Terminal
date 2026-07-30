export interface DayInfo {
  /** 当日 SPY 涨跌 %（正=涨） */
  spyChangePct?: number
  /** 当日关键事件 */
  events?: string[]
}

// key: YYYY-MM-DD。示例数据集中在 2026-07 / 2026-08。
export const mockCalendar: Record<string, DayInfo> = {
  '2026-07-28': { spyChangePct: 0.42, events: ['MSFT 财报（盘后）'] },
  '2026-07-29': { spyChangePct: -0.18, events: ['FOMC 利率决议', 'META 财报（盘后）'] },
  '2026-07-30': { spyChangePct: 0.85, events: ['初请失业金人数', 'AAPL 财报（盘后）'] },
  '2026-07-31': { spyChangePct: -0.6, events: ['PCE 物价指数'] },
  '2026-08-07': { spyChangePct: 0.12, events: ['非农就业报告'] },
  '2026-08-12': { events: ['CPI 公布'] }
}
