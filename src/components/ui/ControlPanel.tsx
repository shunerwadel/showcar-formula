import { CAMERA_PRESETS, type CameraPresetId } from '../scene/cameraPresets'
import type {
  ControlInputs,
  UnitSystem,
  VehicleConfig,
  VehicleState,
} from '../../physics'
import { formatLength, unitLabels } from '../../physics'
import type {
  BBoxSize,
  ModelCalibration,
  MeshMapping,
} from '../scene/GltfRaceCar'
import type { VehicleId } from '../../vehicles/registry'
import { ModelSetupPanel } from './ModelSetupPanel'
import { DynamicsPanel } from './DynamicsPanel'
import { AeroPanel } from './AeroPanel'

export interface ControlPanelProps {
  collapsed: boolean
  onToggleCollapsed: () => void
  bodyOpacity: number
  onBodyOpacityChange: (value: number) => void
  cameraPreset: CameraPresetId
  onCameraPreset: (id: CameraPresetId) => void
  showIsoAxes: boolean
  onToggleIsoAxes: () => void
  units: UnitSystem
  onToggleUnits: () => void
  vehicleConfig: VehicleConfig
  vehicleId: VehicleId
  vehicleLabel: string
  calibration: ModelCalibration
  onCalibrationChange: (next: ModelCalibration) => void
  bbox: BBoxSize | null
  meshNames: string[]
  mapping: MeshMapping
  onMappingChange: (next: MeshMapping) => void
  dynamicsControls: ControlInputs
  onDynamicsControlsChange: (next: ControlInputs) => void
  coupleLatFromSteer: boolean
  onCoupleLatFromSteer: (v: boolean) => void
  tiresMode: boolean
  onTiresMode: (v: boolean) => void
  aeroMode: boolean
  onAeroMode: (v: boolean) => void
  vehicleState: VehicleState
  flipSpinAxis: boolean
  onFlipSpinAxis: (v: boolean) => void
}

