import * as React from 'react'
import { CalendarGrid } from '@/components/CalendarGrid'
import { DailyPanel } from '@/components/DailyPanel'
import { GoalsSection, type GoalDraft } from '@/components/GoalsSection'
import { Header } from '@/components/Header'
import { ManageHabitsDialog } from '@/components/ManageHabitsDialog'
import { RecapDialog, type RecapTab } from '@/components/RecapDialog'
import {
  SettingsDialog,
  type ScheduleSettingsPatch,
  type SettingsTab,
} from '@/components/SettingsDialog'
import { ToastProvider } from '@/components/ui/toast'
import { useToast } from '@/components/ui/toast-context'
import { TooltipProvider } from '@/components/ui/tooltip'
import { usePwa } from '@/hooks/usePwa'
import {
  addDays,
  formatShortDate,
  getTodayStr,
  isDateInRange,
  parseLocalDate,
  shiftMonth,
} from '@/lib/date'
import {
  computeVacationOverview,
  createDefaultData,
  createEmptyDayRecord,
  isRecordEmpty,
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
  const [recapDialogOpen, setRecapDialogOpen] = React.useState(false)
  const [recapTab, setRecapTab] = React.useState<RecapTab>('stats')

  const todoInputRef = React.useRef<HTMLInputElement>(null)
  const noteInputRef = React.useRef<HTMLTextAreaElement>(null)
  const goalInputRef = React.useRef<HTMLInputElement>(null)
  const isFirstRenderRef = React.useRef(true)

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
        goalInputRef.current?.focus()
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        openRecap('stats')
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [habitsDialogOpen, handleShiftDay, openRecap, recapDialogOpen, selectDate, settingsDialogOpen])

  const handleToggleCustomRestDay = React.useCallback(
    (dateStr: string) => {
      const exists = data.settings.customRestDays.includes(dateStr)
      setData((prev) => {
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
    [data.settings.customRestDays, pushToast],
  )

  const handleToggleHabit = React.useCallback(
    (habitId: string) => {
      setData((prev) => {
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

  const handleChangeNote = React.useCallback(
    (note: string) => {
      setData((prev) => {
        const current = prev.records[selectedDate] ?? createEmptyDayRecord()
        const nextRec = {
          completedHabits: current.completedHabits,
          todos: current.todos,
          ...(note.length > 0 ? { note } : {}),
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
    [selectedDate],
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
    [pushToast],
  )

  const handleUpdateSchedule = React.useCallback(
    (patch: ScheduleSettingsPatch) => {
      setData((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }))
    },
    [],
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

  const handleAddGoal = React.useCallback(
    (draft: GoalDraft) => {
      const done = draft.target > 1 ? draft.current >= draft.target : false
      setData((prev) => ({
        ...prev,
        goals: [
          ...prev.goals,
          {
            id: createId('g'),
            title: draft.title,
            tag: draft.tag,
            ...(draft.note ? { note: draft.note } : {}),
            current: done ? draft.target : draft.current,
            target: draft.target,
            unit: draft.unit,
            done,
          },
        ],
      }))
      pushToast({ title: `已新增寒假大目標「${draft.title}」`, tone: 'success' })
    },
    [pushToast],
  )

  const handleUpdateGoal = React.useCallback(
    (id: string, draft: GoalDraft) => {
      setData((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => {
          if (g.id !== id) return g
          const done = draft.target > 1 ? draft.current >= draft.target : g.done
          return {
            ...g,
            title: draft.title,
            tag: draft.tag,
            note: draft.note,
            target: draft.target,
            current: done ? draft.target : Math.min(draft.current, draft.target),
            unit: draft.unit,
            done,
          }
        }),
      }))
      pushToast({ title: '已更新寒假大目標', tone: 'success' })
    },
    [pushToast],
  )

  const handleToggleGoal = React.useCallback(
    (id: string) => {
      const targetGoal = data.goals.find((g) => g.id === id)
      if (!targetGoal) return
      const nextDone = !targetGoal.done
      setData((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => {
          if (g.id !== id) return g
          return {
            ...g,
            done: nextDone,
            current: nextDone ? g.target : 0,
          }
        }),
      }))
      if (nextDone) {
        pushToast({ title: `達成寒假大目標「${targetGoal.title}」！`, tone: 'success' })
      }
    },
    [data.goals, pushToast],
  )

  const handleStepGoal = React.useCallback(
    (id: string, delta: number) => {
      const targetGoal = data.goals.find((g) => g.id === id)
      if (!targetGoal) return
      const nextCurrent = Math.max(0, Math.min(targetGoal.target, targetGoal.current + delta))
      const nextDone = nextCurrent >= targetGoal.target
      setData((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === id ? { ...g, current: nextCurrent, done: nextDone } : g,
        ),
      }))
      if (!targetGoal.done && nextDone) {
        pushToast({ title: `達成寒假大目標「${targetGoal.title}」！`, tone: 'success' })
      }
    },
    [data.goals, pushToast],
  )

  const handleDeleteGoal = React.useCallback(
    (id: string) => {
      const removedIndex = data.goals.findIndex((g) => g.id === id)
      const removed = removedIndex >= 0 ? data.goals[removedIndex] : undefined
      if (!removed) return

      setData((prev) => ({
        ...prev,
        goals: prev.goals.filter((g) => g.id !== id),
      }))

      pushToast({
        title: `已刪除目標「${removed.title}」`,
        tone: 'info',
        actionLabel: '復原',
        onAction: () => {
          setData((prev) => {
            if (prev.goals.some((g) => g.id === removed.id)) return prev
            const next = [...prev.goals]
            next.splice(Math.min(removedIndex, next.length), 0, removed)
            return { ...prev, goals: next }
          })
        },
      })
    },
    [data.goals, pushToast],
  )

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        settings={data.settings}
        overview={overview}
        syncState={syncState}
        syncConfig={syncConfig}
        canInstallPwa={pwa.canInstall}
        isOnline={pwa.isOnline}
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
        {/* Desktop B+C Split View: ~58% Calendar Grid + Vacation Goals / ~42% Daily Panel */}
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

            <GoalsSection
              goals={data.goals}
              quickInputRef={goalInputRef}
              onAddGoal={handleAddGoal}
              onUpdateGoal={handleUpdateGoal}
              onToggleGoal={handleToggleGoal}
              onStepGoal={handleStepGoal}
              onDeleteGoal={handleDeleteGoal}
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
        <span>WinterCheck · 本地優先儲存 · 六日與過年自動免打卡不斷連</span>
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
            待辦
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-foreground">
              J
            </kbd>
            記事
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-foreground">
              G
            </kbd>
            目標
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
        onUpdateSchedule={handleUpdateSchedule}
        onRemoveCustomRestDay={handleToggleCustomRestDay}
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
