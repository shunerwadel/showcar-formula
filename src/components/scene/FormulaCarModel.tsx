import { useMemo } from 'react'
import * as THREE from 'three'
import type { VehicleConfig } from '../../physics'
import { axlePositions, wheelCenterPositions } from '../../physics'


export interface FormulaCarModelProps {
  config: VehicleConfig
  /** Bodywork opacity 0..1 — 1 solid, mid X-ray, near 0 cutaway. */
  bodyOpacity?: number
  /** Show DRS flap raised. */
  drsOpen?: boolean
  /** Front road-wheel steer (deg), ISO + = left. */
  steerDeg?: number
  /** Wheel spin angle (rad) applied to all corners for stripe visibility. */
  wheelSpinRad?: number
}

const CARBON = '#1a1d24'
const CARBON_LIGHT = '#2a3038'
const HALO = '#c4c8ce'
const HELMET = '#e31837'
const WISHBONE = '#d1d5db'
const DISC = '#9ca3af'
const CALIPER = '#e31837'
const TIRE = '#111827'
const SIDEWALL = '#f8fafc'
const STRIPE = '#fbbf24'
const WING = '#0b1220'
const FLOOR = '#111827'
const ENGINE = '#374151'
const GEARBOX = '#4b5563'

/**
 * Stylized high-precision procedural Formula car from Three.js primitives.
 * All geometry authored in ISO 8855 (+X forward, +Y left, +Z up).
 */
export function FormulaCarModel({
  config,
  bodyOpacity = 1,
  drsOpen = false,
  steerDeg = 0,
  wheelSpinRad = 0,
}: FormulaCarModelProps) {
  const wheels = useMemo(() => wheelCenterPositions(config), [config])
  const { frontX, rearX } = useMemo(() => axlePositions(config), [config])
  const bodyTransparent = bodyOpacity < 0.98

  return (
    <group>
      <ChassisTub
        frontX={frontX}
        rearX={rearX}
        bodyOpacity={bodyOpacity}
        bodyTransparent={bodyTransparent}
      />
      <Suspension
        config={config}
        wheels={wheels}
        frontX={frontX}
        rearX={rearX}
      />
      <Wheels
        config={config}
        wheels={wheels}
        steerDeg={steerDeg}
        wheelSpinRad={wheelSpinRad}
      />
      <WingsAndFloor
        frontX={frontX}
        rearX={rearX}
        frontTrack={config.frontTrack}
        rearTrack={config.rearTrack}
        drsOpen={drsOpen}
        bodyOpacity={bodyOpacity}
        bodyTransparent={bodyTransparent}
      />
      <Bodywork
        frontX={frontX}
        rearX={rearX}
        bodyOpacity={bodyOpacity}
        bodyTransparent={bodyTransparent}
      />
    </group>
  )
}

/* -------------------------------------------------------------------------- */
/* 1. Chassis tub                                                             */
/* -------------------------------------------------------------------------- */

