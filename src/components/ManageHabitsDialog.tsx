import * as React from 'react'
import { Check, Eye, EyeOff, Pencil, Plus, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
import { HABIT_TAGS, type Habit } from '@/types/wintercheck'
import { cn } from '@/lib/utils'

interface ManageHabitsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  habits: Habit[]
  onAddHabit: (title: string, tag: string) => void
  onUpdateHabit: (id: string, patch: Partial<Pick<Habit, 'title' | 'tag' | 'active'>>) => void
  onDeleteHabit: (id: string) => void
}

export const ManageHabitsDialog: React.FC<ManageHabitsDialogProps> = ({
  open,
  onOpenChange,
  habits,
  onAddHabit,
  onUpdateHabit,
  onDeleteHabit,
}) => {
  const [newTitle, setNewTitle] = React.useState('')
  const [newTag, setNewTag] = React.useState<string>('語言')
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [editTitle, setEditTitle] = React.useState('')
  const [editTag, setEditTag] = React.useState<string>('語言')
  const [pendingDelete, setPendingDelete] = React.useState<Habit | null>(null)

  const handleAdd = () => {
    const trimmed = newTitle.trim()
    if (!trimmed) return
    onAddHabit(trimmed, newTag)
    setNewTitle('')
  }

  const startEdit = (habit: Habit) => {
    setEditingId(habit.id)
    setEditTitle(habit.title)
    setEditTag(habit.tag)
  }

  const saveEdit = () => {
    if (!editingId) return
    const trimmed = editTitle.trim()
    if (!trimmed) return
    onUpdateHabit(editingId, { title: trimmed, tag: editTag })
    setEditingId(null)
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>管理固定打卡項目</DialogTitle>
            <DialogDescription>
              新增、編輯或停用每日重複的習慣。停用後不會出現在新的一天，但會完整保留過去的打卡紀錄。
            </DialogDescription>
          </DialogHeader>

          {/* Add New Habit Row */}
          <div className="flex flex-col gap-2 rounded-xl border border-border bg-[#f8faf7] p-3 sm:flex-row">
            <input
              id="new-habit-title"
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  handleAdd()
                }
              }}
              placeholder="新增習慣名稱（例：聽 Podcast 20 分鐘）"
              className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
            />
            <div className="flex items-center gap-2">
              <div className="w-[110px]">
                <Select value={newTag} onValueChange={setNewTag}>
                  <SelectTrigger id="new-habit-tag" aria-label="習慣標籤">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HABIT_TAGS.map((tag) => (
                      <SelectItem key={tag} value={tag}>
                        {tag}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button id="btn-create-habit" disabled={!newTitle.trim()} onClick={handleAdd}>
                <Plus className="h-4 w-4" />
                新增
              </Button>
            </div>
          </div>

          {/* Habits List */}
          <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
            {habits.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">目前沒有任何固定打卡項目</p>
            ) : (
              habits.map((habit) => {
                const isEditing = editingId === habit.id
                return (
                  <div
                    key={habit.id}
                    className={cn(
                      'flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 transition-colors',
                      habit.active ? 'border-border bg-card' : 'border-dashed border-border bg-[#f5f6f3] opacity-75',
                    )}
                  >
                    {isEditing ? (
                      <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center">
                        <input
                          type="text"
                          value={editTitle}
                          autoFocus
                          onChange={(e) => setEditTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                              e.preventDefault()
                              saveEdit()
                            } else if (e.key === 'Escape') {
                              setEditingId(null)
                            }
                          }}
                          className="h-8 min-w-0 flex-1 rounded-lg border border-primary bg-card px-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring/25"
                        />
                        <div className="flex items-center gap-1.5">
                          <div className="w-[100px]">
                            <Select value={editTag} onValueChange={setEditTag}>
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {HABIT_TAGS.map((tag) => (
                                  <SelectItem key={tag} value={tag}>
                                    {tag}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <Button size="iconSm" variant="soft" aria-label="確認修改" onClick={saveEdit}>
                            <Check className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="iconSm"
                            variant="ghost"
                            aria-label="取消修改"
                            onClick={() => setEditingId(null)}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className={cn(
                              'truncate text-sm font-medium',
                              habit.active ? 'text-foreground' : 'text-muted-foreground line-through',
                            )}
                          >
                            {habit.title}
                          </span>
                          <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                            {habit.tag}
                          </span>
                          {!habit.active && (
                            <span className="rounded-md bg-[#e7eae4] px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                              已停用
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onUpdateHabit(habit.id, { active: !habit.active })}
                            className="h-7 px-2 text-xs"
                          >
                            {habit.active ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" />
                                停用
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                啟用
                              </>
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="iconSm"
                            aria-label={`編輯：${habit.title}`}
                            onClick={() => startEdit(habit)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="iconSm"
                            aria-label={`刪除：${habit.title}`}
                            onClick={() => setPendingDelete(habit)}
                            className="hover:bg-danger-soft hover:text-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                )
              })
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              完成
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Custom Delete Confirmation Modal (No window.confirm) */}
      <Dialog open={pendingDelete !== null} onOpenChange={(v) => !v && setPendingDelete(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>確認刪除打卡項目？</DialogTitle>
            <DialogDescription>
              即將永久刪除「{pendingDelete?.title}」。若想保留過去的統計與打卡紀錄，建議改用「停用」功能。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              取消
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (pendingDelete) {
                  onDeleteHabit(pendingDelete.id)
                  setPendingDelete(null)
                }
              }}
            >
              確認刪除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
