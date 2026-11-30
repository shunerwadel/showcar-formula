import { useLayoutEffect, useRef } from 'react'
import type { VehicleConfig } from '../../physics'
import type { MeshMapping, ModelCalibration, BBoxSize } from './GltfRaceCar'
import { DEFAULT_CALIBRATION } from './gltf/modelCalibration'

/**
 * Procedural LMDh-ish stand-in when Hypercar.gltf is missing.
 * Dimensions follow VehicleConfig so tire/aero overlays stay anchored.
 * Enclosed bodywork uses MeshStandardMaterial with opacity so X-ray
 * still reveals solid wheel/brake cylinders under the fenders.
 */
export function HypercarFallback({
  config,
  bodyOpacity = 1,
  steerFLDeg = 0,
  steerFRDeg = 0,
  wheelSpinRad = 0,
  heave = 0,
  pitchDeg = 0,
  rollDeg = 0,
  calibration = DEFAULT_CALIBRATION,
  onModelInfo,
}: {
  config: VehicleConfig
  bodyOpacity?: number
  steerFLDeg?: number
  steerFRDeg?: number
  wheelSpinRad?: number
  heave?: number
  pitchDeg?: number
  rollDeg?: number
  calibration?: ModelCalibration
  meshMapping?: MeshMapping
  onModelInfo?: (info: {
    meshNames: string[]
    mapping: MeshMapping
    bbox: BBoxSize
    autoOffset: [number, number, number]
  }) => void
}) {
  const informed = useRef(false)
  const L = config.wheelbase
  const tf = config.frontTrack
  const tr = config.rearTrack
  const r = config.tireRadius
  const wf = config.frontTireWidth
  const wr = config.rearTireWidth
  const halfL = L / 2

  useLayoutEffect(() => {
    if (informed.current || !onModelInfo) return
    informed.current = true
    const mapping: MeshMapping = {
      Hypercar_Body: 'bodywork',
      Hypercar_Canopy: 'bodywork',
      Hypercar_Fender_FL: 'bodywork',
      Hypercar_Fender_FR: 'bodywork',
      Hypercar_Fender_RL: 'bodywork',
      Hypercar_Fender_RR: 'bodywork',
      Hypercar_Diffuser: 'bodywork',
      Hypercar_Wheel_FL: 'wheel_fl',
      Hypercar_Wheel_FR: 'wheel_fr',
      Hypercar_Wheel_RL: 'wheel_rl',
      Hypercar_Wheel_RR: 'wheel_rr',
      Hypercar_Brake_FL: 'wheel_fl',
      Hypercar_Brake_FR: 'wheel_fr',
      Hypercar_Brake_RL: 'wheel_rl',
      Hypercar_Brake_RR: 'wheel_rr',
      Hypercar_Chassis: 'internal',
    }
    onModelInfo({
      meshNames: Object.keys(mapping),
      mapping,
      bbox: { x: L + 0.9, y: 2.0, z: 1.05 },
      autoOffset: [0, 0, 0],
    })
  }, [L, onModelInfo])

  const pitchRad = (pitchDeg * Math.PI) / 180
  const rollRad = (rollDeg * Math.PI) / 180
  const bodyMatProps = {
    color: '#1e3a5f',
    metalness: 0.55,
    roughness: 0.35,
    transparent: bodyOpacity < 0.99,
    opacity: bodyOpacity,
    depthWrite: bodyOpacity > 0.5,
  }

  const corners: {
    id: 'FL' | 'FR' | 'RL' | 'RR'
    x: number
    y: number
    trackW: number
    steer: number
  }[] = [
    { id: 'FL', x: halfL, y: tf / 2, trackW: wf, steer: (steerFLDeg * Math.PI) / 180 },
    { id: 'FR', x: halfL, y: -tf / 2, trackW: wf, steer: (steerFRDeg * Math.PI) / 180 },
    { id: 'RL', x: -halfL, y: tr / 2, trackW: wr, steer: 0 },
    { id: 'RR', x: -halfL, y: -tr / 2, trackW: wr, steer: 0 },
  ]

  return (
    <group
      position={[0, 0, heave]}
      rotation={[rollRad, pitchRad, 0]}
      scale={calibration.scale}
    >
      {/* Chassis tub (solid under X-ray) */}
      <mesh name="Hypercar_Chassis" position={[0, 0, 0.28]} castShadow>
        <boxGeometry args={[L * 0.55, 0.7, 0.28]} />
        <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.5} />
      </mesh>

      {/* Enclosed body shell — X-ray target */}
      {bodyOpacity > 0.02 && (
        <>
          <mesh name="Hypercar_Body" position={[0.05, 0, 0.42]} castShadow>
            <boxGeometry args={[L * 0.95, 1.55, 0.42]} />
            <meshStandardMaterial {...bodyMatProps} />
          </mesh>
          <mesh name="Hypercar_Canopy" position={[0.35, 0, 0.72]} castShadow>
            <boxGeometry args={[1.1, 0.85, 0.28]} />
            <meshStandardMaterial
              {...bodyMatProps}
              color="#0ea5e9"
              metalness={0.1}
              roughness={0.15}
            />
          </mesh>
          {/* Fenders covering wheels */}
          {corners.map((c) => (
            <mesh
              key={`fender-${c.id}`}
              name={`Hypercar_Fender_${c.id}`}
              position={[c.x, c.y, r * 0.95]}
              castShadow
            >
              <boxGeometry args={[r * 2.2, c.trackW * 1.35, r * 1.5]} />
              <meshStandardMaterial {...bodyMatProps} color="#172554" />
            </mesh>
          ))}
          <mesh
            name="Hypercar_Diffuser"
            position={[-halfL - 0.15, 0, 0.12]}
            castShadow
          >
            <boxGeometry args={[0.55, 1.4, 0.12]} />
            <meshStandardMaterial {...bodyMatProps} color="#0f172a" />
          </mesh>
        </>
      )}

      {/* Wheels + brake discs — stay solid under X-ray */}
      {corners.map((c) => (
        <group key={c.id} position={[c.x, c.y, r]} rotation={[0, 0, c.steer]}>
          <group rotation={[wheelSpinRad, 0, 0]}>
            <mesh name={`Hypercar_Wheel_${c.id}`} castShadow rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[r, r, c.trackW, 24]} />
              <meshStandardMaterial color="#111827" roughness={0.85} />
            </mesh>
            <mesh name={`Hypercar_Brake_${c.id}`} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[r * 0.55, r * 0.55, c.trackW * 0.35, 20]} />
              <meshStandardMaterial
                color="#b91c1c"
                metalness={0.7}
                roughness={0.3}
                emissive="#7f1d1d"
                emissiveIntensity={0.15}
              />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}