function ChassisTub({
  frontX,
  rearX,
  bodyOpacity,
  bodyTransparent,
}: {
  frontX: number
  rearX: number
  bodyOpacity: number
  bodyTransparent: boolean
}) {
  const tubLength = frontX - rearX - 0.55
  const tubCenterX = (frontX + rearX) / 2 + 0.1

  return (
    <group>
      {/* Carbon-fiber monocoque */}
      <mesh position={[tubCenterX, 0, 0.28]} castShadow>
        <boxGeometry args={[tubLength, 0.55, 0.42]} />
        <meshStandardMaterial
          color={CARBON}
          metalness={0.35}
          roughness={0.45}
          transparent={bodyTransparent}
          opacity={Math.max(bodyOpacity, 0.12)}
        />
      </mesh>

      {/* Cockpit opening rim */}
      <mesh position={[0.35, 0, 0.48]}>
        <boxGeometry args={[0.85, 0.42, 0.06]} />
        <meshStandardMaterial
          color={CARBON_LIGHT}
          metalness={0.4}
          roughness={0.4}
          transparent={bodyTransparent}
          opacity={Math.max(bodyOpacity, 0.15)}
        />
      </mesh>

      {/* Nose cone */}
      <mesh position={[frontX - 0.15, 0, 0.22]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <coneGeometry args={[0.18, 1.05, 12]} />
        <meshStandardMaterial
          color={CARBON}
          metalness={0.3}
          roughness={0.5}
          transparent={bodyTransparent}
          opacity={Math.max(bodyOpacity, 0.12)}
        />
      </mesh>

      {/* Halo */}
      <mesh position={[0.55, 0, 0.72]}>
        <torusGeometry args={[0.28, 0.028, 10, 32, Math.PI]} />
        <meshStandardMaterial color={HALO} metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0.55, 0, 0.55]}>
        <cylinderGeometry args={[0.022, 0.022, 0.35, 8]} />
        <meshStandardMaterial color={HALO} metalness={0.85} roughness={0.2} />
      </mesh>
      {/* Halo lateral stays */}
      <mesh position={[0.55, 0.22, 0.62]} rotation={[0.4, 0, 0.15]}>
        <cylinderGeometry args={[0.016, 0.016, 0.28, 6]} />
        <meshStandardMaterial color={HALO} metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0.55, -0.22, 0.62]} rotation={[-0.4, 0, -0.15]}>
        <cylinderGeometry args={[0.016, 0.016, 0.28, 6]} />
        <meshStandardMaterial color={HALO} metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Helmet silhouette */}
      <mesh position={[0.42, 0, 0.62]} castShadow>
        <sphereGeometry args={[0.13, 16, 16]} />
        <meshStandardMaterial color={HELMET} metalness={0.15} roughness={0.35} />
      </mesh>
      <mesh position={[0.5, 0, 0.64]}>
        <boxGeometry args={[0.08, 0.16, 0.1]} />
        <meshStandardMaterial color="#0f172a" metalness={0.1} roughness={0.6} />
      </mesh>

      {/* Internal engine (visible in cutaway / X-ray) */}
      <mesh position={[rearX + 0.55, 0, 0.38]} castShadow>
        <boxGeometry args={[0.55, 0.38, 0.32]} />
        <meshStandardMaterial
          color={ENGINE}
          metalness={0.55}
          roughness={0.35}
          transparent={bodyTransparent}
          opacity={bodyOpacity < 0.85 ? 1 : Math.min(bodyOpacity, 0.4)}
        />
      </mesh>
      {/* Exhaust tips */}
      <mesh position={[rearX + 0.25, 0.08, 0.48]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, 0.2, 8]} />
        <meshStandardMaterial color="#6b7280" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[rearX + 0.25, -0.08, 0.48]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, 0.2, 8]} />
        <meshStandardMaterial color="#6b7280" metalness={0.8} roughness={0.25} />
      </mesh>

      {/* Gearbox / differential housing */}
      <mesh position={[rearX + 0.15, 0, 0.32]} castShadow>
        <boxGeometry args={[0.35, 0.28, 0.22]} />
        <meshStandardMaterial
          color={GEARBOX}
          metalness={0.6}
          roughness={0.3}
          transparent={bodyTransparent}
          opacity={bodyOpacity < 0.85 ? 1 : Math.min(bodyOpacity, 0.35)}
        />
      </mesh>
    </group>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Suspension                                                              */
/* -------------------------------------------------------------------------- */

function Suspension({
  config,
  wheels,
  frontX,
  rearX,
}: {
  config: VehicleConfig
  wheels: ReturnType<typeof wheelCenterPositions>
  frontX: number
  rearX: number
}) {
  const corners = [
    { id: 'FL', pos: wheels[0], isFront: true, side: 1 as const },
    { id: 'FR', pos: wheels[1], isFront: true, side: -1 as const },
    { id: 'RL', pos: wheels[2], isFront: false, side: 1 as const },
    { id: 'RR', pos: wheels[3], isFront: false, side: -1 as const },
  ]

  return (
    <group>
      {corners.map((c) => (
        <CornerSuspension
          key={c.id}
          wheelPos={c.pos}
          side={c.side}
          isFront={c.isFront}
          chassisX={c.isFront ? frontX - 0.15 : rearX + 0.2}
          tireRadius={config.tireRadius}
        />
      ))}
    </group>
  )
}

