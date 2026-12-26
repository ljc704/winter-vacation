import * as React from 'react'
import {
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Flag,
  NotebookPen,
} from 'lucide-react'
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
  onJumpToToday: () => void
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
  onJumpToToday,
  onJumpToStart,
}) => {
  const { startDate, endDate } = data.settings
  const cells = React.useMemo(() => getMonthGrid(viewYear, viewMonth), [viewYear, viewMonth])
  const rangeMonths = React.useMemo(
    () => getMonthsInRange(startDate, endDate),
    [startDate, endDate],
  )
  const today = getTodayStr()
  const eventsByDate = React.useMemo(() => {
    const map = new Map<string, typeof data.countdownEvents>()
    for (const ev of data.countdownEvents) {
      const existing = map.get(ev.date)
      if (existing) existing.push(ev)
      else map.set(ev.date, [ev])
    }
    return map
  }, [data.countdownEvents])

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
            寒假區間：{formatShortDate(startDate)} – {formatShortDate(endDate)}（共{' '}
            {overview.totalDays} 天 · 應打卡 {overview.checkInDays} 天）
          </p>
        </div>

        {/* Quick Month Switch Pills + Today & Start */}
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
                  'tabular-nums h-8 rounded-lg px-3 text-xs font-semibold transition-[color,background-color] duration-150',
                  active
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                {m.shortLabel}
              </button>
            )
          })}
          <Button
            id="btn-jump-today"
            variant="outline"
            size="sm"
            onClick={onJumpToToday}
            className="ml-1"
            title="回到今天（快捷鍵 T）"
          >
            <CalendarCheck2 className="h-3.5 w-3.5 text-primary" />
            今天
          </Button>
          <Button id="btn-jump-start" variant="outline" size="sm" onClick={onJumpToStart}>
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
              idx === 0 || idx === 6 ? 'text-muted-foreground/75' : 'text-muted-foreground',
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
          const dayEvents = eventsByDate.get(cell.dateStr) ?? []
          const inVacation = isDateInRange(cell.dateStr, startDate, endDate)
          const isStart = cell.dateStr === startDate
          const isEnd = cell.dateStr === endDate
          const isSelected = cell.dateStr === selectedDate
          const isToday = cell.dateStr === today
          const isCnyRest = stats.isRestDay && stats.restReason === 'cny'
          const isCustomRest = stats.isRestDay && stats.restReason === 'custom'
          const hasActivity =
            stats.completed > 0 ||
            stats.totalTodosCount > 0 ||
            stats.bonusHabitsCount > 0 ||
            stats.hasNote

          let surfaceTone = 'bg-transparent border-transparent'
          if (cell.inCurrentMonth) {
            if (isCnyRest) {
              surfaceTone = 'bg-[#fdf4f1] border-[#efd6ce] hover:bg-[#faeae5]'
            } else if (stats.isRestDay && inVacation) {
              surfaceTone = 'bg-muted/65 border-border/80 hover:bg-muted'
            } else if (!stats.isRestDay && (inVacation || stats.completedHabitsCount > 0)) {
              surfaceTone = `heat-cell-${stats.heatmapLevel}`
            } else {
              surfaceTone = 'bg-card/60 border-border/55 hover:bg-muted/60'
            }
          } else {
            surfaceTone = inVacation
              ? 'bg-muted/35 border-dashed border-border/70 opacity-55 hover:opacity-85'
              : 'bg-transparent border-transparent opacity-40 hover:opacity-75'
          }

          const barColor = stats.isRestDay
            ? stats.bonusHabitsCount > 0
              ? 'bg-primary/70'
              : 'bg-transparent'
            : stats.heatmapLevel > 0
              ? 'bg-primary'
              : 'bg-transparent'

          const barWidth = stats.isRestDay
            ? stats.bonusHabitsCount > 0
              ? 100
              : stats.totalTodosCount > 0
                ? stats.percentage
                : 0
            : stats.percentage

          const ariaStatus = stats.isRestDay
            ? `，免打卡（${stats.restLabel ?? '休假'}）`
            : stats.total > 0
              ? `，完成 ${stats.completed}/${stats.total}`
              : ''

          const eventColorClass =
            dayEvents[0]?.color === 'rose'
              ? 'text-[#b85a4a]'
              : dayEvents[0]?.color === 'amber'
                ? 'text-amber'
                : 'text-primary'

          return (
            <button
              key={cell.dateStr}
              type="button"
              data-date={cell.dateStr}
              data-rest={stats.isRestDay ? (stats.restReason ?? 'rest') : 'false'}
              data-heat={stats.isRestDay ? 'rest' : String(stats.heatmapLevel)}
              data-has-event={dayEvents.length > 0 ? 'true' : 'false'}
              aria-label={`${formatZhFullDate(cell.dateStr)}${inVacation ? '（寒假期間）' : ''}${ariaStatus}${
                stats.totalTodosCount > 0 ? `，有 ${stats.totalTodosCount} 項待辦` : ''
              }${stats.hasNote ? '，有記事' : ''}${
                dayEvents.length > 0 ? `，重要事件：${dayEvents.map((e) => e.title).join('、')}` : ''
              }`}
              aria-pressed={isSelected}
              onClick={() => onSelectDate(cell.dateStr)}
              className={cn(
                'group relative flex min-h-[76px] flex-col justify-between rounded-xl border p-2 text-left transition-[background-color,border-color,box-shadow,opacity] duration-150 ease-out sm:min-h-[86px] sm:p-2.5',
                surfaceTone,
                isSelected &&
                  'z-10 border-primary bg-card ring-2 ring-primary/35 shadow-[0_6px_18px_-10px_rgba(30,30,30,0.22)] opacity-100',
              )}
            >
              {/* Top row: day number + non-wrapping holiday/range badges */}
              <div className="flex w-full items-start justify-between gap-1">
                <span
                  className={cn(
                    'tabular-nums inline-flex h-6 min-w-6 items-center justify-center rounded-md px-1 text-sm font-semibold leading-none',
                    isSelected
                      ? 'bg-primary text-primary-foreground'
                      : isCnyRest
                        ? 'text-[#a84433] font-bold'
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

                <div className="flex shrink-0 items-center gap-0.5">
                  {isCnyRest && (
                    <span className="whitespace-nowrap shrink-0 rounded bg-[#f5dcd4] px-1 py-0.5 text-[10px] font-bold leading-none text-[#a84433]">
                      {stats.lunarLabel ?? '年'}
                    </span>
                  )}
                  {!isCnyRest && isCustomRest && (
                    <span
                      title="臨時休假"
                      className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded bg-muted text-muted-foreground"
                    >
                      <Coffee className="h-2.5 w-2.5" aria-hidden="true" />
                    </span>
                  )}
                  {!isCnyRest && !isCustomRest && stats.isRestDay && inVacation && (
                    <span className="whitespace-nowrap shrink-0 rounded bg-muted px-1 py-0.5 text-[10px] font-medium leading-none text-muted-foreground">
                      休
                    </span>
                  )}
                  {isStart && (
                    <span className="whitespace-nowrap shrink-0 rounded bg-primary-soft px-1 py-0.5 text-[10px] font-bold leading-none text-primary">
                      起
                    </span>
                  )}
                  {isEnd && !isStart && !isCnyRest && (
                    <span className="whitespace-nowrap shrink-0 rounded bg-primary-soft px-1 py-0.5 text-[10px] font-bold leading-none text-primary">
                      迄
                    </span>
                  )}
                  {isToday && !isStart && !isEnd && !isCnyRest && (
                    <span className="whitespace-nowrap shrink-0 rounded bg-primary-soft px-1 py-0.5 text-[10px] font-bold leading-none text-primary">
                      今
                    </span>
                  )}
                </div>
              </div>

              {/* Bottom row: note/todo/event indicators + fraction + mini progress bar */}
              <div className="mt-2 flex w-full flex-col gap-1.5">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    {dayEvents.length > 0 && (
                      <span
                        title={dayEvents.map((e) => e.title).join(' · ')}
                        className={cn('inline-flex items-center', eventColorClass)}
                      >
                        <Flag className="h-3 w-3" aria-hidden="true" />
                      </span>
                    )}
                    {stats.totalTodosCount > 0 && (
                      <span
                        title={`當日有 ${stats.totalTodosCount} 項單次待辦`}
                        className={cn(
                          'h-2 w-2 rounded-full',
                          stats.completedTodosCount === stats.totalTodosCount
                            ? 'bg-primary'
                            : 'bg-amber',
                        )}
                      />
                    )}
                    {stats.hasNote && (
                      <NotebookPen className="h-3 w-3 text-primary/85" aria-hidden="true" />
                    )}
                  </div>

                  {stats.isRestDay ? (
                    stats.bonusHabitsCount > 0 ? (
                      <span className="tabular-nums text-[10px] font-semibold leading-none text-primary">
                        +{stats.bonusHabitsCount}
                      </span>
                    ) : stats.totalTodosCount > 0 ? (
                      <span className="tabular-nums text-[10px] font-semibold leading-none text-muted-foreground">
                        {stats.completedTodosCount}/{stats.totalTodosCount}
                      </span>
                    ) : null
                  ) : (
                    (inVacation || hasActivity) &&
                    stats.total > 0 && (
                      <span
                        className={cn(
                          'tabular-nums text-[10px] font-semibold leading-none',
                          stats.heatmapLevel === 3
                            ? 'text-primary font-bold'
                            : stats.heatmapLevel > 0
                              ? 'text-foreground/85'
                              : 'text-muted-foreground/75',
                        )}
                      >
                        {stats.completed}/{stats.total}
                      </span>
                    )
                  )}
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-border/65">
                  <div
                    className={cn(
                      'h-full rounded-full transition-[width,background-color] duration-300',
                      barColor,
                    )}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* 4-Tier Heatmap Legend & Range Summary */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <span>完成度</span>
            <span className="heat-cell-0 ml-0.5 h-3 w-3 rounded-[3px] border" title="0%" />
            <span className="heat-cell-1 h-3 w-3 rounded-[3px] border" title="1%–49%" />
            <span className="heat-cell-2 h-3 w-3 rounded-[3px] border" title="50%–99%" />
            <span className="heat-cell-3 h-3 w-3 rounded-[3px] border" title="100%" />
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-3.5 rounded-sm border border-[#efd6ce] bg-[#fdf4f1]" />
            春節
          </span>
          <span className="inline-flex items-center gap-1">
            <Flag className="h-3 w-3 text-[#b85a4a]" />
            倒數日
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber" />
            待辦
          </span>
          <span className="inline-flex items-center gap-1">
            <NotebookPen className="h-3 w-3 text-primary/85" />
            隨手記
          </span>
        </div>

        <div className="tabular-nums flex flex-wrap items-center gap-3 text-xs font-medium text-muted-foreground">
          <span>
            全完成 <strong className="text-primary">{overview.completeDays}</strong>/
            {overview.checkInDays} 天
          </span>
          <span>
            休假 <strong className="text-foreground">{overview.restDays}</strong> 天
          </span>
          <span>
            隨手記 <strong className="text-foreground">{overview.notesCount}</strong> 篇
          </span>
        </div>
      </div>
    </section>
  )
}
