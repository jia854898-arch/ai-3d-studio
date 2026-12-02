import { useRef, useEffect, useState } from 'react'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Loader2, CheckCircle2 } from 'lucide-react'
import type { ProductRenderState, ProductLabel } from '../../types/app'
import BaseMaterialApplier from './BaseMaterialApplier'
import LabelDecalRenderer from './LabelDecalRenderer'
import { computeModelScale } from './ModelScaler'
import FallbackModel from './FallbackModel'

export interface AlignmentStatus {
  aligned: boolean
  scaled: boolean
  lit: boolean
}

export interface ModelAutoAlignProps {
  /** GLB 模型 URL（支持后端代理地址） */
  url: string
  /** 展台顶面在世界空间中的 Y 坐标 */
  platformTopY: number
  /** 白模材质参数 */
  baseMaterial: ProductRenderState['baseMaterial']
  /** 产品标签列表 */
  labels: ProductLabel[]
  /** 标签材质参数 */
  labelMaterial: ProductRenderState['labelMaterial']
  /** 当前选中编辑的标签 ID */
  selectedLabelId: string | null
  /** 标签变化回调 */
  onLabelChange: (label: ProductLabel) => void
  /** 目标最大尺寸（归一化后的包围盒最大边长） */
  targetSize?: number
  /** 是否显示 Box3Helper 包围盒辅助线（调试用） */
  showHelper?: boolean
  /** 对齐状态变化回调 */
  onStatusChange?: (status: AlignmentStatus) => void
  /** 模型对齐后的世界空间尺寸变化回调 */
  onModelSizeChange?: (size: { width: number; height: number; depth: number }) => void
  /** 是否开启自动旋转 */
  autoRotate?: boolean
}

/**
 * 模型自动对齐系统。
 *
 * 功能：
 * 1. 加载 GLB 模型
 * 2. 计算模型包围盒（Box3）
 * 3. 按 targetSize 自动缩放
 * 4. 水平居中（x/z 抵消中心点）
 * 5. 将模型底部贴合 platformTopY
 * 6. 显示 Box3Helper 辅助线（可选）
 * 7. 对齐完成后显示状态提示
 */
