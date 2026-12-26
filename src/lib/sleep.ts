import type { SleepLog, WinterCheckData } from '@/types/wintercheck'

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/

export function isValidTimeStr(value: string): boolean {
  return TIME_RE.test(value)
}

export function parseTimeToMinutes(value: string): number | null {
  const match = TIME_RE.exec(value)
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}

export function formatMinutesToTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440
  const hh = Math.floor(normalized / 60)
  const mm = normalized % 60
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}

export function shiftTimeMinutes(value: string, deltaMinutes: number, fallback: string): string {
  const mins = parseTimeToMinutes(value)
  const base = mins ?? parseTimeToMinutes(fallback) ?? 0
  return formatMinutesToTime(base + deltaMinutes)
}

/**
 * Computes sleep duration in hours between sleepTime and wakeTime.
 * Automatically wraps across midnight (e.g., 23:30 -> 08:00 = 8.5h).
 */
export function computeSleepDurationHours(sleep?: SleepLog): number | null {
  if (!sleep || !isValidTimeStr(sleep.sleepTime) || !isValidTimeStr(sleep.wakeTime)) {
    return null
  }
  const s = parseTimeToMinutes(sleep.sleepTime)
  const w = parseTimeToMinutes(sleep.wakeTime)
  if (s === null || w === null) return null
  let diff = w - s
  if (diff <= 0) diff += 1440
  return Math.round((diff / 60) * 10) / 10
}

/**
 * Maps bedtime onto a continuous evening-to-early-morning axis (18.0 .. 32.0):
 * 22:30 -> 22.5, 00:30 -> 24.5, 02:00 -> 26.0.
 */
export function normalizeBedtimeHour(sleepTime: string): number | null {
  const mins = parseTimeToMinutes(sleepTime)
  if (mins === null) return null
  const hour = mins / 60
  return hour < 15 ? hour + 24 : hour
}

/**
 * Maps wake time onto a continuous morning-to-afternoon axis (4.0 .. 18.0).
 */
export function normalizeWakeHour(wakeTime: string): number | null {
  const mins = parseTimeToMinutes(wakeTime)
  if (mins === null) return null
  return mins / 60
}

export function formatContinuousHour(hour: number): string {
  const wrapped = ((hour % 24) + 24) % 24
  const hh = Math.floor(wrapped)
  const mm = Math.round((wrapped - hh) * 60)
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}

export interface SleepEntryPoint {
  dateStr: string
  sleepTime: string
  wakeTime: string
  bedHour: number | null
  wakeHour: number | null
  durationHours: number | null
}

export interface SleepTrendSummary {
  entries: SleepEntryPoint[]
  avgDurationHours: number | null
  avgBedtimeLabel: string | null
  avgWakeLabel: string | null
}

export function computeSleepTrend(data: WinterCheckData, limit = 14): SleepTrendSummary {
  const entries: SleepEntryPoint[] = []
  const sortedDates = Object.keys(data.records).sort()

  for (const dateStr of sortedDates) {
    const sleep = data.records[dateStr]?.sleep
    if (!sleep) continue
    const hasSleep = isValidTimeStr(sleep.sleepTime)
    const hasWake = isValidTimeStr(sleep.wakeTime)
    if (!hasSleep && !hasWake) continue

    entries.push({
      dateStr,
      sleepTime: hasSleep ? sleep.sleepTime : '',
      wakeTime: hasWake ? sleep.wakeTime : '',
      bedHour: hasSleep ? normalizeBedtimeHour(sleep.sleepTime) : null,
      wakeHour: hasWake ? normalizeWakeHour(sleep.wakeTime) : null,
      durationHours: computeSleepDurationHours(sleep),
    })
  }

  const recent = entries.slice(-limit)
  const durations = recent
    .map((e) => e.durationHours)
    .filter((v): v is number => v !== null)
  const bedHours = recent
    .map((e) => e.bedHour)
    .filter((v): v is number => v !== null)
  const wakeHours = recent
    .map((e) => e.wakeHour)
    .filter((v): v is number => v !== null)

  const avgDurationHours =
    durations.length > 0
      ? Math.round((durations.reduce((a, b) => a + b, 0) / durations.length) * 10) / 10
      : null

  const avgBedtimeLabel =
    bedHours.length > 0
      ? formatContinuousHour(bedHours.reduce((a, b) => a + b, 0) / bedHours.length)
      : null

  const avgWakeLabel =
    wakeHours.length > 0
      ? formatContinuousHour(wakeHours.reduce((a, b) => a + b, 0) / wakeHours.length)
      : null

  return {
    entries: recent,
    avgDurationHours,
    avgBedtimeLabel,
    avgWakeLabel,
  }
}
