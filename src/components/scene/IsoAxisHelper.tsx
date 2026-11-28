import { Billboard, Text } from '@react-three/drei'

interface IsoAxisHelperProps {
  visible?: boolean
  size?: number
}

/**
 * Toggleable ISO 8855 axis triad at the vehicle origin.
 * Authored in ISO coordinates (+X forward, +Y left, +Z up).
 * Parent ClassroomScene applies the single ISO→Three root transform.
 * Labels use Billboard so they stay readable after the ISO→Three rotation.
 */
export function IsoAxisHelper({ visible = true, size = 2.4 }: IsoAxisHelperProps) {
  if (!visible) return null

  const shaftRadius = 0.014
  const headLength = 0.14
  const headRadius = 0.045
  const labelOffset = size + 0.35

  return (
    <group>
      {/* +X Forward — red */}
      <mesh position={[size / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[shaftRadius, shaftRadius, size, 8]} />
        <meshStandardMaterial color="#e31837" metalness={0.2} roughness={0.4} />
      </mesh>
      <mesh position={[size, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[headRadius, headLength, 12]} />
        <meshStandardMaterial color="#e31837" metalness={0.2} roughness={0.4} />
      </mesh>
      <Billboard position={[labelOffset, 0, 0.12]}>
        <Text
          fontSize={0.18}
          color="#e31837"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.012}
          outlineColor="#0a1628"
          depthOffset={-1}
        >
          +X Forward
        </Text>
      </Billboard>

      {/* +Y Left — green */}
      <mesh position={[0, size / 2, 0]}>
        <cylinderGeometry args={[shaftRadius, shaftRadius, size, 8]} />
        <meshStandardMaterial color="#22c55e" metalness={0.2} roughness={0.4} />
      </mesh>
      <mesh position={[0, size, 0]}>
        <coneGeometry args={[headRadius, headLength, 12]} />
        <meshStandardMaterial color="#22c55e" metalness={0.2} roughness={0.4} />
      </mesh>
      <Billboard position={[0, labelOffset, 0.12]}>
        <Text
          fontSize={0.18}
          color="#22c55e"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.012}
          outlineColor="#0a1628"
          depthOffset={-1}
        >
          +Y Left
        </Text>
      </Billboard>

      {/* +Z Up — blue */}
      <mesh position={[0, 0, size / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[shaftRadius, shaftRadius, size, 8]} />
        <meshStandardMaterial color="#3b82f6" metalness={0.2} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, size]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[headRadius, headLength, 12]} />
        <meshStandardMaterial color="#3b82f6" metalness={0.2} roughness={0.4} />
      </mesh>
      <Billboard position={[0.12, 0, labelOffset]}>
        <Text
          fontSize={0.18}
          color="#3b82f6"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.012}
          outlineColor="#0a1628"
          depthOffset={-1}
        >
          +Z Up
        </Text>
      </Billboard>

      {/* Origin marker */}
      <mesh>
        <sphereGeometry args={[0.04, 16, 16]} />
        <meshStandardMaterial color="#f8fafc" metalness={0.1} roughness={0.3} />
      </mesh>
    </group>
  )
}