export default function ModelAutoAlign({
  url,
  platformTopY,
  baseMaterial,
  labels,
  labelMaterial,
  selectedLabelId,
  onLabelChange,
  targetSize = 2.4,
  showHelper = false,
  onStatusChange,
  onModelSizeChange,
  autoRotate = false,
}: ModelAutoAlignProps) {
  const groupRef = useRef<THREE.Group>(null)
  const [gltfScene, setGltfScene] = useState<THREE.Group | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [status, setStatus] = useState<AlignmentStatus>({ aligned: false, scaled: false, lit: false })
  const [showStatusToast, setShowStatusToast] = useState(false)
  const [helperBox, setHelperBox] = useState<THREE.Box3 | null>(null)

  // 加载 GLB
  useEffect(() => {
    console.log('[ModelAutoAlign] 开始加载 GLB:', url)
    setLoadError(null)
    setGltfScene(null)
    setStatus({ aligned: false, scaled: false, lit: false })
    setShowStatusToast(false)
    setHelperBox(null)

    const loader = new GLTFLoader()
    loader.load(
      url,
      (gltf: { scene: THREE.Group }) => {
        console.log('[ModelAutoAlign] GLB 加载成功:', url)
        setGltfScene(gltf.scene)
      },
      (progress: { loaded: number; total: number }) => {
        if (progress.total > 0) {
          console.log('[ModelAutoAlign] 加载进度:', Math.round((progress.loaded / progress.total) * 100) + '%')
        }
      },
      (error: unknown) => {
        const err = error as { message?: string }
        console.error('[ModelAutoAlign] GLB 加载失败:', error)
        setLoadError(err?.message || 'GLB 加载失败')
      }
    )

    return () => {
      // GLTFLoader 没有 abort 方法，组件卸载时无需特殊清理
    }
  }, [url])

  // 自动对齐：缩放 + 居中 + 底部贴合展台
  useEffect(() => {
    if (!groupRef.current || !gltfScene) return

    const g = groupRef.current

    // 重置变换，确保每次计算从原始状态开始
    g.position.set(0, 0, 0)
    g.rotation.set(0, 0, 0)
    g.scale.set(1, 1, 1)

    // 1. 计算并应用统一缩放
    const { scale } = computeModelScale(gltfScene, targetSize)
    g.scale.setScalar(scale)

    // 2. 计算缩放后的包围盒
    const box = new THREE.Box3().setFromObject(g)
    const center = new THREE.Vector3()
    const size = new THREE.Vector3()
    box.getCenter(center)
    box.getSize(size)

    // 上报模型世界空间尺寸
    onModelSizeChange?.({
      width: Number(size.x.toFixed(3)),
      height: Number(size.y.toFixed(3)),
      depth: Number(size.z.toFixed(3)),
    })

    // 3. 水平居中 + 底部贴合展台顶面
    g.position.x = -center.x
    g.position.z = -center.z
    g.position.y = platformTopY - box.min.y

    // 4. 开启阴影
    g.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (mesh.isMesh) {
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    })

    // 5. 可选：生成 Box3Helper 辅助框
    if (showHelper) {
      setHelperBox(new THREE.Box3().setFromObject(g))
    }

    // 6. 更新状态
    const newStatus: AlignmentStatus = { aligned: true, scaled: true, lit: true }
    setStatus(newStatus)
    setShowStatusToast(true)
    onStatusChange?.(newStatus)

    const timer = window.setTimeout(() => setShowStatusToast(false), 4000)
    return () => window.clearTimeout(timer)
  }, [gltfScene, platformTopY, targetSize, showHelper, onStatusChange])

  // 自动旋转（使用 R3F useFrame，避免手动 requestAnimationFrame）
  useFrame(() => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += 0.008
    }
  })

  // 加载失败
  if (loadError) {
    console.warn('[ModelAutoAlign] 切换到备用模型')
    return <FallbackModel errorMessage={loadError} />
  }

  // 加载中
  if (!gltfScene) {
    return (
      <Html center style={{ pointerEvents: 'none' }}>
        <div className="glass-card px-4 py-2 flex items-center gap-2 pointer-events-none">
          <Loader2 className="w-4 h-4 text-accent-blue animate-spin" />
          <span className="text-sm text-ink-700">加载模型中...</span>
        </div>
      </Html>
    )
  }

  return (
    <group ref={groupRef}>
      <primitive object={gltfScene} />

      {/* 材质与标签 */}
      <BaseMaterialApplier model={gltfScene} params={baseMaterial.params} />
      <LabelDecalRenderer
        model={gltfScene}
        labels={labels}
        labelMaterial={labelMaterial.params}
        selectedLabelId={selectedLabelId}
        onLabelChange={onLabelChange}
      />

      {/* 包围盒辅助线 */}
      {showHelper && helperBox && (
        <primitive object={new THREE.Box3Helper(helperBox, '#22c55e')} />
      )}

      {/* 对齐成功状态提示 */}
      {showStatusToast && (
        <Html
          position={[0, targetSize * 0.55, 0]}
          center
          style={{ pointerEvents: 'none' }}
        >
          <div className="glass-card px-3 py-2 flex flex-col gap-1 pointer-events-none min-w-[180px]">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-green-600">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>模型已自动对齐展台</span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-ink-500">
              <CheckCircle2 className="w-3 h-3 text-green-500" />
              <span>尺寸已适配</span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-ink-500">
              <CheckCircle2 className="w-3 h-3 text-green-500" />
              <span>灯光已绑定</span>
            </div>
          </div>
        </Html>
      )}
    </group>
  )
}