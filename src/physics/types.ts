/**
 * Pure vehicle / classroom types.
 * ISO 8855 vehicle coordinate system:
 *   +X forward, +Y left, +Z up (Z=0 ground plane)
 *   +Roll = right side down; +Pitch = nose down; +Yaw = CCW from above (left turn)
 *
 * This module must remain free of React and Three.js imports.
 */

/** Supported vehicle body styles for multi-vehicle extensibility. */
export type BodyStyle = 'formula' | 'stock_car'

/** Unit system for classroom display. Internal physics values stay SI (meters, Newtons, Nm, degrees). */
export type UnitSystem = 'metric' | 'imperial'

/**
 * Parametric vehicle configuration.
 * All lengths in meters, mass in kg, angles in degrees unless noted.
 * Positions are in the ISO 8855 chassis frame (origin typically axle mid-plane / ground).
 */
export interface VehicleConfig {
  /** Unique id for lookups / multi-car scenes. */
  id: string
  /** Display name for UI. */
  name: string
  bodyStyle: BodyStyle

  /** Longitudinal distance between front and rear axle centers (m). */
  wheelbase: number
  /** Lateral distance between front tire contact-patch centers (m). */
  frontTrack: number
  /** Lateral distance between rear tire contact-patch centers (m). */
  rearTrack: number

  /**
   * Center of gravity position [x, y, z] in ISO chassis frame (m).
   * x: longitudinal from mid-axle plane (+forward), y: lateral (+left), z: height above ground.
   */
  cgPosition: [number, number, number]

  /** Nominal unloaded tire radius (m). */
  tireRadius: number
  /** Front tire section width (m). */
  frontTireWidth: number
  /** Rear tire section width (m). */
  rearTireWidth: number

  /** Total vehicle mass (kg). */
  mass: number

  /** Aerodynamic drag coefficient (CD), dimensionless counts. */
  dragCoefficient: number
  /** Aerodynamic lift/downforce coefficient (CL); negative = downforce. */
  liftCoefficient: number
  /** Reference frontal area for aero forces (m²). */
  frontalArea: number
}

/** Driver / classroom control inputs (dimensionless or degrees). */
export interface ControlInputs {
  /** Steering wheel angle (deg); + = left (ISO yaw sense). */
  steeringAngleDeg: number
  /** Throttle pedal 0..1. */
  throttle: number
  /** Brake pedal 0..1. */
  brake: number
  /** DRS flap open (formula cars). */
  drsOpen: boolean
}

/**
 * Instantaneous rigid-body vehicle state in ISO 8855.
 * Positions in meters, angles in degrees, rates in SI units.
 */
export interface VehicleState {
  /** Position of vehicle origin in ground/global frame [x, y, z] (m). */
  position: [number, number, number]
  /** Euler attitude [roll, pitch, yaw] (deg), ISO sign convention. */
  attitudeDeg: [number, number, number]
  /** Linear velocity in chassis frame [vx, vy, vz] (m/s). */
  velocity: [number, number, number]
  /** Angular velocity in chassis frame [wx, wy, wz] (rad/s). */
  angularVelocity: [number, number, number]
  /** Wheel spin angles FL, FR, RL, RR (rad) for visualization. */
  wheelSpinRad: [number, number, number, number]
  /** Road-wheel steer angles FL, FR (deg); rear typically 0. */
  roadWheelSteerDeg: [number, number]
}

/** Corner abbreviations used throughout the classroom. */
export type CornerId = 'FL' | 'FR' | 'RL' | 'RR'
