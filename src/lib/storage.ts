import {
  addDays,
  diffDays,
  getDefaultVacationRange,
  getTodayStr,
  isValidDateStr,
} from '@/lib/date'
import type {
  DayRecord,
  DayStats,
  Habit,
  SyncConfig,
  TodoItem,
  WinterCheckData,
} from '@/types/wintercheck'

export const DATA_STORAGE_KEY = 'wintercheck_data_v1'
export const SYNC_STORAGE_KEY = 'wintercheck_sync_v1'

export function createEmptyDayRecord(): DayRecord {
  return { completedHabits: [], todos: [] }
}

export function createDefaultData(): WinterCheckData {
  const { startDate, endDate } = getDefaultVacationRange()
  return {
    settings: {
      startDate,
      endDate,
      theme: 'light',
    },
    habits: [
      { id: 'h_1', title: '讀英文', tag: '語言', active: true },
      { id: 'h_2', title: '讀多益', tag: '檢定', active: true },
      { id: 'h_3', title: '背單字', tag: '語言', active: true },
      { id: 'h_4', title: '運動 30 分鐘', tag: '健康', active: true },
    ],
    records: {},
  }
}

export function createDefaultSyncConfig(): SyncConfig {
  return {
    gasUrl: '',
    autoSyncGas: false,
    githubToken: '',
    gistId: '',
    lastSyncedAt: null,
    lastSyncProvider: null,
  }
}

export function validateAndNormalizeData(raw: unknown): WinterCheckData | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>

  const defaults = createDefaultData()
  const rawSettings = obj.settings
  if (!rawSettings || typeof rawSettings !== 'object') return null
  const s = rawSettings as Record<string, unknown>
  const startDate =
    typeof s.startDate === 'string' && isValidDateStr(s.startDate)
      ? s.startDate
      : defaults.settings.startDate
  const endDate =
    typeof s.endDate === 'string' && isValidDateStr(s.endDate) && s.endDate >= startDate
      ? s.endDate
      : defaults.settings.endDate >= startDate
        ? defaults.settings.endDate
        : addDays(startDate, 40)

  if (!Array.isArray(obj.habits)) return null
  const habits: Habit[] = []
  for (const item of obj.habits) {
    if (!item || typeof item !== 'object') continue
    const h = item as Record<string, unknown>
    if (typeof h.id !== 'string' || typeof h.title !== 'string' || !h.title.trim()) continue
    habits.push({
      id: h.id,
      title: h.title.trim(),
      tag: typeof h.tag === 'string' && h.tag.trim() ? h.tag.trim() : '其他',
      active: typeof h.active === 'boolean' ? h.active : true,
    })
  }

  const records: Record<string, DayRecord> = {}
  if (obj.records && typeof obj.records === 'object' && !Array.isArray(obj.records)) {
    for (const [dateKey, value] of Object.entries(obj.records as Record<string, unknown>)) {
      if (!isValidDateStr(dateKey) || !value || typeof value !== 'object') continue
      const rec = value as Record<string, unknown>
      const completedHabits = Array.isArray(rec.completedHabits)
        ? Array.from(
            new Set(rec.completedHabits.filter((id): id is string => typeof id === 'string')),
          )
        : []
      const todos: TodoItem[] = []
      if (Array.isArray(rec.todos)) {
        for (const t of rec.todos) {
          if (!t || typeof t !== 'object') continue
          const todo = t as Record<string, unknown>
          if (typeof todo.id !== 'string' || typeof todo.title !== 'string' || !todo.title.trim()) {
            continue
          }
          todos.push({
            id: todo.id,
            title: todo.title.trim(),
            done: Boolean(todo.done),
          })
        }
      }
      if (completedHabits.length > 0 || todos.length > 0) {
        records[dateKey] = { completedHabits, todos }
      }
    }
  }

  return {
    settings: {
      startDate,
      endDate,
      theme: 'light',
    },
    habits,
    records,
  }
}

export function loadData(): WinterCheckData {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY)
    if (!raw) return createDefaultData()
    const parsed = JSON.parse(raw) as unknown
    return validateAndNormalizeData(parsed) ?? createDefaultData()
  } catch {
    return createDefaultData()
  }
}

export function saveData(data: WinterCheckData): void {
  try {
    localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Storage quota or privacy mode fallback handled gracefully in UI
  }
}

export function loadSyncConfig(): SyncConfig {
  try {
    const raw = localStorage.getItem(SYNC_STORAGE_KEY)
    if (!raw) return createDefaultSyncConfig()
    const parsed = JSON.parse(raw) as Partial<SyncConfig>
    return {
      gasUrl: typeof parsed.gasUrl === 'string' ? parsed.gasUrl : '',
      autoSyncGas: Boolean(parsed.autoSyncGas),
      githubToken: typeof parsed.githubToken === 'string' ? parsed.githubToken : '',
      gistId: typeof parsed.gistId === 'string' ? parsed.gistId : '',
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
      lastSyncProvider:
        parsed.lastSyncProvider === 'gas' || parsed.lastSyncProvider === 'gist'
          ? parsed.lastSyncProvider
          : null,
    }
  } catch {
    return createDefaultSyncConfig()
  }
}

