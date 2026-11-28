import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import { getCameraPreset, type CameraPresetId } from './cameraPresets'

interface CameraControllerProps {
  presetId: CameraPresetId
  /** Bump to re-trigger the same preset transition. */
  transitionKey: number
}

/**
 * Smoothly eases the camera + OrbitControls target toward the active preset.
 */
export function CameraController({ presetId, transitionKey }: CameraControllerProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const { camera } = useThree()
  const anim = useRef({
    active: false,
    t: 0,
    duration: 0.85,
    fromPos: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
  })

  useEffect(() => {
    const preset = getCameraPreset(presetId)
    const controls = controlsRef.current
    const a = anim.current
    a.active = true
    a.t = 0
    a.fromPos.copy(camera.position)
    a.toPos.set(...preset.position)
    if (controls) {
      a.fromTarget.copy(controls.target)
    } else {
      a.fromTarget.set(0, 0.35, 0)
    }
    a.toTarget.set(...preset.target)
  }, [presetId, transitionKey, camera])

  useFrame((_, delta) => {
    const a = anim.current
    const controls = controlsRef.current
    if (!a.active || !controls) return

    a.t = Math.min(1, a.t + delta / a.duration)
    // Smoothstep ease
    const e = a.t * a.t * (3 - 2 * a.t)

    camera.position.lerpVectors(a.fromPos, a.toPos, e)
    controls.target.lerpVectors(a.fromTarget, a.toTarget, e)
    controls.update()

    if (a.t >= 1) {
      a.active = false
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={1.2}
      maxDistance={18}
      maxPolarAngle={Math.PI * 0.49}
    />
  )
}
