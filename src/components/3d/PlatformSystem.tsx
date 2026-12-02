import { useMemo, useEffect } from 'react'
import * as THREE from 'three'
import { MODEL_STAND_OPTIONS, type ModelStandType } from '../../types/app'

export interface PlatformSystemProps {
  /** 展台类型 */
  type: ModelStandType
  /** 展台整体缩放因子 */
  scale?: number
  /** 展台底部在世界空间中的 Y 坐标 */
  baseY?: number
  /** 展台顶面 Y 坐标变化回调（用于模型自动对齐） */
  onTopYChange?: (topY: number) => void
}

/**
 * 展台系统。
 *
 * 负责：
 * 1. 根据 MODEL_STAND_OPTIONS 渲染对应几何体
 * 2. 保证渲染出来的顶面高度与 topHeight * scale + baseY 一致
 * 3. 通过 onTopYChange 把真实顶面 Y 坐标通知父组件，让模型可以贴合顶面
 */
export default function PlatformSystem({
  type,
  scale = 1.8,
  baseY = -2.6,
  onTopYChange,
}: PlatformSystemProps) {
  const S = scale
  const option = MODEL_STAND_OPTIONS.find(s => s.value === type) ?? MODEL_STAND_OPTIONS[0]
  // 顶面世界坐标：配置里的 topHeight 已经对应实际几何高度
  const topY = baseY + option.topHeight * S

  // 通知父组件顶面高度，确保模型与展台绑定
  useEffect(() => {
    onTopYChange?.(topY)
  }, [topY, onTopYChange])

  // 所有几何体提前创建，避免在 switch 中破坏 hooks 顺序
  const cubeGeo = useMemo(() => new THREE.BoxGeometry(1.4 * S, 0.8 * S, 1.4 * S), [S])
  const topGeo = useMemo(() => new THREE.CylinderGeometry(1.1 * S, 1.1 * S, 0.1 * S, 48), [S])
  const midGeo = useMemo(() => new THREE.CylinderGeometry(0.45 * S, 0.6 * S, 0.45 * S, 48), [S])
  const baseGeo = useMemo(() => new THREE.CylinderGeometry(1.0 * S, 1.1 * S, 0.15 * S, 48), [S])
  const boardGeo = useMemo(() => new THREE.BoxGeometry(2.0 * S, 0.12 * S, 1.2 * S), [S])
  const legGeo = useMemo(() => new THREE.CylinderGeometry(0.08 * S, 0.08 * S, 0.48 * S, 16), [S])
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.9 * S, 0.95 * S, 0.75 * S, 48), [S])

  const legPositions = useMemo<[number, number, number][]>(() => [
    [-0.8 * S, 0.3 * S, -0.45 * S], [0.8 * S, 0.3 * S, -0.45 * S],
    [-0.8 * S, 0.3 * S, 0.45 * S], [0.8 * S, 0.3 * S, 0.45 * S],
  ], [S])

  switch (type) {
    case 'white-cube':
      return (
        <group position={[0, baseY, 0]}>
          <mesh geometry={cubeGeo} position={[0, 0.4 * S, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#f5f5f5" roughness={0.3} metalness={0.02} />
          </mesh>
          <mesh position={[0, 0.8 * S, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[1.42 * S, 1.42 * S]} />
            <meshStandardMaterial color="#fafafa" roughness={0.2} metalness={0.02} />
          </mesh>
        </group>
      )

    case 'marble-pedestal':
      return (
        <group position={[0, baseY, 0]}>
          <mesh geometry={topGeo} position={[0, 0.6 * S, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#e8e4df" roughness={0.3} metalness={0.05} />
          </mesh>
          <mesh geometry={midGeo} position={[0, 0.325 * S, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#ede9e4" roughness={0.35} metalness={0.05} />
          </mesh>
          <mesh geometry={baseGeo} position={[0, 0.025 * S, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#ddd8d0" roughness={0.4} metalness={0.05} />
          </mesh>
        </group>
      )

    case 'wooden-board':
      return (
        <group position={[0, baseY, 0]}>
          <mesh geometry={boardGeo} position={[0, 0.54 * S, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#c4a882" roughness={0.6} metalness={0} />
          </mesh>
          {legPositions.map((pos, i) => (
            <mesh key={i} geometry={legGeo} position={pos} castShadow receiveShadow>
              <meshStandardMaterial color="#8b7355" roughness={0.5} metalness={0} />
            </mesh>
          ))}
        </group>
      )

    case 'white-cylinder':
      return (
        <group position={[0, baseY, 0]}>
          <mesh geometry={cylGeo} position={[0, 0.375 * S, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#f0f0f0" roughness={0.3} metalness={0.03} />
          </mesh>
          <mesh position={[0, 0.75 * S, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[0.9, 48]} />
            <meshStandardMaterial color="#fafafa" roughness={0.2} metalness={0.02} />
          </mesh>
        </group>
      )

    default:
      return null
  }
}