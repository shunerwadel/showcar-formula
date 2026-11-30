import { useEffect, useState } from 'react'
import type { VehicleConfig } from '../../physics'
import {
  GltfRaceCar,
  type GltfRaceCarProps,
} from './GltfRaceCar'
import type { VehicleDefinition } from '../../vehicles/registry'
import { HypercarFallback } from './HypercarFallback'

type VehicleModelProps = Omit<
  GltfRaceCarProps,
  'url' | 'config' | 'stripSketchfabDuplicates'
> & {
  config: VehicleConfig
  /** Active registry entry — supplies GLTF url + IndyCar strip flag. */
  vehicle: VehicleDefinition
}

/**
 * Dispatches to GltfRaceCar for registered GLTF vehicles (IndyCar, Hypercar).
 * stock_car remains a procedural stub for later passes.
 * Hypercar probes for Hypercar.gltf and falls back to a dimension-matched
 * procedural mesh when the asset is absent (avoids Suspense hang on 404).
 */
export function VehicleModel({ config, vehicle, ...rest }: VehicleModelProps) {
  switch (config.bodyStyle) {
    case 'formula':
      return (
        <GltfRaceCar
          url={vehicle.modelAsset.url}
          config={config}
          stripSketchfabDuplicates={vehicle.id === 'indycar'}
          {...rest}
          flipSpinAxis={
            rest.flipSpinAxis ?? vehicle.modelAsset.wheelSpinAxisFlip
          }
        />
      )
    case 'hypercar':
      return (
        <HypercarGltfOrFallback
          config={config}
          vehicle={vehicle}
          {...rest}
        />
      )
    case 'stock_car':
      return (
        <group>
          <mesh position={config.cgPosition}>
            <boxGeometry
              args={[config.wheelbase * 0.8, config.frontTrack * 0.6, 0.5]}
            />
            <meshStandardMaterial color="#64748b" wireframe />
          </mesh>
        </group>
      )
    default: {
      const _exhaustive: never = config.bodyStyle
      return _exhaustive
    }
  }
}

function HypercarGltfOrFallback({
  config,
  vehicle,
  ...rest
}: VehicleModelProps) {
  const url = vehicle.modelAsset.url
  const [assetState, setAssetState] = useState<'checking' | 'present' | 'missing'>(
    'checking',
  )

  useEffect(() => {
    let cancelled = false
    setAssetState('checking')
    // GET (not HEAD): Vite SPA fallback returns 200 HTML for missing paths.
    // Require a real glTF JSON payload before mounting useGLTF.
    fetch(url)
      .then(async (res) => {
        if (cancelled) return
        if (!res.ok) {
          setAssetState('missing')
          return
        }
        const ct = res.headers.get('content-type') ?? ''
        if (ct.includes('text/html')) {
          setAssetState('missing')
          return
        }
        const text = await res.text()
        const looksGltf =
          text.trimStart().startsWith('{') && text.includes('"asset"')
        setAssetState(looksGltf ? 'present' : 'missing')
      })
      .catch(() => {
        if (!cancelled) setAssetState('missing')
      })
    return () => {
      cancelled = true
    }
  }, [url])

  if (assetState === 'checking') return null

  if (assetState === 'missing') {
    return <HypercarFallback config={config} {...rest} />
  }

  return (
    <GltfRaceCar
      url={url}
      config={config}
      stripSketchfabDuplicates={false}
      {...rest}
      flipSpinAxis={rest.flipSpinAxis ?? vehicle.modelAsset.wheelSpinAxisFlip}
    />
  )
}
