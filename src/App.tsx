import * as React from 'react'
import { arrayMove } from '@dnd-kit/sortable'
import { CalendarGrid } from '@/components/CalendarGrid'
import { DailyPanel } from '@/components/DailyPanel'
import { Header } from '@/components/Header'
import { ManageHabitsDialog } from '@/components/ManageHabitsDialog'
import { RecapDialog, type RecapTab } from '@/components/RecapDialog'
import {
  SettingsDialog,
  type ScheduleSettingsPatch,
  type SettingsTab,
} from '@/components/SettingsDialog'
import { WinterGoalsCard } from '@/components/WinterGoalsCard'
import { ToastProvider } from '@/components/ui/toast'
import { useToast } from '@/components/ui/toast-context'
import { TooltipProvider } from '@/components/ui/tooltip'
import { usePwa } from '@/hooks/usePwa'
import {
  addDays,
  formatShortDate,
  getTodayStr,
  parseLocalDate,
  shiftMonth,
} from '@/lib/date'
import {
  computeVacationOverview,
  createDefaultData,
  createEmptyDayRecord,
  exportDataAsJsonFile,
  isBackupOverdue,
  isRecordEmpty,
  loadData,
  loadSyncConfig,
  loadUnsyncedFlag,
  saveData,
  saveSyncConfig,
  saveUnsyncedFlag,
} from '@/lib/storage'
import { pullFromGas, pullFromGist, pushToGas, pushToGist } from '@/lib/sync'
import { createId } from '@/lib/utils'
import {
  THEME_OPTIONS,
  type Habit,
  type SyncConfig,
  type SyncState,
  type ThemeId,
  type WinterCheckData,
} from '@/types/wintercheck'

