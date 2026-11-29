import type { VehicleState } from '../../physics'

export interface GGFrictionHudProps {
  state: VehicleState
}

/**
 * Live G-G / friction-circle HUD: Ax vs Ay plus FL/FR/RL/RR load %.
 */
export function GGFrictionHud({ state }: GGFrictionHudProps) {
  const [ax, ay] = state.accelG
  const maxG = 2.5
  const cx = 60
  const cy = 60
  const r = 48
  // Teaching plot: X axis = Ay (left +), Y axis = Ax (accel + up)
  const plotX = cx + (ay / maxG) * r
  const plotY = cy - (ax / maxG) * r

  const labels = ['FL', 'FR', 'RL', 'RR'] as const

  return (
    <div className="pointer-events-none absolute bottom-4 left-4 z-20 flex gap-3">
      <div className="rounded-sm border border-white/10 bg-[#071221]/90 p-3 backdrop-blur-sm">
        <p className="mb-1 font-display text-[10px] tracking-[0.2em] text-[#e31837]">
          LIVE G-G / FRICTION
        </p>
        <svg width={120} height={120} viewBox="0 0 120 120" aria-label="G-G diagram">
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="rgba(148,163,184,0.35)"
            strokeWidth={1}
          />
          <circle
            cx={cx}
            cy={cy}
            r={r * 0.66}
            fill="none"
            stroke="rgba(148,163,184,0.2)"
            strokeWidth={1}
          />
          <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke="rgba(148,163,184,0.35)" />
          <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke="rgba(148,163,184,0.35)" />
          <text x={cx + r - 2} y={cy - 4} fill="#94a3b8" fontSize={7} textAnchor="end">
            +Ay
          </text>
          <text x={cx + 4} y={cy - r + 8} fill="#94a3b8" fontSize={7}>
            +Ax
          </text>
          <circle cx={plotX} cy={plotY} r={4} fill="#e31837" />
          <line
            x1={cx}
            y1={cy}
            x2={plotX}
            y2={plotY}
            stroke="#e31837"
            strokeWidth={1.5}
          />
        </svg>
        <p className="mt-1 font-mono text-[10px] text-slate-400">
          Ax {ax.toFixed(2)} g · Ay {ay.toFixed(2)} g
        </p>
      </div>

      <div className="rounded-sm border border-white/10 bg-[#071221]/90 px-3 py-2 backdrop-blur-sm">
        <p className="mb-2 font-display text-[10px] tracking-[0.2em] text-[#e31837]">
          CORNER LOAD %
        </p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1">
          {labels.map((id, i) => (
            <div key={id} className="flex items-center gap-2 text-[11px]">
              <span className="w-6 font-mono text-slate-500">{id}</span>
              <div className="h-1.5 w-16 overflow-hidden rounded-sm bg-white/10">
                <div
                  className="h-full bg-sky-400"
                  style={{ width: `${Math.min(100, state.loadFraction[i] * 100 * 2)}%` }}
                />
              </div>
              <span className="w-8 font-mono text-slate-300">
                {(state.loadFraction[i] * 100).toFixed(0)}%
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 space-y-0.5 font-mono text-[10px] text-slate-500">
          {state.tires.map((t) => (
            <div key={t.corner} className="flex justify-between gap-3">
              <span>{t.corner} sat</span>
              <span
                className={
                  t.saturation > 0.9
                    ? 'text-red-400'
                    : t.saturation > 0.65
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                }
              >
                {(t.saturation * 100).toFixed(0)}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
