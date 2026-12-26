import * as React from 'react'
import { CalendarGrid } from '@/components/CalendarGrid'
import { DailyPanel } from '@/components/DailyPanel'
import { Header } from '@/components/Header'
import { ManageHabitsDialog } from '@/components/ManageHabitsDialog'
import { SettingsDialog, type SettingsTab } from '@/components/SettingsDialog'
import { ToastProvider } from '@/components/ui/toast'
import { useToast } from '@/components/ui/toast-context'
import { TooltipProvider } from '@/components/ui/tooltip'
import { addDays, getTodayStr, isDateInRange, parseLocalDate, shiftMonth } from '@/lib/date'
import {
  computeVacationOverview,
  createDefaultData,
  createEmptyDayRecord,
  loadData,
  loadSyncConfig,
  saveData,
  saveSyncConfig,
} from '@/lib/storage'
import { pullFromGas, pullFromGist, pushToGas, pushToGist } from '@/lib/sync'
import { createId } from '@/lib/utils'
import type { Habit, SyncConfig, SyncState, WinterCheckData } from '@/types/wintercheck'

function getInitialSelectedDate(data: WinterCheckData): string {
  const today = getTodayStr()
  if (isDateInRange(today, data.settings.startDate, data.settings.endDate)) {
    return today
  }
  return data.settings.startDate
}

