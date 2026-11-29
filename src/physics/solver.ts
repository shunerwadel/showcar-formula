/**
 * Steady-state vehicle dynamics solver for Pass 2 classroom demos.
 * Pure TypeScript — zero React / Three.js imports.
 *
 * ISO 8855: +X forward, +Y left, +Z up;
 * +Roll = right side down; +Pitch = nose down; +Yaw = CCW (left).
 */

import type {
  ControlInputs,
  TireCornerState,
  VehicleConfig,
  VehicleState,
} from './types'
import { wheelCenterPositions } from './geometry'

const G = 9.80665

/** Classroom tire / chassis teaching constants (not full multi-body). */
const MU = 1.65
const CORNERING_STIFFNESS_PER_N = 0.12 // deg⁻¹ scale into Pacejka B·C product feel
const PACEJKA_B = 10
const PACEJKA_C = 1.3
const RIDE_RATE_N_PER_M = 120_000 // total heave-ish stiffness for deflection viz
const ROLL_GAIN_DEG_PER_G = 2.8
const PITCH_GAIN_DEG_PER_G = 1.6
const HEAVE_GAIN_M_PER_G = 0.004
const ACKERMANN_FACTOR = 0.55

export const CONTROL_LIMITS = {
  speedMps: { min: 10, max: 85 },
  steeringDeg: { min: -25, max: 25 },
  longitudinalG: { min: -2.5, max: 1.2 },
  lateralG: { min: -2.5, max: 2.5 },
  frontBrakeBias: { min: 0.5, max: 0.7 },
} as const

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}

/** Normalize Pass 1 / Pass 2 control shapes into a complete ControlInputs. */
export function normalizeControls(
  partial: Partial<ControlInputs> & {
    steeringAngleDeg?: number
  },
): ControlInputs {
  const steeringDeg = clamp(
    partial.steeringDeg ?? partial.steeringAngleDeg ?? 0,
    CONTROL_LIMITS.steeringDeg.min,
    CONTROL_LIMITS.steeringDeg.max,
  )
  const speedMps = clamp(
    partial.speedMps ?? 25,
    CONTROL_LIMITS.speedMps.min,
    CONTROL_LIMITS.speedMps.max,
  )
  const longitudinalG = clamp(
    partial.longitudinalG ?? 0,
    CONTROL_LIMITS.longitudinalG.min,
    CONTROL_LIMITS.longitudinalG.max,
  )
  // Couple lateral g from steering when caller omits it (intuitive classroom sliders).
  const coupledLat =
    partial.lateralG !== undefined
      ? partial.lateralG
      : coupleLateralG(steeringDeg, speedMps)
  const lateralG = clamp(
    coupledLat,
    CONTROL_LIMITS.lateralG.min,
    CONTROL_LIMITS.lateralG.max,
  )
  const frontBrakeBias = clamp(
    partial.frontBrakeBias ?? 0.58,
    CONTROL_LIMITS.frontBrakeBias.min,
    CONTROL_LIMITS.frontBrakeBias.max,
  )

  const throttle =
    partial.throttle ??
    (longitudinalG > 0 ? clamp(longitudinalG / 1.2, 0, 1) : 0)
  const brake =
    partial.brake ??
    (longitudinalG < 0 ? clamp(-longitudinalG / 2.5, 0, 1) : 0)

  return {
    steeringDeg,
    steeringAngleDeg: steeringDeg,
    speedMps,
    longitudinalG,
    lateralG,
    frontBrakeBias,
    throttle,
    brake,
    drsOpen: partial.drsOpen ?? false,
  }
}

/**
 * Approximate steady lateral g from steer + speed for classroom coupling.
 * Caps near μ and fades at low speed.
 */
export function coupleLateralG(steeringDeg: number, speedMps: number): number {
  const speedFactor = clamp((speedMps - 8) / 40, 0, 1)
  const raw = (steeringDeg / 25) * 2.2 * speedFactor
  return clamp(raw, CONTROL_LIMITS.lateralG.min, CONTROL_LIMITS.lateralG.max)
}

/** Pacejka-style pure-slip lateral: D·sin(C·atan(B·α_rad)). */
export function pacejkaFy(alphaDeg: number, fz: number, mu = MU): number {
  const D = mu * Math.max(fz, 0)
  if (D <= 0) return 0
  const alphaRad = (alphaDeg * Math.PI) / 180
  return D * Math.sin(PACEJKA_C * Math.atan(PACEJKA_B * alphaRad))
}

/** Combined-slip saturation: scale Fx,Fy to lie inside μFz circle. */
export function saturateCombined(
  fx: number,
  fy: number,
  fz: number,
  mu = MU,
): { fx: number; fy: number; fxy: number; gripPeak: number; saturation: number } {
  const gripPeak = mu * Math.max(fz, 0)
  const fxy = Math.hypot(fx, fy)
  if (gripPeak <= 1e-6) {
    return { fx: 0, fy: 0, fxy: 0, gripPeak: 0, saturation: 0 }
  }
  if (fxy <= gripPeak) {
    return { fx, fy, fxy, gripPeak, saturation: fxy / gripPeak }
  }
  const s = gripPeak / fxy
  return {
    fx: fx * s,
    fy: fy * s,
    fxy: gripPeak,
    gripPeak,
    saturation: 1,
  }
}

