import * as React from 'react'
import {
  Check,
  CloudDownload,
  CloudUpload,
  Code2,
  Copy,
  Download,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react'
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
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/components/ui/toast-context'
import { diffDays, formatShortDate } from '@/lib/date'
import {
  formatRelativeBackupTime,
  validateAndNormalizeData,
} from '@/lib/storage'
import { GAS_TEMPLATE_CODE } from '@/lib/sync'
import {
  THEME_OPTIONS,
  type SyncConfig,
  type ThemeId,
  type WinterCheckData,
  type WinterCheckSettings,
} from '@/types/wintercheck'
import { cn } from '@/lib/utils'

export type SettingsTab = 'range' | 'backup' | 'sync'

export type ScheduleSettingsPatch = Pick<
  WinterCheckSettings,
  | 'startDate'
  | 'endDate'
  | 'allowBackfill'
  | 'skipWeekends'
  | 'skipCny'
  | 'cnyStartDate'
  | 'cnyEndDate'
>

interface SettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialTab: SettingsTab
  data: WinterCheckData
  syncConfig: SyncConfig
  isSyncing: boolean
  hasUnsyncedChanges: boolean
  onSelectTheme: (theme: ThemeId) => void
  onUpdateSchedule: (patch: ScheduleSettingsPatch) => void
  onRemoveCustomRestDay: (dateStr: string) => void
  onExportJson: () => void
  onImportData: (imported: WinterCheckData) => void
  onResetData: () => void
  onUpdateSyncConfig: (patch: Partial<SyncConfig>) => void
  onPushGas: () => Promise<void>
  onPullGas: () => Promise<void>
  onPushGist: () => Promise<void>
  onPullGist: () => Promise<void>
}

export const SettingsDialog: React.FC<SettingsDialogProps> = (props) => {
  const [confirmResetOpen, setConfirmResetOpen] = React.useState(false)
  return (
    <>
      <Dialog open={props.open} onOpenChange={props.onOpenChange}>
        <DialogContent className="max-w-xl">
          <SettingsDialogBody
            key={`${props.initialTab}-${props.data.settings.startDate}-${props.data.settings.endDate}-${props.data.settings.cnyStartDate}-${props.data.settings.cnyEndDate}-${String(props.data.settings.allowBackfill)}`}
            {...props}
            onRequestReset={() => setConfirmResetOpen(true)}
          />
        </DialogContent>
      </Dialog>

      {/* Custom Reset Confirmation Modal */}
      <Dialog open={confirmResetOpen} onOpenChange={setConfirmResetOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>確認重置所有本機資料？</DialogTitle>
            <DialogDescription>
              此操作會清除瀏覽器中所有打卡、待辦與隨手記紀錄，建議先匯出 JSON 備份。確定要繼續嗎？
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmResetOpen(false)}>
              取消
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                props.onResetData()
                setConfirmResetOpen(false)
                props.onOpenChange(false)
              }}
            >
              確認重置
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

const SettingsDialogBody: React.FC<
  SettingsDialogProps & { onRequestReset: () => void }
