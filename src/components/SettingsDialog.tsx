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
import { CustomCheckbox } from '@/components/ui/custom-checkbox'
import { DatePicker } from '@/components/ui/date-picker'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useToast } from '@/components/ui/toast-context'
import { diffDays, formatShortDate } from '@/lib/date'
import { exportDataAsJsonFile, validateAndNormalizeData } from '@/lib/storage'
import { GAS_TEMPLATE_CODE } from '@/lib/sync'
import type { SyncConfig, WinterCheckData, WinterCheckSettings } from '@/types/wintercheck'
import { cn } from '@/lib/utils'

export type SettingsTab = 'range' | 'backup' | 'sync'

export type ScheduleSettingsPatch = Pick<
  WinterCheckSettings,
  'startDate' | 'endDate' | 'skipWeekends' | 'skipCny' | 'cnyStartDate' | 'cnyEndDate'
>

interface SettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialTab: SettingsTab
  data: WinterCheckData
  syncConfig: SyncConfig
  isSyncing: boolean
  onUpdateSchedule: (patch: ScheduleSettingsPatch) => void
  onRemoveCustomRestDay: (dateStr: string) => void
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
            key={`${props.initialTab}-${props.data.settings.startDate}-${props.data.settings.endDate}-${props.data.settings.cnyStartDate}-${props.data.settings.cnyEndDate}`}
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
              此操作會清除瀏覽器中所有打卡、待辦與記事紀錄，建議先匯出 JSON 備份。確定要繼續嗎？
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
  onUpdateSchedule,
  onRemoveCustomRestDay,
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
      skipWeekends: skipWeekendsDraft,
      skipCny: skipCnyDraft,
      cnyStartDate: cnyStartDraft,
      cnyEndDate: cnyEndDraft,
    })
    pushToast({
      title: '寒假與休假設定已更新',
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
          調整寒假起迄日期、週末與過年免打卡規則、匯出／匯入 JSON 備份，或選用雲端跨裝置同步。
        </DialogDescription>
      </DialogHeader>

      {/* Segmented Tab Bar */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
        {(
          [
            { id: 'range', label: '區間與休假' },
            { id: 'backup', label: 'JSON 備份' },
            { id: 'sync', label: '雲端同步' },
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

      {/* Tab 1: Range & Rest Day Settings */}
      {tab === 'range' && (
        <div className="max-h-[480px] space-y-4 overflow-y-auto pr-1">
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

          {/* Rest Day Rules */}
          <div className="space-y-3 rounded-xl border border-border bg-[#f8faf7] p-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-foreground">免打卡休息日規則</h4>
              <span className="text-[11px] text-muted-foreground">休假日不扣完成率、不斷連</span>
            </div>

            <div
              className="flex cursor-pointer items-center gap-2.5 select-none"
              onClick={() => setSkipWeekendsDraft((v) => !v)}
            >
              <CustomCheckbox
                id="setting-skip-weekends"
                size="md"
                checked={skipWeekendsDraft}
                ariaLabel="週末（週六、週日）免打卡"
                onCheckedChange={setSkipWeekendsDraft}
              />
              <span className="text-xs font-medium text-foreground">週末（週六、週日）免打卡</span>
            </div>

            <div
              className="flex cursor-pointer items-center gap-2.5 select-none"
              onClick={() => setSkipCnyDraft((v) => !v)}
            >
              <CustomCheckbox
                id="setting-skip-cny"
                size="md"
                checked={skipCnyDraft}
                ariaLabel="過年春節連假免打卡"
                onCheckedChange={setSkipCnyDraft}
              />
              <span className="text-xs font-medium text-foreground">
                過年春節連假免打卡（2027 官方連假 2/4 – 2/10）
              </span>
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

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-[#f7f9f6] px-4 py-3">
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
                清空所有打卡、待辦與記事紀錄，恢復預設設定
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
          <div className="rounded-xl border border-border bg-[#f8faf7] p-4">
            <h4 className="text-sm font-semibold text-foreground">匯出本地備份</h4>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              將目前的寒假區間、休假設定、固定打卡項目與所有每日紀錄／記事匯出為標準 JSON 檔案（不含同步金鑰）。
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span className="tabular-nums text-xs text-muted-foreground">
                {data.habits.length} 個打卡習慣 · {data.backlogTodos.length} 項寒假總待辦 ·{' '}
                {Object.keys(data.records).length} 天有紀錄
              </span>
              <Button
                id="btn-export-json"
                variant="default"
                size="sm"
                onClick={() => {
                  exportDataAsJsonFile(data)
                  pushToast({ title: '已下載 JSON 備份檔', tone: 'success' })
                }}
              >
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
                <p className="tabular-nums text-xs text-[#2b5145]">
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

      {/* Tab 3: Cloud Sync (GAS + GitHub Gist) */}
      {tab === 'sync' && (
        <div className="max-h-[520px] space-y-4 overflow-y-auto pr-1">
          {/* Google Sheets + GAS */}
          <div className="space-y-3 rounded-xl border border-border bg-[#f8faf7] p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-foreground">
                  Google Sheets + Apps Script（建議）
                </h4>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  免架設後端伺服器，直接透過 Web App API 同步至你的私人試算表。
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
              <div className="relative overflow-hidden rounded-lg border border-border bg-[#1d2723] p-3">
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

            <div
              className="flex cursor-pointer items-center gap-2.5 select-none"
              onClick={() => onUpdateSyncConfig({ autoSyncGas: !syncConfig.autoSyncGas })}
            >
              <CustomCheckbox
                size="md"
                checked={syncConfig.autoSyncGas}
                ariaLabel="變更時自動背景同步至 GAS"
                onCheckedChange={(checked) => onUpdateSyncConfig({ autoSyncGas: checked })}
              />
              <span className="text-xs text-muted-foreground">資料變更時自動同步至試算表</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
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

          {/* GitHub Gist */}
          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            <div>
              <h4 className="text-sm font-semibold text-foreground">GitHub Gist 私人備份</h4>
              <p className="mt-0.5 text-xs text-muted-foreground">
                金鑰僅儲存於此瀏覽器 localStorage，不會寫入匯出的 JSON 備份檔。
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
                placeholder="Gist ID（留空將建立新 Gist）"
                className="h-9 w-full rounded-lg border border-input bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="soft"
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
