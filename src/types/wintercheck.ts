export interface WinterCheckSettings {
  startDate: string
  endDate: string
  theme: 'light'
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

export interface DayRecord {
  completedHabits: string[]
  todos: TodoItem[]
}

export interface WinterCheckData {
  settings: WinterCheckSettings
  habits: Habit[]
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

export interface DayStats {
  total: number
  completed: number
  percentage: number
  completedHabitsCount: number
  totalHabitsCount: number
  completedTodosCount: number
  totalTodosCount: number
  status: 'complete' | 'partial' | 'empty'
}

export const HABIT_TAGS = ['語言', '檢定', '學業', '閱讀', '健康', '生活', '其他'] as const
