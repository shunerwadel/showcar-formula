import { useMemo } from 'react'
import { Line, Text } from '@react-three/drei'
import * as THREE from 'three'
import type { VehicleConfig, VehicleState } from '../../physics'
import type { ModelCalibration } from './FormulaCarModel'
import { DEFAULT_CALIBRATION } from './FormulaCarModel'

export interface AeroOverlayProps {
  config: VehicleConfig
  state: VehicleState
  visible: boolean
  /** ISO offset from FormulaCarModel calibration (meters). */
  calibration?: ModelCalibration
  /** DRS open — flatter rear wake / flap cue. */
  drsOpen?: boolean
  /** Front wing AoA (deg) for upwash strength. */
  frontWingAngleDeg?: number
}

const DF_SCALE = 1 / 14000
const DRAG_SCALE = 1 / 9000

/**
 * Pass 3 aerodynamics overlay in ISO 8855.
 * Freestream relative to the car flows −X (rearward).
 * Parent ClassroomScene applies the ISO→Three root transform.
 */
export function AeroOverlay({
  config,
  state,
  visible,
  calibration = DEFAULT_CALIBRATION,
  drsOpen = false,
  frontWingAngleDeg = 18,
}: AeroOverlayProps) {
  if (!visible) return null

  const { aero } = state
  const offset = calibration.offset
  const pressureNorm = clamp01(aero.q / 4500)

  return (
    <group position={offset}>
      <FrontWingStreamlines
        speedNorm={pressureNorm}
        wingAngleDeg={frontWingAngleDeg}
        intensity={aero.frontDownforceN}
      />
      <UnderbodyVenturi
        stalled={aero.venturiStalled}
        efficiency={aero.venturiEfficiency}
        speedNorm={pressureNorm}
        intensity={aero.underbodyDownforceN}
      />
      <RearWingWake
        drsOpen={drsOpen || false}
        speedNorm={pressureNorm}
        intensity={aero.rearDownforceN}
      />

      <ForceArrows
        config={config}
        state={state}
      />

      <Text
        position={[aero.copX, 0, 0.55]}
        fontSize={0.07}
        color="#a5f3fc"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.005}
        outlineColor="#0a1628"
      >
        {`CoP  bal ${aero.aeroBalanceFrontPct.toFixed(0)}%F`}
      </Text>
    </group>
  )
}

function FrontWingStreamlines({
  speedNorm,
  wingAngleDeg,
  intensity,
}: {
  speedNorm: number
  wingAngleDeg: number
  intensity: number
}) {
  const upwash = 0.08 + (wingAngleDeg / 35) * 0.18
  const color = speedColor(speedNorm)
  const opacity = 0.35 + clamp01(intensity / 4000) * 0.45

  const paths = useMemo(() => {
    const out: [number, number, number][][] = []
    for (const y of [-0.55, -0.25, 0.25, 0.55]) {
      const pts: [number, number, number][] = []
      for (let i = 0; i <= 14; i++) {
        const t = i / 14
        const x = 2.4 - t * 1.35
        const z = 0.12 + Math.sin(t * Math.PI) * upwash * (1 - t * 0.35)
        pts.push([x, y * (1 - t * 0.15), z])
      }
      out.push(pts)
    }
    return out
  }, [upwash])

  return (
    <group>
      {paths.map((pts, i) => (
        <Line
          key={`fw-${i}`}
          points={pts}
          color={color}
          lineWidth={1.6}
          transparent
          opacity={opacity}
        />
      ))}
    </group>
  )
}