export function saveSyncConfig(config: SyncConfig): void {
  try {
    localStorage.setItem(SYNC_STORAGE_KEY, JSON.stringify(config))
  } catch {
    // ignore storage failures
  }
}

export function getDayRecord(data: WinterCheckData, dateStr: string): DayRecord {
  return data.records[dateStr] ?? createEmptyDayRecord()
}

export function getApplicableHabitsForDay(data: WinterCheckData, dateStr: string): Habit[] {
  const completedSet = new Set(getDayRecord(data, dateStr).completedHabits)
  return data.habits.filter((h) => h.active || completedSet.has(h.id))
}

export function computeDayStats(data: WinterCheckData, dateStr: string): DayStats {
  const record = getDayRecord(data, dateStr)
  const completedSet = new Set(record.completedHabits)
  const applicableHabits = getApplicableHabitsForDay(data, dateStr)

  const totalHabitsCount = applicableHabits.length
  const completedHabitsCount = applicableHabits.filter((h) => completedSet.has(h.id)).length
  const totalTodosCount = record.todos.length
  const completedTodosCount = record.todos.filter((t) => t.done).length

  const total = totalHabitsCount + totalTodosCount
  const completed = completedHabitsCount + completedTodosCount
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100)

  let status: DayStats['status'] = 'empty'
  if (completed > 0 && completed === total) {
    status = 'complete'
  } else if (completed > 0) {
    status = 'partial'
  }

  return {
    total,
    completed,
    percentage,
    completedHabitsCount,
    totalHabitsCount,
    completedTodosCount,
    totalTodosCount,
    status,
  }
}

export interface HabitStreakInfo {
  current: number
  isCompletedOnSelected: boolean
  pendingTodayStreak: number
}

export function computeHabitStreak(
  data: WinterCheckData,
  habitId: string,
  referenceDate: string,
): HabitStreakInfo {
  const isCompletedOnSelected = Boolean(data.records[referenceDate]?.completedHabits.includes(habitId))

  if (isCompletedOnSelected) {
    let count = 0
    let cursor = referenceDate
    while (data.records[cursor]?.completedHabits.includes(habitId) && count < 365) {
      count += 1
      cursor = addDays(cursor, -1)
    }
    return {
      current: count,
      isCompletedOnSelected: true,
      pendingTodayStreak: count,
    }
  }

  let prevCount = 0
  let cursor = addDays(referenceDate, -1)
  while (data.records[cursor]?.completedHabits.includes(habitId) && prevCount < 365) {
    prevCount += 1
    cursor = addDays(cursor, -1)
  }
  return {
    current: 0,
    isCompletedOnSelected: false,
    pendingTodayStreak: prevCount,
  }
}

export interface VacationOverview {
  totalDays: number
  phase: 'upcoming' | 'active' | 'ended'
  dayNumber: number
  daysUntilStart: number
  overallPercentage: number
  completeDays: number
  partialDays: number
  totalTodosRecorded: number
  recordedDays: number
}

export function computeVacationOverview(data: WinterCheckData): VacationOverview {
  const { startDate, endDate } = data.settings
  const today = getTodayStr()
  const totalDays = Math.max(1, diffDays(startDate, endDate) + 1)

  let phase: VacationOverview['phase'] = 'active'
  let dayNumber = 1
  let daysUntilStart = 0

  if (today < startDate) {
    phase = 'upcoming'
    dayNumber = 0
    daysUntilStart = diffDays(today, startDate)
  } else if (today > endDate) {
    phase = 'ended'
    dayNumber = totalDays
  } else {
    phase = 'active'
    dayNumber = diffDays(startDate, today) + 1
  }

  let completeDays = 0
  let partialDays = 0
  let totalTodosRecorded = 0
  let recordedDays = 0
  let sumCompleted = 0
  let sumTotal = 0

  for (let i = 0; i < totalDays; i++) {
    const d = addDays(startDate, i)
    const stats = computeDayStats(data, d)
    if (stats.status === 'complete') completeDays += 1
    else if (stats.status === 'partial') partialDays += 1
    totalTodosRecorded += stats.totalTodosCount

    const hasActivity = stats.completed > 0 || stats.totalTodosCount > 0
    if (hasActivity) recordedDays += 1

    // Calculate overall completion rate across elapsed days + any days with user activity.
    if ((phase !== 'upcoming' && d <= today) || hasActivity) {
      sumCompleted += stats.completed
      sumTotal += stats.total
    }
  }

  const overallPercentage = sumTotal === 0 ? 0 : Math.round((sumCompleted / sumTotal) * 100)

  return {
    totalDays,
    phase,
    dayNumber,
    daysUntilStart,
    overallPercentage,
    completeDays,
    partialDays,
    totalTodosRecorded,
    recordedDays,
  }
}

export function exportDataAsJsonFile(data: WinterCheckData): void {
  const json = JSON.stringify(data, null, 2)
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `wintercheck-backup-${getTodayStr()}.json`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
