import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { SkeletonUtils } from 'three-stdlib'
import type { VehicleConfig } from '../../physics'
import { wheelCenterPositions } from '../../physics'
import {
  DEFAULT_CALIBRATION,
  INDYCAR_GLTF_URL,
  MODEL_OFFSET,
  MODEL_ROTATION_EULER,
  MODEL_SCALE,
  type BBoxSize,
  type ModelCalibration,
} from './gltf/modelCalibration'
import {
  buildDefaultMapping,
  isFrontSteeringClass,
  isWheelClass,
  type MeshClassification,
  type MeshMapping,
} from './gltf/meshClassification'

export {
  MODEL_SCALE,
  MODEL_ROTATION_EULER,
  MODEL_OFFSET,
  DEFAULT_CALIBRATION,
  INDYCAR_GLTF_URL,
}
export type { ModelCalibration, BBoxSize, MeshClassification, MeshMapping }

export interface FormulaCarModelProps {
  config: VehicleConfig
  /** Bodywork opacity 0..1 — 1 solid, mid X-ray, near 0 cutaway. */
  bodyOpacity?: number
  /** Show DRS flap raised (procedural hook; GLTF has no separate DRS mesh). */
  drsOpen?: boolean
  /** Front road-wheel steer (deg), ISO + = left — used when steerFL/FR omitted. */
  steerDeg?: number
  /** Optional Ackermann pair [FL, FR] (deg). */
  steerFLDeg?: number
  steerFRDeg?: number
  /** Wheel spin angle (rad) applied to all corners. */
  wheelSpinRad?: number
  /** Pass 2–4: heave of sprung mass (m), ISO +Z. */
  heave?: number
  /** Pass 2–4: pitch (deg), ISO + = nose down. */
  pitchDeg?: number
  /** Pass 2–4: roll (deg), ISO + = right side down. */
  rollDeg?: number
  /** Flip wheel spin axis (Mesh Inspector). */
  flipSpinAxis?: boolean
  /** Live calibration from Model Setup inspector. */
  calibration?: ModelCalibration
  /** Optional overrides for mesh classification. */
  meshMapping?: MeshMapping
  /** Fires when clone is ready with mesh names + measured bbox (ISO meters). */
  onModelInfo?: (info: {
    meshNames: string[]
    mapping: MeshMapping
    bbox: BBoxSize
    autoOffset: [number, number, number]
  }) => void
}

type Corner = 'FL' | 'FR' | 'RL' | 'RR'

const CORNER_FROM_CLASS: Record<string, Corner> = {
  wheel_fl: 'FL',
  wheel_fr: 'FR',
  wheel_rl: 'RL',
  wheel_rr: 'RR',
}

/**
 * Wheel contact patches on Z=0 from FORMULA_CAR_CONFIG geometry.
 * Order: FL, FR, RL, RR in ISO meters.
 */
export function getWheelContactPatches(
  config: VehicleConfig,
): [
  [number, number, number],
  [number, number, number],
  [number, number, number],
  [number, number, number],
] {
  const centers = wheelCenterPositions(config)
  return centers.map(([x, y]) => [x, y, 0] as [number, number, number]) as [
    [number, number, number],
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ]
}

interface PreparedGltf {
  root: THREE.Group
  meshEntries: { name: string; mesh: THREE.Mesh }[]
  wheelPivots: Record<
    Corner,
    { steer: THREE.Group; spin: THREE.Group; baseQuat: THREE.Quaternion }
  >
  /** Rear-wing DRS flap pivot (GLTF ROAD_WING trailing element), if found. */
  drsFlap: {
    pivot: THREE.Group
    closedQuat: THREE.Quaternion
  } | null
  defaultMapping: MeshMapping
}

/**
 * IndyCar (Dallara DW12) GLTF formula car.
 * Authored content is normalized into ISO 8855 via an inner group so the
 * ClassroomScene ISO root transform remains the single Three.js frame bridge.
 */
