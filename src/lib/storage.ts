import {
  CNY_2027_LABELS,
  addDays,
  diffDays,
  getDefaultVacationRange,
  getTodayStr,
  isDateInRange,
  isValidDateStr,
  isWeekendDate,
} from '@/lib/date'
import { isValidTimeStr } from '@/lib/sleep'
import {
  THEME_OPTIONS,
  type BacklogTodo,
  type CountdownColor,
  type CountdownEvent,
  type DayRecord,
  type DayStats,
  type DrawnTask,
  type Habit,
  type RestDayInfo,
  type SleepLog,
  type SyncConfig,
  type ThemeId,
  type TodoItem,
  type TodoPeriod,
  type WinterCheckData,
  type WinterCheckSettings,
} from '@/types/wintercheck'

export const DATA_STORAGE_KEY = 'wintercheck_data_v1'
export const SYNC_STORAGE_KEY = 'wintercheck_sync_v1'
export const DIRTY_STORAGE_KEY = 'wintercheck_unsynced_v1'
export const CURRENT_SCHEMA_VERSION = 6

const LEGACY_DEFAULT_HABIT_TITLES = ['讀英文', '讀多益', '背單字', '運動 30 分鐘']
const VALID_THEME_IDS = new Set<string>(THEME_OPTIONS.map((t) => t.id))
const VALID_TODO_PERIODS = new Set<string>(['morning', 'afternoon', 'evening', 'anytime'])
const VALID_COUNTDOWN_COLORS = new Set<string>(['primary', 'amber', 'rose'])

export function normalizeTheme(value: unknown): ThemeId {
  if (typeof value === 'string' && VALID_THEME_IDS.has(value)) {
    return value as ThemeId
  }
  return 'oatmeal'
}

export function normalizeTodoPeriod(value: unknown): TodoPeriod {
  if (typeof value === 'string' && VALID_TODO_PERIODS.has(value)) {
    return value as TodoPeriod
  }
  return 'anytime'
}

export function createEmptyDayRecord(): DayRecord {
  return { completedHabits: [], todos: [], dailyNote: '' }
}

export function isRecordEmpty(record: DayRecord): boolean {
  const hasSleep = Boolean(record.sleep && (record.sleep.sleepTime || record.sleep.wakeTime))
  const hasDrawn = Boolean(record.drawnTask && record.drawnTask.title.trim().length > 0)
  return (
    record.completedHabits.length === 0 &&
    record.todos.length === 0 &&
    !(record.dailyNote && record.dailyNote.trim().length > 0) &&
    !hasSleep &&
    !hasDrawn
  )
}

export function createDefaultHabits(): Habit[] {
  return [
    { id: 'h_1', title: '讀英文 20 至 30 分鐘', active: true },
    { id: 'h_2', title: '閱讀 25 至 30 頁', active: true },
    { id: 'h_3', title: '網頁專案推進 30 分鐘', active: true },
    { id: 'h_4', title: '隨手錄製短片或拍照素材（出門日執行）', active: true },
  ]
}

export function createDefaultBacklogTodos(): BacklogTodo[] {
  return [
    { id: 'b_1', title: '選定並入手 3 本書', done: false, note: '', url: '' },
    { id: 'b_2', title: '讀完第 1 本書', done: false, note: '', url: '' },
    { id: 'b_3', title: '讀完第 2 本書', done: false, note: '', url: '' },
    { id: 'b_4', title: '讀完第 3 本書', done: false, note: '', url: '' },
    { id: 'b_5', title: '完成網頁靜態切版', done: false, note: '', url: '' },
    { id: 'b_6', title: '完成網頁核心功能與自訂元件', done: false, note: '', url: '' },
    { id: 'b_7', title: '完成網頁資料備份並部署上線', done: false, note: '', url: '' },
    { id: 'b_8', title: '拍攝並修圖定案 5 張喜歡的照片', done: false, note: '', url: '' },
    { id: 'b_9', title: '整理素材並剪輯輸出一支 Vlog', done: false, note: '', url: '' },
    { id: 'b_10', title: '約好並跟朋友出去玩', done: false, note: '', url: '' },
  ]
}