function CornerSuspension({
  wheelPos,
  side,
  isFront,
  chassisX,
  tireRadius,
}: {
  wheelPos: [number, number, number]
  side: 1 | -1
  isFront: boolean
  chassisX: number
  tireRadius: number
}) {
  const [wx, wy, wz] = wheelPos
  const inboardY = side * 0.22
  const uprightY = wy - side * 0.02

  // Wishbone endpoints
  const lowerOut: [number, number, number] = [wx, uprightY, wz - tireRadius * 0.35]
  const lowerInF: [number, number, number] = [chassisX + 0.12, inboardY, 0.12]
  const lowerInR: [number, number, number] = [chassisX - 0.12, inboardY, 0.12]
  const upperOut: [number, number, number] = [wx, uprightY, wz + tireRadius * 0.25]
  const upperInF: [number, number, number] = [chassisX + 0.1, inboardY, 0.42]
  const upperInR: [number, number, number] = [chassisX - 0.1, inboardY, 0.42]

  // Pushrod: upright → inboard rocker
  const pushOuter: [number, number, number] = [wx, uprightY - side * 0.05, wz]
  const pushInner: [number, number, number] = [
    chassisX,
    inboardY + side * 0.05,
    isFront ? 0.55 : 0.5,
  ]

  // Spring/damper near chassis
  const damperPos: [number, number, number] = [
    chassisX,
    inboardY * 0.7,
    isFront ? 0.48 : 0.45,
  ]

  return (
    <group>
      <Wishbone a={lowerOut} b={lowerInF} c={lowerInR} />
      <Wishbone a={upperOut} b={upperInF} c={upperInR} />
      <Tube a={pushOuter} b={pushInner} radius={0.012} color="#94a3b8" />

      {/* Inboard spring / damper */}
      <mesh position={damperPos} rotation={[0, 0, side * 0.35]}>
        <cylinderGeometry args={[0.028, 0.028, 0.22, 10]} />
        <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.25} />
      </mesh>
      <mesh
        position={[damperPos[0], damperPos[1] + side * 0.02, damperPos[2] + 0.08]}
        rotation={[0, 0, side * 0.35]}
      >
        <cylinderGeometry args={[0.035, 0.035, 0.1, 10]} />
        <meshStandardMaterial color="#e31837" metalness={0.4} roughness={0.4} />
      </mesh>

      {/* Upright */}
      <mesh position={[wx, uprightY, wz]}>
        <boxGeometry args={[0.1, 0.08, 0.22]} />
        <meshStandardMaterial color="#6b7280" metalness={0.65} roughness={0.3} />
      </mesh>

      {/* Ventilated disc */}
      <mesh position={[wx, wy - side * 0.04, wz]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[tireRadius * 0.55, tireRadius * 0.55, 0.018, 24]} />
        <meshStandardMaterial color={DISC} metalness={0.75} roughness={0.35} />
      </mesh>
      {/* Disc vents (inner thinner ring suggestion) */}
      <mesh position={[wx, wy - side * 0.04, wz]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[tireRadius * 0.28, tireRadius * 0.28, 0.022, 16]} />
        <meshStandardMaterial color="#4b5563" metalness={0.5} roughness={0.5} />
      </mesh>

      {/* Caliper */}
      <mesh
        position={[wx + (isFront ? 0.08 : -0.08), wy - side * 0.04, wz + 0.12]}
      >
        <boxGeometry args={[0.08, 0.05, 0.1]} />
        <meshStandardMaterial color={CALIPER} metalness={0.45} roughness={0.35} />
      </mesh>
    </group>
  )
}

function Wishbone({
  a,
  b,
  c,
}: {
  a: [number, number, number]
  b: [number, number, number]
  c: [number, number, number]
}) {
  return (
    <group>
      <Tube a={a} b={b} radius={0.011} color={WISHBONE} />
      <Tube a={a} b={c} radius={0.011} color={WISHBONE} />
      <Tube a={b} b={c} radius={0.009} color={WISHBONE} />
    </group>
  )
}

