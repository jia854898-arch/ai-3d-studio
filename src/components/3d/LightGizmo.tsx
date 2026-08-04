import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Html } from '@react-three/drei'
import type { StudioLight, StudioLightType } from '../../types/app'

interface LightGizmoProps {
  light: StudioLight
  selected?: boolean
  showLabel?: boolean
  onClick?: (e?: THREE.Event) => void
}

const TYPE_ICONS: Record<StudioLightType, string> = {
  directional: '☀',
  point: '●',
  spot: '⦿',
  rectArea: '▭',
}

const TYPE_LABELS: Record<StudioLightType, string> = {
  directional: '方向光',
  point: '点光',
  spot: '聚光',
  rectArea: '矩形光',
}

export default function LightGizmo({ light, selected = false, showLabel = true, onClick }: LightGizmoProps) {
  const color = useMemo(() => new THREE.Color(light.color), [light.color])

  const isDirectional = light.type === 'directional' || light.type === 'spot' || light.type === 'rectArea'
  const isRectArea = light.type === 'rectArea'

  return (
    <group>
      {/* 可点击的核心图标 */}
      <mesh onClick={onClick}>
        <sphereGeometry args={[selected ? 0.16 : 0.12, 16, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>

      {/* 选中高亮环 */}
      {selected && (
        <mesh>
          <ringGeometry args={[0.2, 0.26, 32]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.9} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* 光晕 */}
      <mesh onClick={onClick}>
        <sphereGeometry args={[selected ? 0.28 : 0.22, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={selected ? 0.5 : 0.35} />
      </mesh>

      {/* 方向线：非选中状态下显示；选中时由 LightHelper 负责更清晰的方向线 */}
      {isDirectional && !selected && <LightDirectionLine light={light} color={color} />}

      {/* RectArea 灯板 */}
      {isRectArea && <RectAreaPlate light={light} color={color} />}

      {/* 标签 */}
      {showLabel && (
        <Html position={[0, 0.42, 0]} center style={{ pointerEvents: 'none' }}>
          <div
            className={[
              'px-2 py-1 rounded-md backdrop-blur text-[10px] font-medium shadow-sm border whitespace-nowrap transition-colors',
              selected
                ? 'bg-accent-blue/90 text-white border-accent-blue/50'
                : 'bg-white/90 text-ink-900 border-black/[0.06]',
            ].join(' ')}
          >
            <span className="mr-1">{TYPE_ICONS[light.type]}</span>
            {light.name}
          </div>
        </Html>
      )}
    </group>
  )
}

function LightDirectionLine({ light, color }: { light: StudioLight; color: THREE.Color }) {
  const lineRef = useRef<THREE.BufferGeometry>(null)

  const points = useMemo(() => {
    const start = new THREE.Vector3(0, 0, 0)
    let end: THREE.Vector3

    if (light.type === 'directional' || light.type === 'spot') {
      const target = light.target ?? { x: 0, y: 0, z: 0 }
      const pos = light.position
      end = new THREE.Vector3(target.x - pos.x, target.y - pos.y, target.z - pos.z).normalize().multiplyScalar(1.2)
    } else {
      // rectArea 默认朝向 +Z
      end = new THREE.Vector3(0, 0, 1.2)
    }

    return [start, end]
  }, [light])

  return (
    <line>
      <bufferGeometry ref={lineRef}>
        <bufferAttribute
          attach="attributes-position"
          count={points.length}
          array={new Float32Array(points.flatMap(p => [p.x, p.y, p.z]))}
          itemSize={3}
        />
      </bufferGeometry>
      <lineBasicMaterial color={color} transparent opacity={0.6} />
    </line>
  )
}

function RectAreaPlate({ light, color }: { light: StudioLight; color: THREE.Color }) {
  const width = light.width ?? 2
  const height = light.height ?? 1
  const rotation = light.rotation ?? { x: 0, y: 0, z: 0 }

  return (
    <mesh rotation={[rotation.x, rotation.y, rotation.z]} position={[0, 0, 0.02]}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.25}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}
