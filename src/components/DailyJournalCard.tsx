import * as React from 'react'
import { BookOpen, NotebookPen } from 'lucide-react'
import { formatZhDate, getWeekdayZh } from '@/lib/date'

interface DailyJournalCardProps {
  selectedDate: string
  note: string
  noteInputRef: React.RefObject<HTMLTextAreaElement | null>
  onChangeNote: (note: string) => void
  onOpenRecapJournal: () => void
}

export const DailyJournalCard: React.FC<DailyJournalCardProps> = ({
  selectedDate,
  note,
  noteInputRef,
  onChangeNote,
  onOpenRecapJournal,
}) => {
  return (
    <section
      aria-label="今日記事"
      className="surface-card flex flex-col gap-3 rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <NotebookPen className="h-4 w-4 text-primary" />
          <h2 className="tabular-nums text-sm font-bold text-foreground">
            {formatZhDate(selectedDate)}（{getWeekdayZh(selectedDate)}）記事
          </h2>
          {note.trim().length > 0 && (
            <span className="tabular-nums text-xs font-medium text-muted-foreground">
              · {note.trim().length} 字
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
        rows={4}
        value={note}
        onChange={(e) => onChangeNote(e.target.value)}
        placeholder="記下今天發生的事、讀書心得或想留下的備忘（快捷鍵 J，輸入即時儲存）…"
        className="w-full resize-y rounded-xl border border-input bg-[#fbfcfa] px-3.5 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/70 transition-colors hover:border-[#bcc7b8] focus:border-primary focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/25"
      />
    </section>
  )
}
