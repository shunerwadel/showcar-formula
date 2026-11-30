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

function isRunningGearName(n: string): boolean {
  return (
    n.includes('tire') ||
    n.includes('wheel') ||
    n.includes('disc') ||
    n.includes('rim') ||
    n.includes('brake') ||
    n.includes('caliper') ||
    n.includes('calliper') ||
    n.includes('rotor')
  )
}

/**
 * Case-insensitive name → default classification for IndyCar DW12 + LMDh Hypercar.
 * Enclosed bodywork is X-ray capable so wheels/brakes stay visible under fenders.
 */
export function classifyMeshName(name: string): MeshClassification {
  const n = name.toLowerCase()

  // Sketchfab IndyCar mirrored/cutaway duplicate (LODA.001 → LODA001).
  if (n.includes('loda001') || n.includes('cpit001') || /loda\.?001|cpit\.?001/.test(n)) {
    return 'hidden'
  }

  const corner = detectCorner(n)
  if (corner && isRunningGearName(n)) {
    return corner
  }

  // Bare brake / disc names without corner tokens → keep solid under X-ray
  if (
    n.includes('brake') ||
    n.includes('caliper') ||
    n.includes('calliper') ||
    n.includes('rotor') ||
    (n.includes('disc') && !n.includes('bumper'))
  ) {
    return 'internal'
  }

  if (
    n.includes('body') ||
    n.includes('bonnet') ||
    n.includes('boot') ||
    n.includes('wing') ||
    n.includes('fwing') ||
    n.includes('bumper') ||
    n.includes('mirror') ||
    n.includes('light') ||
    n.includes('paint') ||
    n.includes('badge') ||
    // Enclosed hypercar / Porsche 963 bodywork
    n.includes('fender') ||
    n.includes('door') ||
    n.includes('glass') ||
    n.includes('window') ||
    n.includes('canopy') ||
    n.includes('roof') ||
    n.includes('hood') ||
    n.includes('trunk') ||
    n.includes('splitter') ||
    n.includes('diffuser') ||
    n.includes('skirt') ||
    n.includes('shell') ||
    n.includes('cover') ||
    n.includes('panel') ||
    n.includes('fairing') ||
    n.includes('nose') ||
    n.includes('tail') ||
    n.includes('grille') ||
    n.includes('carbon') ||
    n.includes('coloured') ||
    n.includes('colored') ||
    n.includes('textured') ||
    n.includes('base_geo') ||
    n.includes('base_material')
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
    n.includes('foam') ||
    n.includes('cage') ||
    n.includes('tub') ||
    n.includes('frame')
  ) {
    return 'internal'
  }

  // Brand / program defaults → bodywork (X-ray capable)
  if (
    n.includes('dallara') ||
    n.includes('dw12') ||
    n.includes('hypercar') ||
    n.includes('lmdh') ||
    n.includes('porsche') ||
    n.includes('963')
  ) {
    return 'bodywork'
  }

  return 'internal'
}

function detectCorner(
  n: string,
): 'wheel_fl' | 'wheel_fr' | 'wheel_rl' | 'wheel_rr' | null {
  // Porsche 963 export: "3DWheel Front L", "Calliper Front R", etc.
  if (/front\s*l\b/.test(n) || n.includes('front l') || n.includes('front_l')) {
    return 'wheel_fl'
  }
  if (/front\s*r\b/.test(n) || n.includes('front r') || n.includes('front_r')) {
    return 'wheel_fr'
  }
  if (/rear\s*l\b/.test(n) || n.includes('rear l') || n.includes('rear_l')) {
    return 'wheel_rl'
  }
  if (/rear\s*r\b/.test(n) || n.includes('rear r') || n.includes('rear_r')) {
    return 'wheel_rr'
  }

  // IndyCar DW12: LF/RF/LR/RR tokens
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