export function FormulaCarModel({
  config,
  bodyOpacity = 1,
  drsOpen = false,
  steerDeg = 0,
  steerFLDeg,
  steerFRDeg,
  wheelSpinRad = 0,
  heave = 0,
  pitchDeg = 0,
  rollDeg = 0,
  flipSpinAxis = false,
  calibration = DEFAULT_CALIBRATION,
  meshMapping,
  onModelInfo,
}: FormulaCarModelProps) {
  const gltf = useGLTF(INDYCAR_GLTF_URL)
  const normalizeRef = useRef<THREE.Group>(null)
  const prepared = useMemo(() => prepareGltf(gltf.scene), [gltf.scene])
  const mapping =
    meshMapping && Object.keys(meshMapping).length > 0
      ? meshMapping
      : prepared.defaultMapping
  const autoApplied = useRef(false)
  const infoSent = useRef(false)

  // Apply classification + bodywork materials whenever mapping/opacity changes
  useLayoutEffect(() => {
    applyClassification(prepared, mapping, bodyOpacity)
  }, [prepared, mapping, bodyOpacity])

  // Auto bounding-box fit once: ground tires on Z=0, center X/Y; report info
  useLayoutEffect(() => {
    const group = normalizeRef.current
    if (!group || autoApplied.current) return

    const isoBox = measureIsoBox(group, calibration.scale, calibration.rotation, [
      0, 0, 0,
    ])
    if (isoBox.isEmpty()) return

    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    isoBox.getSize(size)
    isoBox.getCenter(center)

    // Offset so ISO center X/Y = 0 and min Z = 0 (tires on ground).
    const autoOffset: [number, number, number] = [
      -center.x,
      -center.y,
      -isoBox.min.z,
    ]

    autoApplied.current = true

    if (!infoSent.current) {
      infoSent.current = true
      onModelInfo?.({
        meshNames: [...new Set(prepared.meshEntries.map((e) => e.name))],
        mapping: prepared.defaultMapping,
        bbox: { x: size.x, y: size.y, z: size.z },
        autoOffset,
      })
    }
  }, [prepared, calibration, onModelInfo, mapping, bodyOpacity])

  // Refresh bbox readout when calibration / visibility changes.
  useEffect(() => {
    const group = normalizeRef.current
    if (!group || !onModelInfo || !autoApplied.current) return
    const isoBox = measureIsoBox(
      group,
      calibration.scale,
      calibration.rotation,
      calibration.offset,
    )
    if (isoBox.isEmpty()) return
    const size = new THREE.Vector3()
    isoBox.getSize(size)
    setTimeout(() => {
      onModelInfo({
        meshNames: [...new Set(prepared.meshEntries.map((e) => e.name))],
        mapping,
        bbox: { x: size.x, y: size.y, z: size.z },
        autoOffset: calibration.offset,
      })
    }, 0)
  }, [
    calibration.scale,
    calibration.rotation,
    calibration.offset,
    mapping,
    bodyOpacity,
    prepared,
    onModelInfo,
  ])

  useFrame(() => {
    const fl = ((steerFLDeg ?? steerDeg) * Math.PI) / 180
    const fr = ((steerFRDeg ?? steerDeg) * Math.PI) / 180
    const spinSign = flipSpinAxis ? -1 : 1
    for (const corner of Object.keys(prepared.wheelPivots) as Corner[]) {
      const pivot = prepared.wheelPivots[corner]
      // Pivots live in pre-normalize GLTF space (Y-up, +Z forward, +X≈left).
      // Steer about up (Y); spin about lateral axle (X). After MODEL_ROTATION
      // these become ISO +Z steer and ISO +Y spin respectively.
      if (corner === 'FL') pivot.steer.rotation.y = fl
      else if (corner === 'FR') pivot.steer.rotation.y = fr
      else pivot.steer.rotation.y = 0
      pivot.spin.rotation.x = spinSign * wheelSpinRad
    }

    // DRS: rotate rear-wing trailing flap about lateral axle (GLTF +X).
    // Open ≈ −18° (flatter AoA); closed restores authored pose.
    if (prepared.drsFlap) {
      const { pivot, closedQuat } = prepared.drsFlap
      if (drsOpen) {
        const open = closedQuat.clone()
        const delta = new THREE.Quaternion().setFromAxisAngle(
          new THREE.Vector3(1, 0, 0),
          (-18 * Math.PI) / 180,
        )
        pivot.quaternion.copy(open.multiply(delta))
      } else {
        pivot.quaternion.copy(closedQuat)
      }
    }
  })

  const pitchRad = (pitchDeg * Math.PI) / 180
  const rollRad = (rollDeg * Math.PI) / 180

  return (
    <group
      position={[0, 0, heave]}
      rotation={[rollRad, pitchRad, 0]}
      userData={{
        contactPatches: getWheelContactPatches(config),
        vehicleId: config.id,
      }}
    >
      <group
        ref={normalizeRef}
        scale={calibration.scale}
        rotation={calibration.rotation}
        position={calibration.offset}
      >
        <primitive object={prepared.root} />
      </group>
    </group>
  )
}

useGLTF.preload(INDYCAR_GLTF_URL)

/* -------------------------------------------------------------------------- */
/* GLTF prepare / classify                                                    */
/* -------------------------------------------------------------------------- */