function UnderbodyVenturi({
  stalled,
  efficiency,
  speedNorm,
  intensity,
}: {
  stalled: boolean
  efficiency: number
  speedNorm: number
  intensity: number
}) {
  const paths = useMemo(() => {
    const out: [number, number, number][][] = []
    const yLanes = [-0.35, -0.12, 0.12, 0.35]
    for (const y of yLanes) {
      const pts: [number, number, number][] = []
      for (let i = 0; i <= 18; i++) {
        const t = i / 18
        const x = 1.6 - t * 3.2
        // Throat near mid-car; rise at diffuser
        const throat = Math.sin(Math.min(1, t / 0.55) * Math.PI) * 0.04 * efficiency
        const diffuser = t > 0.55 ? ((t - 0.55) / 0.45) ** 1.4 * 0.12 : 0
        let z = 0.035 - throat + diffuser
        let yy = y
        if (stalled && t > 0.25) {
          // Broken / separated flow — jagged lateral + vertical scatter
          const jag = Math.sin(t * 28 + y * 9) * 0.07 * (t - 0.25)
          z += Math.abs(jag) * 0.55 + 0.02
          yy += Math.sin(t * 17 + y * 5) * 0.09 * (t - 0.2)
        }
        pts.push([x, yy, z])
      }
      out.push(pts)
    }
    return out
  }, [efficiency, stalled])

  const color = stalled
    ? stallColor(speedNorm)
    : venturiColor(speedNorm, efficiency)
  const opacity = stalled
    ? 0.55
    : 0.3 + clamp01(intensity / 5000) * 0.5

  return (
    <group>
      {paths.map((pts, i) => (
        <Line
          key={`ub-${i}`}
          points={pts}
          color={color}
          lineWidth={stalled ? 2.2 : 1.8}
          transparent
          opacity={opacity}
          dashed={stalled}
          dashSize={0.08}
          gapSize={0.05}
        />
      ))}
      {stalled && (
        <Text
          position={[-0.2, 0, 0.22]}
          fontSize={0.065}
          color="#fb923c"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.004}
          outlineColor="#0a1628"
        >
          VENTURI STALL
        </Text>
      )}
    </group>
  )
}

function RearWingWake({
  drsOpen,
  speedNorm,
  intensity,
}: {
  drsOpen: boolean
  speedNorm: number
  intensity: number
}) {
  const paths = useMemo(() => {
    const out: [number, number, number][][] = []
    const spread = drsOpen ? 0.55 : 0.95
    const down = drsOpen ? 0.04 : 0.16
    for (const y of [-0.4, 0, 0.4]) {
      const pts: [number, number, number][] = []
      for (let i = 0; i <= 12; i++) {
        const t = i / 12
        const x = -1.7 - t * 1.8
        const z = 0.72 - t * down * (1 + t) + (drsOpen ? t * 0.02 : -t * 0.05)
        const yy = y * (1 + t * spread * 0.35)
        pts.push([x, yy, Math.max(0.05, z)])
      }
      out.push(pts)
    }
    // Flap cue stream when DRS open — flatter, less downwash
    if (drsOpen) {
      const flap: [number, number, number][] = []
      for (let i = 0; i <= 10; i++) {
        const t = i / 10
        flap.push([-1.55 - t * 1.4, 0, 0.78 - t * 0.03])
      }
      out.push(flap)
    }
    return out
  }, [drsOpen])

  const color = drsOpen ? '#94a3b8' : speedColor(speedNorm)
  const opacity = 0.3 + clamp01(intensity / 4500) * 0.45

  return (
    <group>
      {paths.map((pts, i) => (
        <Line
          key={`rw-${i}`}
          points={pts}
          color={i === paths.length - 1 && drsOpen ? '#e2e8f0' : color}
          lineWidth={drsOpen && i === paths.length - 1 ? 2.4 : 1.7}
          transparent
          opacity={opacity}
        />
      ))}
      {drsOpen && (
        <Text
          position={[-2.1, 0, 0.95]}
          fontSize={0.06}
          color="#e2e8f0"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.004}
          outlineColor="#0a1628"
        >
          DRS OPEN · FLAT WAKE
        </Text>
      )}
    </group>
  )
}