export function ControlPanel({
  collapsed,
  onToggleCollapsed,
  bodyOpacity,
  onBodyOpacityChange,
  cameraPreset,
  onCameraPreset,
  showIsoAxes,
  onToggleIsoAxes,
  units,
  onToggleUnits,
  vehicleConfig,
  vehicleId,
  vehicleLabel,
  calibration,
  onCalibrationChange,
  bbox,
  meshNames,
  mapping,
  onMappingChange,
  dynamicsControls,
  onDynamicsControlsChange,
  coupleLatFromSteer,
  onCoupleLatFromSteer,
  tiresMode,
  onTiresMode,
  aeroMode,
  onAeroMode,
  vehicleState,
  flipSpinAxis,
  onFlipSpinAxis,
}: ControlPanelProps) {
  const labels = unitLabels(units)
  const cfg = vehicleConfig

  return (
    <aside
      className={`absolute right-0 top-0 z-20 flex h-full flex-col border-l border-white/10 bg-[#071221]/95 shadow-2xl backdrop-blur-md transition-[width] duration-300 ${
        collapsed ? 'w-12' : 'w-[22rem]'
      }`}
    >
      <button
        type="button"
        onClick={onToggleCollapsed}
        className="flex h-12 w-full items-center justify-between border-b border-white/10 px-3 text-left text-slate-200 hover:bg-white/5"
        aria-label={collapsed ? 'Expand panel' : 'Collapse panel'}
      >
        {!collapsed && (
          <span className="font-display text-sm tracking-[0.18em] text-slate-100">
            CLASSROOM CONTROLS
          </span>
        )}
        <span className="text-lg text-[#e31837]">{collapsed ? '◀' : '▶'}</span>
      </button>

      {!collapsed && (
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-4">
          {/* Bodywork X-Ray */}
          <section>
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="font-display text-xs tracking-[0.2em] text-[#e31837]">
                BODYWORK X-RAY
              </h2>
              <span className="font-mono text-xs text-slate-400">
                {(bodyOpacity * 100).toFixed(0)}% · <kbd className="kbd">X</kbd>
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={bodyOpacity}
              onChange={(e) => onBodyOpacityChange(Number(e.target.value))}
              className="w-full accent-[#e31837]"
              aria-label="Bodywork opacity"
            />
            <div className="mt-1 flex justify-between text-[10px] uppercase tracking-wider text-slate-500">
              <span>Cutaway</span>
              <span>X-Ray</span>
              <span>Solid</span>
            </div>
          </section>

          {/* Camera presets */}
          <section>
            <h2 className="mb-2 font-display text-xs tracking-[0.2em] text-[#e31837]">
              CAMERA PRESETS
            </h2>
            <div className="flex flex-col gap-1.5">
              {CAMERA_PRESETS.map((preset) => {
                const active = preset.id === cameraPreset
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onCameraPreset(preset.id)}
                    className={`flex items-center justify-between rounded-sm border px-3 py-2 text-left text-sm transition ${
                      active
                        ? 'border-[#e31837] bg-[#e31837]/15 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:bg-white/10'
                    }`}
                  >
                    <span>{preset.label}</span>
                    <kbd className="kbd">{preset.shortcut}</kbd>
                  </button>
                )
              })}
            </div>
          </section>

          {/* ISO axes */}
          <section>
            <h2 className="mb-2 font-display text-xs tracking-[0.2em] text-[#e31837]">
              ISO 8855 AXES
            </h2>
            <button
              type="button"
              onClick={onToggleIsoAxes}
              className={`w-full rounded-sm border px-3 py-2 text-sm transition ${
                showIsoAxes
                  ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {showIsoAxes ? 'Axis Helper ON' : 'Axis Helper OFF'}
            </button>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              +X Forward · +Y Left · +Z Up · Z=0 ground
            </p>
          </section>

          {/* Units */}
          <section>
            <h2 className="mb-2 font-display text-xs tracking-[0.2em] text-[#e31837]">
              UNITS
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => units !== 'metric' && onToggleUnits()}
                className={`rounded-sm border px-3 py-2 text-sm ${
                  units === 'metric'
                    ? 'border-[#052f5f] bg-[#052f5f] text-white'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                }`}
              >
                Metric
              </button>
              <button
                type="button"
                onClick={() => units !== 'imperial' && onToggleUnits()}
                className={`rounded-sm border px-3 py-2 text-sm ${
                  units === 'imperial'
                    ? 'border-[#052f5f] bg-[#052f5f] text-white'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                }`}
              >
                Imperial
              </button>
            </div>
            <dl className="mt-3 space-y-1 rounded-sm border border-white/10 bg-black/20 p-3 text-[11px] text-slate-400">
              <div className="flex justify-between">
                <dt>Length</dt>
                <dd className="font-mono text-slate-200">{labels.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Force</dt>
                <dd className="font-mono text-slate-200">{labels.force}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Moment</dt>
                <dd className="font-mono text-slate-200">{labels.moment}</dd>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-1">
                <dt>Wheelbase</dt>
                <dd className="font-mono text-slate-200">
                  {formatLength(cfg.wheelbase, units, units === 'metric' ? 0 : 1)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Front track</dt>
                <dd className="font-mono text-slate-200">
                  {formatLength(cfg.frontTrack, units, units === 'metric' ? 0 : 1)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>CG height</dt>
                <dd className="font-mono text-slate-200">
                  {formatLength(cfg.cgPosition[2], units, units === 'metric' ? 0 : 1)}
                </dd>
              </div>
            </dl>
          </section>

          <DynamicsPanel
            controls={dynamicsControls}
            onControlsChange={onDynamicsControlsChange}
            coupleLatFromSteer={coupleLatFromSteer}
            onCoupleLatFromSteer={onCoupleLatFromSteer}
            tiresMode={tiresMode}
            onTiresMode={onTiresMode}
          />

          <AeroPanel
            controls={dynamicsControls}
            onControlsChange={onDynamicsControlsChange}
            state={vehicleState}
            units={units}
            aeroMode={aeroMode}
            onAeroMode={onAeroMode}
          />

          <ModelSetupPanel
            vehicleId={vehicleId}
            vehicleLabel={vehicleLabel}
            calibration={calibration}
            onCalibrationChange={onCalibrationChange}
            bbox={bbox}
            meshNames={meshNames}
            mapping={mapping}
            onMappingChange={onMappingChange}
            flipSpinAxis={flipSpinAxis}
            onFlipSpinAxis={onFlipSpinAxis}
          />

          <p className="mt-auto text-[10px] leading-relaxed text-slate-600">
            Race Engineering Classroom · Multi-vehicle · {vehicleLabel}
          </p>
        </div>
      )}
    </aside>
  )
}
