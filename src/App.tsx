import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ClassroomScene } from './components/scene/ClassroomScene'
import { ControlPanel } from './components/ui/ControlPanel'
import { GGFrictionHud } from './components/ui/GGFrictionHud'
import {
  CAMERA_PRESETS,
  type CameraPresetId,
} from './components/scene/cameraPresets'
import type {
  BBoxSize,
  MeshMapping,
  ModelCalibration,
} from './components/scene/GltfRaceCar'
import type { ControlInputs, UnitSystem } from './physics'
import {
  DEFAULT_PASS2_CONTROLS,
  coupleLateralG,
  solveSteadyState,
} from './physics'
import {
  DEFAULT_VEHICLE_ID,
  VEHICLE_LIST,
  VEHICLE_REGISTRY,
  calibrationFromAsset,
  type VehicleId,
} from './vehicles/registry'

interface VehicleUiState {
  calibration: ModelCalibration
  mapping: MeshMapping
  meshNames: string[]
  bbox: BBoxSize | null
  flipSpinAxis: boolean
  autoOffsetApplied: boolean
}

function initialVehicleUi(id: VehicleId): VehicleUiState {
  const def = VEHICLE_REGISTRY[id]
  return {
    calibration: calibrationFromAsset(def.modelAsset),
    mapping: { ...def.modelAsset.savedMeshAssignments },
    meshNames: [],
    bbox: null,
    flipSpinAxis: def.modelAsset.wheelSpinAxisFlip,
    autoOffsetApplied: false,
  }
}

