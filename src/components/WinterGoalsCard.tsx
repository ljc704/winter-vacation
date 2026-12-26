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
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  GripVertical,
  Link2,
  Pencil,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react'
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
import { isSafeExternalUrl } from '@/lib/storage'
import type { BacklogTodo } from '@/types/wintercheck'
import { cn } from '@/lib/utils'

interface WinterGoalsCardProps {
  goals: BacklogTodo[]
  inputRef: React.RefObject<HTMLInputElement | null>
  onAddGoal: (title: string) => void
  onToggleGoal: (id: string) => void
  onUpdateGoal: (id: string, patch: { title: string; note: string; url: string }) => void
  onReorderGoals: (activeId: string, overId: string) => void
  onDeleteGoal: (id: string) => void
}

interface SortableGoalItemProps {
  item: BacklogTodo
  onToggle: () => void
  onOpenDetail: () => void
  onDelete: () => void
}

const SortableGoalItem: React.FC<SortableGoalItemProps> = ({
  item,
  onToggle,
  onOpenDetail,
  onDelete,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  })

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const hasNote = item.note.trim().length > 0
  const hasValidUrl = isSafeExternalUrl(item.url)

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-backlog-id={item.id}
      className={cn(
        'group flex items-center gap-2 rounded-xl border px-3 py-2.5 transition-[background-color,border-color,box-shadow] duration-150',
        isDragging && 'z-20 shadow-lg ring-2 ring-primary/30 opacity-95',
        item.done
          ? 'border-primary-border/80 bg-primary-soft/55'
          : 'border-border bg-card hover:border-primary/40',
      )}
    >
      {/* Drag Handle (#4) */}
      <button
        type="button"
        aria-label={`拖曳排序：${item.title}`}
        className="inline-flex h-6 w-4 shrink-0 cursor-grab items-center justify-center rounded text-muted-foreground/50 transition-colors hover:bg-muted hover:text-muted-foreground active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      <CustomCheckbox
        id={`backlog-check-${item.id}`}
        checked={item.done}
        ariaLabel={`寒假目標：${item.title}`}
        onCheckedChange={onToggle}
        size="md"
      />

      <button
        type="button"
        onClick={onOpenDetail}
        className="min-w-0 flex-1 text-left"
        title={hasNote ? `備註：${item.note}` : '點擊編輯備註與外部連結'}
      >
        <span
          className={cn(
            'block truncate text-sm leading-snug transition-colors',
            item.done ? 'text-primary line-through decoration-primary/45' : 'text-foreground',
          )}
        >
          {item.title}
        </span>
      </button>

      {/* Lightweight Note / Link Indicators (#8) */}
      <div className="flex shrink-0 items-center gap-1">
        {hasNote && (
          <button
            type="button"
            aria-label={`檢視備註：${item.title}`}
            title={item.note}
            onClick={onOpenDetail}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary-soft text-primary transition-opacity hover:opacity-80"
          >
            <FileText className="h-3 w-3" />
          </button>
        )}
        {hasValidUrl && (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`開啟連結：${item.title}`}
            title={item.url}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary-soft text-primary transition-opacity hover:opacity-80"
          >
            <ExternalLink className="h-3 w-3" />
          </a>
        )}

        <div className="flex items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <button
            type="button"
            aria-label={`編輯目標與備註：${item.title}`}
            onClick={onOpenDetail}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            type="button"
            aria-label={`刪除目標：${item.title}`}
            onClick={onDelete}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-danger-soft hover:text-danger"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  )
}

