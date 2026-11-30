import { Suspense, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Html } from '@react-three/drei'
import type { Group } from 'three'
import type { VehicleConfig, VehicleState } from '../../physics'
import { FORMULA_CAR_CONFIG } from '../../physics'
import type { VehicleDefinition } from '../../vehicles/registry'
import { VEHICLE_REGISTRY } from '../../vehicles/registry'
import { VehicleModel } from './VehicleModel'
import { GroundGrid } from './GroundGrid'
import { IsoAxisHelper } from './IsoAxisHelper'
import { CameraController } from './CameraController'
import { TireDynamicsOverlay } from './TireDynamicsOverlay'
import { AeroOverlay } from './AeroOverlay'
import type { CameraPresetId } from './cameraPresets'
import type { MeshMapping, ModelCalibration } from './GltfRaceCar'

export interface ClassroomSceneProps {
  config?: VehicleConfig
  vehicle: VehicleDefinition
  bodyOpacity: number
  showIsoAxes: boolean
  cameraPreset: CameraPresetId
  cameraTransitionKey: number
  drsOpen?: boolean
  frontWingAngleDeg?: number
  calibration?: ModelCalibration
  meshMapping?: MeshMapping
  onModelInfo?: (info: {
    meshNames: string[]
    mapping: MeshMapping
    bbox: { x: number; y: number; z: number }
    autoOffset: [number, number, number]
  }) => void
  vehicleState: VehicleState
  speedMps: number
  showTireOverlay: boolean
  showAeroOverlay: boolean
  flipSpinAxis: boolean
}

/**
 * Classroom 3D viewport.
 * Single coordinate-frame transform at the ISO root:
 *   rotation={[-Math.PI / 2, 0, 0]}
 */
export function ClassroomScene({
  config = FORMULA_CAR_CONFIG,
  vehicle = VEHICLE_REGISTRY.indycar,
  bodyOpacity,
  showIsoAxes,
  cameraPreset,
  cameraTransitionKey,
  drsOpen = false,
  frontWingAngleDeg = 18,
  calibration,
  meshMapping,
  onModelInfo,
  vehicleState,
  speedMps,
  showTireOverlay,
  showAeroOverlay,
  flipSpinAxis,
}: ClassroomSceneProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [5.5, 3.8, 5.2], fov: 42, near: 0.05, far: 200 }}
      gl={{ antialias: true, toneMappingExposure: 1.05 }}
      className="h-full w-full"
    >
      <color attach="background" args={['#0a1220']} />
      <fog attach="fog" args={['#0a1220', 12, 32]} />

      <ambientLight intensity={0.35} />
      <directionalLight
        castShadow
        position={[6, 10, 4]}
        intensity={1.35}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-far={40}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <directionalLight position={[-4, 6, -3]} intensity={0.45} color="#93c5fd" />
      <directionalLight position={[0, 3, 6]} intensity={0.3} color="#fda4af" />
      <hemisphereLight args={['#1e3a5f', '#0f172a', 0.4]} />

      <Environment preset="warehouse" environmentIntensity={0.25} />

      <CameraController presetId={cameraPreset} transitionKey={cameraTransitionKey} />

      <ContactShadows
        position={[0, 0.001, 0]}
        opacity={0.45}
        scale={14}
        blur={2.5}
        far={6}
        color="#020617"
      />

      <group rotation={[-Math.PI / 2, 0, 0]}>
        <GroundGrid size={24} />
        <Suspense
          fallback={
            <Html center>
              <div className="rounded-sm border border-white/10 bg-[#071221]/90 px-4 py-2 font-mono text-xs text-slate-300">
                Loading {vehicle.label} GLTF…
              </div>
            </Html>
          }
        >
          <AnimatedVehicle
            key={vehicle.id}
            config={config}
            vehicle={vehicle}
            bodyOpacity={bodyOpacity}
            drsOpen={drsOpen}
            calibration={calibration}
            meshMapping={meshMapping}
            onModelInfo={onModelInfo}
            vehicleState={vehicleState}
            speedMps={speedMps}
            flipSpinAxis={flipSpinAxis}
          />
          <TireDynamicsOverlay
            config={config}
            state={vehicleState}
            visible={showTireOverlay}
            calibration={calibration}
          />
          <AeroOverlay
            config={config}
            state={vehicleState}
            visible={showAeroOverlay}
            calibration={calibration}
            drsOpen={drsOpen}
            frontWingAngleDeg={frontWingAngleDeg}
          />
        </Suspense>
        <IsoAxisHelper visible={showIsoAxes} size={2.4} />

        <mesh position={config.cgPosition}>
          <sphereGeometry args={[0.04, 16, 16]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={0.35}
            metalness={0.2}
            roughness={0.4}
          />
        </mesh>
      </group>
    </Canvas>
  )
}

function AnimatedVehicle({
  config,
  vehicle,
  bodyOpacity,
  drsOpen,
  calibration,
  meshMapping,
  onModelInfo,
  vehicleState,
  speedMps,
  flipSpinAxis,
}: {
  config: VehicleConfig
  vehicle: VehicleDefinition
  bodyOpacity: number
  drsOpen?: boolean
  calibration?: ModelCalibration
  meshMapping?: MeshMapping
  onModelInfo?: ClassroomSceneProps['onModelInfo']
  vehicleState: VehicleState
  speedMps: number
  flipSpinAxis: boolean
}) {
  const groupRef = useRef<Group>(null)
  const spinRef = useRef(0)
  const displayRef = useRef({
    heave: vehicleState.heaveM,
    pitch: vehicleState.pitchDeg,
    roll: vehicleState.rollDeg,
    steerFL: vehicleState.roadWheelSteerDeg[0],
    steerFR: vehicleState.roadWheelSteerDeg[1],
  })
  const accum = useRef(0)
  const [, setTick] = useState(0)

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-8 * dt)
    const d = displayRef.current
    d.heave += (vehicleState.heaveM - d.heave) * k
    d.pitch += (vehicleState.pitchDeg - d.pitch) * k
    d.roll += (vehicleState.rollDeg - d.roll) * k
    d.steerFL += (vehicleState.roadWheelSteerDeg[0] - d.steerFL) * k
    d.steerFR += (vehicleState.roadWheelSteerDeg[1] - d.steerFR) * k

    if (speedMps > 1e-6) {
      spinRef.current += (speedMps / Math.max(config.tireRadius, 0.2)) * dt
    }

    if (groupRef.current) {
      groupRef.current.position.z = d.heave
      groupRef.current.rotation.x = (d.roll * Math.PI) / 180
      groupRef.current.rotation.y = (d.pitch * Math.PI) / 180
    }

    accum.current += dt
    if (accum.current > 0.05) {
      accum.current = 0
      setTick((n) => n + 1)
    }
  })

  const d = displayRef.current

  return (
    <group ref={groupRef}>
      <VehicleModel
        config={config}
        vehicle={vehicle}
        bodyOpacity={bodyOpacity}
        drsOpen={drsOpen}
        steerFLDeg={d.steerFL}
        steerFRDeg={d.steerFR}
        wheelSpinRad={spinRef.current}
        heave={0}
        pitchDeg={0}
        rollDeg={0}
        flipSpinAxis={flipSpinAxis}
        calibration={calibration}
        meshMapping={meshMapping}
        onModelInfo={onModelInfo}
      />
    </group>
  )
}
