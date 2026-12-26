import * as React from 'react'
import { Clock, Minus, Plus, X } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { isValidTimeStr, shiftTimeMinutes } from '@/lib/sleep'
import { cn } from '@/lib/utils'

interface TimePickerProps {
  id?: string
  label: string
  value: string
  placeholder?: string
  presets: readonly string[]
  defaultStart: string
  onChange: (value: string) => void
  className?: string
}

export const TimePicker: React.FC<TimePickerProps> = ({
  id,
  label,
  value,
  placeholder = '--:--',
  presets,
  defaultStart,
  onChange,
  className,
}) => {
  const [open, setOpen] = React.useState(false)
  const hasValue = isValidTimeStr(value)
  const displayValue = hasValue ? value : defaultStart

  const step = (delta: number) => {
    onChange(shiftTimeMinutes(hasValue ? value : defaultStart, delta, defaultStart))
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          aria-label={label}
          className={cn(
            'tabular-nums inline-flex h-8 items-center justify-between gap-1.5 rounded-lg border border-input bg-card px-2.5 text-xs font-semibold transition-colors hover:border-primary/45 focus:outline-none focus:ring-2 focus:ring-ring/25',
            hasValue ? 'text-foreground' : 'text-muted-foreground',
            className,
          )}
        >
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-primary" />
            {hasValue ? value : placeholder}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[244px] space-y-3 p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-foreground">{label}</span>
          {hasValue && (
            <button
              type="button"
              onClick={() => {
                onChange('')
                setOpen(false)
              }}
              className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-danger"
            >
              <X className="h-3 w-3" />
              清除
            </button>
          )}
        </div>

        {/* Fine Stepper */}
        <div className="flex items-center justify-between gap-1.5 rounded-xl border border-border bg-muted/40 p-2">
          <button
            type="button"
            aria-label={`${label}減 15 分鐘`}
            onClick={() => step(-15)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:border-primary/45 hover:text-primary"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="tabular-nums text-base font-bold tracking-tight text-foreground">
            {displayValue}
          </span>
          <button
            type="button"
            aria-label={`${label}加 15 分鐘`}
            onClick={() => step(15)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:border-primary/45 hover:text-primary"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => step(-60)}
            className="h-7 rounded-lg bg-muted/70 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            -1 小時
          </button>
          <button
            type="button"
            onClick={() => step(60)}
            className="h-7 rounded-lg bg-muted/70 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            +1 小時
          </button>
        </div>

        {/* Quick Preset Pills */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-muted-foreground">常用時間快選</span>
          <div className="grid grid-cols-3 gap-1.5">
            {presets.map((preset) => {
              const active = value === preset
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    onChange(preset)
                    setOpen(false)
                  }}
                  className={cn(
                    'tabular-nums h-7 rounded-lg border text-xs font-semibold transition-colors',
                    active
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-border bg-card text-foreground hover:border-primary/40 hover:bg-muted/50',
                  )}
                >
                  {preset}
                </button>
              )
            })}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
