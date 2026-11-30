/**
 * Back-compat IndyCar wrapper around GltfRaceCar.
 * Prefer VehicleModel / GltfRaceCar for new multi-vehicle code.
 */
import {
  GltfRaceCar,
  getWheelContactPatches,
  type GltfRaceCarProps,
} from './GltfRaceCar'
import {
  DEFAULT_CALIBRATION,
  INDYCAR_GLTF_URL,
  MODEL_OFFSET,
  MODEL_ROTATION_EULER,
  MODEL_SCALE,
  type BBoxSize,
  type ModelCalibration,
} from './gltf/modelCalibration'
import type { MeshClassification, MeshMapping } from './gltf/meshClassification'

export {
  MODEL_SCALE,
  MODEL_ROTATION_EULER,
  MODEL_OFFSET,
  DEFAULT_CALIBRATION,
  INDYCAR_GLTF_URL,
  getWheelContactPatches,
}
export type { ModelCalibration, BBoxSize, MeshClassification, MeshMapping }

export type FormulaCarModelProps = Omit<
  GltfRaceCarProps,
  'url' | 'stripSketchfabDuplicates'
>

/**
 * IndyCar (Dallara DW12) GLTF formula car.
 * Authored content is normalized into ISO 8855 via GltfRaceCar.
 */
export function FormulaCarModel(props: FormulaCarModelProps) {
  return (
    <GltfRaceCar
      {...props}
      url={INDYCAR_GLTF_URL}
      stripSketchfabDuplicates
      calibration={props.calibration ?? DEFAULT_CALIBRATION}
    />
  )
}
