/**
 * Multi-vehicle registry for the race engineering classroom.
 * Pure data + physics configs — no React / Three imports.
 */

import type { VehicleConfig } from '../physics'
import { FORMULA_CAR_CONFIG, HYPERCAR_CONFIG } from '../physics'
import type { MeshMapping } from '../components/scene/gltf/meshClassification'
import {
  HYPERCAR_DEFAULT_CALIBRATION,
  HYPERCAR_GLTF_URL,
  INDYCAR_GLTF_URL,
  MODEL_OFFSET,
  MODEL_ROTATION_EULER,
  MODEL_SCALE,
} from '../components/scene/gltf/modelCalibration'

/** Extensible vehicle id union — add new ids here as cars ship. */
export type VehicleId = 'indycar' | 'lmdh_hypercar'

export interface ModelAssetDefinition {
  url: string
  defaultScale: number
  defaultRotationEuler: [number, number, number]
  defaultOffset: [number, number, number]
  wheelSpinAxisFlip: boolean
  /** Optional baked mesh classification from Mesh Inspector / Copy Mapping. */
  savedMeshAssignments: MeshMapping
}

export interface VehicleDefinition {
  id: VehicleId
  label: string
  physicsConfig: VehicleConfig
  modelAsset: ModelAssetDefinition
}

/**
 * IndyCar saved mesh assignments from the calibrated DW12 Mesh Inspector.
 * Keys are parent assembly names used by FormulaCarModel / GltfRaceCar.
 */
const INDYCAR_SAVED_MESH_ASSIGNMENTS: MeshMapping = {
  // Classification is also derived at runtime via classifyMeshName;
  // empty object means "use classifier defaults". Non-empty overrides win.
}

/**
 * Hypercar seed — empty until Mesh Inspector / autofit captures names.
 * Enclosed bodywork keywords are classified as bodywork so X-ray reveals
 * wheels/brakes under fenders.
 */
const HYPERCAR_SAVED_MESH_ASSIGNMENTS: MeshMapping = {}

export const VEHICLE_REGISTRY: Record<VehicleId, VehicleDefinition> = {
  indycar: {
    id: 'indycar',
    label: 'IndyCar',
    physicsConfig: FORMULA_CAR_CONFIG,
    modelAsset: {
      url: INDYCAR_GLTF_URL,
      defaultScale: MODEL_SCALE,
      defaultRotationEuler: [...MODEL_ROTATION_EULER],
      defaultOffset: [...MODEL_OFFSET],
      wheelSpinAxisFlip: false,
      savedMeshAssignments: INDYCAR_SAVED_MESH_ASSIGNMENTS,
    },
  },
  lmdh_hypercar: {
    id: 'lmdh_hypercar',
    label: 'LMDh Hypercar',
    physicsConfig: HYPERCAR_CONFIG,
    modelAsset: {
      url: HYPERCAR_GLTF_URL,
      defaultScale: HYPERCAR_DEFAULT_CALIBRATION.scale,
      defaultRotationEuler: [...HYPERCAR_DEFAULT_CALIBRATION.rotation],
      defaultOffset: [...HYPERCAR_DEFAULT_CALIBRATION.offset],
      wheelSpinAxisFlip: false,
      savedMeshAssignments: HYPERCAR_SAVED_MESH_ASSIGNMENTS,
    },
  },
}

export const DEFAULT_VEHICLE_ID: VehicleId = 'indycar'

export const VEHICLE_LIST: VehicleDefinition[] = [
  VEHICLE_REGISTRY.indycar,
  VEHICLE_REGISTRY.lmdh_hypercar,
]

export function getVehicle(id: VehicleId): VehicleDefinition {
  return VEHICLE_REGISTRY[id]
}

export function isVehicleId(value: string): value is VehicleId {
  return value === 'indycar' || value === 'lmdh_hypercar'
}

/** Build ModelCalibration-shaped seed from a registry modelAsset. */
export function calibrationFromAsset(asset: ModelAssetDefinition): {
  scale: number
  rotation: [number, number, number]
  offset: [number, number, number]
} {
  return {
    scale: asset.defaultScale,
    rotation: [...asset.defaultRotationEuler],
    offset: [...asset.defaultOffset],
  }
}
