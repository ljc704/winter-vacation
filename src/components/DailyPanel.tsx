import * as React from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Flame,
  GripVertical,
  Lock,
  NotebookPen,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CustomCheckbox } from '@/components/ui/custom-checkbox'
import { diffDays, formatZhDate, getTodayStr, getWeekdayZh, isDateInRange } from '@/lib/date'
import {
  computeDayStats,
  computeHabitCumulativeCount,
  computeHabitStreak,
  getApplicableHabitsForDay,
  getDayRecord,
} from '@/lib/storage'
import type { Habit, WinterCheckData } from '@/types/wintercheck'
import { cn } from '@/lib/utils'

interface DailyPanelProps {
  data: WinterCheckData
  selectedDate: string
  todoInputRef: React.RefObject<HTMLInputElement | null>
  noteInputRef: React.RefObject<HTMLTextAreaElement | null>
  onShiftDay: (delta: number) => void
  onToggleCustomRestDay: (dateStr: string) => void
  onToggleHabit: (habitId: string) => void
  onBlockedCheckIn: (reason: 'future' | 'past') => void
  onReorderHabits: (activeId: string, overId: string) => void
  onAddTodo: (title: string) => void
  onToggleTodo: (todoId: string) => void
  onEditTodo: (todoId: string, title: string) => void
  onDeleteTodo: (todoId: string) => void
  onChangeNote: (note: string) => void
  onOpenHabits: () => void
  onOpenRecapJournal: () => void
}

interface SortableHabitRowProps {
  habit: Habit
  checked: boolean
  isRestDay: boolean
  isLocked: boolean
  lockReason: 'future' | 'past' | null
  streak: ReturnType<typeof computeHabitStreak>
  cumulativeCount: number
  onToggle: () => void
  onBlocked: (reason: 'future' | 'past') => void
}

const SortableHabitRow: React.FC<SortableHabitRowProps> = ({
  habit,
  checked,
  isRestDay,
  isLocked,
  lockReason,
  streak,
  cumulativeCount,
  onToggle,
  onBlocked,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: habit.id,
  })

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const handleInteract = () => {
    if (isLocked && lockReason) {
      onBlocked(lockReason)
      return
    }
    onToggle()
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-habit-id={habit.id}
      onClick={handleInteract}
      className={cn(
        'group flex items-center gap-2.5 rounded-xl border px-3 py-3 transition-[background-color,border-color,box-shadow] duration-150 ease-out select-none',
        isLocked ? 'cursor-not-allowed' : 'cursor-pointer',
        isDragging && 'z-20 shadow-lg ring-2 ring-primary/30 opacity-95',
        checked
          ? 'border-primary-border bg-primary-soft/85'
          : isRestDay
            ? 'border-dashed border-border bg-muted/35 hover:border-primary/40'
            : isLocked
              ? 'border-border/80 bg-muted/30 opacity-75'
              : 'border-border bg-card hover:border-primary/40 hover:bg-accent/45',
      )}
    >
      {/* Drag Handle (#4) */}
      <button
        type="button"
        aria-label={`拖曳調整順序：${habit.title}`}
        onClick={(e) => e.stopPropagation()}
        className="inline-flex h-7 w-5 shrink-0 cursor-grab items-center justify-center rounded text-muted-foreground/55 transition-colors hover:bg-muted hover:text-muted-foreground active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      <CustomCheckbox
        id={`habit-check-${habit.id}`}
        checked={checked}
        ariaLabel={`打卡：${habit.title}`}
        onCheckedChange={handleInteract}
        size="lg"
        className={isLocked ? 'opacity-65' : undefined}
      />

      <div className="min-w-0 flex-1">
        <span
          className={cn(
            'block text-[14.5px] font-medium leading-snug transition-colors',
            checked
              ? 'text-primary line-through decoration-primary/45'
              : isRestDay || isLocked
                ? 'text-muted-foreground'
                : 'text-foreground',
          )}
        >
          {habit.title}
        </span>
        {!habit.active && (
          <span className="mt-0.5 inline-block rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
            已停用
          </span>
        )}
      </div>

      {/* Streak + Cumulative Total Days (#6) */}
      <div className="flex shrink-0 flex-col items-end gap-0.5">
        {streak.isCompletedOnSelected && streak.current > 0 ? (
          <span
            className="tabular-nums inline-flex items-center gap-1 rounded-full bg-card px-2 py-0.5 text-[11px] font-semibold text-primary ring-1 ring-primary-border"
            title={`連續打卡 ${streak.current} 天（自動跳過休假日）`}
          >
            <Flame className="h-3 w-3 text-amber" />
            連 {streak.current} 天
          </span>
        ) : streak.isPreservedByRestDay ? (
          <span
            className="tabular-nums inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
            title={`休假日保護連續紀錄（目前連 ${streak.current} 天）`}
          >
            <Coffee className="h-3 w-3 text-primary" />
            保連 {streak.current} 天
          </span>
        ) : streak.pendingTodayStreak > 0 ? (
          <span
            className="tabular-nums inline-flex items-center gap-1 rounded-full bg-amber-soft px-2 py-0.5 text-[11px] font-medium text-[#9b6518]"
            title={`上一個打卡日已連 ${streak.pendingTodayStreak} 天`}
          >
            <Flame className="h-3 w-3 text-amber" />
            待續 {streak.pendingTodayStreak} 天
          </span>
        ) : (
          <span className="tabular-nums text-[11px] font-medium text-muted-foreground/70">
            {isRestDay ? '免打卡' : '連 0 天'}
          </span>
        )}
        <span
          className="tabular-nums text-[10px] font-medium text-muted-foreground"
          title={`寒假累積總打卡天數：${cumulativeCount} 天`}
        >
          累積 {cumulativeCount} 天
        </span>
      </div>
    </div>
  )
}