export function createDefaultLuckyPool(): string[] {
  return [
    '出門散步 15 分鐘，不滑手機看天空',
    '整理書桌並清出 3 樣用不到的東西',
    '泡一杯熱飲，放空休息 10 分鐘',
    '隨手拍一張今天最喜歡的光影或街景',
    '伸展肩頸與背部 10 分鐘',
    '傳訊息關心一位久未聯絡的朋友',
    '完整聽完一張平常沒聽過的音樂專輯',
    '找一篇有趣的設計或技術文章並記下 1 個重點',
  ]
}

export function createDefaultCountdownEvents(
  endDate: string,
  cnyStartDate: string,
): CountdownEvent[] {
  // Default 2027 Chinese New Year's Eve is 2027-02-05 (1 day after 小年夜 2027-02-04)
  const eveDate = addDays(cnyStartDate, 1)
  return [
    { id: 'ev_cny_eve', title: '除夕圍爐', date: eveDate, color: 'rose' },
    { id: 'ev_vacation_end', title: '寒假最後一天', date: endDate, color: 'primary' },
  ]
}

export function createDefaultData(): WinterCheckData {
  const { startDate, endDate, cnyStartDate, cnyEndDate } = getDefaultVacationRange()
  return {
    settings: {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      startDate,
      endDate,
      theme: 'oatmeal',
      allowBackfill: true,
      lastBackupAt: null,
      skipWeekends: true,
      skipCny: true,
      cnyStartDate,
      cnyEndDate,
      customRestDays: [],
    },
    habits: createDefaultHabits(),
    backlogTodos: createDefaultBacklogTodos(),
    luckyPool: createDefaultLuckyPool(),
    countdownEvents: createDefaultCountdownEvents(endDate, cnyStartDate),
    records: {},
  }
}

export function createDefaultSyncConfig(): SyncConfig {
  return {
    githubToken: '',
    gistId: '',
    lastSyncedAt: null,
    gistGuideDismissed: false,
  }
}

function isExactLegacyDefaultHabits(habits: Habit[]): boolean {
  if (habits.length !== LEGACY_DEFAULT_HABIT_TITLES.length) return false
  return habits.every(
    (h, idx) => h.id === `h_${idx + 1}` && h.title === LEGACY_DEFAULT_HABIT_TITLES[idx],
  )
}