export const WinterGoalsCard: React.FC<WinterGoalsCardProps> = ({
  goals,
  inputRef,
  onAddGoal,
  onToggleGoal,
  onUpdateGoal,
  onReorderGoals,
  onDeleteGoal,
}) => {
  const [expanded, setExpanded] = React.useState(true)
  const [input, setInput] = React.useState('')
  const [detailGoal, setDetailGoal] = React.useState<BacklogTodo | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const doneCount = React.useMemo(() => goals.filter((g) => g.done).length, [goals])
  const percentage = goals.length === 0 ? 0 : Math.round((doneCount / goals.length) * 100)

  const handleSubmit = () => {
    const trimmed = input.trim()
    if (!trimmed) return
    onAddGoal(trimmed)
    setInput('')
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (over && active.id !== over.id) {
      onReorderGoals(String(active.id), String(over.id))
    }
  }

  return (
    <section
      aria-label="寒假目標"
      className="surface-card flex flex-col gap-4 rounded-2xl p-5 sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Target className="h-4.5 w-4.5 shrink-0 text-primary" />
            <h2 className="text-base font-bold tracking-[-0.015em] text-foreground">寒假目標</h2>
            <span className="tabular-nums rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
              {doneCount} / {goals.length}
            </span>
            {goals.length > 0 && doneCount === goals.length && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
                <Sparkles className="h-3 w-3" />
                全部達成
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            拖曳把手可調整順序；點擊目標可填寫備註（書名、地點）與外部連結
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 sm:flex">
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
                style={{ width: `${percentage}%` }}
              />
            </div>
            <span className="tabular-nums text-xs font-semibold text-primary">{percentage}%</span>
          </div>
          <button
            id="btn-toggle-goals"
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <span>{expanded ? '收合' : '展開'}</span>
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-3">
          {/* Quick-Add Input */}
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              id="backlog-quick-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  handleSubmit()
                }
              }}
              placeholder="新增寒假目標，按 Enter（快捷鍵 G）…"
              className="h-9 min-w-0 flex-1 rounded-xl border border-input bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors hover:border-primary/40 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
            />
            <Button
              id="btn-add-backlog"
              variant="soft"
              size="sm"
              disabled={!input.trim()}
              onClick={handleSubmit}
              className="h-9 shrink-0 rounded-xl px-3.5"
            >
              <Plus className="h-4 w-4" />
              新增
            </Button>
          </div>

          {goals.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-muted/25 px-4 py-6 text-center">
              <p className="text-xs font-medium text-muted-foreground">
                尚無寒假目標，隨時新增整個寒假想完成的事
              </p>
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext items={goals.map((g) => g.id)} strategy={rectSortingStrategy}>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {goals.map((item) => (
                    <SortableGoalItem
                      key={item.id}
                      item={item}
                      onToggle={() => onToggleGoal(item.id)}
                      onOpenDetail={() => setDetailGoal(item)}
                      onDelete={() => onDeleteGoal(item.id)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>
      )}

      {/* Goal Note & External URL Modal (#8) */}
      <Dialog open={detailGoal !== null} onOpenChange={(open) => !open && setDetailGoal(null)}>
        <DialogContent className="max-w-md">
          {detailGoal && (
            <GoalDetailForm
              key={detailGoal.id}
              goal={detailGoal}
              onClose={() => setDetailGoal(null)}
              onSave={(patch) => {
                onUpdateGoal(detailGoal.id, patch)
                setDetailGoal(null)
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}

const GoalDetailForm: React.FC<{
  goal: BacklogTodo
  onClose: () => void
  onSave: (patch: { title: string; note: string; url: string }) => void
}> = ({ goal, onClose, onSave }) => {
  const [title, setTitle] = React.useState(goal.title)
  const [note, setNote] = React.useState(goal.note)
  const [url, setUrl] = React.useState(goal.url)

  const urlValid = isSafeExternalUrl(url)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) return
    onSave({
      title: trimmed,
      note: note.trim(),
      url: url.trim(),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>編輯寒假目標與備註</DialogTitle>
        <DialogDescription>
          記錄書名、出遊地點或附上 GitHub Repo／參考網頁連結。
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <label htmlFor="goal-detail-title" className="text-xs font-semibold text-foreground">
            目標名稱
          </label>
          <input
            id="goal-detail-title"
            type="text"
            value={title}
            autoFocus
            onChange={(e) => setTitle(e.target.value)}
            className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="goal-detail-note" className="text-xs font-semibold text-foreground">
            詳細備註（選填）
          </label>
          <textarea
            id="goal-detail-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="例如：預計書名《原子習慣》、想去的景點或里程碑筆記…"
            className="w-full resize-y rounded-lg border border-input bg-card px-3 py-2 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="goal-detail-url"
              className="inline-flex items-center gap-1 text-xs font-semibold text-foreground"
            >
              <Link2 className="h-3.5 w-3.5 text-primary" />
              外部連結（選填）
            </label>
            {urlValid && (
              <a
                href={url.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
              >
                測試開啟
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <input
            id="goal-detail-url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://github.com/..."
            className="h-9 w-full rounded-lg border border-input bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
          />
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          取消
        </Button>
        <Button id="btn-save-goal-detail" type="submit" disabled={!title.trim()}>
          儲存
        </Button>
      </DialogFooter>
    </form>
  )
}
