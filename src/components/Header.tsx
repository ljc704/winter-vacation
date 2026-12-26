import * as React from 'react'
import {
  BookOpen,
  Check,
  CloudUpload,
  Download,
  Loader2,
  Palette,
  Settings2,
  SlidersHorizontal,
  WifiOff,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { formatShortDate } from '@/lib/date'
import {
  formatRelativeBackupTime,
  isBackupOverdue,
  type VacationOverview,
} from '@/lib/storage'
import {
  THEME_OPTIONS,
  type SyncConfig,
  type SyncState,
  type ThemeId,
  type WinterCheckSettings,
} from '@/types/wintercheck'
import { cn } from '@/lib/utils'

interface HeaderProps {
  settings: WinterCheckSettings
  overview: VacationOverview
  syncState: SyncState
  syncConfig: SyncConfig
  hasUnsyncedChanges: boolean
  canInstallPwa: boolean
  isOnline: boolean
  onSelectTheme: (theme: ThemeId) => void
  onQuickBackup: () => void
  onInstallPwa: () => void
  onOpenRecap: () => void
  onOpenHabits: () => void
  onOpenSettings: (tab?: 'range' | 'backup' | 'sync') => void
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  overview,
  syncState,
  syncConfig,
  hasUnsyncedChanges,
  canInstallPwa,
  isOnline,
  onSelectTheme,
  onQuickBackup,
  onInstallPwa,
  onOpenRecap,
  onOpenHabits,
  onOpenSettings,
}) => {
  const [themeOpen, setThemeOpen] = React.useState(false)

  const currentTheme = React.useMemo(
    () => THEME_OPTIONS.find((t) => t.id === settings.theme) ?? THEME_OPTIONS[0],
    [settings.theme],
  )

  const countdownCopy = React.useMemo(() => {
    if (overview.phase === 'upcoming') {
      return `距離 ${formatShortDate(settings.startDate)} 還有 ${overview.daysUntilStart} 天 · 共 ${overview.totalDays} 天`
    }
    if (overview.phase === 'ended') {
      return `寒假已結束 · 共 ${overview.totalDays} 天`
    }
    return `寒假第 ${overview.dayNumber} 天 / 距離開學剩 ${overview.daysRemaining} 天`
  }, [overview, settings.startDate])

  const backupOverdue = isBackupOverdue(settings.lastBackupAt, 7)
  const backupTimeLabel = formatRelativeBackupTime(settings.lastBackupAt)
  const hasGistToken = syncConfig.githubToken.trim().length > 0

  return (
    <header
      style={{ backgroundColor: 'var(--header-bg)' }}
      className="sticky top-0 z-30 border-b border-border/80 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-5 py-3 lg:px-8">
        {/* Left: Brand & Vacation Countdown Progress Bar (#5) */}
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[0_6px_16px_-6px_rgba(30,30,30,0.28)]">
            <svg width="26" height="26" viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <rect x="13" y="17" width="38" height="34" rx="8" fill="#F8FAF8" />
              <path
                d="M13 25C13 20.5817 16.5817 17 21 17H43C47.4183 17 51 20.5817 51 25V27H13V25Z"
                fill="currentColor"
                fillOpacity="0.22"
              />
              <rect x="22" y="12" width="4.5" height="9" rx="2.25" fill="#F8FAF8" />
              <rect x="37.5" y="12" width="4.5" height="9" rx="2.25" fill="#F8FAF8" />
              <path
                d="M23.5 38.5L29.5 44.2L41.2 32.5"
                stroke="var(--primary)"
                strokeWidth="4.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M50 10.5V16.5M47 13.5H53M48 11.5L52 15.5M52 11.5L48 15.5"
                stroke="#F8FAF8"
                strokeOpacity="0.82"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline gap-2.5">
              <h1 className="text-[19px] font-bold tracking-[-0.02em] text-foreground">
                WinterCheck
              </h1>
              <span className="tabular-nums hidden text-xs font-medium text-muted-foreground sm:inline">
                {countdownCopy}
              </span>
            </div>
            {/* Slim Vacation Countdown Bar (#5) */}
            <div className="mt-1.5 flex items-center gap-2">
              <div
                aria-label="寒假進度條"
                className="h-1.5 w-36 overflow-hidden rounded-full bg-muted sm:w-48"
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
                  style={{ width: `${overview.vacationProgressPercent}%` }}
                />
              </div>
              <span className="tabular-nums text-[11px] font-semibold text-muted-foreground">
                {overview.vacationProgressPercent}%
              </span>
            </div>
          </div>
        </div>

        {/* Right: Backup Status (#11), Theme Switcher (#10), Recap, Habits, Settings */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Offline Indicator */}
          {!isOnline && (
            <span
              id="offline-status-badge"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-border bg-amber-soft px-3 text-xs font-medium text-[#9b6518]"
              title="目前處於離線狀態，所有資料仍會即時儲存於本機"
            >
              <WifiOff className="h-3.5 w-3.5" />
              <span className="hidden md:inline">離線模式</span>
            </span>
          )}

          {/* Install PWA Button */}
          {canInstallPwa && (
            <Button
              id="btn-install-pwa"
              variant="default"
              size="default"
              onClick={onInstallPwa}
              title="將 WinterCheck 安裝為獨立 App"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">安裝 App</span>
            </Button>
          )}

          {/* Quick Backup Button + Last Backup Time + Unsynced Red Dot (#11) */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                id="btn-quick-backup"
                type="button"
                disabled={syncState === 'syncing'}
                onClick={onQuickBackup}
                className={cn(
                  'relative inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors',
                  backupOverdue
                    ? 'border-amber-border bg-amber-soft text-[#9b6518]'
                    : 'border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                {syncState === 'syncing' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                ) : (
                  <CloudUpload className="h-3.5 w-3.5 text-primary" />
                )}
                <span id="last-backup-label" className="tabular-nums hidden md:inline">
                  {syncState === 'syncing' ? '備份中…' : backupTimeLabel}
                </span>
                {hasUnsyncedChanges && (
                  <span
                    id="unsynced-dot"
                    aria-label="有未備份變更"
                    className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-danger ring-2 ring-card"
                  />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent>
              {hasGistToken
                ? `點擊快速備份至 GitHub Gist（上次備份：${backupTimeLabel}）`
                : `點擊快速匯出 JSON 備份（上次備份：${backupTimeLabel}）`}
              {hasUnsyncedChanges ? ' · 有尚未備份的變更' : ''}
            </TooltipContent>
          </Tooltip>

          {/* Morandi Theme Quick Switcher (#10) */}
          <Popover open={themeOpen} onOpenChange={setThemeOpen}>
            <PopoverTrigger asChild>
              <button
                id="btn-theme-switcher"
                type="button"
                aria-label={`切換淺色主題（目前：${currentTheme.label}）`}
                title={`主題：${currentTheme.label}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-black/10"
                  style={{ backgroundColor: currentTheme.accent }}
                />
                <Palette className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-48 p-2">
              <p className="px-2 pb-1.5 text-[11px] font-semibold text-muted-foreground">
                淺色莫蘭迪主題
              </p>
              <div className="space-y-1">
                {THEME_OPTIONS.map((t) => {
                  const active = t.id === settings.theme
                  return (
                    <button
                      key={t.id}
                      id={`theme-option-${t.id}`}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        onSelectTheme(t.id)
                        setThemeOpen(false)
                      }}
                      className={cn(
                        'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors',
                        active
                          ? 'bg-primary-soft text-primary font-semibold'
                          : 'text-foreground hover:bg-muted',
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-black/10"
                          style={{ backgroundColor: t.surface }}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: t.accent }}
                          />
                        </span>
                        <span>{t.label}</span>
                      </span>
                      {active && <Check className="h-3.5 w-3.5 text-primary" />}
                    </button>
                  )
                })}
              </div>
            </PopoverContent>
          </Popover>

          {/* Winter Recap */}
          <Button
            id="btn-open-recap"
            variant="outline"
            size="default"
            onClick={onOpenRecap}
            title="寒假回顧與記事時間軸（快捷鍵 R）"
          >
            <BookOpen className="h-4 w-4 text-primary" />
            <span className="hidden lg:inline">寒假回顧</span>
          </Button>

          {/* Manage Habits */}
          <Button id="btn-manage-habits" variant="soft" size="default" onClick={onOpenHabits}>
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">管理打卡</span>
          </Button>

          {/* Backup & Settings */}
          <Button
            id="btn-open-settings"
            variant="outline"
            size="default"
            onClick={() => onOpenSettings('range')}
          >
            <Settings2 className="h-4 w-4" />
            <span className="hidden sm:inline">備份／設定</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
