export type MeshClassification =
  | 'bodywork'
  | 'internal'
  | 'wheel_fl'
  | 'wheel_fr'
  | 'wheel_rl'
  | 'wheel_rr'
  | 'hidden'

export const MESH_CLASSIFICATION_OPTIONS: {
  value: MeshClassification
  label: string
}[] = [
  { value: 'bodywork', label: 'Bodywork X-Ray' },
  { value: 'internal', label: 'Internal / Solid' },
  { value: 'wheel_fl', label: 'Wheel FL' },
  { value: 'wheel_fr', label: 'Wheel FR' },
  { value: 'wheel_rl', label: 'Wheel RL' },
  { value: 'wheel_rr', label: 'Wheel RR' },
  { value: 'hidden', label: 'Hidden' },
]

export type MeshMapping = Record<string, MeshClassification>

/** Parts that participate in front road-wheel steer pivots. */
export function isFrontSteeringClass(c: MeshClassification): boolean {
  return c === 'wheel_fl' || c === 'wheel_fr'
}

export function isWheelClass(
  c: MeshClassification,
): c is 'wheel_fl' | 'wheel_fr' | 'wheel_rl' | 'wheel_rr' {
  return (
    c === 'wheel_fl' ||
    c === 'wheel_fr' ||
    c === 'wheel_rl' ||
    c === 'wheel_rr'
  )
}

/**
 * Case-insensitive name → default classification for the Dallara DW12 export.
 * Duplicate `.001` disc meshes are hidden (mirrored ghosts); `.001` body halves stay bodywork.
 */
export function classifyMeshName(name: string): MeshClassification {
  const n = name.toLowerCase()

  // Sketchfab export includes a second mirrored/cutaway car as *.001 assemblies.
  // Three.js GLTFLoader strips the dot, so "LODA.001_29" becomes "LODA001_29".
  if (/\d*001_?\d*$/.test(n) || n.includes('loda001') || n.includes('cpit001')) {
    return 'hidden'
  }

  const corner = detectCorner(n)
  if (
    corner &&
    (n.includes('tire') ||
      n.includes('wheel') ||
      n.includes('disc') ||
      n.includes('rim'))
  ) {
    return corner
  }

  if (
    n.includes('body') ||
    n.includes('bonnet') ||
    n.includes('boot') ||
    n.includes('wing') ||
    n.includes('fwing') ||
    n.includes('bumper') ||
    n.includes('mirror') ||
    n.includes('lights') ||
    n.includes('paint') ||
    n.includes('badge')
  ) {
    return 'bodywork'
  }

  if (
    n.includes('chassis') ||
    n.includes('suspension') ||
    n.includes('interior') ||
    n.includes('cockpit') ||
    n.includes('cpit') ||
    n.includes('steering') ||
    n.includes('engine') ||
    n.includes('gearbox') ||
    n.includes('foam')
  ) {
    return 'internal'
  }

  // Default: treat unknown named assemblies as bodywork (X-ray capable)
  if (n.includes('dallara') || n.includes('dw12')) {
    return 'bodywork'
  }

  return 'internal'
}

function detectCorner(
  n: string,
): 'wheel_fl' | 'wheel_fr' | 'wheel_rl' | 'wheel_rr' | null {
  // Prefer explicit LF/RF/LR/RR tokens used by this asset
  if (/(?:^|_|[^a-z])lf(?:[^a-z]|$)/.test(n) || n.includes('_lf_') || n.endsWith('_lf')) {
    return 'wheel_fl'
  }
  if (/(?:^|_|[^a-z])rf(?:[^a-z]|$)/.test(n) || n.includes('_rf_') || n.endsWith('_rf')) {
    return 'wheel_fr'
  }
  if (/(?:^|_|[^a-z])lr(?:[^a-z]|$)/.test(n) || n.includes('_lr_') || n.endsWith('_lr')) {
    return 'wheel_rl'
  }
  if (/(?:^|_|[^a-z])rr(?:[^a-z]|$)/.test(n) || n.includes('_rr_') || n.endsWith('_rr')) {
    // bumper_rr is rear bumper, not a wheel — caller checks tire/wheel/disc first
    return 'wheel_rr'
  }
  if (n.includes('fl') && (n.includes('tire') || n.includes('wheel') || n.includes('disc'))) {
    return 'wheel_fl'
  }
  if (n.includes('fr') && (n.includes('tire') || n.includes('wheel') || n.includes('disc'))) {
    return 'wheel_fr'
  }
  if (n.includes('rl') && (n.includes('tire') || n.includes('wheel') || n.includes('disc'))) {
    return 'wheel_rl'
  }
  return null
}

/** Build initial mapping from an object name list (mesh or parent assembly names). */
export function buildDefaultMapping(names: string[]): MeshMapping {
  const mapping: MeshMapping = {}
  for (const name of names) {
    mapping[name] = classifyMeshName(name)
  }
  return mapping
}
