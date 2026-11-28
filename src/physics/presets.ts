import type { ControlInputs, VehicleConfig, VehicleState } from './types'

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

  // Mid-axle plane origin: CG slightly aft of mid-wheelbase for rear-drive bias feel.
  // x = 0 at geometric mid-axle; front axle at +wheelbase/2, rear at -wheelbase/2.
  cgPosition: [-0.15, 0, 0.3],

  tireRadius: 0.33,
  frontTireWidth: 0.305,
  rearTireWidth: 0.38,

  mass: 795,

  dragCoefficient: 1.4,
  liftCoefficient: -4.5,
  frontalArea: 1.5,
}

/** Neutral control inputs for static classroom viewing. */
export const NEUTRAL_CONTROLS: ControlInputs = {
  steeringAngleDeg: 0,
  throttle: 0,
  brake: 0,
  drsOpen: false,
}

/** Static parked state at origin, wheels aligned. */
export const STATIC_VEHICLE_STATE: VehicleState = {
  position: [0, 0, 0],
  attitudeDeg: [0, 0, 0],
  velocity: [0, 0, 0],
  angularVelocity: [0, 0, 0],
  wheelSpinRad: [0, 0, 0, 0],
  roadWheelSteerDeg: [0, 0],
}

/** Convenience: axle X positions from a config (ISO +X forward). */
export function axlePositions(config: VehicleConfig): { frontX: number; rearX: number } {
  const half = config.wheelbase / 2
  return { frontX: half, rearX: -half }
}

/** Convenience: wheel center positions [x, y, z] for FL, FR, RL, RR. */
export function wheelCenterPositions(
  config: VehicleConfig,
): [[number, number, number], [number, number, number], [number, number, number], [number, number, number]] {
  const { frontX, rearX } = axlePositions(config)
  const z = config.tireRadius
  const fy = config.frontTrack / 2
  const ry = config.rearTrack / 2
  return [
    [frontX, fy, z], // FL (+Y left)
    [frontX, -fy, z], // FR
    [rearX, ry, z], // RL
    [rearX, -ry, z], // RR
  ]
}
