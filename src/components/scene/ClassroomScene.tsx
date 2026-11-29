import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Environment, Html } from '@react-three/drei'
import type { VehicleConfig } from '../../physics'
import { FORMULA_CAR_CONFIG } from '../../physics'
import { VehicleModel } from './VehicleModel'
import { GroundGrid } from './GroundGrid'
import { IsoAxisHelper } from './IsoAxisHelper'
import { CameraController } from './CameraController'
import type { CameraPresetId } from './cameraPresets'
import type {
  MeshMapping,
  ModelCalibration,
} from './FormulaCarModel'

export interface ClassroomSceneProps {
  config?: VehicleConfig
  bodyOpacity: number
  showIsoAxes: boolean
  cameraPreset: CameraPresetId
  cameraTransitionKey: number
  drsOpen?: boolean
  calibration?: ModelCalibration
  meshMapping?: MeshMapping
  onModelInfo?: (info: {
    meshNames: string[]
    mapping: MeshMapping
    bbox: { x: number; y: number; z: number }
    autoOffset: [number, number, number]
  }) => void
}

/**
 * Classroom 3D viewport.
 * Single coordinate-frame transform at the ISO root:
 *   rotation={[-Math.PI / 2, 0, 0]}
 * so all vehicle parts stay authored natively in ISO 8855.
 */
export function ClassroomScene({
  config = FORMULA_CAR_CONFIG,
  bodyOpacity,
  showIsoAxes,
  cameraPreset,
  cameraTransitionKey,
  drsOpen = false,
  calibration,
  meshMapping,
  onModelInfo,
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

      {/*
        ISO 8855 root: the ONLY place we convert vehicle coords → Three.js.
        +X forward, +Y left, +Z up  →  Three Y-up after this rotation.
      */}
      <group rotation={[-Math.PI / 2, 0, 0]}>
        <GroundGrid size={24} />
        <Suspense
          fallback={
            <Html center>
              <div className="rounded-sm border border-white/10 bg-[#071221]/90 px-4 py-2 font-mono text-xs text-slate-300">
                Loading IndyCar GLTF…
              </div>
            </Html>
          }
        >
          <VehicleModel
            config={config}
            bodyOpacity={bodyOpacity}
            drsOpen={drsOpen}
            steerDeg={0}
            wheelSpinRad={0}
            calibration={calibration}
            meshMapping={meshMapping}
            onModelInfo={onModelInfo}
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
