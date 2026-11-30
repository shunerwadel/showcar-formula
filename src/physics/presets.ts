import type { ControlInputs, VehicleConfig, VehicleState } from './types'
import { DEFAULT_PASS2_CONTROLS, solveSteadyState } from './solver'

export { axlePositions, wheelCenterPositions } from './geometry'

/**
 * Default open-wheel IndyCar / formula classroom car.
 * ~3.6 m wheelbase, ~1.6 m track, 0.30 m CG height.
 */
export const FORMULA_CAR_CONFIG: VehicleConfig = {
  id: 'indycar',
  name: 'IndyCar',
  bodyStyle: 'formula',

  wheelbase: 3.6,
  frontTrack: 1.6,
  rearTrack: 1.55,

  cgPosition: [-0.15, 0, 0.3],

  tireRadius: 0.33,
  frontTireWidth: 0.305,
  rearTireWidth: 0.38,

  mass: 795,

  dragCoefficient: 1.4,
  liftCoefficient: -4.5,
  frontalArea: 1.5,
}

/**
 * LMDh Hypercar teaching preset.
 * Wheelbase 3.15 m, tracks ~1.68 m, overall width ~2.00 m,
 * mass ≥1030 kg, CG ~0.36 m, enclosed bodywork, Venturi+diffuser, ~4:1 L/D.
 */
export const HYPERCAR_CONFIG: VehicleConfig = {
  id: 'lmdh_hypercar',
  name: 'LMDh Hypercar',
  bodyStyle: 'hypercar',

  wheelbase: 3.15,
  frontTrack: 1.68,
  rearTrack: 1.68,

  // Slightly aft CG; height ~0.36 m (enclosed tub)
  cgPosition: [-0.1, 0, 0.36],

  tireRadius: 0.36,
  frontTireWidth: 0.35,
  rearTireWidth: 0.37,

  mass: 1030,

  // |CL|/CD ≈ 4 → teaching L/D near 4:1 with Venturi-heavy balance
  dragCoefficient: 1.0,
  liftCoefficient: -4.0,
  frontalArea: 1.85,
}

/** Neutral control inputs for static classroom viewing (wheels stopped). */
export const NEUTRAL_CONTROLS: ControlInputs = {
  ...DEFAULT_PASS2_CONTROLS,
  speedMps: 0,
  steeringDeg: 0,
  steeringAngleDeg: 0,
  longitudinalG: 0,
  lateralG: 0,
  throttle: 0,
  brake: 0,
  drsOpen: false,
  frontWingAngleDeg: 18,
  rearWingAngleDeg: 22,
  rideHeightMm: 40,
}

/** Static parked state at origin (speed 0 — no wheel spin). */
export const STATIC_VEHICLE_STATE: VehicleState = solveSteadyState(
  FORMULA_CAR_CONFIG,
  NEUTRAL_CONTROLS,
)
