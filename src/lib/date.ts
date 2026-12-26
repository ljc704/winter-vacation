export interface CalendarCell {
  dateStr: string
  year: number
  month: number // 0-indexed
  day: number
  inCurrentMonth: boolean
}

export interface MonthDescriptor {
  year: number
  month: number // 0-indexed
  label: string
  shortLabel: string
}

const WEEKDAYS_ZH = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'] as const
const WEEKDAY_HEADERS_ZH = ['日', '一', '二', '三', '四', '五', '六'] as const

/** Taiwan 2027 (ROC 116) Lunar New Year holiday labels (Feb 4 – Feb 10) */
export const CNY_2027_LABELS: Record<string, string> = {
  '2027-02-04': '小年夜',
  '2027-02-05': '除夕',
  '2027-02-06': '初一',
  '2027-02-07': '初二',
  '2027-02-08': '初三',
  '2027-02-09': '初四',
  '2027-02-10': '初五',
}

export const DEFAULT_CNY_START = '2027-02-04'
export const DEFAULT_CNY_END = '2027-02-10'

export { WEEKDAY_HEADERS_ZH }

export function isValidDateStr(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d, 12, 0, 0, 0)
}

export function formatLocalDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getTodayStr(): string {
  return formatLocalDate(new Date())
}

export function addDays(dateStr: string, days: number): string {
  const dt = parseLocalDate(dateStr)
  dt.setDate(dt.getDate() + days)
  return formatLocalDate(dt)
}

export function diffDays(fromStr: string, toStr: string): number {
  const a = parseLocalDate(fromStr)
  const b = parseLocalDate(toStr)
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())
  return Math.round((utcB - utcA) / 86_400_000)
}

export function isWeekendDate(dateStr: string): boolean {
  const day = parseLocalDate(dateStr).getDay()
  return day === 0 || day === 6
}

export function getDefaultVacationRange(): {
  startDate: string
  endDate: string
  cnyStartDate: string
  cnyEndDate: string
} {
  const now = new Date()
  // From October onward, default to the upcoming January 11 – February 21 winter vacation.
  const targetYear = now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear()
  return {
    startDate: `${targetYear}-01-11`,
    endDate: `${targetYear}-02-21`,
    cnyStartDate: targetYear === 2027 ? DEFAULT_CNY_START : `${targetYear}-02-04`,
    cnyEndDate: targetYear === 2027 ? DEFAULT_CNY_END : `${targetYear}-02-10`,
  }
}

export function formatZhDate(dateStr: string): string {
  const dt = parseLocalDate(dateStr)
  return `${dt.getMonth() + 1} 月 ${dt.getDate()} 日`
}

export function formatShortDate(dateStr: string): string {
  const dt = parseLocalDate(dateStr)
  return `${dt.getMonth() + 1}/${dt.getDate()}`
}

export function formatZhFullDate(dateStr: string): string {
  const dt = parseLocalDate(dateStr)
  return `${dt.getFullYear()} 年 ${dt.getMonth() + 1} 月 ${dt.getDate()} 日`
}

export function getWeekdayZh(dateStr: string): string {
  return WEEKDAYS_ZH[parseLocalDate(dateStr).getDay()]
}

export function isDateInRange(dateStr: string, startDate: string, endDate: string): boolean {
  return dateStr >= startDate && dateStr <= endDate
}

export function getMonthGrid(year: number, month: number): CalendarCell[] {
  const firstDay = new Date(year, month, 1, 12, 0, 0, 0)
  const startOffset = firstDay.getDay() // 0 = Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7

  const cells: CalendarCell[] = []
  for (let i = 0; i < totalCells; i++) {
    const dt = new Date(year, month, 1 - startOffset + i, 12, 0, 0, 0)
    cells.push({
      dateStr: formatLocalDate(dt),
      year: dt.getFullYear(),
      month: dt.getMonth(),
      day: dt.getDate(),
      inCurrentMonth: dt.getMonth() === month && dt.getFullYear() === year,
    })
  }
  return cells
}

export function getMonthsInRange(startDate: string, endDate: string): MonthDescriptor[] {
  const start = parseLocalDate(startDate)
  const end = parseLocalDate(endDate)
  const months: MonthDescriptor[] = []
  let y = start.getFullYear()
  let m = start.getMonth()
  const endY = end.getFullYear()
  const endM = end.getMonth()

  let guard = 0
  while ((y < endY || (y === endY && m <= endM)) && guard < 12) {
    months.push({
      year: y,
      month: m,
      label: `${y} 年 ${m + 1} 月`,
      shortLabel: `${m + 1} 月`,
    })
    m += 1
    if (m > 11) {
      m = 0
      y += 1
    }
    guard += 1
  }

  return months
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const dt = new Date(year, month + delta, 1, 12, 0, 0, 0)
  return { year: dt.getFullYear(), month: dt.getMonth() }
}

export function formatTimeShort(iso: string): string {
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return ''
  return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`
}
