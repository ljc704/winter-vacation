import * as React from 'react'
import { ChevronLeft, ChevronRight, Flag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  WEEKDAY_HEADERS_ZH,
  formatShortDate,
  formatZhFullDate,
  getMonthGrid,
  getMonthsInRange,
  getTodayStr,
  isDateInRange,
} from '@/lib/date'
import { computeDayStats, type VacationOverview } from '@/lib/storage'
import type { WinterCheckData } from '@/types/wintercheck'
import { cn } from '@/lib/utils'

interface CalendarGridProps {
  data: WinterCheckData
  overview: VacationOverview
  selectedDate: string
  viewYear: number
  viewMonth: number
  onSelectDate: (dateStr: string) => void
  onShiftMonth: (delta: number) => void
  onJumpToMonth: (year: number, month: number) => void
  onJumpToStart: () => void
}

export const CalendarGrid: React.FC<CalendarGridProps> = ({
  data,
  overview,
  selectedDate,
  viewYear,
  viewMonth,
  onSelectDate,
  onShiftMonth,
  onJumpToMonth,
  onJumpToStart,
}) => {
  const { startDate, endDate } = data.settings
  const cells = React.useMemo(() => getMonthGrid(viewYear, viewMonth), [viewYear, viewMonth])
  const rangeMonths = React.useMemo(
    () => getMonthsInRange(startDate, endDate),
    [startDate, endDate],
  )
  const today = getTodayStr()

  return (
    <section
      aria-label="寒假月曆總覽"
      className="surface-card flex flex-col rounded-2xl p-5 sm:p-6"
    >
      {/* Top Month Navigation */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="tabular-nums text-xl font-bold tracking-[-0.02em] text-foreground">
              {viewYear} 年 {viewMonth + 1} 月
            </h2>
            <div className="flex items-center gap-1">
              <Button
                id="btn-prev-month"
                variant="ghost"
                size="iconSm"
                aria-label="上個月"
                onClick={() => onShiftMonth(-1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                id="btn-next-month"
                variant="ghost"
                size="iconSm"
                aria-label="下個月"
                onClick={() => onShiftMonth(1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <p className="tabular-nums mt-1 text-xs font-medium text-muted-foreground">
            寒假區間：{formatShortDate(startDate)} – {formatShortDate(endDate)}（共 {overview.totalDays} 天）
          </p>
        </div>

        {/* Quick Month Switch Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {rangeMonths.map((m) => {
            const active = m.year === viewYear && m.month === viewMonth
            return (
              <button
                key={`${m.year}-${m.month}`}
                type="button"
                aria-pressed={active}
                onClick={() => onJumpToMonth(m.year, m.month)}
                className={cn(
                  'tabular-nums h-8 rounded-lg px-3 text-xs font-semibold transition-all duration-150',
                  active
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'bg-muted text-muted-foreground hover:bg-[#e3e8e0] hover:text-foreground',
                )}
              >
                {m.shortLabel}
              </button>
            )
          })}
          <Button
            id="btn-jump-start"
            variant="outline"
            size="sm"
            onClick={onJumpToStart}
            className="ml-1"
          >
            <Flag className="h-3.5 w-3.5 text-primary" />
            起始日 {formatShortDate(startDate)}
          </Button>
        </div>
      </div>

      {/* Weekday Headers */}
      <div className="mb-2 grid grid-cols-7 gap-1.5 sm:gap-2">
        {WEEKDAY_HEADERS_ZH.map((day, idx) => (
          <div
            key={day}
            className={cn(
              'py-1 text-center text-xs font-semibold tracking-wide',
              idx === 0 || idx === 6 ? 'text-[#87928c]' : 'text-muted-foreground',
            )}
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Cells */}
      <div
        role="grid"
        aria-label={`${viewYear} 年 ${viewMonth + 1} 月行事曆`}
        className="grid grid-cols-7 gap-1.5 sm:gap-2"
      >
        {cells.map((cell) => {
          const stats = computeDayStats(data, cell.dateStr)
          const inVacation = isDateInRange(cell.dateStr, startDate, endDate)
          const isStart = cell.dateStr === startDate
          const isEnd = cell.dateStr === endDate
          const isSelected = cell.dateStr === selectedDate
          const isToday = cell.dateStr === today
          const hasActivity = stats.completed > 0 || stats.totalTodosCount > 0

          let surfaceTone = 'bg-transparent border-transparent'
          if (cell.inCurrentMonth) {
            if (stats.status === 'complete') {
              surfaceTone = 'bg-[#e3f0ea] border-[#bdd8cc] hover:bg-[#d8e9e1]'
            } else if (stats.status === 'partial') {
              surfaceTone = 'bg-[#fbf4e4] border-[#ebd4a6] hover:bg-[#f7eccf]'
            } else if (inVacation) {
              surfaceTone = 'bg-[#f2f6f3] border-[#dde6df] hover:bg-[#e8f0eb]'
            } else {
              surfaceTone = 'bg-[#fafbf9] border-[#ecefe9] hover:bg-muted/70'
            }
          } else {
            surfaceTone = inVacation
              ? 'bg-[#f4f7f5]/60 border-dashed border-[#e1e7e1] opacity-55 hover:opacity-85'
              : 'bg-transparent border-transparent opacity-40 hover:opacity-75'
          }

          const dotClass =
            stats.status === 'complete'
              ? 'bg-primary'
              : stats.status === 'partial'
                ? 'bg-amber'
                : inVacation
                  ? 'bg-[#c9d4cb]'
                  : 'bg-transparent'

          const barColor =
            stats.status === 'complete' ? 'bg-primary' : stats.status === 'partial' ? 'bg-amber' : 'bg-transparent'

          return (
            <button
              key={cell.dateStr}
              type="button"
              data-date={cell.dateStr}
              aria-label={`${formatZhFullDate(cell.dateStr)}${inVacation ? '（寒假期間）' : ''}${
                stats.total > 0 ? `，完成 ${stats.completed}/${stats.total}` : ''
              }`}
              aria-pressed={isSelected}
              onClick={() => onSelectDate(cell.dateStr)}
              className={cn(
                'group relative flex min-h-[74px] flex-col justify-between rounded-xl border p-2 text-left transition-[background-color,border-color,box-shadow,opacity] duration-150 ease-out sm:min-h-[84px] sm:p-2.5',
                surfaceTone,
                isSelected &&
                  'z-10 border-primary bg-card ring-2 ring-primary/35 shadow-[0_6px_18px_-10px_rgba(47,111,94,0.45)] opacity-100',
              )}
            >
              {/* Top row: day number + subtle markers */}
              <div className="flex w-full items-start justify-between gap-1">
                <span
                  className={cn(
                    'tabular-nums inline-flex h-6 min-w-6 items-center justify-center rounded-md px-1 text-sm font-semibold leading-none',
                    isSelected
                      ? 'bg-primary text-primary-foreground'
                      : isStart || isEnd
                        ? 'text-primary font-bold'
                        : isToday
                          ? 'bg-primary-soft text-primary'
                          : cell.inCurrentMonth
                            ? 'text-foreground'
                            : 'text-muted-foreground',
                  )}
                >
                  {cell.day}
                </span>

                <div className="flex items-center gap-1">
                  {isStart && (
                    <span className="rounded bg-primary/12 px-1 py-0.5 text-[10px] font-bold leading-none text-primary">
                      起
                    </span>
                  )}
                  {isEnd && !isStart && (
                    <span className="rounded bg-primary/12 px-1 py-0.5 text-[10px] font-bold leading-none text-primary">
                      迄
                    </span>
                  )}
                  {isToday && !isStart && !isEnd && (
                    <span className="rounded bg-[#dce6e0] px-1 py-0.5 text-[10px] font-bold leading-none text-[#2b4d42]">
                      今
                    </span>
                  )}
                </div>
              </div>

              {/* Bottom row: dot / fraction + mini progress bar */}
              <div className="mt-2 flex w-full flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span
                    className={cn('h-2 w-2 rounded-full transition-colors', dotClass)}
                    aria-hidden="true"
                  />
                  {(inVacation || hasActivity) && stats.total > 0 && (
                    <span
                      className={cn(
                        'tabular-nums text-[10px] font-semibold leading-none',
                        stats.status === 'complete'
                          ? 'text-primary'
                          : stats.status === 'partial'
                            ? 'text-[#9b6518]'
                            : 'text-muted-foreground/75',
                      )}
                    >
                      {stats.completed}/{stats.total}
                    </span>
                  )}
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-[#dde4dc]/80">
                  <div
                    className={cn('h-full rounded-full transition-all duration-300', barColor)}
                    style={{ width: `${stats.percentage}%` }}
                  />
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Legend & Range Summary */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            全完成
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber" />
            部分完成
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#c9d4cb]" />
            未開始
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-sm border border-[#c7d5cb] bg-[#e9f1ec]" />
            寒假區間
          </span>
        </div>

        <div className="tabular-nums flex flex-wrap items-center gap-3 text-xs font-medium text-muted-foreground">
          <span>
            全完成 <strong className="text-primary">{overview.completeDays}</strong> 天
          </span>
          <span>
            進行中 <strong className="text-[#9b6518]">{overview.partialDays}</strong> 天
          </span>
          <span>
            單次待辦 <strong className="text-foreground">{overview.totalTodosRecorded}</strong> 項
          </span>
        </div>
      </div>
    </section>
  )
}