function WinterCheckApp() {
  const { pushToast } = useToast()
  const [data, setData] = React.useState<WinterCheckData>(() => loadData())
  const [syncConfig, setSyncConfig] = React.useState<SyncConfig>(() => loadSyncConfig())
  const [hasUnsyncedChanges, setHasUnsyncedChanges] = React.useState<boolean>(() =>
    loadUnsyncedFlag(),
  )
  const [syncState, setSyncState] = React.useState<SyncState>(() =>
    loadSyncConfig().lastSyncedAt ? 'synced' : 'local',
  )

  const [selectedDate, setSelectedDate] = React.useState<string>(() => getTodayStr())
  const [viewYear, setViewYear] = React.useState(() => parseLocalDate(selectedDate).getFullYear())
  const [viewMonth, setViewMonth] = React.useState(() => parseLocalDate(selectedDate).getMonth())

  const [habitsDialogOpen, setHabitsDialogOpen] = React.useState(false)
  const [settingsDialogOpen, setSettingsDialogOpen] = React.useState(false)
  const [settingsTab, setSettingsTab] = React.useState<SettingsTab>('range')
  const [recapDialogOpen, setRecapDialogOpen] = React.useState(false)
  const [recapTab, setRecapTab] = React.useState<RecapTab>('stats')

  const todoInputRef = React.useRef<HTMLInputElement>(null)
  const backlogInputRef = React.useRef<HTMLInputElement>(null)
  const noteInputRef = React.useRef<HTMLTextAreaElement>(null)
  const isFirstRenderRef = React.useRef(true)
  const overdueToastShownRef = React.useRef(false)

  const pwa = usePwa({
    onOfflineReady: () => {
      pushToast({
        title: '已啟用離線 PWA 模式',
        description: '無網路時也可開啟並記錄，所有資料即時儲存於本機。',
        tone: 'success',
      })
    },
    onNeedRefresh: (applyUpdate) => {
      pushToast({
        title: 'WinterCheck 有新版本可用',
        description: '點擊立即更新以套用最新功能。',
        tone: 'info',
        actionLabel: '立即更新',
        onAction: () => {
          void applyUpdate()
        },
        duration: 12000,
      })
    },
  })

  // Apply Morandi light theme CSS variables + PWA theme-color (#10)
  React.useEffect(() => {
    const theme = data.settings.theme
    document.documentElement.dataset.theme = theme
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    const themeDef = THEME_OPTIONS.find((t) => t.id === theme)
    if (meta && themeDef) {
      meta.content = themeDef.themeColor
    }
  }, [data.settings.theme])

  // Local-first immediate persistence
  React.useEffect(() => {
    saveData(data)
  }, [data])

  React.useEffect(() => {
    saveSyncConfig(syncConfig)
  }, [syncConfig])

  React.useEffect(() => {
    saveUnsyncedFlag(hasUnsyncedChanges)
  }, [hasUnsyncedChanges])

  // Helper to update data and mark local changes as unsynced (#11)
  const mutateData = React.useCallback(
    (updater: (prev: WinterCheckData) => WinterCheckData, markDirty = true) => {
      setData(updater)
      if (markDirty) {
        setHasUnsyncedChanges(true)
      }
    },
    [],
  )

  // Optional debounced auto-sync to Google Apps Script
  React.useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false
      return
    }
    if (!syncConfig.autoSyncGas || !syncConfig.gasUrl.trim()) return

    const timer = window.setTimeout(async () => {
      setSyncState('syncing')
      try {
        await pushToGas(syncConfig.gasUrl, data)
        const nowIso = new Date().toISOString()
        setSyncConfig((prev) => ({
          ...prev,
          lastSyncedAt: nowIso,
          lastSyncProvider: 'gas',
        }))
        setData((prev) => ({
          ...prev,
          settings: { ...prev.settings, lastBackupAt: nowIso },
        }))
        setHasUnsyncedChanges(false)
        setSyncState('synced')
      } catch {
        setSyncState('error')
      }
    }, 1500)

    return () => window.clearTimeout(timer)
  }, [data, syncConfig.autoSyncGas, syncConfig.gasUrl])

  const overview = React.useMemo(() => computeVacationOverview(data), [data])

  const selectDate = React.useCallback((dateStr: string) => {
    setSelectedDate(dateStr)
    const dt = parseLocalDate(dateStr)
    setViewYear(dt.getFullYear())
    setViewMonth(dt.getMonth())
  }, [])

  const handleShiftDay = React.useCallback(
    (delta: number) => {
      selectDate(addDays(selectedDate, delta))
    },
    [selectDate, selectedDate],
  )

  const handleShiftMonth = React.useCallback(
    (delta: number) => {
      const next = shiftMonth(viewYear, viewMonth, delta)
      setViewYear(next.year)
      setViewMonth(next.month)
    },
    [viewMonth, viewYear],
  )

  const openRecap = React.useCallback((tab: RecapTab = 'stats') => {
    setRecapTab(tab)
    setRecapDialogOpen(true)
  }, [])

  const openSettings = React.useCallback((tab: SettingsTab = 'range') => {
    setSettingsTab(tab)
    setSettingsDialogOpen(true)
  }, [])

  // Desktop keyboard shortcuts (ArrowLeft / ArrowRight / T / N / J / G / R)
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (habitsDialogOpen || settingsDialogOpen || recapDialogOpen) return

      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        handleShiftDay(-1)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        handleShiftDay(1)
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault()
        selectDate(getTodayStr())
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault()
        todoInputRef.current?.focus()
      } else if (e.key === 'j' || e.key === 'J') {
        e.preventDefault()
        noteInputRef.current?.focus()
      } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault()
        backlogInputRef.current?.focus()
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        openRecap('stats')
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [habitsDialogOpen, handleShiftDay, openRecap, recapDialogOpen, selectDate, settingsDialogOpen])

  const handleSelectTheme = React.useCallback(
    (theme: ThemeId) => {
      mutateData(
        (prev) => ({
          ...prev,
          settings: { ...prev.settings, theme },
        }),
        false,
      )
    },
    [mutateData],
  )

  const handleToggleCustomRestDay = React.useCallback(
    (dateStr: string) => {
      const exists = data.settings.customRestDays.includes(dateStr)
      mutateData((prev) => {
        const nextRest = exists
          ? prev.settings.customRestDays.filter((d) => d !== dateStr)
          : [...prev.settings.customRestDays, dateStr].sort()
        return {
          ...prev,
          settings: {
            ...prev.settings,
            customRestDays: nextRest,
          },
        }
      })

      if (exists) {
        pushToast({
          title: `已取消 ${formatShortDate(dateStr)} 臨時休假`,
          description: '此日已恢復為一般打卡日。',
          tone: 'info',
        })
      } else {
        pushToast({
          title: `已將 ${formatShortDate(dateStr)} 設為臨時休假`,
          description: '今天免打卡，不會扣總體完成率也不會中斷連續天數。',
          tone: 'success',
        })
      }
    },
    [data.settings.customRestDays, mutateData, pushToast],
  )

  const handleBlockedCheckIn = React.useCallback(
    (reason: 'future' | 'past') => {
      if (reason === 'future') {
        pushToast({
          title: '未來日期無法提前打卡',
          description: '你可以先預排當日單次待辦或隨手記。',
          tone: 'warning',
        })
      } else {
        pushToast({
          title: '過去日期已鎖定',
          description: '目前關閉了過去補打卡，可於「備份／設定」重新開啟。',
          tone: 'warning',
        })
      }
    },
    [pushToast],
  )

  const handleToggleHabit = React.useCallback(
    (habitId: string) => {
      mutateData((prev) => {
        const current = prev.records[selectedDate] ?? createEmptyDayRecord()
        const exists = current.completedHabits.includes(habitId)
        const nextCompleted = exists
          ? current.completedHabits.filter((id) => id !== habitId)
          : [...current.completedHabits, habitId]
        const nextRec = { ...current, completedHabits: nextCompleted }
        const nextRecords = { ...prev.records }
        if (isRecordEmpty(nextRec)) {
          delete nextRecords[selectedDate]
        } else {
          nextRecords[selectedDate] = nextRec
        }
        return { ...prev, records: nextRecords }
      })
    },
    [mutateData, selectedDate],
  )

  const handleReorderHabits = React.useCallback(
    (activeId: string, overId: string) => {
      mutateData((prev) => {
        const oldIndex = prev.habits.findIndex((h) => h.id === activeId)
        const newIndex = prev.habits.findIndex((h) => h.id === overId)
        if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return prev
        return {
          ...prev,
          habits: arrayMove(prev.habits, oldIndex, newIndex),
        }
      })
    },
    [mutateData],
  )

  const handleAddTodo = React.useCallback(
    (title: string) => {
      mutateData((prev) => {
        const current = prev.records[selectedDate] ?? createEmptyDayRecord()
        const nextTodo = { id: createId('t'), title, done: false }
        return {
          ...prev,
          records: {
            ...prev.records,
            [selectedDate]: {
              ...current,
              todos: [...current.todos, nextTodo],
            },
          },
        }
      })
    },
    [mutateData, selectedDate],
  )

  const handleToggleTodo = React.useCallback(
    (todoId: string) => {
      mutateData((prev) => {
        const current = prev.records[selectedDate]
        if (!current) return prev
        return {
          ...prev,
          records: {
            ...prev.records,
            [selectedDate]: {
              ...current,
              todos: current.todos.map((t) => (t.id === todoId ? { ...t, done: !t.done } : t)),
            },
          },
        }
      })
    },
    [mutateData, selectedDate],
  )

  const handleEditTodo = React.useCallback(
    (todoId: string, title: string) => {
      mutateData((prev) => {
        const current = prev.records[selectedDate]
        if (!current) return prev
        return {
          ...prev,
          records: {
            ...prev.records,
            [selectedDate]: {
              ...current,
              todos: current.todos.map((t) => (t.id === todoId ? { ...t, title } : t)),
            },
          },
        }
      })
      pushToast({ title: '當日待辦已更新', tone: 'success' })
    },
    [mutateData, pushToast, selectedDate],
  )

  const handleDeleteTodo = React.useCallback(
    (todoId: string) => {
      const targetDate = selectedDate
      const currentRecord = data.records[targetDate]
      const removedIndex = currentRecord?.todos.findIndex((t) => t.id === todoId) ?? -1
      const removedTodo = removedIndex >= 0 ? currentRecord?.todos[removedIndex] : undefined
      if (!removedTodo) return

      mutateData((prev) => {
        const current = prev.records[targetDate]
        if (!current) return prev
        const nextTodos = current.todos.filter((t) => t.id !== todoId)
        const nextRec = { ...current, todos: nextTodos }
        const nextRecords = { ...prev.records }
        if (isRecordEmpty(nextRec)) {
          delete nextRecords[targetDate]
        } else {
          nextRecords[targetDate] = nextRec
        }
        return { ...prev, records: nextRecords }
      })

      pushToast({
        title: `已刪除「${removedTodo.title}」`,
        tone: 'info',
        actionLabel: '復原',
        onAction: () => {
          mutateData((prev) => {
            const current = prev.records[targetDate] ?? createEmptyDayRecord()
            if (current.todos.some((t) => t.id === removedTodo.id)) return prev
            const nextTodos = [...current.todos]
            nextTodos.splice(Math.min(removedIndex, nextTodos.length), 0, removedTodo)
            return {
              ...prev,
              records: {
                ...prev.records,
                [targetDate]: { ...current, todos: nextTodos },
              },
            }
          })
        },
      })
    },
    [data.records, mutateData, pushToast, selectedDate],
  )

  const handleAddBacklogTodo = React.useCallback(
    (title: string) => {
      mutateData((prev) => ({
        ...prev,
        backlogTodos: [
          ...prev.backlogTodos,
          { id: createId('b'), title, done: false, note: '', url: '' },
        ],
      }))
      pushToast({ title: `已新增寒假目標「${title}」`, tone: 'success' })
    },
    [mutateData, pushToast],
  )

  const handleToggleBacklogTodo = React.useCallback(
    (id: string) => {
      mutateData((prev) => ({
        ...prev,
        backlogTodos: prev.backlogTodos.map((b) => (b.id === id ? { ...b, done: !b.done } : b)),
      }))
    },
    [mutateData],
  )

  const handleUpdateBacklogDetails = React.useCallback(
    (id: string, patch: { title: string; note: string; url: string }) => {
      mutateData((prev) => ({
        ...prev,
        backlogTodos: prev.backlogTodos.map((b) => (b.id === id ? { ...b, ...patch } : b)),
      }))
      pushToast({ title: '寒假目標已更新', tone: 'success' })
    },
    [mutateData, pushToast],
  )

  const handleReorderBacklog = React.useCallback(
    (activeId: string, overId: string) => {
      mutateData((prev) => {
        const oldIndex = prev.backlogTodos.findIndex((b) => b.id === activeId)
        const newIndex = prev.backlogTodos.findIndex((b) => b.id === overId)
        if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return prev
        return {
          ...prev,
          backlogTodos: arrayMove(prev.backlogTodos, oldIndex, newIndex),
        }
      })
    },
    [mutateData],
  )

  const handleDeleteBacklogTodo = React.useCallback(
    (id: string) => {
      const removedIndex = data.backlogTodos.findIndex((b) => b.id === id)
      const removed = removedIndex >= 0 ? data.backlogTodos[removedIndex] : undefined
      if (!removed) return

      mutateData((prev) => ({
        ...prev,
        backlogTodos: prev.backlogTodos.filter((b) => b.id !== id),
      }))

      pushToast({
        title: `已刪除「${removed.title}」`,
        tone: 'info',
        actionLabel: '復原',
        onAction: () => {
          mutateData((prev) => {
            if (prev.backlogTodos.some((b) => b.id === removed.id)) return prev
            const next = [...prev.backlogTodos]
            next.splice(Math.min(removedIndex, next.length), 0, removed)
            return { ...prev, backlogTodos: next }
          })
        },
      })
    },
    [data.backlogTodos, mutateData, pushToast],
  )

  const handleChangeNote = React.useCallback(
    (dailyNote: string) => {
      mutateData((prev) => {
        const current = prev.records[selectedDate] ?? createEmptyDayRecord()
        const nextRec = {
          completedHabits: current.completedHabits,
          todos: current.todos,
          ...(dailyNote.length > 0 ? { dailyNote } : {}),
        }
        const nextRecords = { ...prev.records }
        if (isRecordEmpty(nextRec)) {
          delete nextRecords[selectedDate]
        } else {
          nextRecords[selectedDate] = nextRec
        }
        return { ...prev, records: nextRecords }
      })
    },
    [mutateData, selectedDate],
  )

  const handleAddHabit = React.useCallback(
    (title: string) => {
      mutateData((prev) => ({
        ...prev,
        habits: [...prev.habits, { id: createId('h'), title, active: true }],
      }))
      pushToast({ title: `已新增固定打卡「${title}」`, tone: 'success' })
    },
    [mutateData, pushToast],
  )

  const handleUpdateHabit = React.useCallback(
    (id: string, patch: Partial<Pick<Habit, 'title' | 'active'>>) => {
      mutateData((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)),
      }))
      if (patch.active === false) {
        pushToast({
          title: '已停用打卡項目',
          description: '過去已完成的紀錄仍會保留。',
          tone: 'info',
        })
      } else if (patch.active === true) {
        pushToast({ title: '已重新啟用打卡項目', tone: 'success' })
      } else {
        pushToast({ title: '已更新打卡項目', tone: 'success' })
      }
    },
    [mutateData, pushToast],
  )

  const handleDeleteHabit = React.useCallback(
    (id: string) => {
      mutateData((prev) => {
        const nextRecords: WinterCheckData['records'] = {}
        for (const [dateKey, rec] of Object.entries(prev.records)) {
          const filteredHabits = rec.completedHabits.filter((hId) => hId !== id)
          const nextRec = { ...rec, completedHabits: filteredHabits }
          if (!isRecordEmpty(nextRec)) {
            nextRecords[dateKey] = nextRec
          }
        }
        return {
          ...prev,
          habits: prev.habits.filter((h) => h.id !== id),
          records: nextRecords,
        }
      })
      pushToast({ title: '已永久刪除打卡項目', tone: 'info' })
    },
    [mutateData, pushToast],
  )

  const handleUpdateSchedule = React.useCallback(
    (patch: ScheduleSettingsPatch) => {
      mutateData((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }))
    },
    [mutateData],
  )

  const handleExportJson = React.useCallback(() => {
    const nowIso = new Date().toISOString()
    const snapshot: WinterCheckData = {
      ...data,
      settings: { ...data.settings, lastBackupAt: nowIso },
    }
    exportDataAsJsonFile(snapshot)
    setData(snapshot)
    setHasUnsyncedChanges(false)
    pushToast({ title: '已下載 JSON 備份檔', tone: 'success' })
  }, [data, pushToast])

  const handleImportData = React.useCallback(
    (imported: WinterCheckData) => {
      setData(imported)
      setHasUnsyncedChanges(false)
      selectDate(getTodayStr())
      pushToast({ title: '備份已成功還原', tone: 'success' })
    },
    [pushToast, selectDate],
  )

  const handleResetData = React.useCallback(() => {
    const fresh = createDefaultData()
    setData(fresh)
    setHasUnsyncedChanges(false)
    selectDate(getTodayStr())
    pushToast({ title: '已重置為預設資料', tone: 'info' })
  }, [pushToast, selectDate])

  const handlePushGas = React.useCallback(async () => {
    setSyncState('syncing')
    try {
      const nowIso = new Date().toISOString()
      const snapshot: WinterCheckData = {
        ...data,
        settings: { ...data.settings, lastBackupAt: nowIso },
      }
      await pushToGas(syncConfig.gasUrl, snapshot)
      setData(snapshot)
      setSyncConfig((prev) => ({
        ...prev,
        lastSyncedAt: nowIso,
        lastSyncProvider: 'gas',
      }))
      setHasUnsyncedChanges(false)
      setSyncState('synced')
      pushToast({ title: '已同步上傳至 Google 試算表', tone: 'success' })
    } catch (err) {
      setSyncState('error')
      pushToast({
        title: 'GAS 上傳失敗',
        description: err instanceof Error ? err.message : '請確認網址與部署權限',
        tone: 'error',
      })
    }
  }, [data, pushToast, syncConfig.gasUrl])

  const handlePullGas = React.useCallback(async () => {
    setSyncState('syncing')
    try {
      const remote = await pullFromGas(syncConfig.gasUrl)
      setData(remote)
      selectDate(getTodayStr())
      setSyncConfig((prev) => ({
        ...prev,
        lastSyncedAt: new Date().toISOString(),
        lastSyncProvider: 'gas',
      }))
      setHasUnsyncedChanges(false)
      setSyncState('synced')
      pushToast({ title: '已從 Google 試算表拉取最新資料', tone: 'success' })
    } catch (err) {
      setSyncState('error')
      pushToast({
        title: 'GAS 拉取失敗',
        description: err instanceof Error ? err.message : '請確認網址與資料格式',
        tone: 'error',
      })
    }
  }, [pushToast, selectDate, syncConfig.gasUrl])

  const handlePushGist = React.useCallback(async () => {
    setSyncState('syncing')
    try {
      const nowIso = new Date().toISOString()
      const snapshot: WinterCheckData = {
        ...data,
        settings: { ...data.settings, lastBackupAt: nowIso },
      }
      const { gistId } = await pushToGist(syncConfig.githubToken, syncConfig.gistId, snapshot)
      setData(snapshot)
      setSyncConfig((prev) => ({
        ...prev,
        gistId,
        lastSyncedAt: nowIso,
        lastSyncProvider: 'gist',
      }))
      setHasUnsyncedChanges(false)
      setSyncState('synced')
      pushToast({
        title: 'GitHub 備份完成',
        description: `已同步至私人 Gist（${gistId.slice(0, 8)}…）`,
        tone: 'success',
      })
    } catch (err) {
      setSyncState('error')
      pushToast({
        title: 'Gist 備份失敗',
        description: err instanceof Error ? err.message : '請確認 Token 是否具備 gist 權限',
        tone: 'error',
      })
    }
  }, [data, pushToast, syncConfig.gistId, syncConfig.githubToken])

  const handlePullGist = React.useCallback(async () => {
    setSyncState('syncing')
    try {
      const remote = await pullFromGist(syncConfig.githubToken, syncConfig.gistId)
      setData(remote)
      selectDate(getTodayStr())
      setSyncConfig((prev) => ({
        ...prev,
        lastSyncedAt: new Date().toISOString(),
        lastSyncProvider: 'gist',
      }))
      setHasUnsyncedChanges(false)
      setSyncState('synced')
      pushToast({ title: '已從 GitHub Gist 還原備份', tone: 'success' })
    } catch (err) {
      setSyncState('error')
      pushToast({
        title: 'Gist 還原失敗',
        description: err instanceof Error ? err.message : '請確認 Gist ID 與 Token',
        tone: 'error',
      })
    }
  }, [pushToast, selectDate, syncConfig.gistId, syncConfig.githubToken])

  const handleQuickBackup = React.useCallback(() => {
    if (syncConfig.githubToken.trim()) {
      void handlePushGist()
    } else {
      handleExportJson()
    }
  }, [handleExportJson, handlePushGist, syncConfig.githubToken])

  // Gentle reminder if last backup was over 7 days ago (#11)
  React.useEffect(() => {
    if (overdueToastShownRef.current) return
    if (isBackupOverdue(data.settings.lastBackupAt, 7)) {
      overdueToastShownRef.current = true
      pushToast({
        title: '距離上次備份已超過 7 天',
        description: '建議立即備份一次，避免清除瀏覽器快取導致資料遺失。',
        tone: 'warning',
        actionLabel: '立即備份',
        onAction: handleQuickBackup,
        duration: 8000,
      })
    }
  }, [data.settings.lastBackupAt, handleQuickBackup, pushToast])

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        settings={data.settings}
        overview={overview}
        syncState={syncState}
        syncConfig={syncConfig}
        hasUnsyncedChanges={hasUnsyncedChanges}
        canInstallPwa={pwa.canInstall}
        isOnline={pwa.isOnline}
        onSelectTheme={handleSelectTheme}
        onQuickBackup={handleQuickBackup}
        onInstallPwa={() => {
          void pwa.installApp().then((result) => {
            if (result === 'accepted') {
              pushToast({ title: '已將 WinterCheck 安裝為 App', tone: 'success' })
            }
          })
        }}
        onOpenRecap={() => openRecap('stats')}
        onOpenHabits={() => setHabitsDialogOpen(true)}
        onOpenSettings={openSettings}
      />

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-5 py-6 lg:px-8 lg:py-8">
        {/* Desktop Split View: ~58% Calendar Grid + Winter Goals / ~42% Daily Panel */}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)]">
          <div className="flex flex-col gap-6">
            <CalendarGrid
              data={data}
              overview={overview}
              selectedDate={selectedDate}
              viewYear={viewYear}
              viewMonth={viewMonth}
              onSelectDate={selectDate}
              onShiftMonth={handleShiftMonth}
              onJumpToMonth={(y, m) => {
                setViewYear(y)
                setViewMonth(m)
              }}
              onJumpToToday={() => selectDate(getTodayStr())}
              onJumpToStart={() => selectDate(data.settings.startDate)}
            />

            <WinterGoalsCard
              goals={data.backlogTodos}
              inputRef={backlogInputRef}
              onAddGoal={handleAddBacklogTodo}
              onToggleGoal={handleToggleBacklogTodo}
              onUpdateGoal={handleUpdateBacklogDetails}
              onReorderGoals={handleReorderBacklog}
              onDeleteGoal={handleDeleteBacklogTodo}
            />
          </div>

          <DailyPanel
            data={data}
            selectedDate={selectedDate}
            todoInputRef={todoInputRef}
            noteInputRef={noteInputRef}
            onShiftDay={handleShiftDay}
            onToggleCustomRestDay={handleToggleCustomRestDay}
            onToggleHabit={handleToggleHabit}
            onBlockedCheckIn={handleBlockedCheckIn}
            onReorderHabits={handleReorderHabits}
            onAddTodo={handleAddTodo}
            onToggleTodo={handleToggleTodo}
            onEditTodo={handleEditTodo}
            onDeleteTodo={handleDeleteTodo}
            onChangeNote={handleChangeNote}
            onOpenHabits={() => setHabitsDialogOpen(true)}
            onOpenRecapJournal={() => openRecap('timeline')}
          />
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-2 px-5 pb-6 pt-2 text-xs text-muted-foreground/80 lg:px-8">
        <span>WinterCheck v2 · 本地優先儲存 · 拖曳排序 · 4 款淺色莫蘭迪主題</span>
        <div className="hidden flex-wrap items-center gap-3 md:flex">
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-foreground">
              ←
            </kbd>
            <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-foreground">
              →
            </kbd>
            換日
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-foreground">
              T
            </kbd>
            今天
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-foreground">
              N
            </kbd>
            當日待辦
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-foreground">
              G
            </kbd>
            寒假目標
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-foreground">
              J
            </kbd>
            隨手記
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-foreground">
              R
            </kbd>
            回顧
          </span>
        </div>
      </footer>

      <RecapDialog
        open={recapDialogOpen}
        onOpenChange={setRecapDialogOpen}
        initialTab={recapTab}
        data={data}
        overview={overview}
        onJumpToDate={selectDate}
      />

      <ManageHabitsDialog
        open={habitsDialogOpen}
        onOpenChange={setHabitsDialogOpen}
        habits={data.habits}
        onAddHabit={handleAddHabit}
        onUpdateHabit={handleUpdateHabit}
        onDeleteHabit={handleDeleteHabit}
      />

      <SettingsDialog
        open={settingsDialogOpen}
        onOpenChange={setSettingsDialogOpen}
        initialTab={settingsTab}
        data={data}
        syncConfig={syncConfig}
        isSyncing={syncState === 'syncing'}
        hasUnsyncedChanges={hasUnsyncedChanges}
        onSelectTheme={handleSelectTheme}
        onUpdateSchedule={handleUpdateSchedule}
        onRemoveCustomRestDay={handleToggleCustomRestDay}
        onExportJson={handleExportJson}
        onImportData={handleImportData}
        onResetData={handleResetData}
        onUpdateSyncConfig={(patch) => setSyncConfig((prev) => ({ ...prev, ...patch }))}
        onPushGas={handlePushGas}
        onPullGas={handlePullGas}
        onPushGist={handlePushGist}
        onPullGist={handlePullGist}
      />
    </div>
  )
}

export default function App() {
  return (
    <TooltipProvider delayDuration={250}>
      <ToastProvider>
        <WinterCheckApp />
      </ToastProvider>
    </TooltipProvider>
  )
}
