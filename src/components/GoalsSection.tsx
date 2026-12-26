import * as React from 'react'
import { Minus, Pencil, Plus, Sparkles, Target, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CustomCheckbox } from '@/components/ui/custom-checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { GOAL_TAGS, type VacationGoal } from '@/types/wintercheck'
import { cn } from '@/lib/utils'

export interface GoalDraft {
  title: string
  tag: string
  note?: string
  target: number
  current: number
  unit: string
}

interface GoalsSectionProps {
  goals: VacationGoal[]
  quickInputRef: React.RefObject<HTMLInputElement | null>
  onAddGoal: (draft: GoalDraft) => void
  onUpdateGoal: (id: string, draft: GoalDraft) => void
  onToggleGoal: (id: string) => void
  onStepGoal: (id: string, delta: number) => void
  onDeleteGoal: (id: string) => void
}

export const GoalsSection: React.FC<GoalsSectionProps> = ({
  goals,
  quickInputRef,
  onAddGoal,
  onUpdateGoal,
  onToggleGoal,
  onStepGoal,
  onDeleteGoal,
}) => {
  const [quickTitle, setQuickTitle] = React.useState('')
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editingGoal, setEditingGoal] = React.useState<VacationGoal | null>(null)

  const completedCount = React.useMemo(() => goals.filter((g) => g.done).length, [goals])

  const handleQuickAdd = () => {
    const trimmed = quickTitle.trim()
    if (!trimmed) return
    onAddGoal({
      title: trimmed,
      tag: '專案',
      current: 0,
      target: 1,
      unit: '項',
    })
    setQuickTitle('')
  }

  const openCreateModal = () => {
    setEditingGoal(null)
    setDialogOpen(true)
  }

  const openEditModal = (goal: VacationGoal) => {
    setEditingGoal(goal)
    setDialogOpen(true)
  }

  return (
    <section
      aria-label="寒假大目標"
      className="surface-card flex flex-col gap-4 rounded-2xl p-5 sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Target className="h-4.5 w-4.5 text-primary" />
            <h2 className="text-base font-bold tracking-[-0.015em] text-foreground">寒假大目標</h2>
            <span className="tabular-nums rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
              {completedCount} / {goals.length}
            </span>
            {goals.length > 0 && completedCount === goals.length && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
                <Sparkles className="h-3 w-3" />
                全部達成
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            不綁定特定日期的寒假專案與里程碑，支援單次勾選或計數進度條
          </p>
        </div>

        <Button
          id="btn-open-goal-modal"
          variant="soft"
          size="sm"
          onClick={openCreateModal}
        >
          <Plus className="h-3.5 w-3.5" />
          進階新增
        </Button>
      </div>

      {/* Quick Add Input */}
      <div className="flex items-center gap-2">
        <input
          ref={quickInputRef}
          id="goal-quick-input"
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault()
              handleQuickAdd()
            }
          }}
          placeholder="輸入寒假大目標，按 Enter 快速新增（快捷鍵 G）…"
          className="h-9 min-w-0 flex-1 rounded-xl border border-input bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors hover:border-[#bcc7b8] focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
        />
        <Button
          id="btn-quick-add-goal"
          variant="default"
          size="sm"
          disabled={!quickTitle.trim()}
          onClick={handleQuickAdd}
          className="h-9 shrink-0 rounded-xl px-3.5"
        >
          <Plus className="h-4 w-4" />
          新增
        </Button>
      </div>

      {/* Goals List */}
      {goals.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-[#fafbf9] px-4 py-6 text-center">
          <p className="text-xs font-medium text-muted-foreground">
            還沒有寒假大目標，試著寫下這個寒假最想完成的專案或清單吧！
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {goals.map((goal) => {
            const isCounted = goal.target > 1
            const pct = isCounted
              ? Math.min(100, Math.round((goal.current / goal.target) * 100))
              : goal.done
                ? 100
                : 0

            return (
              <div
                key={goal.id}
                data-goal-id={goal.id}
                className={cn(
                  'group flex flex-col gap-2.5 rounded-xl border px-4 py-3 transition-[background-color,border-color] duration-150 ease-out',
                  goal.done
                    ? 'border-primary-border bg-primary-soft/75'
                    : 'border-border bg-card hover:border-[#cdd7ca]',
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="pt-0.5">
                      <CustomCheckbox
                        id={`goal-check-${goal.id}`}
                        checked={goal.done}
                        ariaLabel={`目標：${goal.title}`}
                        onCheckedChange={() => onToggleGoal(goal.id)}
                        size="lg"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          onClick={() => onToggleGoal(goal.id)}
                          className={cn(
                            'cursor-pointer text-[15px] font-semibold leading-snug transition-colors',
                            goal.done
                              ? 'text-[#2b5145] line-through decoration-primary/45'
                              : 'text-foreground',
                          )}
                        >
                          {goal.title}
                        </span>
                        <span className="shrink-0 rounded-md bg-muted/90 px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {goal.tag}
                        </span>
                      </div>
                      {goal.note && (
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {goal.note}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Stepper (if counted) + Edit/Delete */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    {isCounted && (
                      <div className="flex items-center gap-1 rounded-lg border border-border bg-[#f8faf7] p-0.5">
                        <button
                          type="button"
                          aria-label={`減少進度：${goal.title}`}
                          disabled={goal.current <= 0}
                          onClick={() => onStepGoal(goal.id, -1)}
                          className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-card hover:text-foreground disabled:opacity-35"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="tabular-nums min-w-[54px] px-1 text-center text-xs font-semibold text-foreground">
                          {goal.current}/{goal.target} {goal.unit}
                        </span>
                        <button
                          type="button"
                          aria-label={`增加進度：${goal.title}`}
                          disabled={goal.current >= goal.target}
                          onClick={() => onStepGoal(goal.id, 1)}
                          className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary-soft text-primary transition-colors hover:bg-[#dcece5] disabled:opacity-35"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                      <button
                        type="button"
                        aria-label={`編輯目標：${goal.title}`}
                        onClick={() => openEditModal(goal)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`刪除目標：${goal.title}`}
                        onClick={() => onDeleteGoal(goal.id)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Progress Bar for Counted Goals */}
                {isCounted && (
                  <div className="flex items-center gap-2.5 pl-9">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn(
                          'h-full rounded-full transition-[width,background-color] duration-300 ease-out',
                          goal.done ? 'bg-primary' : 'bg-primary/75',
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="tabular-nums text-[11px] font-semibold text-muted-foreground">
                      {pct}%
                    </span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <GoalFormBody
            key={editingGoal ? editingGoal.id : `new-${dialogOpen ? '1' : '0'}`}
            initial={editingGoal}
            onClose={() => setDialogOpen(false)}
            onSubmit={(draft) => {
              if (editingGoal) {
                onUpdateGoal(editingGoal.id, draft)
              } else {
                onAddGoal(draft)
              }
              setDialogOpen(false)
            }}
          />
        </DialogContent>
      </Dialog>
    </section>
  )
}

const GoalFormBody: React.FC<{
  initial: VacationGoal | null
  onClose: () => void
  onSubmit: (draft: GoalDraft) => void
}> = ({ initial, onClose, onSubmit }) => {
  const [title, setTitle] = React.useState(initial?.title ?? '')
  const [tag, setTag] = React.useState(initial?.tag ?? '專案')
  const [note, setNote] = React.useState(initial?.note ?? '')
  const [mode, setMode] = React.useState<'single' | 'counted'>(
    initial && initial.target > 1 ? 'counted' : 'single',
  )
  const [target, setTarget] = React.useState(initial && initial.target > 1 ? initial.target : 5)
  const [current, setCurrent] = React.useState(initial ? initial.current : 0)
  const [unit, setUnit] = React.useState(initial && initial.target > 1 ? initial.unit : '個')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) return
    const safeTarget = mode === 'counted' ? Math.max(2, Math.min(999, Math.round(target) || 2)) : 1
    const safeCurrent =
      mode === 'counted'
        ? Math.max(0, Math.min(safeTarget, Math.round(current) || 0))
        : initial?.done
          ? 1
          : 0

    onSubmit({
      title: trimmed,
      tag,
      note: note.trim() || undefined,
      target: safeTarget,
      current: safeCurrent,
      unit: mode === 'counted' ? unit.trim() || '項' : '項',
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{initial ? '編輯寒假大目標' : '新增寒假大目標'}</DialogTitle>
        <DialogDescription>
          設定整個寒假想完成的專案或計數進度（例如：完成網頁設計、寫完 10 回多益、看完 3 本書）。
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <label htmlFor="goal-modal-title" className="text-xs font-semibold text-foreground">
            目標名稱
          </label>
          <input
            id="goal-modal-title"
            type="text"
            value={title}
            autoFocus
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例如：完成我的網頁設計"
            className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">分類標籤</label>
            <Select value={tag} onValueChange={setTag}>
              <SelectTrigger id="goal-modal-tag" aria-label="目標分類">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GOAL_TAGS.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-foreground">追蹤方式</span>
            <div className="grid h-9 grid-cols-2 gap-1 rounded-lg bg-muted p-1">
              <button
                type="button"
                id="goal-mode-single"
                aria-pressed={mode === 'single'}
                onClick={() => setMode('single')}
                className={cn(
                  'rounded-md text-xs font-semibold transition-colors',
                  mode === 'single'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                單次勾選
              </button>
              <button
                type="button"
                id="goal-mode-counted"
                aria-pressed={mode === 'counted'}
                onClick={() => setMode('counted')}
                className={cn(
                  'rounded-md text-xs font-semibold transition-colors',
                  mode === 'counted'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                計數進度
              </button>
            </div>
          </div>
        </div>

        {mode === 'counted' && (
          <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-border bg-[#f8faf7] p-3">
            <div className="space-y-1">
              <label htmlFor="goal-modal-current" className="text-[11px] font-medium text-muted-foreground">
                目前進度
              </label>
              <input
                id="goal-modal-current"
                type="number"
                min={0}
                max={target}
                value={current}
                onChange={(e) => setCurrent(Number(e.target.value))}
                className="tabular-nums h-8 w-full rounded-lg border border-input bg-card px-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="goal-modal-target" className="text-[11px] font-medium text-muted-foreground">
                目標總數
              </label>
              <input
                id="goal-modal-target"
                type="number"
                min={2}
                max={999}
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
                className="tabular-nums h-8 w-full rounded-lg border border-input bg-card px-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="goal-modal-unit" className="text-[11px] font-medium text-muted-foreground">
                單位
              </label>
              <input
                id="goal-modal-unit"
                type="text"
                maxLength={6}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="頁／回／本"
                className="h-8 w-full rounded-lg border border-input bg-card px-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
              />
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="goal-modal-note" className="text-xs font-semibold text-foreground">
            備註／階段拆分（選填）
          </label>
          <textarea
            id="goal-modal-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="例如：首頁、作品集頁、RWD 調整、部署上線"
            className="w-full resize-none rounded-lg border border-input bg-card px-3 py-2 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
          />
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          取消
        </Button>
        <Button id="btn-save-goal-modal" type="submit" disabled={!title.trim()}>
          {initial ? '儲存修改' : '建立目標'}
        </Button>
      </DialogFooter>
    </form>
  )
}
