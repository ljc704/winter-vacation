import * as React from 'react'
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coffee,
  Flame,
  ListTodo,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CustomCheckbox } from '@/components/ui/custom-checkbox'
import { diffDays, formatZhDate, getWeekdayZh, isDateInRange } from '@/lib/date'
import {
  computeDayStats,
  computeHabitStreak,
  getApplicableHabitsForDay,
  getDayRecord,
} from '@/lib/storage'
import type { WinterCheckData } from '@/types/wintercheck'
import { cn } from '@/lib/utils'

interface DailyPanelProps {
  data: WinterCheckData
  selectedDate: string
  todoInputRef: React.RefObject<HTMLInputElement | null>
  backlogInputRef: React.RefObject<HTMLInputElement | null>
  onShiftDay: (delta: number) => void
  onToggleCustomRestDay: (dateStr: string) => void
  onToggleHabit: (habitId: string) => void
  onAddTodo: (title: string) => void
  onToggleTodo: (todoId: string) => void
  onEditTodo: (todoId: string, title: string) => void
  onDeleteTodo: (todoId: string) => void
  onAddBacklogTodo: (title: string) => void
  onToggleBacklogTodo: (id: string) => void
  onEditBacklogTodo: (id: string, title: string) => void
  onDeleteBacklogTodo: (id: string) => void
  onOpenHabits: () => void
}

