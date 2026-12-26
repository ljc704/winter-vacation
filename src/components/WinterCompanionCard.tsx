import * as React from 'react'
import { Sparkles } from 'lucide-react'
import type { WinterCheckData } from '@/types/wintercheck'

interface CompanionStage {
  level: number
  minPoints: number
  title: string
  subtitle: string
}

const COMPANION_STAGES: readonly CompanionStage[] = [
  { level: 1, minPoints: 0, title: '初雪空地', subtitle: '完成第一次打卡，搭起你的冬日小屋' },
  { level: 2, minPoints: 1, title: '暖光木屋', subtitle: '木屋蓋好了！繼續累積點亮壁爐' },
  { level: 3, minPoints: 5, title: '壁爐炊煙', subtitle: '窗戶亮起暖燈，屋頂飄出淡淡炊煙' },
  { level: 4, minPoints: 12, title: '冬日雪人', subtitle: '屋旁堆起了戴圍巾的小雪人與松樹' },
  { level: 5, minPoints: 22, title: '星光雪夜', subtitle: '掛上溫馨串燈，弦月與微星高掛夜空' },
  { level: 6, minPoints: 36, title: '冬日秘境', subtitle: '滿分秘境達成！這個寒假閃閃發亮' },
] as const

interface WinterCompanionCardProps {
  data: WinterCheckData
}

