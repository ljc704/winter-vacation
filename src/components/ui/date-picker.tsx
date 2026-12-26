import * as React from 'react'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  WEEKDAY_HEADERS_ZH,
  formatZhFullDate,
  getMonthGrid,
  getTodayStr,
  parseLocalDate,
  shiftMonth,
} from '@/lib/date'
import { cn } from '@/lib/utils'

interface DatePickerProps {
  id?: string
  value: string
  onChange: (dateStr: string) => void
  minDate?: string
  maxDate?: string
  label?: string
  className?: string
}

export const DatePicker: React.FC<DatePickerProps> = ({
  id,
  value,
  onChange,
  minDate,
  maxDate,
  label,
  className,
}) => {
  const [open, setOpen] = React.useState(false)
  const initial = parseLocalDate(value)
  const [viewYear, setViewYear] = React.useState(initial.getFullYear())
  const [viewMonth, setViewMonth] = React.useState(initial.getMonth())

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      const dt = parseLocalDate(value)
      setViewYear(dt.getFullYear())
      setViewMonth(dt.getMonth())
    }
    setOpen(nextOpen)
  }

  const cells = React.useMemo(() => getMonthGrid(viewYear, viewMonth), [viewYear, viewMonth])
  const today = getTodayStr()

  const handleShift = (delta: number) => {
    const next = shiftMonth(viewYear, viewMonth, delta)
    setViewYear(next.year)
    setViewMonth(next.month)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          aria-label={label ? `${label}：${formatZhFullDate(value)}` : formatZhFullDate(value)}
          className={cn(
            'flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground transition-colors hover:border-[#bcc7b8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
            className,
          )}
        >
          <span className="tabular-nums font-medium">{value}</span>
          <CalendarIcon className="h-4 w-4 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[276px] p-3">
        <div className="mb-2.5 flex items-center justify-between">
          <button
            type="button"
            aria-label="上個月"
            onClick={() => handleShift(-1)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="tabular-nums text-sm font-semibold text-foreground">
            {viewYear} 年 {viewMonth + 1} 月
          </span>
          <button
            type="button"
            aria-label="下個月"
            onClick={() => handleShift(1)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-1 grid grid-cols-7 text-center">
          {WEEKDAY_HEADERS_ZH.map((day) => (
            <span key={day} className="py-1 text-[11px] font-medium text-muted-foreground">
              {day}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-0.5">
          {cells.map((cell) => {
            const isSelected = cell.dateStr === value
            const isToday = cell.dateStr === today
            const disabled =
              (minDate ? cell.dateStr < minDate : false) ||
              (maxDate ? cell.dateStr > maxDate : false)

            return (
              <button
                key={cell.dateStr}
                type="button"
                disabled={disabled}
                aria-label={formatZhFullDate(cell.dateStr)}
                aria-pressed={isSelected}
                onClick={() => {
                  onChange(cell.dateStr)
                  setOpen(false)
                }}
                className={cn(
                  'tabular-nums inline-flex h-8 w-full items-center justify-center rounded-lg text-xs transition-colors',
                  isSelected
                    ? 'bg-primary font-semibold text-primary-foreground shadow-xs'
                    : isToday
                      ? 'bg-primary-soft font-semibold text-primary ring-1 ring-primary-border'
                      : cell.inCurrentMonth
                        ? 'text-foreground hover:bg-muted'
                        : 'text-muted-foreground/45 hover:bg-muted/70',
                  disabled && 'pointer-events-none opacity-30',
                )}
              >
                {cell.day}
              </button>
            )
          })}
        </div>

        <div className="mt-2.5 flex items-center justify-between border-t border-border pt-2">
          <button
            type="button"
            onClick={() => {
              const dt = parseLocalDate(today)
              setViewYear(dt.getFullYear())
              setViewMonth(dt.getMonth())
              if ((!minDate || today >= minDate) && (!maxDate || today <= maxDate)) {
                onChange(today)
                setOpen(false)
              }
            }}
            className="text-xs font-medium text-primary hover:underline"
          >
            回到今天
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            關閉
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
