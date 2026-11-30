import {
  CONTROL_LIMITS,
  formatForce,
  type ControlInputs,
  type UnitSystem,
  type VehicleState,
} from '../../physics'

export interface AeroPanelProps {
  controls: ControlInputs
  onControlsChange: (next: ControlInputs) => void
  state: VehicleState
  units: UnitSystem
  aeroMode: boolean
  onAeroMode: (v: boolean) => void
}

export function AeroPanel({
  controls,
  onControlsChange,
  state,
  units,
  aeroMode,
  onAeroMode,
}: AeroPanelProps) {
  const set = (patch: Partial<ControlInputs>) => {
    onControlsChange({ ...controls, ...patch })
  }

  const { aero } = state

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xs tracking-[0.2em] text-[#e31837]">
          AERODYNAMICS
        </h2>
        <button
          type="button"
          onClick={() => onAeroMode(!aeroMode)}
          className={`rounded-sm border px-2 py-1 text-[11px] ${
            aeroMode
              ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-100'
              : 'border-white/10 bg-white/5 text-slate-400'
          }`}
        >
          {aeroMode ? 'Overlay ON' : 'Overlay OFF'}
        </button>
      </div>

      <p className="text-[11px] leading-relaxed text-slate-500">
        Solo or with Tires & Dynamics · streamlines −X ·{' '}
        <kbd className="kbd">A</kbd> toggle
      </p>

      <Slider
        label="Front wing"
        value={controls.frontWingAngleDeg}
        min={CONTROL_LIMITS.frontWingAngleDeg.min}
        max={CONTROL_LIMITS.frontWingAngleDeg.max}
        step={0.5}
        display={`${controls.frontWingAngleDeg.toFixed(1)}°`}
        onChange={(frontWingAngleDeg) => set({ frontWingAngleDeg })}
      />

      <Slider
        label="Rear wing"
        value={controls.rearWingAngleDeg}
        min={CONTROL_LIMITS.rearWingAngleDeg.min}
        max={CONTROL_LIMITS.rearWingAngleDeg.max}
        step={0.5}
        display={`${controls.rearWingAngleDeg.toFixed(1)}°`}
        onChange={(rearWingAngleDeg) => set({ rearWingAngleDeg })}
      />

      <Slider
        label="Ride height"
        value={controls.rideHeightMm}
        min={CONTROL_LIMITS.rideHeightMm.min}
        max={CONTROL_LIMITS.rideHeightMm.max}
        step={0.5}
        display={`${controls.rideHeightMm.toFixed(0)} mm`}
        onChange={(rideHeightMm) => set({ rideHeightMm })}
      />

      <label className="flex items-center justify-between gap-2 rounded-sm border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-slate-300">
        <span className="font-display text-[10px] tracking-[0.18em] text-slate-500">
          DRS
        </span>
        <span className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-slate-400">
            {controls.drsOpen ? 'OPEN' : 'CLOSED'}
          </span>
          <input
            type="checkbox"
            checked={controls.drsOpen}
            onChange={(e) => set({ drsOpen: e.target.checked })}
            className="accent-[#e31837]"
          />
        </span>
      </label>

      <dl className="space-y-1.5 rounded-sm border border-white/10 bg-black/25 p-3 text-[11px] text-slate-400">
        <Readout
          label="Dynamic pressure q"
          value={`${aero.q.toFixed(0)} Pa`}
        />
        <Readout
          label="Front DF"
          value={formatForce(aero.frontDownforceN, units, 0)}
        />
        <Readout
          label="Rear DF"
          value={formatForce(aero.rearDownforceN, units, 0)}
        />
        <Readout
          label="Underbody / Venturi"
          value={formatForce(aero.underbodyDownforceN, units, 0)}
          accent={aero.venturiStalled ? 'stall' : undefined}
        />
        <Readout
          label="Total DF"
          value={formatForce(aero.totalDownforceN, units, 0)}
        />
        <Readout
          label="Total drag"
          value={formatForce(aero.totalDragN, units, 0)}
        />
        <Readout label="L / D" value={aero.liftToDrag.toFixed(2)} />
        <Readout
          label="Aero balance"
          value={`${aero.aeroBalanceFrontPct.toFixed(1)}% front`}
        />
        <Readout label="CoP X" value={`${aero.copX.toFixed(3)} m`} />
        {aero.venturiStalled && (
          <p className="border-t border-orange-500/30 pt-1.5 text-[10px] uppercase tracking-wider text-orange-300">
            Venturi stalled — underbody DF collapsed
          </p>
        )}
      </dl>
    </section>
  )
}

function Readout({
  label,
  value,
  accent,
}: {
  label: string
  value: string
  accent?: 'stall'
}) {
  return (
    <div className="flex justify-between gap-2">
      <dt className={accent === 'stall' ? 'text-orange-300' : undefined}>
        {label}
      </dt>
      <dd
        className={`font-mono ${
          accent === 'stall' ? 'text-orange-200' : 'text-slate-200'
        }`}
      >
        {value}
      </dd>
    </div>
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
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  display: string
  onChange: (v: number) => void
}) {
  return (
    <label className="block">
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
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}
