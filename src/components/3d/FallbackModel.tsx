import { useMemo, useRef, useEffect } from 'react'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { AlertTriangle } from 'lucide-react'

export interface FallbackModelProps {
  errorMessage?: string
  /** 展台顶面在世界空间中的 Y 坐标，传入后示例模型底部会自动贴合展台 */
  platformTopY?: number
}

/**
 * 备用模型：程序化生成的瓶子。
 * 当 GLB 加载失败或没有真实模型时显示，保证 Canvas 中始终有对象可看。
 */
export default function FallbackModel({ errorMessage, platformTopY }: FallbackModelProps) {
  const groupRef = useRef<THREE.Group>(null)

  const bottleGeometry = useMemo(() => {
    const bodyGeo = new THREE.CylinderGeometry(0.8, 0.9, 2.5, 32)
    const neckGeo = new THREE.CylinderGeometry(0.35, 0.5, 0.8, 32)
    neckGeo.translate(0, 1.65, 0)
    const capGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.4, 32)
    capGeo.translate(0, 2.25, 0)
    return { body: bodyGeo, neck: neckGeo, cap: capGeo }
  }, [])

  const material = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#6366f1',
    roughness: 0.3,
    metalness: 0.1,
  }), [])

  const capMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    roughness: 0.2,
    metalness: 0.5,
  }), [])

  // 自动对齐：底部贴合展台顶面
  useEffect(() => {
    if (!groupRef.current || typeof platformTopY !== 'number') return

    const box = new THREE.Box3().setFromObject(groupRef.current)
    const center = new THREE.Vector3()
    box.getCenter(center)

    groupRef.current.position.x = -center.x
    groupRef.current.position.z = -center.z
    groupRef.current.position.y = platformTopY - box.min.y
  }, [platformTopY])

  return (
    <group ref={groupRef}>
      <mesh geometry={bottleGeometry.body} material={material} castShadow receiveShadow />
      <mesh geometry={bottleGeometry.neck} material={material} castShadow receiveShadow />
      <mesh geometry={bottleGeometry.cap} material={capMaterial} castShadow receiveShadow />

      {/* 错误提示标签 */}
      <Html center position={[0, 2.8, 0]} style={{ pointerEvents: 'none' }}>
        <div className="glass-card px-4 py-2 flex items-center gap-2 pointer-events-none whitespace-nowrap">
          <AlertTriangle className="w-4 h-4 text-yellow-500 flex-shrink-0" />
          <div>
            <p className="text-xs font-medium text-ink-900">AI模型生成失败，加载示例模型</p>
            {errorMessage && (
              <p className="text-[10px] text-ink-500 mt-0.5 max-w-[260px] truncate">
                {errorMessage.slice(0, 60)}
              </p>
            )}
          </div>
        </div>
      </Html>
    </group>
  )
}