export default function App() {
  const [panelCollapsed, setPanelCollapsed] = useState(false)
  const [bodyOpacity, setBodyOpacity] = useState(1)
  const [showIsoAxes, setShowIsoAxes] = useState(true)
  const [units, setUnits] = useState<UnitSystem>('metric')
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('isometric')
  const [cameraTransitionKey, setCameraTransitionKey] = useState(0)

  const [vehicleId, setVehicleId] = useState<VehicleId>(DEFAULT_VEHICLE_ID)
  const vehicle = VEHICLE_REGISTRY[vehicleId]

  const [perVehicleUi, setPerVehicleUi] = useState<
    Record<VehicleId, VehicleUiState>
  >(() => ({
    indycar: initialVehicleUi('indycar'),
    lmdh_hypercar: initialVehicleUi('lmdh_hypercar'),
  }))

  const activeUi = perVehicleUi[vehicleId]
  const autoOffsetRefs = useRef<Record<VehicleId, boolean>>({
    indycar: false,
    lmdh_hypercar: false,
  })

  const [dynamicsControls, setDynamicsControls] = useState<ControlInputs>({
    ...DEFAULT_PASS2_CONTROLS,
  })
  const [coupleLatFromSteer, setCoupleLatFromSteer] = useState(true)
  const [tiresMode, setTiresMode] = useState(true)
  const [aeroMode, setAeroMode] = useState(true)

  const vehicleState = useMemo(
    () => solveSteadyState(vehicle.physicsConfig, dynamicsControls),
    [vehicle.physicsConfig, dynamicsControls],
  )

  const selectCamera = useCallback((id: CameraPresetId) => {
    setCameraPreset(id)
    setCameraTransitionKey((k) => k + 1)
  }, [])

  const cycleXray = useCallback(() => {
    setBodyOpacity((prev) => {
      if (prev > 0.85) return 0.35
      if (prev > 0.15) return 0
      return 1
    })
  }, [])

  const switchVehicle = useCallback((id: VehicleId) => {
    setVehicleId(id)
    // Camera preset + Cutaway/Tires/Aero teaching modes intentionally preserved.
  }, [])

  const patchActiveUi = useCallback(
    (patch: Partial<VehicleUiState>) => {
      setPerVehicleUi((prev) => ({
        ...prev,
        [vehicleId]: { ...prev[vehicleId], ...patch },
      }))
    },
    [vehicleId],
  )

  const onModelInfo = useCallback(
    (info: {
      meshNames: string[]
      mapping: MeshMapping
      bbox: BBoxSize
      autoOffset: [number, number, number]
    }) => {
      setPerVehicleUi((prev) => {
        const cur = prev[vehicleId]
        const next: VehicleUiState = {
          ...cur,
          meshNames: info.meshNames,
          mapping:
            Object.keys(cur.mapping).length > 0 ? cur.mapping : info.mapping,
          bbox: info.bbox,
        }
        if (!autoOffsetRefs.current[vehicleId]) {
          autoOffsetRefs.current[vehicleId] = true
          next.autoOffsetApplied = true
          next.calibration = { ...cur.calibration, offset: info.autoOffset }
        }
        return { ...prev, [vehicleId]: next }
      })
    },
    [vehicleId],
  )

  const onCoupleLat = useCallback((v: boolean) => {
    setCoupleLatFromSteer(v)
    if (v) {
      setDynamicsControls((c) => ({
        ...c,
        lateralG: coupleLateralG(c.steeringDeg, c.speedMps),
      }))
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return
      }
      const preset = CAMERA_PRESETS.find((p) => p.shortcut === e.key)
      if (preset) {
        e.preventDefault()
        selectCamera(preset.id)
        return
      }
      if (e.key === 'x' || e.key === 'X') {
        e.preventDefault()
        cycleXray()
      }
      if (e.key === 't' || e.key === 'T') {
        e.preventDefault()
        setTiresMode((v) => !v)
      }
      if (e.key === 'a' || e.key === 'A') {
        e.preventDefault()
        setAeroMode((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectCamera, cycleXray])

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#060d18] text-slate-100">
      <div className="pointer-events-none absolute inset-0 opacity-[0.07]">
        <div className="absolute -right-20 -top-20 h-96 w-96 rotate-12 border border-slate-400/40" />
        <div className="absolute right-24 top-32 h-40 w-40 border border-slate-400/30" />
        <div className="absolute bottom-10 left-10 h-64 w-64 -rotate-6 border border-slate-400/20" />
      </div>

      <header className="absolute left-0 top-0 z-20 flex flex-wrap items-center gap-4 px-5 py-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-[#052f5f] shadow-lg shadow-[#052f5f]/40">
          <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden>
            <path
              d="M6 22 L16 8 L26 22 Z"
              stroke="#e31837"
              strokeWidth="2"
              fill="none"
            />
            <circle cx="16" cy="18" r="3" fill="#e31837" />
          </svg>
        </div>
        <div>
          <p className="font-display text-[11px] tracking-[0.28em] text-[#e31837]">
            MOTORSPORTS ENGINEERING ACADEMY
          </p>
          <h1 className="font-display text-xl tracking-[0.08em] text-white sm:text-2xl">
            RACE ENGINEERING CLASSROOM
          </h1>
        </div>

        <VehicleSwitcher
          vehicleId={vehicleId}
          onSwitch={switchVehicle}
          className="ml-2"
        />
      </header>

      {tiresMode && <GGFrictionHud state={vehicleState} />}

      {aeroMode && (
        <div
          className={`absolute z-20 max-w-xs rounded-sm border border-cyan-500/30 bg-[#071221]/90 px-3 py-2 backdrop-blur-sm ${
            tiresMode ? 'bottom-4 left-[17rem]' : 'bottom-4 left-4'
          }`}
        >
          <p className="font-display text-[10px] tracking-[0.2em] text-cyan-300">
            AERODYNAMICS
          </p>
          <p className="font-mono text-[11px] text-slate-200">
            DF {vehicleState.aero.totalDownforceN.toFixed(0)} N · Drag{' '}
            {vehicleState.aero.totalDragN.toFixed(0)} N · L/D{' '}
            {vehicleState.aero.liftToDrag.toFixed(2)}
          </p>
          <p className="font-mono text-[10px] text-slate-400">
            Balance {vehicleState.aero.aeroBalanceFrontPct.toFixed(0)}%F · CoP X{' '}
            {vehicleState.aero.copX.toFixed(2)} m
            {vehicleState.aero.venturiStalled ? ' · STALL' : ''}
          </p>
        </div>
      )}

      {!tiresMode && !aeroMode && (
        <div className="absolute bottom-4 left-4 z-20 rounded-sm border border-white/10 bg-[#071221]/85 px-3 py-2 backdrop-blur-sm">
          <p className="font-display text-[10px] tracking-[0.2em] text-slate-400">
            VEHICLE
          </p>
          <p className="text-sm text-slate-100">{vehicle.label}</p>
          <p className="font-mono text-[10px] text-slate-500">
            ISO 8855 · {vehicle.physicsConfig.bodyStyle} · {vehicle.id}
          </p>
        </div>
      )}

      <main
        className={`absolute inset-0 transition-[right] duration-300 ${
          panelCollapsed ? 'right-12' : 'right-[22rem]'
        }`}
      >
        <ClassroomScene
          config={vehicle.physicsConfig}
          vehicle={vehicle}
          bodyOpacity={bodyOpacity}
          showIsoAxes={showIsoAxes}
          cameraPreset={cameraPreset}
          cameraTransitionKey={cameraTransitionKey}
          drsOpen={dynamicsControls.drsOpen}
          frontWingAngleDeg={dynamicsControls.frontWingAngleDeg}
          calibration={activeUi.calibration}
          meshMapping={activeUi.mapping}
          onModelInfo={onModelInfo}
          vehicleState={vehicleState}
          speedMps={dynamicsControls.speedMps}
          showTireOverlay={tiresMode}
          showAeroOverlay={aeroMode}
          flipSpinAxis={activeUi.flipSpinAxis}
        />
      </main>

      <ControlPanel
        collapsed={panelCollapsed}
        onToggleCollapsed={() => setPanelCollapsed((c) => !c)}
        bodyOpacity={bodyOpacity}
        onBodyOpacityChange={setBodyOpacity}
        cameraPreset={cameraPreset}
        onCameraPreset={selectCamera}
        showIsoAxes={showIsoAxes}
        onToggleIsoAxes={() => setShowIsoAxes((v) => !v)}
        units={units}
        onToggleUnits={() =>
          setUnits((u) => (u === 'metric' ? 'imperial' : 'metric'))
        }
        vehicleConfig={vehicle.physicsConfig}
        vehicleId={vehicleId}
        vehicleLabel={vehicle.label}
        calibration={activeUi.calibration}
        onCalibrationChange={(calibration) => patchActiveUi({ calibration })}
        bbox={activeUi.bbox}
        meshNames={activeUi.meshNames}
        mapping={activeUi.mapping}
        onMappingChange={(mapping) => patchActiveUi({ mapping })}
        dynamicsControls={dynamicsControls}
        onDynamicsControlsChange={setDynamicsControls}
        coupleLatFromSteer={coupleLatFromSteer}
        onCoupleLatFromSteer={onCoupleLat}
        tiresMode={tiresMode}
        onTiresMode={setTiresMode}
        aeroMode={aeroMode}
        onAeroMode={setAeroMode}
        vehicleState={vehicleState}
        flipSpinAxis={activeUi.flipSpinAxis}
        onFlipSpinAxis={(flipSpinAxis) => patchActiveUi({ flipSpinAxis })}
      />
    </div>
  )
}

function VehicleSwitcher({
  vehicleId,
  onSwitch,
  className = '',
}: {
  vehicleId: VehicleId
  onSwitch: (id: VehicleId) => void
  className?: string
}) {
  return (
    <div
      className={`pointer-events-auto flex rounded-sm border border-white/15 bg-[#071221]/85 p-0.5 backdrop-blur-sm ${className}`}
      role="group"
      aria-label="Vehicle"
    >
      {VEHICLE_LIST.map((v) => {
        const active = v.id === vehicleId
        return (
          <button
            key={v.id}
            type="button"
            onClick={() => onSwitch(v.id)}
            className={`rounded-sm px-3 py-1.5 font-display text-[11px] tracking-[0.12em] transition ${
              active
                ? 'bg-[#e31837] text-white'
                : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
            }`}
          >
            {v.label.toUpperCase()}
          </button>
        )
      })}
    </div>
  )
}