> = ({
  onOpenChange,
  initialTab,
  data,
  syncConfig,
  isSyncing,
  hasUnsyncedChanges,
  onSelectTheme,
  onUpdateSchedule,
  onRemoveCustomRestDay,
  onExportJson,
  onImportData,
  onUpdateSyncConfig,
  onPushGas,
  onPullGas,
  onPushGist,
  onPullGist,
  onRequestReset,
}) => {
  const { pushToast } = useToast()
  const [tab, setTab] = React.useState<SettingsTab>(initialTab)
  const [startDraft, setStartDraft] = React.useState(data.settings.startDate)
  const [endDraft, setEndDraft] = React.useState(data.settings.endDate)
  const [allowBackfillDraft, setAllowBackfillDraft] = React.useState(data.settings.allowBackfill)
  const [skipWeekendsDraft, setSkipWeekendsDraft] = React.useState(data.settings.skipWeekends)
  const [skipCnyDraft, setSkipCnyDraft] = React.useState(data.settings.skipCny)
  const [cnyStartDraft, setCnyStartDraft] = React.useState(data.settings.cnyStartDate)
  const [cnyEndDraft, setCnyEndDraft] = React.useState(data.settings.cnyEndDate)
  const [pendingImport, setPendingImport] = React.useState<WinterCheckData | null>(null)
  const [showGasCode, setShowGasCode] = React.useState(false)
  const [copiedCode, setCopiedCode] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const durationDays = React.useMemo(() => {
    if (endDraft < startDraft) return 0
    return diffDays(startDraft, endDraft) + 1
  }, [endDraft, startDraft])

  const handleSaveSchedule = () => {
    if (endDraft < startDraft) {
      pushToast({ title: '結束日期不能早於起始日期', tone: 'warning' })
      return
    }
    if (skipCnyDraft && cnyEndDraft < cnyStartDraft) {
      pushToast({ title: '過年結束日期不能早於起始日期', tone: 'warning' })
      return
    }
    onUpdateSchedule({
      startDate: startDraft,
      endDate: endDraft,
      allowBackfill: allowBackfillDraft,
      skipWeekends: skipWeekendsDraft,
      skipCny: skipCnyDraft,
      cnyStartDate: cnyStartDraft,
      cnyEndDate: cnyEndDraft,
    })
    pushToast({
      title: '寒假與打卡規則已更新',
      description: `${formatShortDate(startDraft)} – ${formatShortDate(endDraft)}，共 ${durationDays} 天`,
      tone: 'success',
    })
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as unknown
      const normalized = validateAndNormalizeData(parsed)
      if (!normalized) {
        pushToast({
          title: '匯入失敗：格式不符合規範',
          description: '請確認檔案是從 WinterCheck 匯出的有效 JSON 備份。',
          tone: 'error',
        })
        return
      }
      setPendingImport(normalized)
    } catch {
      pushToast({
        title: '匯入失敗：無法解析 JSON',
        description: '請選擇有效的 .json 備份檔。',
        tone: 'error',
      })
    }
  }

  const handleCopyGasCode = async () => {
    try {
      await navigator.clipboard.writeText(GAS_TEMPLATE_CODE)
      setCopiedCode(true)
      pushToast({ title: '已複製 Apps Script 範本程式碼', tone: 'success' })
      window.setTimeout(() => setCopiedCode(false), 2000)
    } catch {
      pushToast({ title: '複製失敗，請手動選取程式碼', tone: 'warning' })
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>備份與設定</DialogTitle>
        <DialogDescription>
          調整寒假區間、日期權限與休假規則、淺色主題、JSON 備份或 GitHub 雲端備份。
        </DialogDescription>
      </DialogHeader>

      {/* Segmented Tab Bar */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
        {(
          [
            { id: 'range', label: '規則與外觀' },
            { id: 'backup', label: 'JSON 備份' },
            { id: 'sync', label: '雲端備份' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            id={`settings-tab-${item.id}`}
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

      {/* Tab 1: Range, Permissions (#12), Rest Rules, & Theme (#10) */}
      {tab === 'range' && (
        <div className="max-h-[480px] space-y-4 overflow-y-auto pr-1">
          {/* Vacation Dates */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="setting-start-date" className="text-xs font-semibold text-foreground">
                寒假起始日（預設 1/11）
              </label>
              <DatePicker
                id="setting-start-date"
                label="寒假起始日"
                value={startDraft}
                maxDate={endDraft}
                onChange={(next) => {
                  setStartDraft(next)
                  if (next > endDraft) setEndDraft(next)
                }}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="setting-end-date" className="text-xs font-semibold text-foreground">
                寒假結束日（預設 2/21）
              </label>
              <DatePicker
                id="setting-end-date"
                label="寒假結束日"
                value={endDraft}
                minDate={startDraft}
                onChange={setEndDraft}
              />
            </div>
          </div>

          {/* Permissions & Rest Day Switches (#12) */}
          <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-foreground">允許過去日期補打卡</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  關閉後僅能勾選今日打卡；未來日期一律鎖定禁止提前打卡
                </p>
              </div>
              <Switch
                id="setting-allow-backfill"
                checked={allowBackfillDraft}
                ariaLabel="允許過去日期補打卡"
                onCheckedChange={setAllowBackfillDraft}
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
              <div>
                <p className="text-xs font-semibold text-foreground">週末（週六、週日）免打卡</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  免打卡日不扣總體完成率，也不會中斷連續天數
                </p>
              </div>
              <Switch
                id="setting-skip-weekends"
                checked={skipWeekendsDraft}
                ariaLabel="週末免打卡"
                onCheckedChange={setSkipWeekendsDraft}
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
              <div>
                <p className="text-xs font-semibold text-foreground">過年春節連假免打卡</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  預設為 2027 官方連假 2/4（小年夜）– 2/10（初五）
                </p>
              </div>
              <Switch
                id="setting-skip-cny"
                checked={skipCnyDraft}
                ariaLabel="過年春節連假免打卡"
                onCheckedChange={setSkipCnyDraft}
              />
            </div>

            {skipCnyDraft && (
              <div className="grid gap-3 pt-1 sm:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor="setting-cny-start" className="text-[11px] font-medium text-muted-foreground">
                    過年起始日
                  </label>
                  <DatePicker
                    id="setting-cny-start"
                    label="過年起始日"
                    value={cnyStartDraft}
                    maxDate={cnyEndDraft}
                    onChange={(next) => {
                      setCnyStartDraft(next)
                      if (next > cnyEndDraft) setCnyEndDraft(next)
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="setting-cny-end" className="text-[11px] font-medium text-muted-foreground">
                    過年結束日
                  </label>
                  <DatePicker
                    id="setting-cny-end"
                    label="過年結束日"
                    value={cnyEndDraft}
                    minDate={cnyStartDraft}
                    onChange={setCnyEndDraft}
                  />
                </div>
              </div>
            )}

            {data.settings.customRestDays.length > 0 && (
              <div className="space-y-1.5 border-t border-border pt-2.5">
                <span className="text-[11px] font-medium text-muted-foreground">
                  已設定的臨時休假日（{data.settings.customRestDays.length} 天）
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {data.settings.customRestDays.map((d) => (
                    <span
                      key={d}
                      className="tabular-nums inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-foreground"
                    >
                      {formatShortDate(d)}
                      <button
                        type="button"
                        aria-label={`移除臨時休假 ${d}`}
                        onClick={() => onRemoveCustomRestDay(d)}
                        className="text-muted-foreground hover:text-danger"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 4 Morandi Light Themes (#10) */}
          <div className="space-y-2 rounded-xl border border-border bg-card p-4">
            <h4 className="text-xs font-bold text-foreground">淺色莫蘭迪主題</h4>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {THEME_OPTIONS.map((t) => {
                const active = t.id === data.settings.theme
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectTheme(t.id)}
                    className={cn(
                      'flex items-center justify-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors',
                      active
                        ? 'border-primary bg-primary-soft text-primary'
                        : 'border-border bg-card text-foreground hover:bg-muted',
                    )}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-black/10"
                      style={{ backgroundColor: t.accent }}
                    />
                    {t.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/30 px-4 py-3">
            <div className="text-xs text-muted-foreground">
              目前設定總天數：
              <strong className="tabular-nums ml-1 text-sm text-primary">
                {durationDays} 天
              </strong>
              <span className="ml-2">（約 {(durationDays / 7).toFixed(1)} 週）</span>
            </div>
            <Button id="btn-save-range" size="sm" onClick={handleSaveSchedule}>
              套用設定
            </Button>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#f0d8d5] bg-[#fdf6f5] px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-danger">重置本機資料</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                清空所有打卡、待辦與隨手記紀錄，恢復預設設定
              </p>
            </div>
            <Button variant="destructiveSoft" size="sm" onClick={onRequestReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              重置
            </Button>
          </div>
        </div>
      )}

      {/* Tab 2: JSON Export / Import */}
      {tab === 'backup' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-muted/30 p-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-foreground">匯出本地備份</h4>
              <span className="tabular-nums text-[11px] font-medium text-muted-foreground">
                上次備份：{formatRelativeBackupTime(data.settings.lastBackupAt)}
                {hasUnsyncedChanges ? ' · 有未備份變更' : ''}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              將目前的寒假區間、休假與權限設定、打卡順序、寒假目標（含備註連結）與每日隨手記匯出為 JSON 檔案（不含同步金鑰）。
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span className="tabular-nums text-xs text-muted-foreground">
                {data.habits.length} 個打卡習慣 · {data.backlogTodos.length} 項寒假目標 ·{' '}
                {Object.keys(data.records).length} 天有紀錄
              </span>
              <Button id="btn-export-json" variant="default" size="sm" onClick={onExportJson}>
                <Download className="h-4 w-4" />
                匯出 JSON
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <h4 className="text-sm font-semibold text-foreground">從 JSON 備份還原</h4>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              選擇之前匯出的 `.json` 檔案，系統會先驗證格式並顯示摘要，確認後才會覆寫目前資料。
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleFileChange}
            />
            <div className="mt-3">
              <Button
                id="btn-import-json-trigger"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
                選擇 JSON 檔案
              </Button>
            </div>

            {pendingImport && (
              <div className="mt-3 space-y-2.5 rounded-lg border border-primary-border bg-primary-soft/75 p-3">
                <p className="text-xs font-semibold text-primary">檔案驗證通過，確認覆寫？</p>
                <p className="tabular-nums text-xs text-foreground">
                  區間：{pendingImport.settings.startDate} – {pendingImport.settings.endDate} ·{' '}
                  {pendingImport.habits.length} 個習慣 ·{' '}
                  {Object.keys(pendingImport.records).length} 天有紀錄
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      onImportData(pendingImport)
                      setPendingImport(null)
                      onOpenChange(false)
                    }}
                  >
                    確認還原
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setPendingImport(null)}>
                    取消
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Cloud Sync (GitHub Gist Primary + Optional GAS) */}
      {tab === 'sync' && (
        <div className="max-h-[500px] space-y-4 overflow-y-auto pr-1">
          {/* GitHub Gist */}
          <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
            <div>
              <h4 className="text-sm font-semibold text-foreground">
                GitHub Gist 私人備份（推薦）
              </h4>
              <p className="mt-0.5 text-xs text-muted-foreground">
                填入具備 `gist` 權限的 Personal Access Token（僅存於本機 localStorage，不會寫入匯出檔），即可用頂部快速備份鈕一鍵同步。
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                id="input-gist-token"
                type="password"
                value={syncConfig.githubToken}
                onChange={(e) => onUpdateSyncConfig({ githubToken: e.target.value })}
                placeholder="Personal Access Token (gist)"
                className="h-9 w-full rounded-lg border border-input bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
              />
              <input
                id="input-gist-id"
                type="text"
                value={syncConfig.gistId}
                onChange={(e) => onUpdateSyncConfig({ gistId: e.target.value })}
                placeholder="Gist ID（留空將自動建立新 Gist）"
                className="h-9 w-full rounded-lg border border-input bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                disabled={isSyncing || !syncConfig.githubToken.trim()}
                onClick={() => void onPushGist()}
              >
                <CloudUpload className="h-3.5 w-3.5" />
                備份至 Gist
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isSyncing || !syncConfig.gistId.trim()}
                onClick={() => void onPullGist()}
              >
                <CloudDownload className="h-3.5 w-3.5" />
                從 Gist 還原
              </Button>
            </div>
          </div>

          {/* Google Sheets + GAS (Optional) */}
          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-foreground">
                  Google Sheets + Apps Script（選用）
                </h4>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  若想同步到 Google 試算表，可貼上部署好的 Web App 網址。
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGasCode((v) => !v)}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
              >
                <Code2 className="h-3.5 w-3.5" />
                {showGasCode ? '收合範本' : 'Code.gs 範本'}
              </button>
            </div>

            {showGasCode && (
              <div className="relative overflow-hidden rounded-lg border border-border bg-[#222423] p-3">
                <button
                  type="button"
                  onClick={handleCopyGasCode}
                  className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-white/12 px-2 py-1 text-[11px] font-medium text-white hover:bg-white/20"
                >
                  {copiedCode ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedCode ? '已複製' : '複製'}
                </button>
                <pre className="max-h-40 overflow-auto pr-14 text-[11px] leading-relaxed text-[#e4ece7]">
                  <code>{GAS_TEMPLATE_CODE}</code>
                </pre>
              </div>
            )}

            <input
              id="input-gas-url"
              type="url"
              value={syncConfig.gasUrl}
              onChange={(e) => onUpdateSyncConfig({ gasUrl: e.target.value })}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="h-9 w-full rounded-lg border border-input bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
            />

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">資料變更時自動同步至試算表</span>
              <Switch
                checked={syncConfig.autoSyncGas}
                ariaLabel="資料變更時自動同步至試算表"
                onCheckedChange={(checked) => onUpdateSyncConfig({ autoSyncGas: checked })}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="soft"
                disabled={isSyncing || !syncConfig.gasUrl.trim()}
                onClick={() => void onPushGas()}
              >
                <CloudUpload className="h-3.5 w-3.5" />
                上傳至試算表
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isSyncing || !syncConfig.gasUrl.trim()}
                onClick={() => void onPullGas()}
              >
                <CloudDownload className="h-3.5 w-3.5" />
                從試算表拉取
              </Button>
            </div>
          </div>
        </div>
      )}

      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          關閉
        </Button>
      </DialogFooter>
    </>
  )
}
