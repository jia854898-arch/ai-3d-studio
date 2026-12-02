import { useRef, useEffect, useState, type ReactNode } from 'react'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { Loader2 } from 'lucide-react'
import type { PhotographyModelSize } from '../../types/app'

interface ProductCompositionProps {
  /** 要测量的子节点（已加载的模型） */
  children: ReactNode
  /** 展台顶面 Y 坐标 */
  platformTopY: number
  /** 模型唯一标识（如 modelUrl），变化时重新测量 */
  modelKey?: string
  /** 模型尺寸变化回调 */
  onModelSizeChange?: (size: PhotographyModelSize) => void
  /** 是否显示 Box3Helper 辅助线 */
  showHelper?: boolean
}

/**
 * 商品摄影构图辅助组件。
 *
 * 负责：
 * 1. 包裹已加载的模型
 * 2. 计算模型在世界空间中的真实包围盒尺寸
 * 3. 将尺寸通知父组件，用于相机和灯光自动构图
 * 4. 可选显示 Box3Helper 辅助线
 *
 * 注意：实际的缩放/居中/底部贴合由 ModelAutoAlign 完成，
 * 本组件只做尺寸测量与上报，避免逻辑重复。
 */
export default function ProductComposition({
  children,
  platformTopY,
  modelKey,
  onModelSizeChange,
  showHelper = false,
}: ProductCompositionProps) {
  const groupRef = useRef<THREE.Group>(null)
  const [helperBox, setHelperBox] = useState<THREE.Box3 | null>(null)
  const [measured, setMeasured] = useState(false)

  // 测量模型尺寸
  useEffect(() => {
    if (!groupRef.current) return

    const box = new THREE.Box3().setFromObject(groupRef.current)
    const size = new THREE.Vector3()
    box.getSize(size)

    const newSize: PhotographyModelSize = {
      width: Number(size.x.toFixed(3)),
      height: Number(size.y.toFixed(3)),
      depth: Number(size.z.toFixed(3)),
    }

    onModelSizeChange?.(newSize)
    setMeasured(true)

    if (showHelper) {
      setHelperBox(box)
    }
  }, [modelKey, platformTopY, showHelper, onModelSizeChange])

  return (
    <group ref={groupRef}>
      {children}

      {!measured && (
        <Html center style={{ pointerEvents: 'none' }}>
          <div className="glass-card px-4 py-2 flex items-center gap-2 pointer-events-none">
            <Loader2 className="w-4 h-4 text-accent-blue animate-spin" />
            <span className="text-sm text-ink-700">构图测量中...</span>
          </div>
        </Html>
      )}

      {showHelper && helperBox && (
        <primitive object={new THREE.Box3Helper(helperBox, '#3b82f6')} />
      )}
    </group>
  )
}