function Tube({
  a,
  b,
  radius,
  color,
}: {
  a: [number, number, number]
  b: [number, number, number]
  radius: number
  color: string
}) {
  const mid: [number, number, number] = [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    (a[2] + b[2]) / 2,
  ]
  const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const len = dir.length() || 0.001
  dir.normalize()
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)

  return (
    <mesh position={mid} quaternion={quat}>
      <cylinderGeometry args={[radius, radius, len, 6]} />
      <meshStandardMaterial color={color} metalness={0.55} roughness={0.35} />
    </mesh>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Wheels                                                                  */
/* -------------------------------------------------------------------------- */

function Wheels({
  config,
  wheels,
  steerDeg,
  wheelSpinRad,
}: {
  config: VehicleConfig
  wheels: ReturnType<typeof wheelCenterPositions>
  steerDeg: number
  wheelSpinRad: number
}) {
  const specs = [
    { pos: wheels[0], width: config.frontTireWidth, steer: steerDeg, label: 'FL' },
    { pos: wheels[1], width: config.frontTireWidth, steer: steerDeg, label: 'FR' },
    { pos: wheels[2], width: config.rearTireWidth, steer: 0, label: 'RL' },
    { pos: wheels[3], width: config.rearTireWidth, steer: 0, label: 'RR' },
  ]

  return (
    <group>
      {specs.map((s) => (
        <Wheel
          key={s.label}
          position={s.pos}
          radius={config.tireRadius}
          width={s.width}
          steerDeg={s.steer}
          spinRad={wheelSpinRad}
          label={s.label}
        />
      ))}
    </group>
  )
}

function Wheel({
  position,
  radius,
  width,
  steerDeg,
  spinRad,
  label,
}: {
  position: [number, number, number]
  radius: number
  width: number
  steerDeg: number
  spinRad: number
  label: string
}) {
  // Tire cylinder default axis = Y; rotate so axis aligns with ISO +Y (lateral)
  const steerRad = (steerDeg * Math.PI) / 180

  return (
    <group position={position} rotation={[0, 0, steerRad]} userData={{ corner: label }}>
      {/* Spin about wheel axle (ISO +Y) */}
      <group rotation={[0, spinRad, 0]}>
        {/* Tire carcass — cylinder axis along Y (lateral) */}
        <mesh castShadow>
          <cylinderGeometry args={[radius, radius, width, 32]} />
          <meshStandardMaterial color={TIRE} roughness={0.85} metalness={0.05} />
        </mesh>

        {/* Sidewall markings */}
        <mesh position={[0, width / 2 - 0.002, 0]}>
          <cylinderGeometry args={[radius * 0.72, radius * 0.72, 0.006, 24]} />
          <meshStandardMaterial color={SIDEWALL} roughness={0.5} metalness={0.1} />
        </mesh>
        <mesh position={[0, -(width / 2 - 0.002), 0]}>
          <cylinderGeometry args={[radius * 0.72, radius * 0.72, 0.006, 24]} />
          <meshStandardMaterial color={SIDEWALL} roughness={0.5} metalness={0.1} />
        </mesh>

        {/* High-contrast radial stripe on tread for rotation / steer visibility */}
        <mesh>
          <boxGeometry args={[radius * 2.02, width * 0.92, 0.045]} />
          <meshStandardMaterial color={STRIPE} roughness={0.4} metalness={0.1} />
        </mesh>

        {/* Rim */}
        <mesh>
          <cylinderGeometry args={[radius * 0.55, radius * 0.55, width * 0.7, 16]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
        </mesh>

        {/* Hub */}
        <mesh>
          <cylinderGeometry args={[radius * 0.18, radius * 0.18, width * 0.85, 12]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25} />
        </mesh>
      </group>
    </group>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Wings and floor                                                         */
/* -------------------------------------------------------------------------- */

function WingsAndFloor({
  frontX,
  rearX,
  frontTrack,
  rearTrack,
  drsOpen,
  bodyOpacity,
  bodyTransparent,
}: {
  frontX: number
  rearX: number
  frontTrack: number
  rearTrack: number
  drsOpen: boolean
  bodyOpacity: number
  bodyTransparent: boolean
}) {
  const fwY = frontTrack * 0.55
  const rwY = rearTrack * 0.42
  const floorOpacity = Math.max(bodyOpacity, 0.25)

  return (
    <group>
      {/* Multi-element front wing */}
      <mesh position={[frontX + 0.55, 0, 0.08]} castShadow>
        <boxGeometry args={[0.28, fwY * 2, 0.025]} />
        <meshStandardMaterial color={WING} metalness={0.25} roughness={0.45} />
      </mesh>
      <mesh position={[frontX + 0.38, 0, 0.1]}>
        <boxGeometry args={[0.14, fwY * 1.7, 0.02]} />
        <meshStandardMaterial color={CARBON_LIGHT} metalness={0.3} roughness={0.4} />
      </mesh>
      <mesh position={[frontX + 0.22, 0, 0.12]}>
        <boxGeometry args={[0.1, fwY * 1.4, 0.018]} />
        <meshStandardMaterial color={WING} metalness={0.25} roughness={0.45} />
      </mesh>

      {/* Front wing endplates */}
      <mesh position={[frontX + 0.4, fwY, 0.18]}>
        <boxGeometry args={[0.45, 0.02, 0.28]} />
        <meshStandardMaterial color={WING} metalness={0.3} roughness={0.4} />
      </mesh>
      <mesh position={[frontX + 0.4, -fwY, 0.18]}>
        <boxGeometry args={[0.45, 0.02, 0.28]} />
        <meshStandardMaterial color={WING} metalness={0.3} roughness={0.4} />
      </mesh>

      {/* Nose pylon to wing */}
      <mesh position={[frontX + 0.15, 0, 0.16]}>
        <boxGeometry args={[0.2, 0.08, 0.12]} />
        <meshStandardMaterial color={CARBON} metalness={0.3} roughness={0.45} />
      </mesh>

      {/* Venturi floor */}
      <mesh position={[(frontX + rearX) / 2, 0, 0.04]} receiveShadow>
        <boxGeometry args={[frontX - rearX + 0.4, 0.9, 0.02]} />
        <meshStandardMaterial
          color={FLOOR}
          metalness={0.2}
          roughness={0.55}
          transparent={bodyTransparent}
          opacity={floorOpacity}
        />
      </mesh>

      {/* Diffuser strakes */}
      {[-0.28, -0.14, 0, 0.14, 0.28].map((y, i) => (
        <mesh key={i} position={[rearX - 0.15, y, 0.08]} rotation={[0.35, 0, 0]}>
          <boxGeometry args={[0.55, 0.012, 0.14]} />
          <meshStandardMaterial color="#1f2937" metalness={0.35} roughness={0.4} />
        </mesh>
      ))}

      {/* Diffuser exit plane */}
      <mesh position={[rearX - 0.4, 0, 0.12]} rotation={[0.45, 0, 0]}>
        <boxGeometry args={[0.2, rearTrack * 0.7, 0.015]} />
        <meshStandardMaterial color={FLOOR} metalness={0.25} roughness={0.5} />
      </mesh>

      {/* Rear wing mainplane */}
      <mesh position={[rearX - 0.35, 0, 0.85]} castShadow>
        <boxGeometry args={[0.32, rwY * 2, 0.03]} />
        <meshStandardMaterial color={WING} metalness={0.3} roughness={0.4} />
      </mesh>

      {/* DRS flap */}
      <mesh
        position={[rearX - 0.52, 0, drsOpen ? 0.98 : 0.92]}
        rotation={[drsOpen ? -0.55 : -0.15, 0, 0]}
        castShadow
      >
        <boxGeometry args={[0.18, rwY * 1.85, 0.022]} />
        <meshStandardMaterial color="#e31837" metalness={0.35} roughness={0.35} />
      </mesh>

      {/* Rear wing endplates */}
      <mesh position={[rearX - 0.4, rwY, 0.75]}>
        <boxGeometry args={[0.45, 0.02, 0.5]} />
        <meshStandardMaterial color={WING} metalness={0.3} roughness={0.4} />
      </mesh>
      <mesh position={[rearX - 0.4, -rwY, 0.75]}>
        <boxGeometry args={[0.45, 0.02, 0.5]} />
        <meshStandardMaterial color={WING} metalness={0.3} roughness={0.4} />
      </mesh>

      {/* Rear wing pylons */}
      <mesh position={[rearX - 0.2, 0.12, 0.55]}>
        <boxGeometry args={[0.06, 0.04, 0.55]} />
        <meshStandardMaterial color={CARBON_LIGHT} metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[rearX - 0.2, -0.12, 0.55]}>
        <boxGeometry args={[0.06, 0.04, 0.55]} />
        <meshStandardMaterial color={CARBON_LIGHT} metalness={0.4} roughness={0.4} />
      </mesh>
    </group>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. Bodywork                                                                */
/* -------------------------------------------------------------------------- */

function Bodywork({
  frontX,
  rearX,
  bodyOpacity,
  bodyTransparent,
}: {
  frontX: number
  rearX: number
  bodyOpacity: number
  bodyTransparent: boolean
}) {
  if (bodyOpacity <= 0.02) return null

  return (
    <group>
      {/* Engine cover */}
      <mesh position={[rearX + 0.65, 0, 0.58]} castShadow>
        <boxGeometry args={[0.9, 0.42, 0.28]} />
        <meshStandardMaterial
          color="#052f5f"
          metalness={0.35}
          roughness={0.4}
          transparent={bodyTransparent}
          opacity={bodyOpacity}
        />
      </mesh>
      {/* Airbox / snorkel */}
      <mesh position={[0.05, 0, 0.78]}>
        <boxGeometry args={[0.35, 0.18, 0.22]} />
        <meshStandardMaterial
          color="#031c3a"
          metalness={0.3}
          roughness={0.45}
          transparent={bodyTransparent}
          opacity={bodyOpacity}
        />
      </mesh>

      {/* Sidepods */}
      <mesh position={[0.1, 0.42, 0.28]} castShadow>
        <boxGeometry args={[1.4, 0.35, 0.35]} />
        <meshStandardMaterial
          color="#052f5f"
          metalness={0.3}
          roughness={0.42}
          transparent={bodyTransparent}
          opacity={bodyOpacity}
        />
      </mesh>
      <mesh position={[0.1, -0.42, 0.28]} castShadow>
        <boxGeometry args={[1.4, 0.35, 0.35]} />
        <meshStandardMaterial
          color="#052f5f"
          metalness={0.3}
          roughness={0.42}
          transparent={bodyTransparent}
          opacity={bodyOpacity}
        />
      </mesh>

      {/* Sidepod intakes */}
      <mesh position={[0.55, 0.42, 0.32]}>
        <boxGeometry args={[0.15, 0.28, 0.22]} />
        <meshStandardMaterial
          color="#0a1628"
          metalness={0.2}
          roughness={0.6}
          transparent={bodyTransparent}
          opacity={bodyOpacity}
        />
      </mesh>
      <mesh position={[0.55, -0.42, 0.32]}>
        <boxGeometry args={[0.15, 0.28, 0.22]} />
        <meshStandardMaterial
          color="#0a1628"
          metalness={0.2}
          roughness={0.6}
          transparent={bodyTransparent}
          opacity={bodyOpacity}
        />
      </mesh>

      {/* Nose fairing */}
      <mesh position={[frontX - 0.35, 0, 0.28]} castShadow>
        <boxGeometry args={[0.7, 0.28, 0.16]} />
        <meshStandardMaterial
          color="#052f5f"
          metalness={0.3}
          roughness={0.4}
          transparent={bodyTransparent}
          opacity={bodyOpacity}
        />
      </mesh>

      {/* Red accent stripe (flyer-inspired) */}
      <mesh position={[0.2, 0, 0.5]}>
        <boxGeometry args={[1.6, 0.04, 0.02]} />
        <meshStandardMaterial
          color="#e31837"
          metalness={0.2}
          roughness={0.45}
          transparent={bodyTransparent}
          opacity={bodyOpacity}
        />
      </mesh>
    </group>
  )
}