export function validateAndNormalizeData(raw: unknown): WinterCheckData | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>

  const defaults = createDefaultData()
  const rawSettings = obj.settings
  if (!rawSettings || typeof rawSettings !== 'object') return null
  const s = rawSettings as Record<string, unknown>

  const prevVersion = typeof s.schemaVersion === 'number' ? s.schemaVersion : 1
  const startDate =
    typeof s.startDate === 'string' && isValidDateStr(s.startDate)
      ? s.startDate
      : defaults.settings.startDate

  let endDate =
    typeof s.endDate === 'string' && isValidDateStr(s.endDate) && s.endDate >= startDate
      ? s.endDate
      : defaults.settings.endDate >= startDate
        ? defaults.settings.endDate
        : addDays(startDate, 41)

  if (prevVersion < 2 && startDate.endsWith('-01-11') && endDate.endsWith('-02-20')) {
    endDate = `${endDate.slice(0, 4)}-02-21`
  }

  const theme = normalizeTheme(s.theme)
  const allowBackfill = typeof s.allowBackfill === 'boolean' ? s.allowBackfill : true
  const lastBackupAt =
    typeof s.lastBackupAt === 'string' && !Number.isNaN(Date.parse(s.lastBackupAt))
      ? s.lastBackupAt
      : null

  const skipWeekends = typeof s.skipWeekends === 'boolean' ? s.skipWeekends : true
  const skipCny = typeof s.skipCny === 'boolean' ? s.skipCny : true
  const cnyStartDate =
    typeof s.cnyStartDate === 'string' && isValidDateStr(s.cnyStartDate)
      ? s.cnyStartDate
      : defaults.settings.cnyStartDate
  const cnyEndDate =
    typeof s.cnyEndDate === 'string' &&
    isValidDateStr(s.cnyEndDate) &&
    s.cnyEndDate >= cnyStartDate
      ? s.cnyEndDate
      : defaults.settings.cnyEndDate >= cnyStartDate
        ? defaults.settings.cnyEndDate
        : addDays(cnyStartDate, 6)

  const customRestDays = Array.isArray(s.customRestDays)
    ? Array.from(
        new Set(
          s.customRestDays.filter(
            (d): d is string => typeof d === 'string' && isValidDateStr(d),
          ),
        ),
      ).sort()
    : []

  if (!Array.isArray(obj.habits)) return null
  let habits: Habit[] = []
  for (const item of obj.habits) {
    if (!item || typeof item !== 'object') continue
    const h = item as Record<string, unknown>
    if (typeof h.id !== 'string' || typeof h.title !== 'string' || !h.title.trim()) continue
    habits.push({
      id: h.id,
      title: h.title.trim(),
      active: typeof h.active === 'boolean' ? h.active : true,
    })
  }

  if (prevVersion < 4 && isExactLegacyDefaultHabits(habits)) {
    habits = createDefaultHabits()
  }

  const backlogTodos: BacklogTodo[] = []
  if (Array.isArray(obj.backlogTodos)) {
    for (const item of obj.backlogTodos) {
      if (!item || typeof item !== 'object') continue
      const b = item as Record<string, unknown>
      if (typeof b.id !== 'string' || typeof b.title !== 'string' || !b.title.trim()) continue
      backlogTodos.push({
        id: b.id,
        title: b.title.trim(),
        done: Boolean(b.done),
        note: typeof b.note === 'string' ? b.note : '',
        url: typeof b.url === 'string' ? b.url.trim() : '',
      })
    }
  } else {
    backlogTodos.push(...createDefaultBacklogTodos())
    if (Array.isArray(obj.goals)) {
      for (const item of obj.goals) {
        if (!item || typeof item !== 'object') continue
        const g = item as Record<string, unknown>
        if (typeof g.id !== 'string' || typeof g.title !== 'string' || !g.title.trim()) continue
        if (g.id === 'g_1' && g.title.trim() === '完成我的網頁設計') continue
        backlogTodos.push({
          id: g.id,
          title: g.title.trim(),
          done: Boolean(g.done),
          note: typeof g.note === 'string' ? g.note : '',
          url: '',
        })
      }
    }
  }

  const luckyPool: string[] = Array.isArray(obj.luckyPool)
    ? Array.from(
        new Set(
          obj.luckyPool
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .map((item) => item.trim()),
        ),
      )
    : createDefaultLuckyPool()

  const countdownEvents: CountdownEvent[] = []
  if (Array.isArray(obj.countdownEvents)) {
    for (const item of obj.countdownEvents) {
      if (!item || typeof item !== 'object') continue
      const ev = item as Record<string, unknown>
      if (
        typeof ev.id !== 'string' ||
        typeof ev.title !== 'string' ||
        !ev.title.trim() ||
        typeof ev.date !== 'string' ||
        !isValidDateStr(ev.date)
      ) {
        continue
      }
      const color: CountdownColor =
        typeof ev.color === 'string' && VALID_COUNTDOWN_COLORS.has(ev.color)
          ? (ev.color as CountdownColor)
          : 'primary'
      countdownEvents.push({
        id: ev.id,
        title: ev.title.trim(),
        date: ev.date,
        color,
      })
    }
  } else {
    countdownEvents.push(...createDefaultCountdownEvents(endDate, cnyStartDate))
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
          const period = normalizeTodoPeriod(todo.period)
          todos.push({
            id: todo.id,
            title: todo.title.trim(),
            done: Boolean(todo.done),
            ...(period !== 'anytime' ? { period } : {}),
          })
        }
      }
      // Seamlessly accept both `dailyNote` (new v2 spec) and legacy `note`
      const rawNote =
        typeof rec.dailyNote === 'string'
          ? rec.dailyNote
          : typeof rec.note === 'string'
            ? rec.note
            : ''

      let sleep: SleepLog | undefined
      if (rec.sleep && typeof rec.sleep === 'object') {
        const sl = rec.sleep as Record<string, unknown>
        const sleepTime =
          typeof sl.sleepTime === 'string' && isValidTimeStr(sl.sleepTime) ? sl.sleepTime : ''
        const wakeTime =
          typeof sl.wakeTime === 'string' && isValidTimeStr(sl.wakeTime) ? sl.wakeTime : ''
        if (sleepTime || wakeTime) {
          sleep = { sleepTime, wakeTime }
        }
      }

      let drawnTask: DrawnTask | undefined
      if (rec.drawnTask && typeof rec.drawnTask === 'object') {
        const dt = rec.drawnTask as Record<string, unknown>
        if (typeof dt.title === 'string' && dt.title.trim().length > 0) {
          drawnTask = {
            title: dt.title.trim(),
            addedToTodo: Boolean(dt.addedToTodo),
            done: Boolean(dt.done),
          }
        }
      }

      const normalizedRec: DayRecord = {
        completedHabits,
        todos,
        ...(rawNote.trim().length > 0 ? { dailyNote: rawNote } : {}),
        ...(sleep ? { sleep } : {}),
        ...(drawnTask ? { drawnTask } : {}),
      }
      if (!isRecordEmpty(normalizedRec)) {
        records[dateKey] = normalizedRec
      }
    }
  }

  return {
    settings: {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      startDate,
      endDate,
      theme,
      allowBackfill,
      lastBackupAt,
      skipWeekends,
      skipCny,
      cnyStartDate,
      cnyEndDate,
      customRestDays,
    },
    habits,
    backlogTodos,
    luckyPool,
    countdownEvents,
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

export function loadUnsyncedFlag(): boolean {
  try {
    return localStorage.getItem(DIRTY_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function saveUnsyncedFlag(dirty: boolean): void {
  try {
    localStorage.setItem(DIRTY_STORAGE_KEY, dirty ? '1' : '0')
  } catch {
    // ignore
  }
}

export function loadSyncConfig(): SyncConfig {
  try {
    const raw = localStorage.getItem(SYNC_STORAGE_KEY)
    if (!raw) return createDefaultSyncConfig()
    const parsed = JSON.parse(raw) as Partial<SyncConfig>
    return {
      githubToken: typeof parsed.githubToken === 'string' ? parsed.githubToken : '',
      gistId: typeof parsed.gistId === 'string' ? parsed.gistId : '',
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
      gistGuideDismissed: Boolean(parsed.gistGuideDismissed),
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

export function getRestDayInfo(settings: WinterCheckSettings, dateStr: string): RestDayInfo {
  const lunarLabel = CNY_2027_LABELS[dateStr] ?? null

  if (settings.skipCny && isDateInRange(dateStr, settings.cnyStartDate, settings.cnyEndDate)) {
    return {
      isRestDay: true,
      reason: 'cny',
      label: lunarLabel ?? '春節',
      lunarLabel,
    }
  }

  if (settings.customRestDays.includes(dateStr)) {
    return {
      isRestDay: true,
      reason: 'custom',
      label: '休假',
      lunarLabel,
    }
  }

  if (settings.skipWeekends && isWeekendDate(dateStr)) {
    return {
      isRestDay: true,
      reason: 'weekend',
      label: '週末',
      lunarLabel,
    }
  }

  return {
    isRestDay: false,
    reason: null,
    label: null,
    lunarLabel,
  }
}

export function getApplicableHabitsForDay(data: WinterCheckData, dateStr: string): Habit[] {
  const completedSet = new Set(getDayRecord(data, dateStr).completedHabits)
  return data.habits.filter((h) => h.active || completedSet.has(h.id))
}

export function computeHeatmapLevel(percentage: number): 0 | 1 | 2 | 3 {
  if (percentage <= 0) return 0
  if (percentage < 50) return 1
  if (percentage < 100) return 2
  return 3
}

export function computeDayStats(data: WinterCheckData, dateStr: string): DayStats {
  const record = getDayRecord(data, dateStr)
  const restInfo = getRestDayInfo(data.settings, dateStr)
  const completedSet = new Set(record.completedHabits)
  const applicableHabits = getApplicableHabitsForDay(data, dateStr)

  const totalHabitsCount = applicableHabits.length
  const completedHabitsCount = applicableHabits.filter((h) => completedSet.has(h.id)).length
  const totalTodosCount = record.todos.length
  const completedTodosCount = record.todos.filter((t) => t.done).length
  const hasNote = Boolean(record.dailyNote && record.dailyNote.trim().length > 0)
  const habitPercentage =
    totalHabitsCount === 0 ? 0 : Math.round((completedHabitsCount / totalHabitsCount) * 100)

  if (restInfo.isRestDay) {
    const total = totalTodosCount
    const completed = completedTodosCount
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100)
    return {
      total,
      completed,
      percentage,
      habitPercentage,
      heatmapLevel: 0,
      completedHabitsCount,
      totalHabitsCount,
      completedTodosCount,
      totalTodosCount,
      hasNote,
      isRestDay: true,
      restReason: restInfo.reason,
      restLabel: restInfo.label,
      lunarLabel: restInfo.lunarLabel,
      bonusHabitsCount: completedHabitsCount,
      status: 'rest',
    }
  }

  const total = totalHabitsCount + totalTodosCount
  const completed = completedHabitsCount + completedTodosCount
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100)
  const heatmapLevel = computeHeatmapLevel(
    totalHabitsCount > 0 ? habitPercentage : percentage,
  )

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
    habitPercentage,
    heatmapLevel,
    completedHabitsCount,
    totalHabitsCount,
    completedTodosCount,
    totalTodosCount,
    hasNote,
    isRestDay: false,
    restReason: null,
    restLabel: null,
    lunarLabel: restInfo.lunarLabel,
    bonusHabitsCount: 0,
    status,
  }
}

export interface HabitStreakInfo {
  current: number
  isCompletedOnSelected: boolean
  pendingTodayStreak: number
  isPreservedByRestDay: boolean
}

export function computeHabitStreak(
  data: WinterCheckData,
  habitId: string,
  referenceDate: string,
): HabitStreakInfo {
  const isDone = (d: string) => Boolean(data.records[d]?.completedHabits.includes(habitId))
  const isRest = (d: string) => getRestDayInfo(data.settings, d).isRestDay

  const walkBack = (startCursor: string): number => {
    let count = 0
    let cursor = startCursor
    let steps = 0
    while (steps < 365) {
      if (isDone(cursor)) {
        count += 1
        cursor = addDays(cursor, -1)
        steps += 1
        continue
      }
      if (isRest(cursor)) {
        cursor = addDays(cursor, -1)
        steps += 1
        continue
      }
      break
    }
    return count
  }

  const completedToday = isDone(referenceDate)
  const restToday = isRest(referenceDate)

  if (completedToday) {
    const count = walkBack(referenceDate)
    return {
      current: count,
      isCompletedOnSelected: true,
      pendingTodayStreak: count,
      isPreservedByRestDay: false,
    }
  }

  const prevCount = walkBack(addDays(referenceDate, -1))
  if (restToday) {
    return {
      current: prevCount,
      isCompletedOnSelected: false,
      pendingTodayStreak: prevCount,
      isPreservedByRestDay: prevCount > 0,
    }
  }

  return {
    current: 0,
    isCompletedOnSelected: false,
    pendingTodayStreak: prevCount,
    isPreservedByRestDay: false,
  }
}

/** Counts total accumulated check-in days for a habit across all recorded dates (prioritizing vacation window + any extra check-ins). */
export function computeHabitCumulativeCount(data: WinterCheckData, habitId: string): number {
  let total = 0
  for (const rec of Object.values(data.records)) {
    if (rec.completedHabits.includes(habitId)) {
      total += 1
    }
  }
  return total
}

export interface HabitRecapStat {
  habit: Habit
  completedCount: number
  bonusCount: number
  bestStreak: number
  completionRate: number
}

export interface JournalEntry {
  dateStr: string
  note: string
  todos: TodoItem[]
  completedHabitsCount: number
  totalHabitsCount: number
  restInfo: RestDayInfo
}

export interface VacationOverview {
  totalDays: number
  checkInDays: number
  restDays: number
  phase: 'upcoming' | 'active' | 'ended'
  dayNumber: number
  daysRemaining: number
  daysUntilStart: number
  vacationProgressPercent: number
  overallPercentage: number
  completeDays: number
  partialDays: number
  bonusCheckIns: number
  notesCount: number
  totalTodosRecorded: number
  completedTodosCount: number
  backlogCompletedCount: number
  backlogTotalCount: number
  recordedDays: number
}

export function computeVacationOverview(data: WinterCheckData): VacationOverview {
  const { startDate, endDate } = data.settings
  const today = getTodayStr()
  const totalDays = Math.max(1, diffDays(startDate, endDate) + 1)

  let phase: VacationOverview['phase'] = 'active'
  let dayNumber = 1
  let daysRemaining = totalDays
  let daysUntilStart = 0
  let vacationProgressPercent = 0

  if (today < startDate) {
    phase = 'upcoming'
    dayNumber = 0
    daysRemaining = totalDays
    daysUntilStart = diffDays(today, startDate)
    vacationProgressPercent = 0
  } else if (today > endDate) {
    phase = 'ended'
    dayNumber = totalDays
    daysRemaining = 0
    vacationProgressPercent = 100
  } else {
    phase = 'active'
    dayNumber = diffDays(startDate, today) + 1
    daysRemaining = Math.max(0, diffDays(today, endDate))
    vacationProgressPercent = Math.min(100, Math.round((dayNumber / totalDays) * 100))
  }

  let checkInDays = 0
  let restDays = 0
  let completeDays = 0
  let partialDays = 0
  let bonusCheckIns = 0
  let notesCount = 0
  let totalTodosRecorded = 0
  let completedTodosCount = 0
  let recordedDays = 0
  let sumCompleted = 0
  let sumTotal = 0

  for (let i = 0; i < totalDays; i++) {
    const d = addDays(startDate, i)
    const stats = computeDayStats(data, d)

    if (stats.hasNote) notesCount += 1
    totalTodosRecorded += stats.totalTodosCount
    completedTodosCount += stats.completedTodosCount

    if (stats.isRestDay) {
      restDays += 1
      bonusCheckIns += stats.bonusHabitsCount
      if (stats.bonusHabitsCount > 0 || stats.totalTodosCount > 0 || stats.hasNote) {
        recordedDays += 1
      }
      continue
    }

    checkInDays += 1
    if (stats.status === 'complete') completeDays += 1
    else if (stats.status === 'partial') partialDays += 1

    const hasActivity = stats.completed > 0 || stats.totalTodosCount > 0
    if (hasActivity || stats.hasNote) recordedDays += 1

    if ((phase !== 'upcoming' && d <= today) || hasActivity) {
      sumCompleted += stats.completed
      sumTotal += stats.total
    }
  }

  const overallPercentage = sumTotal === 0 ? 0 : Math.round((sumCompleted / sumTotal) * 100)
  const backlogTotalCount = data.backlogTodos.length
  const backlogCompletedCount = data.backlogTodos.filter((b) => b.done).length

  return {
    totalDays,
    checkInDays,
    restDays,
    phase,
    dayNumber,
    daysRemaining,
    daysUntilStart,
    vacationProgressPercent,
    overallPercentage,
    completeDays,
    partialDays,
    bonusCheckIns,
    notesCount,
    totalTodosRecorded,
    completedTodosCount,
    backlogCompletedCount,
    backlogTotalCount,
    recordedDays,
  }
}

export function computeHabitRecapStats(data: WinterCheckData): HabitRecapStat[] {
  const { startDate, endDate } = data.settings
  const totalDays = Math.max(1, diffDays(startDate, endDate) + 1)

  const dates: string[] = []
  let checkInDays = 0
  for (let i = 0; i < totalDays; i++) {
    const d = addDays(startDate, i)
    dates.push(d)
    if (!getRestDayInfo(data.settings, d).isRestDay) {
      checkInDays += 1
    }
  }

  return data.habits.map((habit) => {
    let completedCount = 0
    let bonusCount = 0
    let bestStreak = 0
    let running = 0

    for (const d of dates) {
      const done = Boolean(data.records[d]?.completedHabits.includes(habit.id))
      const rest = getRestDayInfo(data.settings, d).isRestDay
      if (done) {
        completedCount += 1
        if (rest) bonusCount += 1
        running += 1
        if (running > bestStreak) bestStreak = running
      } else if (!rest) {
        running = 0
      }
    }

    const regularDone = completedCount - bonusCount
    const completionRate =
      checkInDays === 0 ? 0 : Math.min(100, Math.round((regularDone / checkInDays) * 100))

    return {
      habit,
      completedCount,
      bonusCount,
      bestStreak,
      completionRate,
    }
  })
}

export function getJournalEntries(data: WinterCheckData): JournalEntry[] {
  const entries: JournalEntry[] = []
  const allDates = Object.keys(data.records).sort((a, b) => b.localeCompare(a))

  for (const dateStr of allDates) {
    const rec = data.records[dateStr]
    if (!rec) continue
    const note = rec.dailyNote?.trim() ?? ''
    if (!note && rec.todos.length === 0) continue

    const stats = computeDayStats(data, dateStr)
    entries.push({
      dateStr,
      note,
      todos: rec.todos,
      completedHabitsCount: stats.completedHabitsCount,
      totalHabitsCount: stats.totalHabitsCount,
      restInfo: getRestDayInfo(data.settings, dateStr),
    })
  }

  return entries
}

export function formatRelativeBackupTime(iso: string | null): string {
  if (!iso) return '尚未備份'
  const ts = Date.parse(iso)
  if (Number.isNaN(ts)) return '尚未備份'
  const diffMs = Math.max(0, Date.now() - ts)
  const diffMin = Math.floor(diffMs / 60_000)
  if (diffMin < 1) return '剛才備份'
  if (diffMin < 60) return `${diffMin} 分鐘前`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `${diffHour} 小時前`
  const diffDay = Math.floor(diffHour / 24)
  return `${diffDay} 天前`
}

export function isBackupOverdue(lastBackupAt: string | null, overdueDays = 7): boolean {
  if (!lastBackupAt) return false
  const ts = Date.parse(lastBackupAt)
  if (Number.isNaN(ts)) return false
  return Date.now() - ts > overdueDays * 86_400_000
}

export function isSafeExternalUrl(url: string): boolean {
  const trimmed = url.trim()
  if (!trimmed) return false
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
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
