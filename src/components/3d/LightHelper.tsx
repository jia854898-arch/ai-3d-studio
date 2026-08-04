import { useMemo } from 'react'
import * as THREE from 'three'
import type { StudioLight } from '../../types/app'

interface LightHelperProps {
  light: StudioLight
}

export default function LightHelper({ light }: LightHelperProps) {
  const color = useMemo(() => new THREE.Color(light.color), [light.color])

  if (light.type === 'point') {
    return <PointLightHelper light={light} color={color} />
  }

  if (light.type === 'directional' || light.type === 'spot') {
    return <DirectionalSpotHelper light={light} color={color} />
  }

  if (light.type === 'rectArea') {
    return <RectAreaHelper light={light} color={color} />
  }

  return null
}

function DirectionalSpotHelper({ light, color }: { light: StudioLight; color: THREE.Color }) {
  const target = light.target ?? { x: 0, y: 0, z: 0 }
  const pos = light.position

  const points = useMemo(() => {
    const start = new THREE.Vector3(0, 0, 0)
    const end = new THREE.Vector3(target.x - pos.x, target.y - pos.y, target.z - pos.z)
    return [start, end]
  }, [target, pos])

  return (
    <group>
      {/* 主方向线 */}
      <line>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={points.length}
            array={new Float32Array(points.flatMap(p => [p.x, p.y, p.z]))}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color={color} transparent opacity={0.8} />
      </line>

      {/* 目标点标记 */}
      <mesh position={[points[1].x, points[1].y, points[1].z]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      {/* 目标点外环 */}
      <mesh position={[points[1].x, points[1].y, points[1].z]}>
        <ringGeometry args={[0.12, 0.14, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.7} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

function PointLightHelper({ light, color }: { light: StudioLight; color: THREE.Color }) {
  // 点光源范围示意环
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.3, 0.32, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <ringGeometry args={[0.3, 0.32, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <ringGeometry args={[0.3, 0.32, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

function RectAreaHelper({ light, color }: { light: StudioLight; color: THREE.Color }) {
  const width = light.width ?? 2
  const height = light.height ?? 1
  const rotation = light.rotation ?? { x: 0, y: 0, z: 0 }

  return (
    <group rotation={[rotation.x, rotation.y, rotation.z]}>
      {/* 照射方向锥形示意 */}
      <mesh position={[0, 0, 0.6]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[Math.max(width, height) * 0.4, 1.2, 32, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.1} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}