/** Ackermann front steer: inner wheel steers more on a left (+) turn. */
export function ackermannSteer(
  steerDeg: number,
  wheelbase: number,
  track: number,
): [number, number] {
  if (Math.abs(steerDeg) < 1e-4) return [0, 0]
  const sign = Math.sign(steerDeg)
  const avg = Math.abs(steerDeg) * (Math.PI / 180)
  // Turn radius to mid-axle from bicycle average steer
  const R = wheelbase / Math.tan(avg)
  const inner = Math.atan(wheelbase / Math.max(0.5, R - sign * (track / 2) * ACKERMANN_FACTOR))
  const outer = Math.atan(wheelbase / Math.max(0.5, R + sign * (track / 2) * ACKERMANN_FACTOR))
  const innerDeg = (inner * 180) / Math.PI
  const outerDeg = (outer * 180) / Math.PI
  // +steer = left: FL is inner on left turn
  if (sign > 0) {
    return [sign * innerDeg, sign * outerDeg] // FL, FR
  }
  return [sign * outerDeg, sign * innerDeg]
}

/**
 * Solve steady-state vehicle / tire state for the classroom.
 */
export function solveSteadyState(
  config: VehicleConfig,
  rawControls: Partial<ControlInputs>,
): VehicleState {
  const controls = normalizeControls(rawControls)
  const patches = wheelCenterPositions(config).map(
    ([x, y]) => [x, y, 0] as [number, number, number],
  )

  const m = config.mass
  const weight = m * G
  const h = config.cgPosition[2]
  const L = config.wheelbase
  // Static axle weights from CG longitudinal position (x=0 mid-axle; +forward).
  // Rear share increases when CG is aft (cg.x < 0).
  const a = L / 2 + config.cgPosition[0] // distance CG → front axle (along −X from front)
  const b = L / 2 - config.cgPosition[0] // distance CG → rear axle
  const wFront = weight * (b / L)
  const wRear = weight * (a / L)

  const ax = controls.longitudinalG * G
  const ay = controls.lateralG * G

  // Aero downforce (~½ρV²·|CL|·A); CL negative → downforce magnitude
  const rho = 1.225
  const q = 0.5 * rho * controls.speedMps ** 2
  const downforce = q * Math.abs(config.liftCoefficient) * config.frontalArea
  const aeroFront = downforce * 0.42
  const aeroRear = downforce * 0.58

  // Longitudinal load transfer: braking (−ax) → front; accel → rear
  const longTransfer = (m * ax * h) / L
  let fzFrontAxle = wFront + aeroFront - longTransfer
  let fzRearAxle = wRear + aeroRear + longTransfer

  // Lateral load transfer (simplified LLTD ~ 55% front)
  const lltdFront = 0.55
  const latTransferTotal = (m * Math.abs(ay) * h) / ((config.frontTrack + config.rearTrack) / 2)
  const latFront = latTransferTotal * lltdFront
  const latRear = latTransferTotal * (1 - lltdFront)
  // +ay (left) → load to outside = right (−Y) = FR/RR
  const toRight = ay >= 0 ? 1 : -1

  // FL, FR, RL, RR
  let fzFL = fzFrontAxle / 2 - toRight * (latFront / 2)
  let fzFR = fzFrontAxle / 2 + toRight * (latFront / 2)
  let fzRL = fzRearAxle / 2 - toRight * (latRear / 2)
  let fzRR = fzRearAxle / 2 + toRight * (latRear / 2)

  fzFL = Math.max(0, fzFL)
  fzFR = Math.max(0, fzFR)
  fzRL = Math.max(0, fzRL)
  fzRR = Math.max(0, fzRR)

  const fzArr = [fzFL, fzFR, fzRL, fzRR] as const
  const fzSum = fzFL + fzFR + fzRL + fzRR || 1

  // Attitude — brief: left turn (+latG) → body rolls right → negative ISO roll for teaching viz
  const rollDeg = -controls.lateralG * ROLL_GAIN_DEG_PER_G
  // Pitch: +ISO = nose down → dive under braking (−longG) is +pitch; squat under accel is −pitch
  const pitchDeg = -controls.longitudinalG * PITCH_GAIN_DEG_PER_G
  const heaveM = -Math.abs(controls.longitudinalG) * HEAVE_GAIN_M_PER_G

  const [steerFL, steerFR] = ackermannSteer(
    controls.steeringDeg,
    config.wheelbase,
    config.frontTrack,
  )

  // Chassis velocity: mostly +X; small +Y from lateral accel / yaw rate approx
  const vx = Math.max(controls.speedMps, 0.5)
  // β ≈ ay * (b/V²) bicycle — keep small for overlays
  const betaRad = clamp(ay * b / (vx * vx + 1), -0.25, 0.25)
  const vy = vx * Math.tan(betaRad)
  const yawRate = ay / vx // rad/s steady

  // Longitudinal force demand from m·ax, split by brake bias / drive (RWD)
  const fxTotal = m * ax
  let fxFL = 0
  let fxFR = 0
  let fxRL = 0
  let fxRR = 0
  if (fxTotal < 0) {
    // Braking
    const fFront = fxTotal * controls.frontBrakeBias
    const fRear = fxTotal * (1 - controls.frontBrakeBias)
    const fShare = (fz: number, axle: number) => (axle > 0 ? (fz / axle) * 1 : 0.5)
    fxFL = fFront * fShare(fzFL, fzFL + fzFR)
    fxFR = fFront * fShare(fzFR, fzFL + fzFR)
    fxRL = fRear * fShare(fzRL, fzRL + fzRR)
    fxRR = fRear * fShare(fzRR, fzRL + fzRR)
  } else {
    // Drive — rear biased
    fxRL = fxTotal * 0.5
    fxRR = fxTotal * 0.5
  }

  const steers = [steerFL, steerFR, 0, 0]
  const corners = ['FL', 'FR', 'RL', 'RR'] as const
  const fxRaw = [fxFL, fxFR, fxRL, fxRR]

  const tires = corners.map((corner, i) => {
    const [px, py] = patches[i]
    const headingDeg = steers[i]
    // Velocity at patch: v + ω × r
    const vPatchX = vx - yawRate * py
    const vPatchY = vy + yawRate * px
    const velocityHeadingDeg = (Math.atan2(vPatchY, vPatchX) * 180) / Math.PI
    const alphaDeg = headingDeg - velocityHeadingDeg
    // Soften alpha with cornering stiffness feel then Pacejka
    const alphaEff = alphaDeg * CORNERING_STIFFNESS_PER_N * 8
    let fy = pacejkaFy(alphaEff, fzArr[i])
    // Sign: +alpha (heading left of velocity) → +Fy (left)
    const sat = saturateCombined(fxRaw[i], fy, fzArr[i])
    const deflectionM = fzArr[i] / RIDE_RATE_N_PER_M

    const tire: TireCornerState = {
      corner,
      contactPatch: [px, py, 0.01],
      fz: fzArr[i],
      fx: sat.fx,
      fy: sat.fy,
      fxy: sat.fxy,
      gripPeak: sat.gripPeak,
      saturation: sat.saturation,
      alphaDeg,
      headingDeg,
      velocityHeadingDeg,
      deflectionM,
    }
    return tire
  }) as VehicleState['tires']

  return {
    position: [0, 0, 0],
    attitudeDeg: [rollDeg, pitchDeg, 0],
    velocity: [vx, vy, 0],
    angularVelocity: [0, 0, yawRate],
    wheelSpinRad: [0, 0, 0, 0],
    roadWheelSteerDeg: [steerFL, steerFR],
    heaveM,
    pitchDeg,
    rollDeg,
    accelG: [controls.longitudinalG, controls.lateralG],
    tires,
    loadFraction: [
      fzFL / fzSum,
      fzFR / fzSum,
      fzRL / fzSum,
      fzRR / fzSum,
    ],
  }
}

