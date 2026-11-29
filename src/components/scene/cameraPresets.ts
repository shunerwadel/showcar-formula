export type CameraPresetId =
  | 'isometric'
  | 'frontSuspension'
  | 'rearAero'
  | 'topDown'
  | 'sidePitch'

export interface CameraPreset {
  id: CameraPresetId
  label: string
  shortcut: string
  /** Camera position in Three.js world space (after ISO→Three root transform). */
  position: [number, number, number]
  /** Look-at target in Three.js world space. */
  target: [number, number, number]
}

/**
 * Camera presets authored in Three.js Y-up world space.
 * The vehicle lives under an ISO root rotated [-π/2, 0, 0], so:
 *   ISO +X (forward) → Three +X
 *   ISO +Y (left)    → Three −Z
 *   ISO +Z (up)      → Three +Y
 */
export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'isometric',
    label: 'Isometric Overview',
    shortcut: '1',
    position: [5.5, 3.8, 5.2],
    target: [0, 0.35, 0],
  },
  {
    id: 'frontSuspension',
    label: 'Front Suspension & Wing',
    shortcut: '2',
    position: [4.2, 1.1, 1.6],
    target: [1.6, 0.25, 0],
  },
  {
    id: 'rearAero',
    label: 'Rear Diffuser & Aero',
    shortcut: '3',
    position: [-4.4, 1.0, 1.8],
    target: [-1.5, 0.2, 0],
  },
  {
    id: 'topDown',
    label: 'Top-Down Yaw / Slip',
    shortcut: '4',
    position: [0.2, 8.5, 0.05],
    target: [0, 0, 0],
  },
  {
    id: 'sidePitch',
    label: 'Side Pitch & Ride Height',
    shortcut: '5',
    position: [0.4, 1.2, 6.2],
    target: [0, 0.35, 0],
  },
]

export function getCameraPreset(id: CameraPresetId): CameraPreset {
  const preset = CAMERA_PRESETS.find((p) => p.id === id)
  if (!preset) {
    throw new Error(`Unknown camera preset: ${id}`)
  }
  return preset
}
