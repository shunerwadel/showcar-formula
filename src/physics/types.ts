/**
 * Pure vehicle / classroom types.
 * ISO 8855 vehicle coordinate system:
 *   +X forward, +Y left, +Z up (Z=0 ground plane)
 *   +Roll = right side down; +Pitch = nose down; +Yaw = CCW from above (left turn)
 *
 * This module must remain free of React and Three.js imports.
 */

/** Supported vehicle body styles for multi-vehicle extensibility. */
export type BodyStyle = 'formula' | 'hypercar' | 'stock_car'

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

/**
 * Driver / classroom control inputs.
 * Pass 2 adds steady-state dynamics knobs; Pass 3 adds aero setup.
 */
export interface ControlInputs {
  /** Steering road-wheel command (deg); + = left (ISO yaw sense). Range typically −25…+25. */
  steeringDeg: number
  /** @deprecated Alias of steeringDeg for Pass 1 callers. */
  steeringAngleDeg?: number

  /** Forward speed (m/s). Classroom range ~10…85. */
  speedMps: number

  /**
   * Longitudinal acceleration in g (+accel / −brake).
   * Classroom range about −2.5…+1.2.
   */
  longitudinalG: number

  /**
   * Lateral acceleration in g (+left). May be coupled from steering for UI;
   * classroom range about −2.5…+2.5.
   */
  lateralG: number

  /** Front brake bias fraction 0.5…0.7 (50–70% front). */
  frontBrakeBias: number

  /** Throttle pedal 0..1 (Pass 1 / derived). */
  throttle: number
  /** Brake pedal 0..1 (Pass 1 / derived). */
  brake: number
  /** DRS flap open (formula cars) — dumps rear wing DF / drag. */
  drsOpen: boolean

  /** Front wing angle of attack (deg). Classroom 5…35. */
  frontWingAngleDeg: number
  /** Rear wing angle of attack (deg). Classroom 5…35. */
  rearWingAngleDeg: number
  /**
   * Static ride height (mm). Classroom 20…80.
   * Lower → more Venturi suction until stall threshold, then sharp DF drop.
   */
  rideHeightMm: number
}

/**
 * Steady-state aerodynamic teaching outputs (SI, ISO 8855).
 * Downforce magnitudes are positive when pressing the car toward the ground (−Z).
 */
export interface AeroState {
  /** Dynamic pressure q = ½ρV² (Pa). */
  q: number
  /** Front-wing downforce (N). */
  frontDownforceN: number
  /** Rear-wing downforce (N), DRS-reduced when open. */
  rearDownforceN: number
  /** Underbody / Venturi downforce (N). */
  underbodyDownforceN: number
  /** Alias of underbodyDownforceN for overlay copy. */
  venturiDownforceN: number
  /** Total downforce front+rear+underbody (N). */
  totalDownforceN: number
  /** Total aerodynamic drag (N), acts −X. */
  totalDragN: number
  /** Lift-to-drag ratio |DF| / Drag (dimensionless). */
  liftToDrag: number
  /** Aero balance % on front axle (0…100). */
  aeroBalanceFrontPct: number
  /** Center of pressure X in ISO chassis frame (m). */
  copX: number
  /** True when ride height is below Venturi stall threshold. */
  venturiStalled: boolean
  /** Normalized Venturi efficiency 0…1 (1 = peak suction). */
  venturiEfficiency: number
}

/** Per-corner tire / contact-patch steady-state quantities (SI). */
export interface TireCornerState {
  corner: CornerId
  /** Contact patch position in ISO chassis frame [x,y,z] (m), Z≈0. */
  contactPatch: [number, number, number]
  /** Vertical load Fz (N), clamped ≥ 0. */
  fz: number
  /** Longitudinal tire force Fx (N); +drive / −brake at patch. */
  fx: number
  /** Lateral tire force Fy (N), + = left (ISO). */
  fy: number
  /** Combined planar force magnitude (N). */
  fxy: number
  /** Peak grip radius μ·Fz (N). */
  gripPeak: number
  /** Utilization |Fxy| / gripPeak, 0…~1+. */
  saturation: number
  /** Slip angle α (deg); tire heading vs velocity. */
  alphaDeg: number
  /** Road-wheel heading (deg) about Z; + = left. */
  headingDeg: number
  /** Velocity heading at patch (deg) about Z. */
  velocityHeadingDeg: number
  /** Vertical tire/suspension deflection (m), + = compression. */
  deflectionM: number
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

  /** Sprung-mass heave (m), ISO +Z from static ride. */
  heaveM: number
  /** Pitch (deg), ISO + = nose down. */
  pitchDeg: number
  /** Roll (deg), ISO + = right side down. */
  rollDeg: number

  /** Ax, Ay in g (classroom HUD). */
  accelG: [number, number]
  /** Per-corner tire states FL, FR, RL, RR. */
  tires: [TireCornerState, TireCornerState, TireCornerState, TireCornerState]
  /** Vertical load share fractions summing ≈ 1. */
  loadFraction: [number, number, number, number]
  /** Pass 3 aerodynamic state (q, DF split, drag, L/D, CoP). */
  aero: AeroState
}

/** Corner abbreviations used throughout the classroom. */
export type CornerId = 'FL' | 'FR' | 'RL' | 'RR'
