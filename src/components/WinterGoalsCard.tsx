import * as React from 'react'
import {
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CustomCheckbox } from '@/components/ui/custom-checkbox'
import type { TodoItem } from '@/types/wintercheck'
import { cn } from '@/lib/utils'

interface WinterGoalsCardProps {
  goals: TodoItem[]
  inputRef: React.RefObject<HTMLInputElement | null>
  onAddGoal: (title: string) => void
  onToggleGoal: (id: string) => void
  onEditGoal: (id: string, title: string) => void
  onDeleteGoal: (id: string) => void
}

export const WinterGoalsCard: React.FC<WinterGoalsCardProps> = ({
  goals,
  inputRef,
  onAddGoal,
  onToggleGoal,
  onEditGoal,
  onDeleteGoal,
}) => {
  const [expanded, setExpanded] = React.useState(true)
  const [input, setInput] = React.useState('')
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [editingTitle, setEditingTitle] = React.useState('')

  const doneCount = React.useMemo(() => goals.filter((g) => g.done).length, [goals])
  const percentage = goals.length === 0 ? 0 : Math.round((doneCount / goals.length) * 100)

  const handleSubmit = () => {
    const trimmed = input.trim()
    if (!trimmed) return
    onAddGoal(trimmed)
    setInput('')
  }

  const commitEdit = () => {
    if (!editingId) return
    const trimmed = editingTitle.trim()
    if (trimmed) {
      onEditGoal(editingId, trimmed)
    }
    setEditingId(null)
    setEditingTitle('')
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
            整個寒假期間的目標清單，不綁定特定日期，隨時完成隨時打勾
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
              className="h-9 min-w-0 flex-1 rounded-xl border border-input bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors hover:border-[#bcc7b8] focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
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
            <div className="rounded-xl border border-dashed border-border bg-[#fafbf9] px-4 py-6 text-center">
              <p className="text-xs font-medium text-muted-foreground">
                尚無寒假目標，隨時新增整個寒假想完成的事
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {goals.map((item) => {
                const isEditing = editingId === item.id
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
                      ariaLabel={`寒假目標：${item.title}`}
                      onCheckedChange={() => onToggleGoal(item.id)}
                      size="md"
                    />

                    {isEditing ? (
                      <div className="flex min-w-0 flex-1 items-center gap-1.5">
                        <input
                          type="text"
                          value={editingTitle}
                          autoFocus
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                              e.preventDefault()
                              commitEdit()
                            } else if (e.key === 'Escape') {
                              setEditingId(null)
                              setEditingTitle('')
                            }
                          }}
                          className="h-8 min-w-0 flex-1 rounded-lg border border-primary bg-card px-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/25"
                        />
                        <button
                          type="button"
                          aria-label="儲存目標"
                          onClick={commitEdit}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary-soft text-primary hover:bg-[#dcece5]"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="取消編輯"
                          onClick={() => {
                            setEditingId(null)
                            setEditingTitle('')
                          }}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span
                          onClick={() => onToggleGoal(item.id)}
                          onDoubleClick={() => {
                            setEditingId(item.id)
                            setEditingTitle(item.title)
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
                            aria-label={`編輯目標：${item.title}`}
                            onClick={() => {
                              setEditingId(item.id)
                              setEditingTitle(item.title)
                            }}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`刪除目標：${item.title}`}
                            onClick={() => onDeleteGoal(item.id)}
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
  )
}
