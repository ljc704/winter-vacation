export type ThemeId = 'oatmeal' | 'mist' | 'sage' | 'rose'

export interface ThemeOption {
  id: ThemeId
  label: string
  englishLabel: string
  accent: string
  surface: string
  themeColor: string
}

export const THEME_OPTIONS: readonly ThemeOption[] = [
  {
    id: 'oatmeal',
    label: '燕麥灰',
    englishLabel: 'Oatmeal',
    accent: '#8B6F56',
    surface: '#F7F5F0',
    themeColor: '#f7f5f0',
  },
  {
    id: 'mist',
    label: '霧藍',
    englishLabel: 'Mist Blue',
    accent: '#4F6D8A',
    surface: '#F4F7FA',
    themeColor: '#f4f7fa',
  },
  {
    id: 'sage',
    label: '鼠尾草綠',
    englishLabel: 'Sage Green',
    accent: '#2F6F5E',
    surface: '#F6F7F4',
    themeColor: '#f6f7f4',
  },
  {
    id: 'rose',
    label: '煙燻粉',
    englishLabel: 'Dusty Rose',
    accent: '#9D6870',
    surface: '#FAF5F6',
    themeColor: '#faf5f6',
  },
] as const

export interface WinterCheckSettings {
  schemaVersion?: number
  startDate: string
  endDate: string
  theme: ThemeId
  allowBackfill: boolean
  lastBackupAt: string | null
  skipWeekends: boolean
  skipCny: boolean
  cnyStartDate: string
  cnyEndDate: string
  customRestDays: string[]
}

export interface Habit {
  id: string
  title: string
  active: boolean
}

export type TodoPeriod = 'morning' | 'afternoon' | 'evening' | 'anytime'

export interface TodoItem {
  id: string
  title: string
  done: boolean
  period?: TodoPeriod
}

export interface SleepLog {
  sleepTime: string
  wakeTime: string
}

export interface DrawnTask {
  title: string
  addedToTodo?: boolean
  done?: boolean
}

export type CountdownColor = 'primary' | 'amber' | 'rose'

export interface CountdownEvent {
  id: string
  title: string
  date: string
  color: CountdownColor
}

export interface BacklogTodo {
  id: string
  title: string
  done: boolean
  note: string
  url: string
}

export interface DayRecord {
  completedHabits: string[]
  todos: TodoItem[]
  dailyNote?: string
  sleep?: SleepLog
  drawnTask?: DrawnTask
}

export interface WinterCheckData {
  settings: WinterCheckSettings
  habits: Habit[]
  backlogTodos: BacklogTodo[]
  luckyPool: string[]
  countdownEvents: CountdownEvent[]
  records: Record<string, DayRecord>
}

export interface SyncConfig {
  githubToken: string
  gistId: string
  lastSyncedAt: string | null
  gistGuideDismissed: boolean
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
  habitPercentage: number
  heatmapLevel: 0 | 1 | 2 | 3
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
