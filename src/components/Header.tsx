import * as React from 'react'
import {
  BookOpen,
  Cloud,
  CloudAlert,
  CloudOff,
  Download,
  Loader2,
  Settings2,
  SlidersHorizontal,
  WifiOff,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { formatShortDate, formatTimeShort } from '@/lib/date'
import type { VacationOverview } from '@/lib/storage'
import type { SyncConfig, SyncState, WinterCheckSettings } from '@/types/wintercheck'
import { cn } from '@/lib/utils'

interface HeaderProps {
  settings: WinterCheckSettings
  overview: VacationOverview
  syncState: SyncState
  syncConfig: SyncConfig
  canInstallPwa: boolean
  isOnline: boolean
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
  canInstallPwa,
  isOnline,
  onInstallPwa,
  onOpenRecap,
  onOpenHabits,
  onOpenSettings,
}) => {
  const statusCopy = React.useMemo(() => {
    if (overview.phase === 'upcoming') {
      return `距離寒假 ${formatShortDate(settings.startDate)} 還有 ${overview.daysUntilStart} 天 · 應打卡 ${overview.checkInDays} 天`
    }
    if (overview.phase === 'ended') {
      return `寒假已結束 · 共 ${overview.totalDays} 天（應打卡 ${overview.checkInDays} 天）`
    }
    return `寒假第 ${overview.dayNumber} 天 · 共 ${overview.totalDays} 天（應打卡 ${overview.checkInDays} 天）`
  }, [overview, settings.startDate])

  const syncMeta = React.useMemo(() => {
    if (syncState === 'syncing') {
      return {
        label: '同步中…',
        icon: <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />,
        className: 'border-primary-border bg-primary-soft text-primary',
        tip: '正在與雲端同步資料',
      }
    }
    if (syncState === 'error') {
      return {
        label: '同步失敗',
        icon: <CloudAlert className="h-3.5 w-3.5 text-danger" />,
        className: 'border-[#edc6c2] bg-danger-soft text-danger',
        tip: '雲端同步遇到錯誤，點此檢查設定',
      }
    }
    if (syncState === 'synced' && syncConfig.lastSyncedAt) {
      const provider = syncConfig.lastSyncProvider === 'gist' ? 'Gist' : 'GAS'
      return {
        label: `已同步 ${formatTimeShort(syncConfig.lastSyncedAt)}`,
        icon: <Cloud className="h-3.5 w-3.5 text-primary" />,
        className: 'border-primary-border bg-primary-soft/80 text-primary',
        tip: `最近一次透過 ${provider} 同步於 ${formatTimeShort(syncConfig.lastSyncedAt)}`,
      }
    }
    return {
      label: '本地儲存',
      icon: <CloudOff className="h-3.5 w-3.5 text-muted-foreground" />,
      className: 'border-border bg-card text-muted-foreground hover:text-foreground',
      tip: '資料即時儲存於瀏覽器 localStorage，點此設定備份或雲端同步',
    }
  }, [syncConfig.lastSyncProvider, syncConfig.lastSyncedAt, syncState])

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-[#f7f8f5]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-5 py-3.5 lg:px-8">
        {/* Brand & Vacation Progress */}
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[0_6px_16px_-6px_rgba(47,111,94,0.5)]">
            <svg width="26" height="26" viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <rect x="13" y="17" width="38" height="34" rx="8" fill="#F8FAF8" />
              <path
                d="M13 25C13 20.5817 16.5817 17 21 17H43C47.4183 17 51 20.5817 51 25V27H13V25Z"
                fill="#DCECE5"
              />
              <rect x="22" y="12" width="4.5" height="9" rx="2.25" fill="#F8FAF8" />
              <rect x="37.5" y="12" width="4.5" height="9" rx="2.25" fill="#F8FAF8" />
              <path
                d="M23.5 38.5L29.5 44.2L41.2 32.5"
                stroke="#2F6F5E"
                strokeWidth="4.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M50 10.5V16.5M47 13.5H53M48 11.5L52 15.5M52 11.5L48 15.5"
                stroke="#CBE0D8"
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
              <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
                寒假每日打卡與待辦
              </span>
            </div>
            <p className="tabular-nums mt-0.5 text-xs font-medium text-muted-foreground">
              {statusCopy}
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Overall Completion Rate */}
          <div className="hidden items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-1.5 xl:flex">
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-muted-foreground">總體完成率</span>
              <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
                  style={{ width: `${overview.overallPercentage}%` }}
                />
              </div>
            </div>
            <span
              id="overall-completion-rate"
              className="tabular-nums text-base font-bold text-foreground"
            >
              {overview.overallPercentage}%
            </span>
          </div>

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

          {/* Install PWA Button (shown when browser exposes install prompt) */}
          {canInstallPwa && (
            <Button
              id="btn-install-pwa"
              variant="default"
              size="default"
              onClick={onInstallPwa}
              title="將 WinterCheck 安裝為獨立桌面／手機 App"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">安裝 App</span>
            </Button>
          )}

          {/* Sync Status Button */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                id="btn-sync-status"
                type="button"
                onClick={() => onOpenSettings('sync')}
                className={cn(
                  'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors',
                  syncMeta.className,
                )}
              >
                {syncMeta.icon}
                <span className="tabular-nums hidden md:inline">{syncMeta.label}</span>
              </button>
            </TooltipTrigger>
            <TooltipContent>{syncMeta.tip}</TooltipContent>
          </Tooltip>

          {/* Winter Recap */}
          <Button
            id="btn-open-recap"
            variant="outline"
            size="default"
            onClick={onOpenRecap}
            title="寒假回顧與記事時間軸（快捷鍵 R）"
          >
            <BookOpen className="h-4 w-4 text-primary" />
            <span className="hidden sm:inline">寒假回顧</span>
            <span className="sm:hidden">回顧</span>
          </Button>

          {/* Manage Habits */}
          <Button
            id="btn-manage-habits"
            variant="soft"
            size="default"
            onClick={onOpenHabits}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">管理固定打卡</span>
            <span className="sm:hidden">打卡</span>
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
            <span className="sm:hidden">設定</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