export const WinterCompanionCard: React.FC<WinterCompanionCardProps> = ({ data }) => {
  const { points, habitCount, goalCount, drawnDoneCount, stage, nextStage, progressPercent } =
    React.useMemo(() => {
      let habitsDone = 0
      let drawnDone = 0
      for (const rec of Object.values(data.records)) {
        habitsDone += rec.completedHabits.length
        if (rec.drawnTask?.done) drawnDone += 1
      }
      const goalsDone = data.backlogTodos.filter((g) => g.done).length
      const totalPts = habitsDone + goalsDone * 2 + drawnDone

      let currentStage = COMPANION_STAGES[0]
      let next: CompanionStage | null = COMPANION_STAGES[1]
      for (let i = 0; i < COMPANION_STAGES.length; i++) {
        if (totalPts >= COMPANION_STAGES[i].minPoints) {
          currentStage = COMPANION_STAGES[i]
          next = COMPANION_STAGES[i + 1] ?? null
        }
      }

      const pct = next
        ? Math.min(
            100,
            Math.round(
              ((totalPts - currentStage.minPoints) / (next.minPoints - currentStage.minPoints)) *
                100,
            ),
          )
        : 100

      return {
        points: totalPts,
        habitCount: habitsDone,
        goalCount: goalsDone,
        drawnDoneCount: drawnDone,
        stage: currentStage,
        nextStage: next,
        progressPercent: pct,
      }
    }, [data])

  const lv = stage.level

  return (
    <section
      id="winter-companion-card"
      aria-label="寒假養成冬日小屋"
      className="surface-card flex flex-col justify-between gap-3.5 rounded-2xl p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">冬日小屋養成</h3>
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">{stage.subtitle}</p>
        </div>
        <span
          id="companion-stage-badge"
          className="tabular-nums shrink-0 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-bold text-primary ring-1 ring-primary-border"
        >
          Lv.{lv} {stage.title}
        </span>
      </div>

      {/* Morandi SVG Illustration */}
      <div className="relative overflow-hidden rounded-xl border border-border bg-primary-soft/55">
        <svg
          viewBox="0 0 320 148"
          className="block h-[136px] w-full"
          role="img"
          aria-label={`冬日小屋目前進度：Lv.${lv} ${stage.title}`}
        >
          <defs>
            <linearGradient id="wc-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary-soft)" />
              <stop offset="100%" stopColor="var(--card)" />
            </linearGradient>
            <linearGradient id="wc-aurora" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.06" />
              <stop offset="50%" stopColor="var(--primary)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--amber)" stopOpacity="0.14" />
            </linearGradient>
          </defs>

          {/* Sky Backdrop */}
          <rect width="320" height="148" fill="url(#wc-sky)" />

          {/* Stage 6: Soft Aurora Ribbon */}
          {lv >= 6 && (
            <path
              d="M12 34 C80 12, 155 48, 225 22 C265 8, 295 26, 312 18 L312 46 C270 54, 215 36, 150 56 C90 74, 40 44, 12 58 Z"
              fill="url(#wc-aurora)"
            />
          )}

          {/* Stage 5+: Crescent Moon & Stars */}
          {lv >= 5 && (
            <g>
              <circle cx="268" cy="28" r="10" fill="var(--amber)" opacity="0.82" />
              <circle cx="273" cy="25" r="9" fill="var(--primary-soft)" />
              <circle cx="48" cy="24" r="1.8" fill="var(--primary)" opacity="0.55" />
              <circle cx="92" cy="18" r="1.4" fill="var(--primary)" opacity="0.45" />
              <circle cx="222" cy="22" r="1.8" fill="var(--amber)" opacity="0.65" />
              <circle cx="294" cy="44" r="1.5" fill="var(--primary)" opacity="0.5" />
            </g>
          )}

          {/* Gentle Snowflakes (always present) */}
          <g fill="var(--card)" opacity="0.9">
            <circle cx="34" cy="46" r="2.2" />
            <circle cx="118" cy="30" r="1.8" />
            <circle cx="194" cy="36" r="2" />
            <circle cx="246" cy="54" r="1.7" />
            <circle cx="72" cy="64" r="1.5" />
          </g>

          {/* Distant Morandi Snow Hills */}
          <path
            d="M0 116 Q76 86 168 108 T320 100 L320 148 L0 148 Z"
            fill="var(--muted)"
          />
          <path
            d="M0 126 Q110 104 218 122 T320 116 L320 148 L0 148 Z"
            fill="var(--card)"
            opacity="0.92"
          />

          {/* Stage 1: Tiny Sprout / Pine Seedlings */}
          <g transform="translate(56, 102)">
            <rect x="6" y="12" width="4" height="10" rx="1.5" fill="var(--primary)" opacity="0.7" />
            <polygon points="8,0 0,14 16,14" fill="var(--primary)" opacity="0.58" />
          </g>

          {/* Stage 4+: Tall Evergreen Pine Tree on Left */}
          {lv >= 4 && (
            <g transform="translate(26, 68)">
              <rect x="13" y="42" width="6" height="14" rx="2" fill="var(--primary)" opacity="0.75" />
              <polygon points="16,4 4,24 28,24" fill="var(--primary)" opacity="0.78" />
              <polygon points="16,15 2,36 30,36" fill="var(--primary)" opacity="0.88" />
              <polygon points="16,27 0,46 32,46" fill="var(--primary)" />
              {/* Snow cap */}
              <polygon points="16,4 11,13 21,13" fill="var(--card)" opacity="0.9" />
            </g>
          )}

          {/* Stage 6: Second Snow Pine on Right */}
          {lv >= 6 && (
            <g transform="translate(264, 74)">
              <rect x="11" y="34" width="5" height="12" rx="1.5" fill="var(--primary)" opacity="0.7" />
              <polygon points="13.5,4 3,22 24,22" fill="var(--primary)" opacity="0.7" />
              <polygon points="13.5,14 1,36 26,36" fill="var(--primary)" opacity="0.86" />
              <polygon points="13.5,4 9.5,11 17.5,11" fill="var(--card)" opacity="0.9" />
            </g>
          )}

          {/* Stage 2+: Winter Cabin */}
          {lv >= 2 && (
            <g transform="translate(106, 54)">
              {/* Chimney */}
              <rect x="76" y="6" width="12" height="24" rx="2" fill="var(--primary)" opacity="0.82" />

              {/* Stage 3+: Cozy Chimney Smoke Puffs */}
              {lv >= 3 && (
                <g fill="var(--card)" opacity="0.82">
                  <circle cx="84" cy="-2" r="4.5" />
                  <circle cx="91" cy="-11" r="6" opacity="0.7" />
                  <circle cx="101" cy="-20" r="7.2" opacity="0.52" />
                </g>
              )}

              {/* Cabin Walls */}
              <rect
                x="14"
                y="32"
                width="82"
                height="44"
                rx="4"
                fill="var(--card)"
                stroke="var(--primary-border)"
                strokeWidth="2"
              />
              {/* Pitched Roof */}
              <polygon points="55,6 4,36 106,36" fill="var(--primary)" />
              {/* Snow Trim on Roof */}
              <path
                d="M10 34 L55 8 L100 34"
                fill="none"
                stroke="var(--card)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Cabin Door */}
              <rect
                x="46"
                y="49"
                width="18"
                height="27"
                rx="9"
                fill="var(--primary)"
                opacity="0.82"
              />
              <circle cx="59" cy="63" r="1.5" fill="var(--card)" />

              {/* Left & Right Windows (lit warm amber at Stage 3+) */}
              <rect
                x="23"
                y="45"
                width="15"
                height="15"
                rx="3"
                fill={lv >= 3 ? 'var(--amber)' : 'var(--muted)'}
                opacity={lv >= 3 ? 0.88 : 1}
              />
              <rect
                x="72"
                y="45"
                width="15"
                height="15"
                rx="3"
                fill={lv >= 3 ? 'var(--amber)' : 'var(--muted)'}
                opacity={lv >= 3 ? 0.88 : 1}
              />
              {/* Window Mullions */}
              <path
                d="M30.5 45 V60 M23 52.5 H38 M79.5 45 V60 M72 52.5 H87"
                stroke="var(--card)"
                strokeWidth="1.4"
              />

              {/* Stage 5+: Warm Fairy Lights Along Eaves */}
              {lv >= 5 && (
                <g>
                  <path
                    d="M14 37 Q34 43 55 37 Q76 43 96 37"
                    fill="none"
                    stroke="var(--primary)"
                    strokeWidth="1"
                    opacity="0.55"
                  />
                  <circle cx="24" cy="39.5" r="2.2" fill="var(--amber)" />
                  <circle cx="42" cy="39.5" r="2.2" fill="var(--amber)" />
                  <circle cx="68" cy="39.5" r="2.2" fill="var(--amber)" />
                  <circle cx="86" cy="39.5" r="2.2" fill="var(--amber)" />
                </g>
              )}

              {/* Stage 6: Summit Celebration Flag */}
              {lv >= 6 && (
                <g transform="translate(54, -9)">
                  <line x1="1" y1="0" x2="1" y2="15" stroke="var(--primary)" strokeWidth="1.6" />
                  <polygon points="1,1 14,5 1,9" fill="var(--amber)" />
                </g>
              )}
            </g>
          )}

          {/* Stage 4+: Morandi Snowman beside Cabin */}
          {lv >= 4 && (
            <g transform="translate(224, 86)">
              <circle
                cx="14"
                cy="30"
                r="12"
                fill="var(--card)"
                stroke="var(--primary-border)"
                strokeWidth="1.5"
              />
              <circle
                cx="14"
                cy="14"
                r="8.5"
                fill="var(--card)"
                stroke="var(--primary-border)"
                strokeWidth="1.5"
              />
              {/* Scarf */}
              <rect x="7" y="20" width="14" height="3.5" rx="1.75" fill="var(--amber)" />
              <rect x="16" y="22" width="3.5" height="8" rx="1.5" fill="var(--amber)" />
              {/* Eyes & Carrot Nose */}
              <circle cx="11.5" cy="12.5" r="1.1" fill="var(--foreground)" />
              <circle cx="16.5" cy="12.5" r="1.1" fill="var(--foreground)" />
              <polygon points="14,14.2 19,15.4 14,16.4" fill="var(--amber)" />
            </g>
          )}
        </svg>
      </div>

      {/* Progress to Next Stage */}
      <div className="space-y-1.5">
        <div className="tabular-nums flex items-center justify-between text-[11px] text-muted-foreground">
          <span>
            累積成長 <strong className="text-foreground">{points}</strong> 點（打卡 {habitCount} ·
            目標 {goalCount}
            {drawnDoneCount > 0 ? ` · 抽籤 ${drawnDoneCount}` : ''}）
          </span>
          {nextStage ? (
            <span className="font-medium text-primary">
              再 {nextStage.minPoints - points} 點 → {nextStage.title}
            </span>
          ) : (
            <span className="font-semibold text-primary">已滿級</span>
          )}
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </section>
  )
}
