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
const PACEJKA_B = 10
const PACEJKA_C = 1.3
/** Linear cornering stiffness scale: Fy ≈ Cα · α_deg · (Fz/FzRef) before Pacejka shaping. */
const CA_PER_FZ = 0.55 // N per deg per N of Fz — ~900 N/deg at 1600 N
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

/**
 * Invert Pacejka (approx) for classroom α from a demanded Fy.
 * Uses linear start then clamps to a peak-slip band so rears can saturate.
 */
export function alphaFromFy(fyDemand: number, fz: number, mu = MU): number {
  const D = mu * Math.max(fz, 0)
  if (D <= 1e-3) return 0
  const ratio = clamp(fyDemand / D, -0.999, 0.999)
  // Invert D·sin(C·atan(B·α)) ≈ for small: D·C·B·α_rad
  const linearAlphaDeg =
    ((fyDemand / Math.max(CA_PER_FZ * Math.max(fz, 1), 1)) )
  // Blend toward peak α as we approach friction limit (~7–9° for this B,C)
  const peakAlphaDeg = 8.5
  const sat = Math.abs(ratio)
  const alphaDeg =
    (1 - sat) * linearAlphaDeg + sat * Math.sign(fyDemand || 1) * peakAlphaDeg * sat
  return clamp(alphaDeg, -12, 12)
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

  const vx = Math.max(controls.speedMps, 0.5)
  // Steady yaw rate from prescribed lateral accel (circular path).
  const yawRate = ay / vx

  /*
   * ROOT-CAUSE FIX (rear tires never saturated):
   * The previous kinematic β ≈ ay·b/V² with r = ay/V made rear patch lateral
   * velocity ≈ (ay/V)·(b − L/2) ≈ 0 when CG is near mid-axle, so α_rear ≈ 0
   * and Fy_rear ≈ 0 always. Classroom model instead distributes m·ay by axle
   * normal-load share, derives α from that demand, and sets velocity heading
   * = heading − α for overlays.
   */
  const fyTotal = m * ay
  const fzFrontAxleNow = fzFL + fzFR
  // Axle lateral demand proportional to vertical load (teaching LLTD feel).
  const fyFrontAxle =
    fzSum > 0 ? fyTotal * (fzFrontAxleNow / fzSum) : fyTotal * 0.5
  const fyRearAxle = fyTotal - fyFrontAxle

  const splitByFz = (demand: number, fzL: number, fzR: number): [number, number] => {
    const axle = fzL + fzR
    if (axle <= 1e-6) return [demand * 0.5, demand * 0.5]
    return [(fzL / axle) * demand, (fzR / axle) * demand]
  }
  const [fyFLDemand, fyFRDemand] = splitByFz(fyFrontAxle, fzFL, fzFR)
  const [fyRLDemand, fyRRDemand] = splitByFz(fyRearAxle, fzRL, fzRR)

  // Longitudinal force demand from m·ax, split by brake bias / drive (RWD)
  const fxTotal = m * ax
  let fxFL = 0
  let fxFR = 0
  let fxRL = 0
  let fxRR = 0
  if (fxTotal < -1e-6) {
    const fFront = fxTotal * controls.frontBrakeBias
    const fRear = fxTotal * (1 - controls.frontBrakeBias)
    ;[fxFL, fxFR] = splitByFz(fFront, fzFL, fzFR)
    ;[fxRL, fxRR] = splitByFz(fRear, fzRL, fzRR)
  } else if (fxTotal > 1e-6) {
    // Drive — rear biased (RWD teaching car)
    ;[fxRL, fxRR] = splitByFz(fxTotal, fzRL, fzRR)
  }

  const steers = [steerFL, steerFR, 0, 0]
  const corners = ['FL', 'FR', 'RL', 'RR'] as const
  const fxRaw = [fxFL, fxFR, fxRL, fxRR]
  const fyDemand = [fyFLDemand, fyFRDemand, fyRLDemand, fyRRDemand]

  const tires = corners.map((corner, i) => {
    const [px, py] = patches[i]
    const headingDeg = steers[i]
    const fz = fzArr[i]

    // α from lateral demand so rears get real slip under cornering / oversteer
    const alphaDeg = alphaFromFy(fyDemand[i], fz)
    // Overlay: velocity heading = wheel heading − α (ISO: +α = heading left of velocity)
    const velocityHeadingDeg = headingDeg - alphaDeg

    // Forward Pacejka from that α, then combine with Fx inside μFz
    const fyFromSlip = pacejkaFy(alphaDeg, fz)
    const sat = saturateCombined(fxRaw[i], fyFromSlip, fz)
    const deflectionM = fz / RIDE_RATE_N_PER_M

    const tire: TireCornerState = {
      corner,
      contactPatch: [px, py, 0.01],
      fz,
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

  // Body sideslip from rear axle mean velocity heading (teaching HUD / chassis v)
  const rearVelHeading =
    ((tires[2].velocityHeadingDeg + tires[3].velocityHeadingDeg) / 2) *
    (Math.PI / 180)
  const betaRad = clamp(rearVelHeading, -0.35, 0.35)
  const vy = vx * Math.tan(betaRad)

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
      // Power-on + high Ay → rear combined slip hits μ first (RWD).
      longitudinalG: 0.9,
      lateralG: 2.2,
      frontBrakeBias: 0.55,
    }),
  },
]
