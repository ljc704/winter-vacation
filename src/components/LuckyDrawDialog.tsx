import * as React from 'react'
import { Plus, RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { createDefaultLuckyPool } from '@/lib/storage'

interface LuckyDrawDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  pool: string[]
  onUpdatePool: (nextPool: string[]) => void
}

export const LuckyDrawDialog: React.FC<LuckyDrawDialogProps> = ({
  open,
  onOpenChange,
  pool,
  onUpdatePool,
}) => {
  const [draft, setDraft] = React.useState('')

  const handleAdd = () => {
    const trimmed = draft.trim()
    if (!trimmed) return
    if (pool.includes(trimmed)) {
      setDraft('')
      return
    }
    onUpdatePool([...pool, trimmed])
    setDraft('')
  }

  const handleRemove = (target: string) => {
    onUpdatePool(pool.filter((item) => item !== target))
  }

  const handleReset = () => {
    onUpdatePool(createDefaultLuckyPool())
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>自訂每日隨機小任務籤筒</DialogTitle>
          <DialogDescription>
            管理你的寒假隨機任務清單（目前 {pool.length} 支籤），不知道要幹嘛時抽一張找靈感。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <input
              id="lucky-pool-input"
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  handleAdd()
                }
              }}
              placeholder="新增自訂隨機小任務（例如：去公園慢跑 20 分鐘）…"
              className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
            />
            <Button
              id="btn-add-lucky-item"
              size="sm"
              disabled={!draft.trim()}
              onClick={handleAdd}
              className="h-9 shrink-0"
            >
              <Plus className="h-4 w-4" />
              加入
            </Button>
          </div>

          <div className="max-h-[290px] space-y-1.5 overflow-y-auto pr-1">
            {pool.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-muted/25 px-4 py-6 text-center text-xs text-muted-foreground">
                籤筒目前是空的，請新增任務或恢復預設清單。
              </div>
            ) : (
              pool.map((item) => (
                <div
                  key={item}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs text-foreground"
                >
                  <span className="min-w-0 flex-1 leading-relaxed">{item}</span>
                  <button
                    type="button"
                    aria-label={`移除籤筒項目：${item}`}
                    onClick={() => handleRemove(item)}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <DialogFooter className="sm:justify-between">
          <Button variant="ghost" size="sm" onClick={handleReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            恢復預設籤筒
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            完成
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