/** Default Pass 2 classroom controls (rolling mid-speed, straight). */
export const DEFAULT_PASS2_CONTROLS: ControlInputs = normalizeControls({
  speedMps: 40,
  steeringDeg: 0,
  longitudinalG: 0,
  lateralG: 0,
  frontBrakeBias: 0.58,
})

export type DynamicsPresetId =
  | 'heavyBraking'
  | 'midCorner'
  | 'trailBraking'
  | 'oversteer'

export interface DynamicsPreset {
  id: DynamicsPresetId
  label: string
  controls: ControlInputs
}

export const DYNAMICS_PRESETS: DynamicsPreset[] = [
  {
    id: 'heavyBraking',
    label: 'Straight-Line Heavy Braking',
    controls: normalizeControls({
      speedMps: 70,
      steeringDeg: 0,
      longitudinalG: -2.2,
      lateralG: 0,
      frontBrakeBias: 0.62,
    }),
  },
  {
    id: 'midCorner',
    label: 'Mid-Corner Steady State',
    controls: normalizeControls({
      speedMps: 45,
      steeringDeg: 12,
      longitudinalG: 0,
      lateralG: 1.6,
      frontBrakeBias: 0.58,
    }),
  },
  {
    id: 'trailBraking',
    label: 'Trail-Braking Turn-In',
    controls: normalizeControls({
      speedMps: 50,
      steeringDeg: 10,
      longitudinalG: -1.1,
      lateralG: 1.2,
      frontBrakeBias: 0.6,
    }),
  },
  {
    id: 'oversteer',
    label: 'Oversteer / Rear Saturation',
    controls: normalizeControls({
      speedMps: 55,
      steeringDeg: 8,
      longitudinalG: 0.35,
      lateralG: 1.85,
      frontBrakeBias: 0.55,
    }),
  },
]