function prepareGltf(source: THREE.Object3D): PreparedGltf {
  const root = SkeletonUtils.clone(source) as THREE.Group
  root.name = 'IndyCar_Clone'

  // Remove the Sketchfab mirrored/cutaway duplicate car (*.001 assemblies).
  // GLTFLoader sanitizes "LODA.001_29" → "LODA001_29" (dot removed).
  const toRemove: THREE.Object3D[] = []
  root.traverse((obj) => {
    const n = obj.name.toLowerCase()
    if (n.includes('loda001') || n.includes('cpit001') || /001_\d+$/.test(n)) {
      toRemove.push(obj)
    }
  })
  for (const obj of toRemove) {
    obj.parent?.remove(obj)
  }

  const meshEntries: { name: string; mesh: THREE.Mesh }[] = []
  const assemblyNames: string[] = []

  root.traverse((obj) => {
    if (obj.name && !obj.name.startsWith('Object_')) {
      assemblyNames.push(obj.name)
    }
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh
      // Prefer parent assembly name for classification stability
      const label =
        mesh.parent && mesh.parent.name && !mesh.parent.name.startsWith('Object_')
          ? mesh.parent.name
          : mesh.name || `mesh_${meshEntries.length}`
      mesh.name = label
      mesh.castShadow = true
      mesh.receiveShadow = true
      meshEntries.push({ name: label, mesh })
    }
  })

  // Deduplicate display names but keep every mesh entry for materials/pivots.
  // Multiple Object_* children often share a parent assembly name.
  const uniqueNames = [...new Set(meshEntries.map((e) => e.name))]
  const defaultMapping = buildDefaultMapping(
    uniqueNames.length > 0 ? uniqueNames : [...new Set(assemblyNames)],
  )

  const wheelPivots = buildWheelPivots(root, defaultMapping, meshEntries)
  const drsFlap = buildDrsFlapPivot(root)

  return { root, meshEntries, wheelPivots, drsFlap, defaultMapping }
}

/**
 * Find DALLARA_DW12_ROAD_WING and pivot its uppermost child mesh as a DRS flap.
 * The DW12 export has no dedicated flap node — we pick the highest local-Y mesh.
 */
function buildDrsFlapPivot(root: THREE.Group): PreparedGltf['drsFlap'] {
  const found: THREE.Object3D[] = []
  root.traverse((obj) => {
    const n = obj.name.toLowerCase()
    if (n.includes('road_wing') || n.includes('wing_loda_0')) {
      found.push(obj)
    }
  })
  const wing = found[0]
  if (!wing) return null

  const meshChildren: THREE.Mesh[] = []
  for (const child of wing.children) {
    child.traverse((obj: THREE.Object3D) => {
      const m = obj as THREE.Mesh
      if (m.isMesh) meshChildren.push(m)
    })
  }
  // Prefer direct mesh children of the wing assembly
  const direct = wing.children.filter(
    (c: THREE.Object3D) => (c as THREE.Mesh).isMesh,
  ) as THREE.Mesh[]
  const candidates = direct.length > 0 ? direct : meshChildren
  if (candidates.length === 0) return null

  root.updateMatrixWorld(true)
  let best: THREE.Mesh | null = null
  let bestY = -Infinity
  for (const mesh of candidates) {
    const box = new THREE.Box3().setFromObject(mesh)
    const c = new THREE.Vector3()
    box.getCenter(c)
    if (c.y > bestY) {
      bestY = c.y
      best = mesh
    }
  }
  if (!best) return null

  const box = new THREE.Box3().setFromObject(best)
  const center = new THREE.Vector3()
  box.getCenter(center)

  const pivot = new THREE.Group()
  pivot.name = 'DRS_Flap_Pivot'
  // Hinge near trailing edge: slightly aft of mesh center in GLTF +Z-forward
  const hinge = center.clone()
  hinge.z += (box.max.z - box.min.z) * 0.15
  wing.worldToLocal(hinge)
  wing.add(pivot)
  pivot.position.copy(hinge)

  best.updateWorldMatrix(true, false)
  pivot.attach(best)

  return {
    pivot,
    closedQuat: pivot.quaternion.clone(),
  }
}

