import type { VehicleConfig } from '../../physics'
import { FormulaCarModel, type FormulaCarModelProps } from './FormulaCarModel'

type VehicleModelProps = Omit<FormulaCarModelProps, 'config'> & {
  config: VehicleConfig
}

/**
 * Dispatches to a body-style-specific renderer so stock_car (and others)
 * can plug in later without changing the scene graph.
 */
export function VehicleModel({ config, ...rest }: VehicleModelProps) {
  switch (config.bodyStyle) {
    case 'formula':
      return <FormulaCarModel config={config} {...rest} />
    case 'stock_car':
      // Placeholder — Pass N will add StockCarModel.
      return (
        <group>
          <mesh position={config.cgPosition}>
            <boxGeometry args={[config.wheelbase * 0.8, config.frontTrack * 0.6, 0.5]} />
            <meshStandardMaterial color="#64748b" wireframe />
          </mesh>
          <FormulaCarModel config={config} {...rest} bodyOpacity={0} />
        </group>
      )
    default: {
      const _exhaustive: never = config.bodyStyle
      return _exhaustive
    }
  }
}
