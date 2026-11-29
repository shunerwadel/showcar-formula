import {
  CONTROL_LIMITS,
  DYNAMICS_PRESETS,
  coupleLateralG,
  type ControlInputs,
  type DynamicsPresetId,
} from '../../physics'

export interface DynamicsPanelProps {
  controls: ControlInputs
  onControlsChange: (next: ControlInputs) => void
  coupleLatFromSteer: boolean
  onCoupleLatFromSteer: (v: boolean) => void
  tiresMode: boolean
  onTiresMode: (v: boolean) => void
}

export function DynamicsPanel({
  controls,
  onControlsChange,
  coupleLatFromSteer,
  onCoupleLatFromSteer,
  tiresMode,
  onTiresMode,
}: DynamicsPanelProps) {
  const set = (patch: Partial<ControlInputs>) => {
    const next = { ...controls, ...patch }
    if (coupleLatFromSteer && patch.steeringDeg !== undefined) {
      next.lateralG = coupleLateralG(next.steeringDeg, next.speedMps)
    }
    if (coupleLatFromSteer && patch.speedMps !== undefined) {
      next.lateralG = coupleLateralG(next.steeringDeg, next.speedMps)
    }
    next.steeringAngleDeg = next.steeringDeg
    next.throttle =
      next.longitudinalG > 0 ? Math.min(1, next.longitudinalG / 1.2) : 0
    next.brake =
      next.longitudinalG < 0 ? Math.min(1, -next.longitudinalG / 2.5) : 0
    onControlsChange(next)
  }

  const applyPreset = (id: DynamicsPresetId) => {
    const preset = DYNAMICS_PRESETS.find((p) => p.id === id)
    if (preset) onControlsChange({ ...preset.controls })
  }

  const kmh = controls.speedMps * 3.6

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xs tracking-[0.2em] text-[#e31837]">
          TIRES & DYNAMICS
        </h2>
        <button
          type="button"
          onClick={() => onTiresMode(!tiresMode)}
          className={`rounded-sm border px-2 py-1 text-[11px] ${
            tiresMode
              ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100'
              : 'border-white/10 bg-white/5 text-slate-400'
          }`}
        >
          {tiresMode ? 'Overlay ON' : 'Overlay OFF'}
        </button>
      </div>

      <Slider
        label="Speed"
        value={controls.speedMps}
        min={CONTROL_LIMITS.speedMps.min}
        max={CONTROL_LIMITS.speedMps.max}
        step={0.5}
        display={`${kmh.toFixed(0)} km/h · ${controls.speedMps.toFixed(1)} m/s`}
        onChange={(speedMps) => set({ speedMps })}
      />

      <Slider
        label="Steering"
        value={controls.steeringDeg}
        min={CONTROL_LIMITS.steeringDeg.min}
        max={CONTROL_LIMITS.steeringDeg.max}
        step={0.5}
        display={`${controls.steeringDeg.toFixed(1)}° (+left)`}
        onChange={(steeringDeg) => set({ steeringDeg })}
      />

      <label className="flex items-center gap-2 text-[11px] text-slate-400">
        <input
          type="checkbox"
          checked={coupleLatFromSteer}
          onChange={(e) => onCoupleLatFromSteer(e.target.checked)}
          className="accent-[#e31837]"
        />
        Couple lateral g from steering / speed
      </label>

      <Slider
        label="Cornering Ay"
        value={controls.lateralG}
        min={CONTROL_LIMITS.lateralG.min}
        max={CONTROL_LIMITS.lateralG.max}
        step={0.05}
        display={`${controls.lateralG.toFixed(2)} g`}
        onChange={(lateralG) => set({ lateralG })}
        disabled={coupleLatFromSteer}
      />

      <Slider
        label="Brake / Throttle"
        value={controls.longitudinalG}
        min={CONTROL_LIMITS.longitudinalG.min}
        max={CONTROL_LIMITS.longitudinalG.max}
        step={0.05}
        display={`${controls.longitudinalG.toFixed(2)} g (Ax)`}
        onChange={(longitudinalG) => set({ longitudinalG })}
      />

      <Slider
        label="Brake Bias"
        value={controls.frontBrakeBias * 100}
        min={CONTROL_LIMITS.frontBrakeBias.min * 100}
        max={CONTROL_LIMITS.frontBrakeBias.max * 100}
        step={1}
        display={`${(controls.frontBrakeBias * 100).toFixed(0)}% front`}
        onChange={(v) => set({ frontBrakeBias: v / 100 })}
      />

      <div>
        <p className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">
          Dynamics presets
        </p>
        <div className="flex flex-col gap-1.5">
          {DYNAMICS_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className="rounded-sm border border-white/10 bg-white/5 px-3 py-2 text-left text-xs text-slate-300 hover:border-white/25 hover:bg-white/10"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
  disabled,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  display: string
  onChange: (v: number) => void
  disabled?: boolean
}) {
  return (
    <label className={`block ${disabled ? 'opacity-40' : ''}`}>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="font-display text-[10px] tracking-[0.18em] text-slate-500">
          {label}
        </span>
        <span className="font-mono text-[10px] text-slate-400">{display}</span>
      </div>
      <input
        type="range"
        className="w-full accent-[#e31837]"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}
