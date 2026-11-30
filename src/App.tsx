import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ClassroomScene } from './components/scene/ClassroomScene'
import { ControlPanel } from './components/ui/ControlPanel'
import { GGFrictionHud } from './components/ui/GGFrictionHud'
import {
  CAMERA_PRESETS,
  type CameraPresetId,
} from './components/scene/cameraPresets'
import {
  DEFAULT_CALIBRATION,
  type BBoxSize,
  type MeshMapping,
  type ModelCalibration,
} from './components/scene/FormulaCarModel'
import type { ControlInputs, UnitSystem } from './physics'
import {
  DEFAULT_PASS2_CONTROLS,
  FORMULA_CAR_CONFIG,
  coupleLateralG,
  solveSteadyState,
} from './physics'

export default function App() {
  const [panelCollapsed, setPanelCollapsed] = useState(false)
  const [bodyOpacity, setBodyOpacity] = useState(1)
  const [showIsoAxes, setShowIsoAxes] = useState(true)
  const [units, setUnits] = useState<UnitSystem>('metric')
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('isometric')
  const [cameraTransitionKey, setCameraTransitionKey] = useState(0)

  const [calibration, setCalibration] =
    useState<ModelCalibration>(DEFAULT_CALIBRATION)
  const [meshNames, setMeshNames] = useState<string[]>([])
  const [mapping, setMapping] = useState<MeshMapping>({})
  const [bbox, setBBox] = useState<BBoxSize | null>(null)
  const autoOffsetApplied = useRef(false)

  const [dynamicsControls, setDynamicsControls] = useState<ControlInputs>({
    ...DEFAULT_PASS2_CONTROLS,
  })
  const [coupleLatFromSteer, setCoupleLatFromSteer] = useState(true)
  const [tiresMode, setTiresMode] = useState(true)
  const [aeroMode, setAeroMode] = useState(true)
  const [flipSpinAxis, setFlipSpinAxis] = useState(false)

  const vehicleState = useMemo(
    () => solveSteadyState(FORMULA_CAR_CONFIG, dynamicsControls),
    [dynamicsControls],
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

  const onModelInfo = useCallback(
    (info: {
      meshNames: string[]
      mapping: MeshMapping
      bbox: BBoxSize
      autoOffset: [number, number, number]
    }) => {
      setMeshNames(info.meshNames)
      setMapping((prev) =>
        Object.keys(prev).length > 0 ? prev : info.mapping,
      )
      setBBox(info.bbox)
      if (!autoOffsetApplied.current) {
        autoOffsetApplied.current = true
        setCalibration((c) => ({ ...c, offset: info.autoOffset }))
      }
    },
    [],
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

      <header className="absolute left-0 top-0 z-20 flex items-center gap-4 px-5 py-4">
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
          <p className="text-sm text-slate-100">{FORMULA_CAR_CONFIG.name}</p>
          <p className="font-mono text-[10px] text-slate-500">
            ISO 8855 · {FORMULA_CAR_CONFIG.bodyStyle} · Dallara DW12
          </p>
        </div>
      )}

      <main
        className={`absolute inset-0 transition-[right] duration-300 ${
          panelCollapsed ? 'right-12' : 'right-[22rem]'
        }`}
      >
        <ClassroomScene
          config={FORMULA_CAR_CONFIG}
          bodyOpacity={bodyOpacity}
          showIsoAxes={showIsoAxes}
          cameraPreset={cameraPreset}
          cameraTransitionKey={cameraTransitionKey}
          drsOpen={dynamicsControls.drsOpen}
          frontWingAngleDeg={dynamicsControls.frontWingAngleDeg}
          calibration={calibration}
          meshMapping={mapping}
          onModelInfo={onModelInfo}
          vehicleState={vehicleState}
          speedMps={dynamicsControls.speedMps}
          showTireOverlay={tiresMode}
          showAeroOverlay={aeroMode}
          flipSpinAxis={flipSpinAxis}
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
        calibration={calibration}
        onCalibrationChange={setCalibration}
        bbox={bbox}
        meshNames={meshNames}
        mapping={mapping}
        onMappingChange={setMapping}
        dynamicsControls={dynamicsControls}
        onDynamicsControlsChange={setDynamicsControls}
        coupleLatFromSteer={coupleLatFromSteer}
        onCoupleLatFromSteer={onCoupleLat}
        tiresMode={tiresMode}
        onTiresMode={setTiresMode}
        aeroMode={aeroMode}
        onAeroMode={setAeroMode}
        vehicleState={vehicleState}
        flipSpinAxis={flipSpinAxis}
        onFlipSpinAxis={setFlipSpinAxis}
      />
    </div>
  )
}
