export interface WinterCheckSettings {
  schemaVersion?: number
  startDate: string
  endDate: string
  theme: 'light'
  skipWeekends: boolean
  skipCny: boolean
  cnyStartDate: string
  cnyEndDate: string
  customRestDays: string[]
}

export interface Habit {
  id: string
  title: string
  tag: string
  active: boolean
}

export interface TodoItem {
  id: string
  title: string
  done: boolean
}

export interface VacationGoal {
  id: string
  title: string
  tag: string
  note?: string
  current: number
  target: number
  unit: string
  done: boolean
}

export interface DayRecord {
  completedHabits: string[]
  todos: TodoItem[]
  note?: string
}

export interface WinterCheckData {
  settings: WinterCheckSettings
  habits: Habit[]
  goals: VacationGoal[]
  records: Record<string, DayRecord>
}

export interface SyncConfig {
  gasUrl: string
  autoSyncGas: boolean
  githubToken: string
  gistId: string
  lastSyncedAt: string | null
  lastSyncProvider: 'gas' | 'gist' | null
}

export type SyncState = 'local' | 'syncing' | 'synced' | 'error'

export type RestReason = 'cny' | 'weekend' | 'custom' | null

export interface RestDayInfo {
  isRestDay: boolean
  reason: RestReason
  label: string | null
  lunarLabel: string | null
}

export interface DayStats {
  total: number
  completed: number
  percentage: number
  completedHabitsCount: number
  totalHabitsCount: number
  completedTodosCount: number
  totalTodosCount: number
  hasNote: boolean
  isRestDay: boolean
  restReason: RestReason
  restLabel: string | null
  lunarLabel: string | null
  bonusHabitsCount: number
  status: 'complete' | 'partial' | 'empty' | 'rest'
}

export const HABIT_TAGS = ['語言', '檢定', '學業', '閱讀', '健康', '生活', '其他'] as const
export const GOAL_TAGS = ['專案', '學業', '檢定', '語言', '閱讀', '作品集', '生活', '其他'] as const