function buildWheelPivots(
  root: THREE.Group,
  mapping: MeshMapping,
  meshEntries: { name: string; mesh: THREE.Mesh }[],
): PreparedGltf['wheelPivots'] {
  const byCorner: Record<Corner, THREE.Mesh[]> = {
    FL: [],
    FR: [],
    RL: [],
    RR: [],
  }

  for (const { name, mesh } of meshEntries) {
    const cls = mapping[name] ?? 'internal'
    if (isWheelClass(cls)) {
      byCorner[CORNER_FROM_CLASS[cls]].push(mesh)
    }
  }

  const pivots = {} as PreparedGltf['wheelPivots']
  const pivotRoot = new THREE.Group()
  pivotRoot.name = 'WheelPivots'
  root.add(pivotRoot)

  for (const corner of Object.keys(byCorner) as Corner[]) {
    const meshes = byCorner[corner]
    const steer = new THREE.Group()
    steer.name = `Steer_${corner}`
    const spin = new THREE.Group()
    spin.name = `Spin_${corner}`
    steer.add(spin)
    pivotRoot.add(steer)

    if (meshes.length === 0) {
      pivots[corner] = {
        steer,
        spin,
        baseQuat: new THREE.Quaternion(),
      }
      continue
    }

    // Center from mesh world positions in the clone's local graph
    root.updateMatrixWorld(true)
    const box = new THREE.Box3()
    for (const m of meshes) box.expandByObject(m)
    const center = new THREE.Vector3()
    box.getCenter(center)

    // Convert center into pivotRoot local space (same as root for now)
    steer.position.copy(center)
    spin.position.set(0, 0, 0)

    for (const mesh of meshes) {
      // Reparent while preserving world transform
      mesh.updateWorldMatrix(true, false)
      spin.attach(mesh)
    }

    // Front steering marker (for inspector / future rack)
    if (corner === 'FL' || corner === 'FR') {
      steer.userData.frontSteering = true
    }

    pivots[corner] = {
      steer,
      spin,
      baseQuat: steer.quaternion.clone(),
    }
  }

  // Ensure frontSteering classification objects stay noted
  void isFrontSteeringClass

  return pivots
}

function applyClassification(
  prepared: PreparedGltf,
  mapping: MeshMapping,
  bodyOpacity: number,
) {
  for (const { name, mesh } of prepared.meshEntries) {
    const cls = mapping[name] ?? 'internal'

    if (cls === 'hidden') {
      mesh.visible = false
      continue
    }
    mesh.visible = true

    if (cls === 'bodywork') {
      ensureClonedMaterials(mesh)
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      for (const mat of mats) {
        if (!mat) continue
        const m = mat as THREE.MeshStandardMaterial
        m.transparent = bodyOpacity < 0.99
        m.opacity = bodyOpacity
        m.depthWrite = bodyOpacity > 0.5
        m.needsUpdate = true
      }
      // Near-zero opacity → cutaway (hide bodywork entirely)
      mesh.visible = bodyOpacity > 0.02
    } else {
      // Internals / wheels stay solid
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      for (const mat of mats) {
        if (!mat) continue
        const m = mat as THREE.MeshStandardMaterial
        if (m.userData.__bodyworkCloned) {
          m.transparent = false
          m.opacity = 1
          m.depthWrite = true
        }
      }
    }
  }
}

function ensureClonedMaterials(mesh: THREE.Mesh) {
  const cloneOne = (mat: THREE.Material) => {
    if (mat.userData.__bodyworkCloned) return mat
    const cloned = mat.clone()
    cloned.userData.__bodyworkCloned = true
    return cloned
  }
  if (Array.isArray(mesh.material)) {
    mesh.material = mesh.material.map(cloneOne)
  } else if (mesh.material) {
    mesh.material = cloneOne(mesh.material)
  }
}

/**
 * Axis-aligned bounds in ISO meters for visible meshes under the normalize group,
 * using the provided scale / Euler / offset (does not rely on Three world after ISO root).
 */
function measureIsoBox(
  normalizeGroup: THREE.Object3D,
  scale: number,
  rotation: [number, number, number],
  offset: [number, number, number],
): THREE.Box3 {
  const box = new THREE.Box3()
  const euler = new THREE.Euler(rotation[0], rotation[1], rotation[2], 'XYZ')
  const quat = new THREE.Quaternion().setFromEuler(euler)
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(offset[0], offset[1], offset[2]),
    quat,
    new THREE.Vector3(scale, scale, scale),
  )

  // Content in normalize-local (GLTF) space
  normalizeGroup.updateMatrixWorld(true)
  const invNorm = normalizeGroup.matrixWorld.clone().invert()

  normalizeGroup.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh || !mesh.visible) return
    const geom = mesh.geometry
    if (!geom) return
    if (!geom.boundingBox) geom.computeBoundingBox()
    if (!geom.boundingBox) return
    const local = geom.boundingBox.clone()
    local.applyMatrix4(mesh.matrixWorld)
    local.applyMatrix4(invNorm)
    local.applyMatrix4(m)
    box.union(local)
  })
  return box
}
