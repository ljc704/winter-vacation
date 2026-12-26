import * as React from 'react'
import { CalendarClock, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DatePicker } from '@/components/ui/date-picker'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { diffDays, formatShortDate, getTodayStr } from '@/lib/date'
import type { CountdownColor, CountdownEvent } from '@/types/wintercheck'
import { cn } from '@/lib/utils'

interface CountdownEventsCardProps {
  events: CountdownEvent[]
  defaultDate: string
  onAddEvent: (event: Omit<CountdownEvent, 'id'>) => void
  onDeleteEvent: (id: string) => void
  onJumpToDate: (dateStr: string) => void
}

const COLOR_OPTIONS: readonly {
  id: CountdownColor
  label: string
  dotClass: string
  pillClass: string
}[] = [
  {
    id: 'primary',
    label: '主題色',
    dotClass: 'bg-primary',
    pillClass: 'border-primary-border bg-primary-soft text-primary',
  },
  {
    id: 'amber',
    label: '暖琥珀',
    dotClass: 'bg-amber',
    pillClass: 'border-amber-border bg-amber-soft text-[#9b6518]',
  },
  {
    id: 'rose',
    label: '磚紅',
    dotClass: 'bg-[#b85a4a]',
    pillClass: 'border-[#efd6ce] bg-[#fdf4f1] text-[#a84433]',
  },
] as const

export const CountdownEventsCard: React.FC<CountdownEventsCardProps> = ({
  events,
  defaultDate,
  onAddEvent,
  onDeleteEvent,
  onJumpToDate,
}) => {
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [titleDraft, setTitleDraft] = React.useState('')
  const [dateDraft, setDateDraft] = React.useState(defaultDate)
  const [colorDraft, setColorDraft] = React.useState<CountdownColor>('primary')

  const today = getTodayStr()

  const sortedEvents = React.useMemo(() => {
    return [...events].sort((a, b) => {
      const aPast = a.date < today ? 1 : 0
      const bPast = b.date < today ? 1 : 0
      if (aPast !== bPast) return aPast - bPast
      return a.date.localeCompare(b.date)
    })
  }, [events, today])

  const openAddDialog = () => {
    setTitleDraft('')
    setDateDraft(defaultDate)
    setColorDraft('primary')
    setDialogOpen(true)
  }

  const handleSubmit = () => {
    const trimmed = titleDraft.trim()
    if (!trimmed || !dateDraft) return
    onAddEvent({ title: trimmed, date: dateDraft, color: colorDraft })
    setDialogOpen(false)
  }

  return (
    <>
      <section
        id="countdown-events-card"
        aria-label="重要日期倒數"
        className="surface-card flex flex-col justify-between gap-3.5 rounded-2xl p-5"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <CalendarClock className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-bold text-foreground">重要日期倒數</h3>
            </div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              同步標記於月曆，點擊直接跳轉日期
            </p>
          </div>
          <Button
            id="btn-open-add-countdown"
            variant="soft"
            size="sm"
            onClick={openAddDialog}
            className="h-7 px-2.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            新增
          </Button>
        </div>

        {sortedEvents.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-border bg-muted/25 px-4 py-8 text-center">
            <p className="text-xs font-medium text-muted-foreground">
              新增除夕、出遊日或專案死線，隨時掌握剩餘天數
            </p>
          </div>
        ) : (
          <div className="flex max-h-[168px] flex-col gap-2 overflow-y-auto pr-0.5">
            {sortedEvents.map((ev) => {
              const delta = diffDays(today, ev.date)
              const isToday = delta === 0
              const isPast = delta < 0
              const colorMeta =
                COLOR_OPTIONS.find((c) => c.id === ev.color) ?? COLOR_OPTIONS[0]

              return (
                <div
                  key={ev.id}
                  data-countdown-id={ev.id}
                  className={cn(
                    'group flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-colors',
                    isPast
                      ? 'border-border/70 bg-muted/35 opacity-75'
                      : 'border-border bg-card hover:border-primary/40',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onJumpToDate(ev.date)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={cn('h-2.5 w-2.5 shrink-0 rounded-full', colorMeta.dotClass)}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground">{ev.title}</p>
                      <p className="tabular-nums text-[11px] text-muted-foreground">
                        {formatShortDate(ev.date)}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={cn(
                        'tabular-nums rounded-full border px-2 py-0.5 text-[11px] font-bold',
                        isPast
                          ? 'border-border bg-muted text-muted-foreground'
                          : colorMeta.pillClass,
                      )}
                    >
                      {isToday ? '就是今天' : isPast ? `已過 ${Math.abs(delta)} 天` : `剩 ${delta} 天`}
                    </span>
                    <button
                      type="button"
                      aria-label={`刪除倒數：${ev.title}`}
                      onClick={() => onDeleteEvent(ev.id)}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground opacity-100 transition-colors hover:bg-danger-soft hover:text-danger sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>新增重要日期倒數</DialogTitle>
            <DialogDescription>
              加入出遊日、專案截止日或返校日，會自動在月曆格子上加上標記。
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <label htmlFor="countdown-title-input" className="text-xs font-semibold text-foreground">
                事件名稱
              </label>
              <input
                id="countdown-title-input"
                type="text"
                value={titleDraft}
                autoFocus
                onChange={(e) => setTitleDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    handleSubmit()
                  }
                }}
                placeholder="例如：網頁作品上線、台中兩天一夜…"
                className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="countdown-date-picker" className="text-xs font-semibold text-foreground">
                目標日期
              </label>
              <DatePicker
                id="countdown-date-picker"
                label="選擇倒數日期"
                value={dateDraft}
                onChange={setDateDraft}
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-foreground">標記色調</span>
              <div className="grid grid-cols-3 gap-2">
                {COLOR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={colorDraft === opt.id}
                    onClick={() => setColorDraft(opt.id)}
                    className={cn(
                      'flex h-8 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors',
                      colorDraft === opt.id
                        ? 'border-primary bg-primary-soft text-primary'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span className={cn('h-2.5 w-2.5 rounded-full', opt.dotClass)} />
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button id="btn-save-countdown" disabled={!titleDraft.trim()} onClick={handleSubmit}>
              新增倒數
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
