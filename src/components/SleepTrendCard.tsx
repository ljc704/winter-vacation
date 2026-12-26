import * as React from 'react'
import { Moon, Sunrise } from 'lucide-react'
import { formatShortDate } from '@/lib/date'
import { computeSleepTrend } from '@/lib/sleep'
import type { WinterCheckData } from '@/types/wintercheck'

interface SleepTrendCardProps {
  data: WinterCheckData
  selectedDate: string
  onSelectDate: (dateStr: string) => void
}

export const SleepTrendCard: React.FC<SleepTrendCardProps> = ({
  data,
  selectedDate,
  onSelectDate,
}) => {
  const trend = React.useMemo(() => computeSleepTrend(data, 12), [data])

  // Bedtime axis: 21:00 (21) .. 03:00 (27), Wake axis: 06:00 (6) .. 13:00 (13)
  const chartWidth = 520
  const chartHeight = 128
  const padLeft = 38
  const padRight = 18
  const padTop = 14
  const padBottom = 24
  const plotW = chartWidth - padLeft - padRight
  const plotH = chartHeight - padTop - padBottom

  const mapX = (index: number, total: number) => {
    if (total <= 1) return padLeft + plotW / 2
    return padLeft + (index / (total - 1)) * plotW
  }

  // Normalized dual curves on a clean 0..1 vertical scale:
  // Upper band (0..0.46): Wake time (06:00 top -> 12:00 lower)
  // Lower band (0.54..1): Bed time (21:00 top -> 03:00 bottom)
  // Actually even clearer: plot sleep duration bars + bedtime/wake dots, OR
  // plot bedtime (21..27 -> top/bottom) and wake time (6..12) on two clear parallel tracks!
  // Let's plot two parallel, crystal-clear tracks inside one minimalist SVG:
  // Track 1 (top half, y: 14..56): 起床時間 (06:00 – 12:00)
  // Track 2 (bottom half, y: 66..106): 就寢時間 (22:00 – 03:00)
  const mapWakeY = (hour: number) => {
    const clamped = Math.max(6, Math.min(12.5, hour))
    const ratio = (clamped - 6) / 6.5
    return padTop + ratio * (plotH * 0.44)
  }

  const mapBedY = (hour: number) => {
    const clamped = Math.max(21.5, Math.min(27.5, hour))
    const ratio = (clamped - 21.5) / 6
    return padTop + plotH * 0.56 + ratio * (plotH * 0.44)
  }

  const wakePoints = trend.entries
    .map((e, idx) =>
      e.wakeHour !== null
        ? { x: mapX(idx, trend.entries.length), y: mapWakeY(e.wakeHour), entry: e }
        : null,
    )
    .filter((p): p is NonNullable<typeof p> => p !== null)

  const bedPoints = trend.entries
    .map((e, idx) =>
      e.bedHour !== null
        ? { x: mapX(idx, trend.entries.length), y: mapBedY(e.bedHour), entry: e }
        : null,
    )
    .filter((p): p is NonNullable<typeof p> => p !== null)

  const toPolyline = (pts: Array<{ x: number; y: number }>) =>
    pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')

  return (
    <section
      id="sleep-trend-card"
      aria-label="寒假作息曲線"
      className="surface-card flex flex-col gap-3.5 rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <Moon className="h-4 w-4 text-primary" />
            <h3 className="text-base font-bold tracking-[-0.015em] text-foreground">
              寒假作息曲線
            </h3>
            {trend.entries.length > 0 && (
              <span className="tabular-nums rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                近 {trend.entries.length} 天
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            追蹤就寢與起床時間，避免寒假日夜顛倒（於右側每日面板快速記錄）
          </p>
        </div>

        {trend.entries.length > 0 && (
          <div className="tabular-nums flex flex-wrap items-center gap-2 text-xs">
            {trend.avgBedtimeLabel && (
              <span className="inline-flex items-center gap-1 rounded-full border border-primary-border bg-primary-soft px-2.5 py-0.5 font-semibold text-primary">
                <Moon className="h-3 w-3" />
                均睡 {trend.avgBedtimeLabel}
              </span>
            )}
            {trend.avgWakeLabel && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-border bg-amber-soft px-2.5 py-0.5 font-semibold text-[#9b6518]">
                <Sunrise className="h-3 w-3 text-amber" />
                均起 {trend.avgWakeLabel}
              </span>
            )}
            {trend.avgDurationHours !== null && (
              <span className="rounded-full bg-muted px-2.5 py-0.5 font-semibold text-foreground">
                平均 {trend.avgDurationHours} 小時
              </span>
            )}
          </div>
        )}
      </div>

      {trend.entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/25 px-4 py-6 text-center">
          <p className="text-xs font-medium text-muted-foreground">
            還沒有作息紀錄，在右側「當日作息」點一下昨晚幾點睡、今天幾點起，曲線就會自動出現！
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-muted/20 p-2.5">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="block h-[132px] w-full"
            role="img"
            aria-label="寒假起床與就寢時間趨勢折線圖"
          >
            {/* Reference Guidelines */}
            <line
              x1={padLeft}
              y1={mapWakeY(8)}
              x2={chartWidth - padRight}
              y2={mapWakeY(8)}
              stroke="var(--border)"
              strokeDasharray="3 3"
            />
            <text
              x={padLeft - 6}
              y={mapWakeY(8) + 3}
              textAnchor="end"
              fontSize="9"
              fill="var(--muted-foreground)"
            >
              08:00
            </text>

            {/* Divider between Wake track & Sleep track */}
            <line
              x1={padLeft}
              y1={padTop + plotH * 0.5}
              x2={chartWidth - padRight}
              y2={padTop + plotH * 0.5}
              stroke="var(--border)"
              strokeWidth="1"
            />

            <line
              x1={padLeft}
              y1={mapBedY(24)}
              x2={chartWidth - padRight}
              y2={mapBedY(24)}
              stroke="var(--border)"
              strokeDasharray="3 3"
            />
            <text
              x={padLeft - 6}
              y={mapBedY(24) + 3}
              textAnchor="end"
              fontSize="9"
              fill="var(--muted-foreground)"
            >
              00:00
            </text>

            {/* Wake Time Polyline (Amber) */}
            {wakePoints.length >= 2 && (
              <polyline
                fill="none"
                stroke="var(--amber)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={toPolyline(wakePoints)}
              />
            )}

            {/* Bedtime Polyline (Primary) */}
            {bedPoints.length >= 2 && (
              <polyline
                fill="none"
                stroke="var(--primary)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={toPolyline(bedPoints)}
              />
            )}

            {/* Wake Points */}
            {wakePoints.map((pt) => {
              const isSelected = pt.entry.dateStr === selectedDate
              return (
                <g
                  key={`wake-${pt.entry.dateStr}`}
                  className="cursor-pointer"
                  onClick={() => onSelectDate(pt.entry.dateStr)}
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 5 : 3.5}
                    fill="var(--amber)"
                    stroke="var(--card)"
                    strokeWidth="1.5"
                  >
                    <title>
                      {formatShortDate(pt.entry.dateStr)} 起床 {pt.entry.wakeTime}
                      {pt.entry.durationHours ? `（睡 ${pt.entry.durationHours} 小時）` : ''}
                    </title>
                  </circle>
                </g>
              )
            })}

            {/* Bedtime Points */}
            {bedPoints.map((pt) => {
              const isSelected = pt.entry.dateStr === selectedDate
              return (
                <g
                  key={`bed-${pt.entry.dateStr}`}
                  className="cursor-pointer"
                  onClick={() => onSelectDate(pt.entry.dateStr)}
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 5 : 3.5}
                    fill="var(--primary)"
                    stroke="var(--card)"
                    strokeWidth="1.5"
                  >
                    <title>
                      {formatShortDate(pt.entry.dateStr)} 就寢 {pt.entry.sleepTime}
                      {pt.entry.durationHours ? `（睡 ${pt.entry.durationHours} 小時）` : ''}
                    </title>
                  </circle>
                </g>
              )
            })}

            {/* X-axis Date Labels */}
            {trend.entries.map((entry, idx) => {
              const x = mapX(idx, trend.entries.length)
              const isSelected = entry.dateStr === selectedDate
              return (
                <text
                  key={`lbl-${entry.dateStr}`}
                  x={x}
                  y={chartHeight - 6}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight={isSelected ? '700' : '500'}
                  fill={isSelected ? 'var(--primary)' : 'var(--muted-foreground)'}
                  className="cursor-pointer"
                  onClick={() => onSelectDate(entry.dateStr)}
                >
                  {formatShortDate(entry.dateStr)}
                </text>
              )
            })}
          </svg>
        </div>
      )}
    </section>
  )
}
