/**
 * Z=0 ground plane with a 1 m engineering grid.
 * Authored in ISO coordinates; parent applies ISO→Three root transform.
 */
export function GroundGrid({ size = 20 }: { size?: number }) {
  const half = size / 2
  const lines: [number, number, number, number][] = []

  for (let i = -half; i <= half; i += 1) {
    // Lines parallel to X (constant Y)
    lines.push([-half, i, half, i])
    // Lines parallel to Y (constant X)
    lines.push([i, -half, i, half])
  }

  return (
    <group>
      {/* Ground plane slightly below Z=0 to avoid z-fighting with grid */}
      <mesh position={[0, 0, -0.002]} receiveShadow>
        <planeGeometry args={[size, size]} />
        <meshStandardMaterial color="#0f1a2e" roughness={0.95} metalness={0.05} />
      </mesh>

      {/* Major 1 m grid */}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[
              new Float32Array(
                lines.flatMap(([x0, y0, x1, y1]) => [x0, y0, 0, x1, y1, 0]),
              ),
              3,
            ]}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#1e3a5f" transparent opacity={0.55} />
      </lineSegments>

      {/* Emphasized axes through origin */}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[
              new Float32Array([
                -half, 0, 0.001, half, 0, 0.001, // X axis on ground
                0, -half, 0.001, 0, half, 0.001, // Y axis on ground
              ]),
              3,
            ]}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#334155" transparent opacity={0.85} />
      </lineSegments>
    </group>
  )
}