export const DailyPanel: React.FC<DailyPanelProps> = ({
  data,
  selectedDate,
  todoInputRef,
  noteInputRef,
  onShiftDay,
  onToggleCustomRestDay,
  onToggleHabit,
  onBlockedCheckIn,
  onReorderHabits,
  onAddTodo,
  onToggleTodo,
  onEditTodo,
  onDeleteTodo,
  onChangeNote,
  onOpenHabits,
  onOpenRecapJournal,
}) => {
  const [todoInput, setTodoInput] = React.useState('')
  const [editingTodoId, setEditingTodoId] = React.useState<string | null>(null)
  const [editingTodoTitle, setEditingTodoTitle] = React.useState('')

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const { startDate, endDate, allowBackfill } = data.settings
  const todayStr = getTodayStr()
  const isFutureDate = selectedDate > todayStr
  const isPastLocked = !allowBackfill && selectedDate < todayStr
  const lockReason: 'future' | 'past' | null = isFutureDate
    ? 'future'
    : isPastLocked
      ? 'past'
      : null
  const isHabitLocked = lockReason !== null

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
  const noteValue = record.dailyNote ?? ''

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (over && active.id !== over.id) {
      onReorderHabits(String(active.id), String(over.id))
    }
  }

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

  return (
    <aside
      aria-label="當日清單與打卡區"
      className="surface-card flex flex-col gap-5 rounded-2xl p-5 sm:p-6"
    >
      {/* Top: Selected Date Header, Lock Badge (#12), & Progress */}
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
                <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  寒假期間外
                </span>
              )}
              {stats.restReason === 'cny' && (
                <span className="rounded-md bg-[#f7e3dc] px-2 py-0.5 text-xs font-semibold text-[#a84433]">
                  春節 · {stats.lunarLabel ?? '連假'}
                </span>
              )}
              {isHabitLocked && (
                <span
                  id="date-lock-badge"
                  className="inline-flex items-center gap-1 rounded-md border border-amber-border bg-amber-soft px-2 py-0.5 text-[11px] font-semibold text-[#9b6518]"
                >
                  <Lock className="h-3 w-3" />
                  {isFutureDate ? '未來鎖定' : '過去已鎖定'}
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
                : 'border-border bg-muted/45',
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
              今天不用打卡，不會扣總體完成率也不會中斷連續天數；仍可自由預排待辦或寫隨手記。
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
                      ? 'text-foreground'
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
                      ? 'bg-primary/70'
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
            {isFutureDate && (
              <p className="text-xs text-muted-foreground">
                未來日期僅可瀏覽、預排當日單次待辦與隨手記，無法提前勾選打卡。
              </p>
            )}
            {isPastLocked && (
              <p className="text-xs text-muted-foreground">
                目前已關閉過去日期補打卡，若需修改可於「備份／設定」開啟。
              </p>
            )}
          </div>
        )}
      </div>

      {/* Upper: Drag-Sortable Daily Habits (#4, #6, #12) */}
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
          <div className="rounded-xl border border-dashed border-border bg-muted/25 px-4 py-5 text-center">
            <p className="text-sm text-muted-foreground">尚未設定固定打卡項目</p>
            <Button variant="soft" size="sm" className="mt-2.5" onClick={onOpenHabits}>
              新增固定打卡
            </Button>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={applicableHabits.map((h) => h.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="flex flex-col gap-2">
                {applicableHabits.map((habit) => (
                  <SortableHabitRow
                    key={habit.id}
                    habit={habit}
                    checked={completedHabitSet.has(habit.id)}
                    isRestDay={stats.isRestDay}
                    isLocked={isHabitLocked}
                    lockReason={lockReason}
                    streak={computeHabitStreak(data, habit.id, selectedDate)}
                    cumulativeCount={computeHabitCumulativeCount(data, habit.id)}
                    onToggle={() => onToggleHabit(habit.id)}
                    onBlocked={onBlockedCheckIn}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {/* Middle: Date-bound Daily To-Do */}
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
            placeholder={
              isFutureDate
                ? '預排這天的單次待辦，按 Enter（快捷鍵 N）…'
                : '新增當日待辦，按 Enter（快捷鍵 N）…'
            }
            className="h-9 min-w-0 flex-1 rounded-xl border border-input bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors hover:border-primary/40 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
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
          <div className="rounded-xl border border-dashed border-border bg-muted/25 px-4 py-3.5 text-center">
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
                      : 'border-border bg-card hover:border-primary/40',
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
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary-soft text-primary hover:opacity-85"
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
                            ? 'text-primary line-through decoration-primary/45'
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

      {/* Lower: Daily One-Line / Quick Note (#7) */}
      <div className="space-y-2.5 border-t border-border pt-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <NotebookPen className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">每日隨手記</h3>
            {noteValue.trim().length > 0 && (
              <span className="tabular-nums text-[11px] font-medium text-muted-foreground">
                · {noteValue.trim().length} 字
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenRecapJournal}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <BookOpen className="h-3.5 w-3.5" />
            時間軸回顧
          </button>
        </div>

        <textarea
          ref={noteInputRef}
          id="daily-note-input"
          rows={3}
          value={noteValue}
          onChange={(e) => onChangeNote(e.target.value)}
          placeholder="記下今天的書摘、Vlog 點子、開發心得或發生的事（快捷鍵 J，即時儲存）…"
          className="w-full resize-y rounded-xl border border-input bg-muted/20 px-3.5 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/70 transition-colors hover:border-primary/40 focus:border-primary focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/25"
        />
      </div>
    </aside>
  )
}
