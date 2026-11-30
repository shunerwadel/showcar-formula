import type { ControlInputs, VehicleConfig, VehicleState } from './types'
import { DEFAULT_PASS2_CONTROLS, solveSteadyState } from './solver'

export { axlePositions, wheelCenterPositions } from './geometry'

/**
 * Default open-wheel formula car (~IndyCar / F1-scale teaching model).
 * Dimensions chosen for classroom clarity: ~3.6 m wheelbase, ~1.6 m track, 0.30 m CG height.
 */
export const FORMULA_CAR_CONFIG: VehicleConfig = {
  id: 'formula-default',
  name: 'Formula Classroom Car',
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
