import * as React from 'react'
import {
  ArrowRight,
  ArrowUpDown,
  Check,
  CheckCircle2,
  Coffee,
  Copy,
  Flame,
  NotebookPen,
  Search,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useToast } from '@/components/ui/toast-context'
import { formatShortDate, formatZhDate, getWeekdayZh } from '@/lib/date'
import {
  computeHabitRecapStats,
  getJournalEntries,
  type VacationOverview,
} from '@/lib/storage'
import type { WinterCheckData } from '@/types/wintercheck'
import { cn } from '@/lib/utils'

export type RecapTab = 'stats' | 'timeline'

interface RecapDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialTab: RecapTab
  data: WinterCheckData
  overview: VacationOverview
  onJumpToDate: (dateStr: string) => void
}

export const RecapDialog: React.FC<RecapDialogProps> = (props) => {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-w-2xl">
        <RecapDialogBody key={`${props.initialTab}-${props.open ? '1' : '0'}`} {...props} />
      </DialogContent>
    </Dialog>
  )
}

const RecapDialogBody: React.FC<RecapDialogProps> = ({
  initialTab,
  data,
  overview,
  onOpenChange,
  onJumpToDate,
}) => {
  const { pushToast } = useToast()
  const [tab, setTab] = React.useState<RecapTab>(initialTab)
  const [query, setQuery] = React.useState('')
  const [notesOnly, setNotesOnly] = React.useState(true)
  const [newestFirst, setNewestFirst] = React.useState(true)
  const [copied, setCopied] = React.useState(false)

  const habitStats = React.useMemo(() => computeHabitRecapStats(data), [data])
  const allEntries = React.useMemo(() => getJournalEntries(data), [data])

  const filteredEntries = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = allEntries.filter((entry) => {
      if (notesOnly && !entry.note) return false
      if (!q) return true
      const hay = [
        entry.dateStr,
        formatZhDate(entry.dateStr),
        entry.note,
        ...entry.todos.map((t) => t.title),
      ]
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
    return newestFirst ? list : [...list].reverse()
  }, [allEntries, newestFirst, notesOnly, query])

  const handleCopyMarkdown = async () => {
    const lines: string[] = [
      `# WinterCheck 寒假回顧（${formatShortDate(data.settings.startDate)} – ${formatShortDate(data.settings.endDate)}）`,
      '',
      `- 有效打卡全完成：${overview.completeDays} / ${overview.checkInDays} 天（總體完成率 ${overview.overallPercentage}%）`,
      `- 休假免打卡天數：${overview.restDays} 天${overview.bonusCheckIns > 0 ? `（休假加分打卡 +${overview.bonusCheckIns} 次）` : ''}`,
      `- 單次待辦完成：${overview.completedTodosCount} / ${overview.totalTodosRecorded} 項`,
      `- 寒假記事：${overview.notesCount} 篇`,
      '',
      '## 固定打卡統計',
      ...habitStats.map(
        (s) =>
          `- **${s.habit.title}**（${s.habit.tag}）：完成 ${s.completedCount} 次｜最長連續 ${s.bestStreak} 天`,
      ),
    ]

    if (data.goals.length > 0) {
      lines.push(
        '',
        '## 寒假大目標',
        ...data.goals.map((g) => {
          const mark = g.done ? 'x' : ' '
          const prog = g.target > 1 ? `（${g.current}/${g.target} ${g.unit}）` : ''
          return `- [${mark}] **${g.title}**${prog}${g.note ? ` — ${g.note}` : ''}`
        }),
      )
    }

    const notedEntries = allEntries.filter((e) => e.note)
    if (notedEntries.length > 0) {
      lines.push('', '## 記事時間軸')
      for (const entry of [...notedEntries].reverse()) {
        const tag = entry.restInfo.isRestDay ? `（${entry.restInfo.label ?? '休假'}）` : ''
        lines.push('', `### ${entry.dateStr} ${getWeekdayZh(entry.dateStr)}${tag}`, entry.note)
      }
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      pushToast({ title: '已複製 Markdown 寒假回顧', tone: 'success' })
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      pushToast({ title: '複製失敗，請確認瀏覽器剪貼簿權限', tone: 'warning' })
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>寒假回顧與記事時間軸</DialogTitle>
        <DialogDescription>
          {formatShortDate(data.settings.startDate)} – {formatShortDate(data.settings.endDate)} · 共{' '}
          {overview.totalDays} 天（應打卡 {overview.checkInDays} 天、休假 {overview.restDays} 天）
        </DialogDescription>
      </DialogHeader>

      {/* Segmented Switch */}
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
        {(
          [
            { id: 'stats', label: '打卡統計總覽' },
            { id: 'timeline', label: `記事時間軸（${overview.notesCount}）` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            id={`recap-tab-${item.id}`}
            aria-pressed={tab === item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              'h-8 rounded-lg text-xs font-semibold transition-[color,background-color] duration-150',
              tab === item.id
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Stats Overview */}
      {tab === 'stats' && (
        <div className="max-h-[460px] space-y-4 overflow-y-auto pr-1">
          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-[#f7faf8] p-3">
              <span className="text-[11px] font-medium text-muted-foreground">全完成天數</span>
              <p className="tabular-nums mt-1 text-xl font-bold text-primary">
                {overview.completeDays}
                <span className="ml-0.5 text-xs font-medium text-muted-foreground">
                  /{overview.checkInDays}
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <span className="text-[11px] font-medium text-muted-foreground">總體完成率</span>
              <p className="tabular-nums mt-1 text-xl font-bold text-foreground">
                {overview.overallPercentage}%
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <span className="text-[11px] font-medium text-muted-foreground">休假加分打卡</span>
              <p className="tabular-nums mt-1 text-xl font-bold text-primary">
                +{overview.bonusCheckIns}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <span className="text-[11px] font-medium text-muted-foreground">記事紀錄</span>
              <p className="tabular-nums mt-1 text-xl font-bold text-foreground">
                {overview.notesCount}
                <span className="ml-0.5 text-xs font-medium text-muted-foreground">篇</span>
              </p>
            </div>
          </div>

          {/* Per-Habit Breakdown */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-muted-foreground">各固定打卡項目表現</h4>
            {habitStats.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">尚未建立固定打卡項目</p>
            ) : (
              habitStats.map((stat) => (
                <div
                  key={stat.habit.id}
                  className="space-y-2 rounded-xl border border-border bg-card p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {stat.habit.title}
                      </span>
                      <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {stat.habit.tag}
                      </span>
                      {!stat.habit.active && (
                        <span className="rounded-md bg-[#eef0ec] px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          已停用
                        </span>
                      )}
                    </div>
                    <div className="tabular-nums flex items-center gap-2 text-xs">
                      <span className="font-semibold text-foreground">
                        完成 {stat.completedCount} 次
                      </span>
                      {stat.bonusCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary">
                          <Sparkles className="h-3 w-3" />+{stat.bonusCount} 休假
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-soft px-2 py-0.5 text-[11px] font-semibold text-[#9b6518]">
                        <Flame className="h-3 w-3 text-amber" />
                        最長 {stat.bestStreak} 天
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-300"
                      style={{ width: `${stat.completionRate}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Vacation Goals Summary */}
          {data.goals.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-xs font-semibold text-muted-foreground">
                寒假大目標（已完成 {data.goals.filter((g) => g.done).length} / {data.goals.length}）
              </h4>
              <div className="space-y-2">
                {data.goals.map((goal) => {
                  const pct =
                    goal.target > 1
                      ? Math.min(100, Math.round((goal.current / goal.target) * 100))
                      : goal.done
                        ? 100
                        : 0
                  return (
                    <div
                      key={goal.id}
                      className="flex flex-col gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'text-sm font-semibold',
                              goal.done ? 'text-primary line-through decoration-primary/45' : 'text-foreground',
                            )}
                          >
                            {goal.title}
                          </span>
                          <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                            {goal.tag}
                          </span>
                        </div>
                        <span className="tabular-nums text-xs font-semibold text-primary">
                          {goal.target > 1
                            ? `${goal.current}/${goal.target} ${goal.unit}（${pct}%）`
                            : goal.done
                              ? '已完成'
                              : '進行中'}
                        </span>
                      </div>
                      {goal.target > 1 && (
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Journal Timeline */}
      {tab === 'timeline' && (
        <div className="space-y-3">
          {/* Search & Filter Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="recap-search-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜尋記事內容、待辦或日期…"
                className="h-9 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
              />
            </div>
            <Button
              size="sm"
              variant={notesOnly ? 'soft' : 'outline'}
              onClick={() => setNotesOnly((v) => !v)}
            >
              <NotebookPen className="h-3.5 w-3.5" />
              {notesOnly ? '只看記事' : '含待辦紀錄'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setNewestFirst((v) => !v)}
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {newestFirst ? '新到舊' : '舊到新'}
            </Button>
          </div>

          {/* Entries List */}
          <div className="max-h-[400px] space-y-2.5 overflow-y-auto pr-1">
            {filteredEntries.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-[#fafbf9] px-4 py-10 text-center">
                <p className="text-sm font-medium text-muted-foreground">
                  {query.trim()
                    ? '找不到符合關鍵字的紀錄'
                    : '還沒有任何今日記事，回到右側面板寫下第一篇吧！'}
                </p>
              </div>
            ) : (
              filteredEntries.map((entry) => (
                <article
                  key={entry.dateStr}
                  className="space-y-2 rounded-xl border border-border bg-card p-4 transition-colors hover:border-[#c8d4c6]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tabular-nums text-sm font-bold text-foreground">
                        {formatZhDate(entry.dateStr)}
                      </span>
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {getWeekdayZh(entry.dateStr)}
                      </span>
                      {entry.restInfo.isRestDay && (
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold',
                            entry.restInfo.reason === 'cny'
                              ? 'bg-[#f7e3dc] text-[#a84433]'
                              : 'bg-[#eef1ec] text-muted-foreground',
                          )}
                        >
                          <Coffee className="h-3 w-3" />
                          {entry.restInfo.label}
                        </span>
                      )}
                      {entry.completedHabitsCount > 0 && (
                        <span className="tabular-nums text-[11px] font-medium text-primary">
                          打卡 {entry.completedHabitsCount}/{entry.totalHabitsCount}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToDate(entry.dateStr)
                        onOpenChange(false)
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      前往這一天
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>

                  {entry.note && (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                      {entry.note}
                    </p>
                  )}

                  {entry.todos.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {entry.todos.map((t) => (
                        <span
                          key={t.id}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px]',
                            t.done
                              ? 'bg-primary-soft text-primary'
                              : 'bg-muted text-muted-foreground',
                          )}
                        >
                          {t.done && <CheckCircle2 className="h-3 w-3" />}
                          {t.title}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      )}

      <DialogFooter className="sm:justify-between">
        <Button id="btn-copy-recap-md" variant="soft" size="sm" onClick={handleCopyMarkdown}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? '已複製 Markdown' : '複製 Markdown 回顧'}
        </Button>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          關閉
        </Button>
      </DialogFooter>
    </>
  )
}