export const DailyPanel: React.FC<DailyPanelProps> = ({
  data,
  selectedDate,
  todoInputRef,
  backlogInputRef,
  onShiftDay,
  onToggleCustomRestDay,
  onToggleHabit,
  onAddTodo,
  onToggleTodo,
  onEditTodo,
  onDeleteTodo,
  onAddBacklogTodo,
  onToggleBacklogTodo,
  onEditBacklogTodo,
  onDeleteBacklogTodo,
  onOpenHabits,
}) => {
  const [todoInput, setTodoInput] = React.useState('')
  const [editingTodoId, setEditingTodoId] = React.useState<string | null>(null)
  const [editingTodoTitle, setEditingTodoTitle] = React.useState('')

  const [backlogExpanded, setBacklogExpanded] = React.useState(true)
  const [backlogInput, setBacklogInput] = React.useState('')
  const [editingBacklogId, setEditingBacklogId] = React.useState<string | null>(null)
  const [editingBacklogTitle, setEditingBacklogTitle] = React.useState('')

  const { startDate, endDate } = data.settings
  const record = getDayRecord(data, selectedDate)
  const completedHabitSet = React.useMemo(
    () => new Set(record.completedHabits),
    [record.completedHabits],
  )
  const applicableHabits = React.useMemo(
    () => getApplicableHabitsForDay(data, selectedDate),
    [data, selectedDate],
  )
  const stats = React.useMemo(() => computeDayStats(data, selectedDate), [data, selectedDate])

  const inVacation = isDateInRange(selectedDate, startDate, endDate)
  const vacationDayNum = inVacation ? diffDays(startDate, selectedDate) + 1 : null
  const isCustomRest = data.settings.customRestDays.includes(selectedDate)
  const isFixedRest = stats.isRestDay && stats.restReason !== 'custom'

  const backlogDoneCount = React.useMemo(
    () => data.backlogTodos.filter((b) => b.done).length,
    [data.backlogTodos],
  )

  const handleSubmitTodo = () => {
    const trimmed = todoInput.trim()
    if (!trimmed) return
    onAddTodo(trimmed)
    setTodoInput('')
  }

  const commitTodoEdit = () => {
    if (!editingTodoId) return
    const trimmed = editingTodoTitle.trim()
    if (trimmed) {
      onEditTodo(editingTodoId, trimmed)
    }
    setEditingTodoId(null)
    setEditingTodoTitle('')
  }

  const handleSubmitBacklog = () => {
    const trimmed = backlogInput.trim()
    if (!trimmed) return
    onAddBacklogTodo(trimmed)
    setBacklogInput('')
  }

  const commitBacklogEdit = () => {
    if (!editingBacklogId) return
    const trimmed = editingBacklogTitle.trim()
    if (trimmed) {
      onEditBacklogTodo(editingBacklogId, trimmed)
    }
    setEditingBacklogId(null)
    setEditingBacklogTitle('')
  }

  return (
    <aside
      aria-label="當日清單與總待辦"
      className="surface-card flex flex-col gap-5 rounded-2xl p-5 sm:p-6"
    >
      {/* Top: Selected Date Header & Progress */}
      <div className="flex flex-col gap-4 border-b border-border pb-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="selected-date-heading"
                className="tabular-nums text-2xl font-bold tracking-[-0.025em] text-foreground"
              >
                {formatZhDate(selectedDate)}
              </h2>
              <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                {getWeekdayZh(selectedDate)}
              </span>
              {vacationDayNum !== null ? (
                <span className="tabular-nums rounded-md bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary">
                  寒假第 {vacationDayNum} 天
                </span>
              ) : (
                <span className="rounded-md bg-[#f1f2ef] px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  寒假期間外
                </span>
              )}
              {stats.restReason === 'cny' && (
                <span className="rounded-md bg-[#f7e3dc] px-2 py-0.5 text-xs font-semibold text-[#a84433]">
                  春節 · {stats.lunarLabel ?? '連假'}
                </span>
              )}
            </div>
            <p className="tabular-nums mt-1 text-xs text-muted-foreground">{selectedDate}</p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {!isFixedRest && (
              <Button
                id="btn-toggle-rest-day"
                variant={isCustomRest ? 'soft' : 'outline'}
                size="sm"
                onClick={() => onToggleCustomRestDay(selectedDate)}
                title={isCustomRest ? '恢復為一般打卡日' : '將這一天設為臨時休假（免打卡且不斷連）'}
              >
                <Coffee className="h-3.5 w-3.5" />
                {isCustomRest ? '取消休假' : '設為休假'}
              </Button>
            )}
            <Button
              id="btn-prev-day"
              variant="outline"
              size="iconSm"
              aria-label="前一天"
              onClick={() => onShiftDay(-1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              id="btn-next-day"
              variant="outline"
              size="iconSm"
              aria-label="後一天"
              onClick={() => onShiftDay(1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Daily Progress Bar or Rest Day Banner */}
        {stats.isRestDay ? (
          <div
            id="rest-day-banner"
            className={cn(
              'flex flex-col gap-2 rounded-xl border px-4 py-3',
              stats.restReason === 'cny'
                ? 'border-[#efd6ce] bg-[#fdf4f1]'
                : 'border-[#dde3dc] bg-[#f4f6f3]',
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Coffee
                  className={cn(
                    'h-4 w-4 shrink-0',
                    stats.restReason === 'cny' ? 'text-[#b5503e]' : 'text-primary',
                  )}
                />
                <span className="text-xs font-semibold text-foreground">
                  {stats.restReason === 'cny'
                    ? `春節免打卡（${stats.lunarLabel ?? '過年連假'}）`
                    : stats.restReason === 'weekend'
                      ? '週末免打卡日'
                      : '臨時休假日'}
                </span>
              </div>
              {stats.bonusHabitsCount > 0 && (
                <span className="tabular-nums inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
                  <Sparkles className="h-3 w-3" />
                  休假加分 +{stats.bonusHabitsCount}
                </span>
              )}
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              今天不用打卡，不會扣總體完成率也不會中斷連續天數；仍可自由勾選加分、記待辦或寫記事。
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-foreground">當日完成度</span>
                <span className="tabular-nums text-xs text-muted-foreground">
                  {stats.completed} / {stats.total} 項完成
                </span>
              </div>
              <span
                id="daily-completion-percentage"
                className={cn(
                  'tabular-nums text-lg font-bold tracking-tight',
                  stats.status === 'complete'
                    ? 'text-primary'
                    : stats.status === 'partial'
                      ? 'text-[#9b6518]'
                      : 'text-muted-foreground',
                )}
              >
                {stats.percentage}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  'h-full rounded-full transition-[width,background-color] duration-300 ease-out',
                  stats.status === 'complete'
                    ? 'bg-primary'
                    : stats.status === 'partial'
                      ? 'bg-amber'
                      : 'bg-transparent',
                )}
                style={{ width: `${stats.percentage}%` }}
              />
            </div>
            {stats.status === 'complete' && stats.total > 0 && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                本日打卡與待辦全部完成！
              </p>
            )}
          </div>
        )}
      </div>

      {/* Upper Section: Flat Daily Habits (No tags/categories) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-foreground">每日固定打卡</h3>
            <span className="tabular-nums rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
              {stats.completedHabitsCount} / {stats.totalHabitsCount}
            </span>
            {stats.isRestDay && (
              <span className="text-[11px] font-medium text-muted-foreground">自由選填</span>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenHabits}
            className="text-xs font-medium text-primary hover:underline"
          >
            管理項目
          </button>
        </div>

        {applicableHabits.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-[#fafbf9] px-4 py-5 text-center">
            <p className="text-sm text-muted-foreground">尚未設定固定打卡項目</p>
            <Button variant="soft" size="sm" className="mt-2.5" onClick={onOpenHabits}>
              新增固定打卡
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {applicableHabits.map((habit) => {
              const checked = completedHabitSet.has(habit.id)
              const streak = computeHabitStreak(data, habit.id, selectedDate)
              return (
                <div
                  key={habit.id}
                  data-habit-id={habit.id}
                  onClick={() => onToggleHabit(habit.id)}
                  className={cn(
                    'group flex cursor-pointer items-center gap-3.5 rounded-xl border px-3.5 py-3 transition-[background-color,border-color] duration-150 ease-out select-none',
                    checked
                      ? 'border-primary-border bg-primary-soft/85'
                      : stats.isRestDay
                        ? 'border-dashed border-[#d9dfd6] bg-[#fafbf9] hover:border-[#c3cdc0]'
                        : 'border-border bg-card hover:border-[#cdd7ca] hover:bg-[#fafbf9]',
                  )}
                >
                  <CustomCheckbox
                    id={`habit-check-${habit.id}`}
                    checked={checked}
                    ariaLabel={`打卡：${habit.title}`}
                    onCheckedChange={() => onToggleHabit(habit.id)}
                    size="lg"
                  />

                  <div className="min-w-0 flex-1">
                    <span
                      className={cn(
                        'block text-[14.5px] font-medium leading-snug transition-colors',
                        checked
                          ? 'text-[#2b5145] line-through decoration-primary/45'
                          : stats.isRestDay
                            ? 'text-muted-foreground'
                            : 'text-foreground',
                      )}
                    >
                      {habit.title}
                    </span>
                    {!habit.active && (
                      <span className="mt-0.5 inline-block rounded bg-[#f1f2ef] px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        已停用
                      </span>
                    )}
                  </div>

                  {/* Streak Pill */}
                  <div className="shrink-0">
                    {streak.isCompletedOnSelected && streak.current > 0 ? (
                      <span
                        className="tabular-nums inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 text-xs font-semibold text-primary ring-1 ring-primary-border"
                        title={`截至 ${selectedDate} 已連續打卡 ${streak.current} 天（自動跳過休假日）`}
                      >
                        <Flame className="h-3.5 w-3.5 text-amber" />
                        連 {streak.current} 天
                      </span>
                    ) : streak.isPreservedByRestDay ? (
                      <span
                        className="tabular-nums inline-flex items-center gap-1 rounded-full bg-[#eef2ee] px-2.5 py-1 text-[11px] font-medium text-[#476058]"
                        title={`休假日保護連續紀錄中（目前連 ${streak.current} 天）`}
                      >
                        <Coffee className="h-3 w-3 text-primary" />
                        保連 {streak.current} 天
                      </span>
                    ) : streak.pendingTodayStreak > 0 ? (
                      <span
                        className="tabular-nums inline-flex items-center gap-1 rounded-full bg-amber-soft px-2.5 py-1 text-[11px] font-medium text-[#9b6518]"
                        title={`上一個打卡日已連續 ${streak.pendingTodayStreak} 天，今日打卡即可延續`}
                      >
                        <Flame className="h-3 w-3 text-amber" />
                        待續 {streak.pendingTodayStreak} 天
                      </span>
                    ) : (
                      <span className="tabular-nums text-[11px] font-medium text-muted-foreground/65">
                        {stats.isRestDay ? '免打卡' : '0 天'}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Middle Section: Date-bound Daily To-Do (No rollover) */}
      <div className="space-y-2.5 border-t border-border pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-foreground">當日單次待辦</h3>
            <span className="tabular-nums rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
              {stats.completedTodosCount} / {stats.totalTodosCount}
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground">綁定當日 · 不會順延</span>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={todoInputRef}
            id="todo-quick-input"
            type="text"
            value={todoInput}
            onChange={(e) => setTodoInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault()
                handleSubmitTodo()
              }
            }}
            placeholder="新增當日待辦，按 Enter（快捷鍵 N）…"
            className="h-9 min-w-0 flex-1 rounded-xl border border-input bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors hover:border-[#bcc7b8] focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
          />
          <Button
            id="btn-add-todo"
            variant="default"
            size="sm"
            disabled={!todoInput.trim()}
            onClick={handleSubmitTodo}
            className="h-9 shrink-0 rounded-xl px-3.5"
          >
            <Plus className="h-4 w-4" />
            新增
          </Button>
        </div>

        {record.todos.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-[#fafbf9] px-4 py-3.5 text-center">
            <p className="text-xs font-medium text-muted-foreground">
              這一天還沒有綁定日期的單次待辦
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {record.todos.map((todo) => {
              const isEditing = editingTodoId === todo.id
              return (
                <div
                  key={todo.id}
                  data-todo-id={todo.id}
                  className={cn(
                    'group flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-[background-color,border-color] duration-150',
                    todo.done
                      ? 'border-primary-border/80 bg-primary-soft/55'
                      : 'border-border bg-card hover:border-[#cdd7ca]',
                  )}
                >
                  <CustomCheckbox
                    id={`todo-check-${todo.id}`}
                    checked={todo.done}
                    ariaLabel={`待辦：${todo.title}`}
                    onCheckedChange={() => onToggleTodo(todo.id)}
                    size="md"
                  />

                  {isEditing ? (
                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                      <input
                        type="text"
                        value={editingTodoTitle}
                        autoFocus
                        onChange={(e) => setEditingTodoTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                            e.preventDefault()
                            commitTodoEdit()
                          } else if (e.key === 'Escape') {
                            setEditingTodoId(null)
                            setEditingTodoTitle('')
                          }
                        }}
                        className="h-8 min-w-0 flex-1 rounded-lg border border-primary bg-card px-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/25"
                      />
                      <button
                        type="button"
                        aria-label="儲存待辦"
                        onClick={commitTodoEdit}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary-soft text-primary hover:bg-[#dcece5]"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="取消編輯"
                        onClick={() => {
                          setEditingTodoId(null)
                          setEditingTodoTitle('')
                        }}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span
                        onClick={() => onToggleTodo(todo.id)}
                        onDoubleClick={() => {
                          setEditingTodoId(todo.id)
                          setEditingTodoTitle(todo.title)
                        }}
                        className={cn(
                          'min-w-0 flex-1 cursor-pointer truncate text-sm transition-colors',
                          todo.done
                            ? 'text-[#396054] line-through decoration-primary/45'
                            : 'text-foreground',
                        )}
                      >
                        {todo.title}
                      </span>
                      <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                        <button
                          type="button"
                          aria-label={`編輯待辦：${todo.title}`}
                          onClick={() => {
                            setEditingTodoId(todo.id)
                            setEditingTodoTitle(todo.title)
                          }}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`刪除待辦：${todo.title}`}
                          onClick={() => onDeleteTodo(todo.id)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Lower Section: Vacation Backlog To-Do (Undated, collapsible, independently scrollable) */}
      <section aria-label="寒假總待辦" className="space-y-3 border-t border-border pt-5">
        <div className="flex items-center justify-between gap-2">
          <button
            id="btn-toggle-backlog"
            type="button"
            aria-expanded={backlogExpanded}
            onClick={() => setBacklogExpanded((v) => !v)}
            className="flex items-center gap-2 text-left"
          >
            <ListTodo className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">寒假總待辦</h3>
            <span className="tabular-nums rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
              {backlogDoneCount} / {data.backlogTodos.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setBacklogExpanded((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <span>{backlogExpanded ? '收合' : '展開'}</span>
            {backlogExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {backlogExpanded && (
          <div className="space-y-2.5">
            {/* Backlog Quick-Add Input */}
            <div className="flex items-center gap-2">
              <input
                ref={backlogInputRef}
                id="backlog-quick-input"
                type="text"
                value={backlogInput}
                onChange={(e) => setBacklogInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    handleSubmitBacklog()
                  }
                }}
                placeholder="新增寒假總待辦，按 Enter（快捷鍵 G）…"
                className="h-9 min-w-0 flex-1 rounded-xl border border-input bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors hover:border-[#bcc7b8] focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
              />
              <Button
                id="btn-add-backlog"
                variant="soft"
                size="sm"
                disabled={!backlogInput.trim()}
                onClick={handleSubmitBacklog}
                className="h-9 shrink-0 rounded-xl px-3.5"
              >
                <Plus className="h-4 w-4" />
                新增
              </Button>
            </div>

            {data.backlogTodos.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-[#fafbf9] px-4 py-4 text-center">
                <p className="text-xs font-medium text-muted-foreground">
                  尚無寒假總待辦，隨時新增整個寒假想完成的事
                </p>
              </div>
            ) : (
              <div className="max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
                {data.backlogTodos.map((item) => {
                  const isEditing = editingBacklogId === item.id
                  return (
                    <div
                      key={item.id}
                      data-backlog-id={item.id}
                      className={cn(
                        'group flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-[background-color,border-color] duration-150',
                        item.done
                          ? 'border-primary-border/80 bg-primary-soft/55'
                          : 'border-border bg-card hover:border-[#cdd7ca]',
                      )}
                    >
                      <CustomCheckbox
                        id={`backlog-check-${item.id}`}
                        checked={item.done}
                        ariaLabel={`寒假總待辦：${item.title}`}
                        onCheckedChange={() => onToggleBacklogTodo(item.id)}
                        size="md"
                      />

                      {isEditing ? (
                        <div className="flex min-w-0 flex-1 items-center gap-1.5">
                          <input
                            type="text"
                            value={editingBacklogTitle}
                            autoFocus
                            onChange={(e) => setEditingBacklogTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                                e.preventDefault()
                                commitBacklogEdit()
                              } else if (e.key === 'Escape') {
                                setEditingBacklogId(null)
                                setEditingBacklogTitle('')
                              }
                            }}
                            className="h-8 min-w-0 flex-1 rounded-lg border border-primary bg-card px-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/25"
                          />
                          <button
                            type="button"
                            aria-label="儲存總待辦"
                            onClick={commitBacklogEdit}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary-soft text-primary hover:bg-[#dcece5]"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="取消編輯"
                            onClick={() => {
                              setEditingBacklogId(null)
                              setEditingBacklogTitle('')
                            }}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span
                            onClick={() => onToggleBacklogTodo(item.id)}
                            onDoubleClick={() => {
                              setEditingBacklogId(item.id)
                              setEditingBacklogTitle(item.title)
                            }}
                            className={cn(
                              'min-w-0 flex-1 cursor-pointer text-sm leading-snug transition-colors',
                              item.done
                                ? 'text-[#396054] line-through decoration-primary/45'
                                : 'text-foreground',
                            )}
                          >
                            {item.title}
                          </span>
                          <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                            <button
                              type="button"
                              aria-label={`編輯總待辦：${item.title}`}
                              onClick={() => {
                                setEditingBacklogId(item.id)
                                setEditingBacklogTitle(item.title)
                              }}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`刪除總待辦：${item.title}`}
                              onClick={() => onDeleteBacklogTodo(item.id)}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-danger-soft hover:text-danger"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </section>
    </aside>
  )
}
