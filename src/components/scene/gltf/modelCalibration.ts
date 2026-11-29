/**
 * Calibration for the Dallara DW12 IndyCar GLTF → ISO 8855 classroom frame.
 *
 * Loaded Sketchfab scene is approximately Three.js Y-up with length along Z.
 * Inside ClassroomScene's ISO root we need +X forward, +Y left, +Z up.
 *
 * Default Euler (Three 'XYZ') [π/2, π/2, 0] maps:
 *   Three (x,y,z) ≈ (lateral, up, forward) → ISO (forward, lateral, up)
 *
 * Scale 0.467 ≈ FORMULA_CAR_CONFIG.wheelbase (3.6 m) / measured model wheelbase (~7.71 units).
 * Offset seeds are from a measured single-car fit; auto bounding-box grounding
 * on first load still refines Z=0 / centering. Duplicate LODA001/CPIT001
 * assemblies are stripped (GLTFLoader renames "LODA.001" → "LODA001").
 */

export const INDYCAR_GLTF_URL = '/models/IndyCar.gltf'

/** Uniform scale applied after rotation. */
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
 * Seeded from measured fit; auto-fit on load still grounds tires to Z=0.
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

export interface BBoxSize {
  x: number
  y: number
  z: number
}
