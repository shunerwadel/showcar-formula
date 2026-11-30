/**
 * Calibration helpers for race-car GLTFs → ISO 8855 classroom frame.
 *
 * Loaded Sketchfab/Three scenes are typically Y-up with length along Z.
 * Inside ClassroomScene's ISO root we need +X forward, +Y left, +Z up.
 *
 * Default Euler (Three 'XYZ') [π/2, π/2, 0] maps:
 *   Three (x,y,z) ≈ (lateral, up, forward) → ISO (forward, lateral, up)
 */

/** IndyCar (Dallara DW12) — moved under public/models/Indycar/. */
export const INDYCAR_GLTF_URL = '/models/Indycar/IndyCar.gltf'

/** LMDh Hypercar — exact filename under public/models/Hypercar/. */
export const HYPERCAR_GLTF_URL = '/models/Hypercar/Hypercar.gltf'

/** Uniform scale applied after rotation (IndyCar calibrated). */
export const MODEL_SCALE = 0.467

/**
 * Euler radians, Three.js default order 'XYZ'.
 * Converts Sketchfab/Three Y-up (length ≈ +Z) into ISO (+X forward, +Z up).
 */
export const MODEL_ROTATION_EULER: [number, number, number] = [
  Math.PI / 2,
  Math.PI / 2,
  0,
]

/**
 * Translation in ISO meters applied after scale/rotation.
 * Seeded from measured IndyCar fit; auto-fit on load still grounds tires to Z=0.
 */
export const MODEL_OFFSET: [number, number, number] = [-0.23, 1.63, 0.01]

export interface ModelCalibration {
  scale: number
  rotation: [number, number, number]
  offset: [number, number, number]
}

export const DEFAULT_CALIBRATION: ModelCalibration = {
  scale: MODEL_SCALE,
  rotation: [...MODEL_ROTATION_EULER],
  offset: [...MODEL_OFFSET],
}

/**
 * Hypercar (Porsche 963) seed calibration.
 * Sketchfab FBX root bakes a 0.01 cm→m matrix on meter-authored mesh data,
 * leaving the loaded car ~3 cm long — scale ≈100.7 restores ~3.15 m wheelbase.
 * After Sketchfab_model * FBX the car sits ~3 cm long (0.01 bake on m-authored mesh).
 * Scale 100.67 restores ~3.15 m wheelbase. Euler XYZ [π/2, π/2, 0] maps
 * Sketchfab (+Z nose, +Y up) into ISO (+X forward, +Z up), wheels down.
 * Autofit still grounds tires to Z=0 on first load.
 */
export const HYPERCAR_DEFAULT_CALIBRATION: ModelCalibration = {
  scale: 100.67,
  rotation: [Math.PI / 2, Math.PI / 2, 0],
  offset: [0, 0, 0],
}

export interface BBoxSize {
  x: number
  y: number
  z: number
}
