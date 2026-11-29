import type { VehicleConfig } from './types'

/** Axle X positions from a config (ISO +X forward). */
export function axlePositions(config: VehicleConfig): { frontX: number; rearX: number } {
  const half = config.wheelbase / 2
  return { frontX: half, rearX: -half }
}

/** Wheel center positions [x, y, z] for FL, FR, RL, RR. */
export function wheelCenterPositions(
  config: VehicleConfig,
): [
  [number, number, number],
  [number, number, number],
  [number, number, number],
  [number, number, number],
] {
  const { frontX, rearX } = axlePositions(config)
  const z = config.tireRadius
  const fy = config.frontTrack / 2
  const ry = config.rearTrack / 2
  return [
    [frontX, fy, z],
    [frontX, -fy, z],
    [rearX, ry, z],
    [rearX, -ry, z],
  ]
}
