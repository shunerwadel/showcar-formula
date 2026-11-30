import { useMemo, useState } from 'react'
import type { BBoxSize, ModelCalibration } from '../scene/GltfRaceCar'
import {
  MESH_CLASSIFICATION_OPTIONS,
  type MeshClassification,
  type MeshMapping,
} from '../scene/gltf/meshClassification'
import type { VehicleId } from '../../vehicles/registry'

export interface ModelSetupPanelProps {
  vehicleId: VehicleId
  vehicleLabel: string
  calibration: ModelCalibration
  onCalibrationChange: (next: ModelCalibration) => void
  bbox: BBoxSize | null
  meshNames: string[]
  mapping: MeshMapping
  onMappingChange: (next: MeshMapping) => void
  flipSpinAxis: boolean
  onFlipSpinAxis: (v: boolean) => void
}

export function ModelSetupPanel({
  vehicleId,
  vehicleLabel,
  calibration,
  onCalibrationChange,
  bbox,
  meshNames,
  mapping,
  onMappingChange,
  flipSpinAxis,
  onFlipSpinAxis,
}: ModelSetupPanelProps) {
  const [open, setOpen] = useState(true)
  const [copied, setCopied] = useState(false)

  const sortedNames = useMemo(
    () => [...meshNames].sort((a, b) => a.localeCompare(b)),
    [meshNames],
  )

  const setScale = (scale: number) =>
    onCalibrationChange({ ...calibration, scale })
  const setRotation = (axis: 0 | 1 | 2, value: number) => {
    const rotation = [...calibration.rotation] as [number, number, number]
    rotation[axis] = value
    onCalibrationChange({ ...calibration, rotation })
  }
  const setOffset = (axis: 0 | 1 | 2, value: number) => {
    const offset = [...calibration.offset] as [number, number, number]
    offset[axis] = value
    onCalibrationChange({ ...calibration, offset })
  }

  const setClass = (name: string, value: MeshClassification) => {
    onMappingChange({ ...mapping, [name]: value })
  }

  const copyConfig = async () => {
    // Per-vehicle calibration payload for registry.savedMeshAssignments paste-back.
    const payload = {
      vehicleId,
      vehicleLabel,
      MODEL_SCALE: calibration.scale,
      MODEL_ROTATION_EULER: calibration.rotation,
      MODEL_OFFSET: calibration.offset,
      wheelSpinAxisFlip: flipSpinAxis,
      meshMapping: mapping,
      bbox,
    }
    const text = JSON.stringify(payload, null, 2)
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      console.info(`[${vehicleId}] Mapping config:\n`, text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }
  }

  return (
    <section className="rounded-sm border border-white/10 bg-black/20">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-white/5"
      >
        <h2 className="font-display text-xs tracking-[0.2em] text-[#e31837]">
          MODEL SETUP · {vehicleLabel.toUpperCase()}
        </h2>
        <span className="text-slate-500">{open ? '▾' : '▸'}</span>
      </button>

      {open && (
        <div className="space-y-4 border-t border-white/10 px-3 py-3">
          {/* BBox */}
          <div>
            <p className="mb-1 text-[10px] uppercase tracking-wider text-slate-500">
              Bounding box (m, ISO)
            </p>
            {bbox ? (
              <dl className="grid grid-cols-3 gap-1 font-mono text-[11px] text-slate-300">
                <div>
                  <dt className="text-slate-500">X</dt>
                  <dd>{bbox.x.toFixed(3)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Y</dt>
                  <dd>{bbox.y.toFixed(3)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Z</dt>
                  <dd>{bbox.z.toFixed(3)}</dd>
                </div>
              </dl>
            ) : (
              <p className="text-[11px] text-slate-500">Loading…</p>
            )}
          </div>

          {/* Scale */}
          <SliderRow
            label="Scale"
            value={calibration.scale}
            min={0.05}
            max={Math.max(200, calibration.scale)}
            step={calibration.scale > 5 ? 0.1 : 0.001}
            display={calibration.scale.toFixed(calibration.scale > 5 ? 2 : 3)}
            onChange={setScale}
          />

          {/* Rotation */}
          <div className="space-y-2">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">
              Rotation (rad, XYZ)
            </p>
            {(['X', 'Y', 'Z'] as const).map((axis, i) => (
              <SliderRow
                key={axis}
                label={axis}
                value={calibration.rotation[i]}
                min={-Math.PI}
                max={Math.PI}
                step={0.01}
                display={calibration.rotation[i].toFixed(2)}
                onChange={(v) => setRotation(i as 0 | 1 | 2, v)}
              />
            ))}
          </div>

          {/* Offset */}
          <div className="space-y-2">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">
              Offset (m, ISO)
            </p>
            {(['X', 'Y', 'Z'] as const).map((axis, i) => (
              <SliderRow
                key={axis}
                label={axis}
                value={calibration.offset[i]}
                min={-5}
                max={5}
                step={0.01}
                display={calibration.offset[i].toFixed(2)}
                onChange={(v) => setOffset(i as 0 | 1 | 2, v)}
              />
            ))}
          </div>

          {/* Mesh list */}
          <div>
            <p className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">
              Meshes ({sortedNames.length})
            </p>
            <div className="max-h-48 space-y-1 overflow-y-auto rounded-sm border border-white/5 bg-black/30 p-1">
              {sortedNames.map((name, index) => (
                <div
                  key={`${index}-${name}`}
                  className="flex items-center gap-2 rounded-sm px-1 py-1 hover:bg-white/5"
                >
                  <span
                    className="min-w-0 flex-1 truncate font-mono text-[10px] text-slate-400"
                    title={name}
                  >
                    {name.replace(/^DALLARA_DW12_/, '')}
                  </span>
                  <select
                    className="max-w-[9rem] rounded-sm border border-white/10 bg-[#0a1628] px-1 py-0.5 text-[10px] text-slate-200"
                    value={mapping[name] ?? 'internal'}
                    onChange={(e) =>
                      setClass(name, e.target.value as MeshClassification)
                    }
                  >
                    {MESH_CLASSIFICATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
              {sortedNames.length === 0 && (
                <p className="p-2 text-[11px] text-slate-500">Waiting for GLTF…</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onFlipSpinAxis(!flipSpinAxis)}
            className={`w-full rounded-sm border px-3 py-2 text-xs transition ${
              flipSpinAxis
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-100'
                : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            Flip Spin Axis {flipSpinAxis ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={copyConfig}
            className="w-full rounded-sm border border-white/15 bg-white/5 px-3 py-2 text-xs text-slate-200 hover:bg-white/10"
          >
            {copied
              ? `Copied ${vehicleLabel} ✓`
              : `Copy Mapping Config (${vehicleLabel})`}
          </button>
        </div>
      )}
    </section>
  )
}

function SliderRow({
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
    <label className="flex items-center gap-2 text-[11px] text-slate-400">
      <span className="w-10 shrink-0 font-display tracking-wider text-slate-500">
        {label}
      </span>
      <input
        type="range"
        className="min-w-0 flex-1 accent-[#e31837]"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="w-12 text-right font-mono text-slate-300">{display}</span>
    </label>
  )
}