function WinterCheckApp() {
  const { pushToast } = useToast()
  const [data, setData] = React.useState<WinterCheckData>(() => loadData())
  const [syncConfig, setSyncConfig] = React.useState<SyncConfig>(() => loadSyncConfig())
  const [syncState, setSyncState] = React.useState<SyncState>(() =>
    loadSyncConfig().lastSyncedAt ? 'synced' : 'local',
  )

  const [selectedDate, setSelectedDate] = React.useState<string>(() =>
    getInitialSelectedDate(data),
  )
  const [viewYear, setViewYear] = React.useState(() => parseLocalDate(selectedDate).getFullYear())
  const [viewMonth, setViewMonth] = React.useState(() => parseLocalDate(selectedDate).getMonth())

  const [habitsDialogOpen, setHabitsDialogOpen] = React.useState(false)
  const [settingsDialogOpen, setSettingsDialogOpen] = React.useState(false)
  const [settingsTab, setSettingsTab] = React.useState<SettingsTab>('range')

  const isFirstRenderRef = React.useRef(true)

  // Local-first immediate persistence
  React.useEffect(() => {
    saveData(data)
  }, [data])

  React.useEffect(() => {
    saveSyncConfig(syncConfig)
  }, [syncConfig])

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
        setSyncConfig((prev) => ({
          ...prev,
          lastSyncedAt: new Date().toISOString(),
          lastSyncProvider: 'gas',
        }))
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

  const handleToggleHabit = React.useCallback(
    (habitId: string) => {
      setData((prev) => {
        const current = prev.records[selectedDate] ?? createEmptyDayRecord()
        const exists = current.completedHabits.includes(habitId)
        const nextCompleted = exists
          ? current.completedHabits.filter((id) => id !== habitId)
          : [...current.completedHabits, habitId]
        const nextRecords = { ...prev.records }
        if (nextCompleted.length === 0 && current.todos.length === 0) {
          delete nextRecords[selectedDate]
        } else {
          nextRecords[selectedDate] = { ...current, completedHabits: nextCompleted }
        }
        return { ...prev, records: nextRecords }
      })
    },
    [selectedDate],
  )

  const handleAddTodo = React.useCallback(
    (title: string) => {
      setData((prev) => {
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
    [selectedDate],
  )

  const handleToggleTodo = React.useCallback(
    (todoId: string) => {
      setData((prev) => {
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
    [selectedDate],
  )

  const handleEditTodo = React.useCallback(
    (todoId: string, title: string) => {
      setData((prev) => {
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
      pushToast({ title: '待辦已更新', tone: 'success' })
    },
    [pushToast, selectedDate],
  )

  const handleDeleteTodo = React.useCallback(
    (todoId: string) => {
      const targetDate = selectedDate
      const currentRecord = data.records[targetDate]
      const removedIndex = currentRecord?.todos.findIndex((t) => t.id === todoId) ?? -1
      const removedTodo = removedIndex >= 0 ? currentRecord?.todos[removedIndex] : undefined
      if (!removedTodo) return

      setData((prev) => {
        const current = prev.records[targetDate]
        if (!current) return prev
        const nextTodos = current.todos.filter((t) => t.id !== todoId)
        const nextRecords = { ...prev.records }
        if (current.completedHabits.length === 0 && nextTodos.length === 0) {
          delete nextRecords[targetDate]
        } else {
          nextRecords[targetDate] = { ...current, todos: nextTodos }
        }
        return { ...prev, records: nextRecords }
      })

      pushToast({
        title: `已刪除「${removedTodo.title}」`,
        tone: 'info',
        actionLabel: '復原',
        onAction: () => {
          setData((prev) => {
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
    [data.records, pushToast, selectedDate],
  )

  const handleAddHabit = React.useCallback(
    (title: string, tag: string) => {
      setData((prev) => ({
        ...prev,
        habits: [...prev.habits, { id: createId('h'), title, tag, active: true }],
      }))
      pushToast({ title: `已新增固定打卡「${title}」`, tone: 'success' })
    },
    [pushToast],
  )

  const handleUpdateHabit = React.useCallback(
    (id: string, patch: Partial<Pick<Habit, 'title' | 'tag' | 'active'>>) => {
      setData((prev) => ({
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
    [pushToast],
  )

  const handleDeleteHabit = React.useCallback(
    (id: string) => {
      setData((prev) => {
        const nextRecords: WinterCheckData['records'] = {}
        for (const [dateKey, rec] of Object.entries(prev.records)) {
          const filteredHabits = rec.completedHabits.filter((hId) => hId !== id)
          if (filteredHabits.length > 0 || rec.todos.length > 0) {
            nextRecords[dateKey] = { ...rec, completedHabits: filteredHabits }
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
    [pushToast],
  )

  const handleUpdateRange = React.useCallback(
    (startDate: string, endDate: string) => {
      setData((prev) => ({
        ...prev,
        settings: { ...prev.settings, startDate, endDate },
      }))
      selectDate(startDate)
    },
    [selectDate],
  )

  const handleImportData = React.useCallback(
    (imported: WinterCheckData) => {
      setData(imported)
      selectDate(getInitialSelectedDate(imported))
      pushToast({ title: '備份已成功還原', tone: 'success' })
    },
    [pushToast, selectDate],
  )

  const handleResetData = React.useCallback(() => {
    const fresh = createDefaultData()
    setData(fresh)
    selectDate(getInitialSelectedDate(fresh))
    pushToast({ title: '已重置為預設資料', tone: 'info' })
  }, [pushToast, selectDate])

  const handlePushGas = React.useCallback(async () => {
    setSyncState('syncing')
    try {
      await pushToGas(syncConfig.gasUrl, data)
      setSyncConfig((prev) => ({
        ...prev,
        lastSyncedAt: new Date().toISOString(),
        lastSyncProvider: 'gas',
      }))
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
      selectDate(getInitialSelectedDate(remote))
      setSyncConfig((prev) => ({
        ...prev,
        lastSyncedAt: new Date().toISOString(),
        lastSyncProvider: 'gas',
      }))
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
      const { gistId } = await pushToGist(syncConfig.githubToken, syncConfig.gistId, data)
      setSyncConfig((prev) => ({
        ...prev,
        gistId,
        lastSyncedAt: new Date().toISOString(),
        lastSyncProvider: 'gist',
      }))
      setSyncState('synced')
      pushToast({
        title: '已備份至私人 GitHub Gist',
        description: `Gist ID：${gistId}`,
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
      selectDate(getInitialSelectedDate(remote))
      setSyncConfig((prev) => ({
        ...prev,
        lastSyncedAt: new Date().toISOString(),
        lastSyncProvider: 'gist',
      }))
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

  const openSettings = React.useCallback((tab: SettingsTab = 'range') => {
    setSettingsTab(tab)
    setSettingsDialogOpen(true)
  }, [])

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        settings={data.settings}
        overview={overview}
        syncState={syncState}
        syncConfig={syncConfig}
        onOpenHabits={() => setHabitsDialogOpen(true)}
        onOpenSettings={openSettings}
      />

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-5 py-6 lg:px-8 lg:py-8">
        {/* Desktop B+C Split View: ~58% Calendar Grid / ~42% Daily Panel */}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)]">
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
            onJumpToStart={() => selectDate(data.settings.startDate)}
          />

          <DailyPanel
            data={data}
            selectedDate={selectedDate}
            onShiftDay={handleShiftDay}
            onToggleHabit={handleToggleHabit}
            onAddTodo={handleAddTodo}
            onToggleTodo={handleToggleTodo}
            onEditTodo={handleEditTodo}
            onDeleteTodo={handleDeleteTodo}
            onOpenHabits={() => setHabitsDialogOpen(true)}
          />
        </div>
      </main>

      <footer className="mx-auto w-full max-w-[1400px] px-5 pb-6 pt-2 text-center text-xs text-muted-foreground/80 lg:px-8">
        WinterCheck · 資料預設即時儲存於瀏覽器 localStorage · 單次待辦不跨日順延
      </footer>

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
        onUpdateRange={handleUpdateRange}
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
