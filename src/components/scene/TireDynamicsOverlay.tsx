import { useMemo } from 'react'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import type { TireCornerState, VehicleConfig, VehicleState } from '../../physics'
import type { ModelCalibration } from './FormulaCarModel'

export interface TireDynamicsOverlayProps {
  config: VehicleConfig
  state: VehicleState
  visible: boolean
  showAlphaLabels?: boolean
  /** Kept for API compatibility; chassis-frame patches do not re-apply GLTF offset. */
  calibration?: ModelCalibration
}

const FZ_SCALE = 1 / 12000 // N → visual height
const FORCE_SCALE = 1 / 8000

/**
 * Pass 2 tire / dynamics overlays at each contact patch (ISO Z≈0.01).
 * Authored in chassis ISO (mid-axle origin) — same frame as CG marker / solver.
 * Do not parent under FormulaCarModel calibration.offset (autofit already
 * centers the GLTF; re-applying offset shifts overlays off the tires).
 */
export function TireDynamicsOverlay({
  config,
  state,
  visible,
  showAlphaLabels = true,
}: TireDynamicsOverlayProps) {
  if (!visible) return null

  return (
    <group>
      {state.tires.map((tire) => (
        <CornerOverlay
          key={tire.corner}
          tire={tire}
          config={config}
          heave={state.heaveM}
          pitchDeg={state.pitchDeg}
          rollDeg={state.rollDeg}
          showAlphaLabels={showAlphaLabels}
        />
      ))}
    </group>
  )
}

function CornerOverlay({
  tire,
  config,
  heave,
  pitchDeg,
  rollDeg,
  showAlphaLabels,
}: {
  tire: TireCornerState
  config: VehicleConfig
  heave: number
  pitchDeg: number
  rollDeg: number
  showAlphaLabels: boolean
}) {
  // Patch follows sprung attitude about mid-axle origin (teaching approximation).
  const [bx, by] = tire.contactPatch
  const pitch = (pitchDeg * Math.PI) / 180
  const roll = (rollDeg * Math.PI) / 180
  const z =
    0.01 +
    heave -
    bx * Math.sin(pitch) +
    by * Math.sin(roll)

  const width =
    tire.corner.startsWith('F') ? config.frontTireWidth : config.rearTireWidth
  const fzH = Math.max(0.05, tire.fz * FZ_SCALE)
  const gripR = Math.max(0.05, tire.gripPeak * FORCE_SCALE)
  const fxyLen = tire.fxy * FORCE_SCALE
  const satColor = saturationColor(tire.saturation)

  const headingRad = (tire.headingDeg * Math.PI) / 180
  const velRad = (tire.velocityHeadingDeg * Math.PI) / 180
  const fxyAng = Math.atan2(tire.fy, tire.fx || 1e-6)

  return (
    <group position={[bx, by, z]}>
      {/* Contact footprint */}
      <mesh rotation={[0, 0, headingRad]} position={[0, 0, 0.002]}>
        <planeGeometry args={[config.tireRadius * 0.55, width * 0.85]} />
        <meshBasicMaterial
          color="#94a3b8"
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Fz arrow along ISO +Z (Three cylinder/cone are Y-up → rotate onto Z) */}
      <mesh position={[0, 0, fzH / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.025, 0.035, fzH, 10]} />
        <meshStandardMaterial color="#38bdf8" metalness={0.2} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0, fzH + 0.04]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.05, 0.08, 10]} />
        <meshStandardMaterial color="#38bdf8" metalness={0.2} roughness={0.45} />
      </mesh>

      {/* Grip circle μFz */}
      <mesh rotation={[0, 0, 0]} position={[0, 0, 0.004]}>
        <ringGeometry args={[gripR * 0.92, gripR, 48]} />
        <meshBasicMaterial
          color="#64748b"
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Fxy arrow in ground plane */}
      <group rotation={[0, 0, fxyAng - Math.PI / 2]}>
        <mesh position={[0, fxyLen / 2, 0.006]}>
          <cylinderGeometry args={[0.018, 0.018, Math.max(0.02, fxyLen), 8]} />
          <meshStandardMaterial color={satColor} metalness={0.15} roughness={0.4} />
        </mesh>
        <mesh position={[0, fxyLen + 0.03, 0.006]}>
          <coneGeometry args={[0.04, 0.07, 8]} />
          <meshStandardMaterial color={satColor} metalness={0.15} roughness={0.4} />
        </mesh>
      </group>

      {/* Wheel heading vector */}
      <HeadingArrow angleRad={headingRad} color="#f8fafc" length={0.45} />
      {/* Velocity vector */}
      <HeadingArrow angleRad={velRad} color="#fbbf24" length={0.4} />

      {/* Slip-angle wedge */}
      <AlphaWedge
        headingRad={headingRad}
        velocityRad={velRad}
        color="#e31837"
      />

      {showAlphaLabels && (
        <Text
          position={[0, 0, 0.28]}
          fontSize={0.08}
          color="#fecaca"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.006}
          outlineColor="#0a1628"
        >
          {`${tire.corner} α ${tire.alphaDeg.toFixed(1)}°`}
        </Text>
      )}
    </group>
  )
}

function HeadingArrow({
  angleRad,
  color,
  length,
}: {
  angleRad: number
  color: string
  length: number
}) {
  return (
    <group rotation={[0, 0, angleRad - Math.PI / 2]}>
      <mesh position={[0, length / 2, 0.008]}>
        <cylinderGeometry args={[0.01, 0.01, length, 6]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[0, length + 0.025, 0.008]}>
        <coneGeometry args={[0.025, 0.05, 6]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  )
}

function AlphaWedge({
  headingRad,
  velocityRad,
  color,
}: {
  headingRad: number
  velocityRad: number
  color: string
}) {
  const geom = useMemo(() => {
    let d = headingRad - velocityRad
    while (d > Math.PI) d -= Math.PI * 2
    while (d < -Math.PI) d += Math.PI * 2
    const abs = Math.min(Math.abs(d), Math.PI / 2)
    if (abs < 0.01) return null
    const shape = new THREE.Shape()
    shape.moveTo(0, 0)
    const r = 0.35
    const steps = 12
    const start = velocityRad
    const signed = Math.sign(d) || 1
    for (let i = 0; i <= steps; i++) {
      const a = start + (signed * abs * i) / steps
      shape.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    shape.lineTo(0, 0)
    return new THREE.ShapeGeometry(shape)
  }, [headingRad, velocityRad])

  if (!geom) return null
  return (
    <mesh geometry={geom} position={[0, 0, 0.005]}>
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.28}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  )
}

function saturationColor(sat: number): string {
  if (sat < 0.65) return '#22c55e'
  if (sat < 0.9) return '#f59e0b'
  return '#ef4444'
}