function ForceArrows({
  config,
  state,
}: {
  config: VehicleConfig
  state: VehicleState
}) {
  const { aero } = state
  const cg = config.cgPosition
  const cop: [number, number, number] = [aero.copX, 0, Math.max(0.08, cg[2] * 0.45)]
  const dfLen = Math.max(0.12, aero.totalDownforceN * DF_SCALE)
  const dragLen = Math.max(0.08, aero.totalDragN * DRAG_SCALE)

  // CoP↔CG shift marker (line in XY plane at low Z)
  const shiftPts: [number, number, number][] = [
    [cg[0], cg[1], 0.06],
    [aero.copX, 0, 0.06],
  ]

  return (
    <group>
      {/* CoP marker */}
      <mesh position={cop}>
        <sphereGeometry args={[0.045, 14, 14]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#0891b2"
          emissiveIntensity={0.4}
        />
      </mesh>

      {/* Downforce at CoP (−Z) */}
      <IsoArrow
        origin={cop}
        direction={[0, 0, -1]}
        length={dfLen}
        color="#38bdf8"
      />
      {/* Drag at CoP (−X) */}
      <IsoArrow
        origin={cop}
        direction={[-1, 0, 0]}
        length={dragLen}
        color="#f97316"
      />

      {/* Downforce at CG for CoP vs CG comparison */}
      <IsoArrow
        origin={[cg[0], cg[1], cg[2]]}
        direction={[0, 0, -1]}
        length={dfLen * 0.85}
        color="#818cf8"
      />
      <IsoArrow
        origin={[cg[0], cg[1], cg[2]]}
        direction={[-1, 0, 0]}
        length={dragLen * 0.85}
        color="#fb923c"
      />

      <Line
        points={shiftPts}
        color="#fbbf24"
        lineWidth={2}
        transparent
        opacity={0.75}
      />
      <Text
        position={[(cg[0] + aero.copX) / 2, 0.15, 0.18]}
        fontSize={0.055}
        color="#fde68a"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.004}
        outlineColor="#0a1628"
      >
        {`CoP−CG ${(aero.copX - cg[0]).toFixed(2)} m`}
      </Text>
    </group>
  )
}

/** Arrow authored in ISO; cylinder default is Y-up so we aim with quaternion. */
function IsoArrow({
  origin,
  direction,
  length,
  color,
}: {
  origin: [number, number, number]
  direction: [number, number, number]
  length: number
  color: string
}) {
  const quat = useMemo(() => {
    const dir = new THREE.Vector3(...direction).normalize()
    const q = new THREE.Quaternion()
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
    return q
  }, [direction])

  const shaft = Math.max(0.04, length - 0.06)
  return (
    <group position={origin} quaternion={quat}>
      <mesh position={[0, shaft / 2, 0]}>
        <cylinderGeometry args={[0.02, 0.022, shaft, 8]} />
        <meshStandardMaterial color={color} metalness={0.2} roughness={0.4} />
      </mesh>
      <mesh position={[0, shaft + 0.035, 0]}>
        <coneGeometry args={[0.045, 0.07, 8]} />
        <meshStandardMaterial color={color} metalness={0.2} roughness={0.4} />
      </mesh>
    </group>
  )
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v))
}

/** Blue → cyan → magenta with rising dynamic pressure. */
function speedColor(speedNorm: number): string {
  const t = clamp01(speedNorm)
  if (t < 0.45) {
    return lerpHex('#2563eb', '#22d3ee', t / 0.45)
  }
  return lerpHex('#22d3ee', '#e879f9', (t - 0.45) / 0.55)
}

function venturiColor(speedNorm: number, efficiency: number): string {
  const base = speedColor(speedNorm)
  if (efficiency > 0.85) return lerpHex(base, '#e879f9', 0.55)
  return base
}

function stallColor(speedNorm: number): string {
  return lerpHex('#fb923c', '#ef4444', clamp01(speedNorm))
}

function lerpHex(a: string, b: string, t: number): string {
  const ca = new THREE.Color(a)
  const cb = new THREE.Color(b)
  return `#${ca.lerp(cb, clamp01(t)).getHexString()}`
}
