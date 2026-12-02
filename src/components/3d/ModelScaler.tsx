import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

export interface ModelScalerResult {
  /** 计算后的统一缩放值 */
  scale: number
  /** 原始模型包围盒尺寸 */
  originalSize: THREE.Vector3
  /** 原始模型最大边长 */
  maxDimension: number
}

export interface ModelScalerProps {
  /** 要计算缩放的目标 Three.js 对象 */
  model: THREE.Object3D
  /** 期望归一化后的最大边长 */
  targetSize?: number
  /** 最小缩放限制，防止模型被过度放大 */
  minScale?: number
  /** 最大缩放限制，防止模型被过度缩小 */
  maxScale?: number
  /** 缩放计算完成回调 */
  onScale?: (result: ModelScalerResult) => void
}

/**
 * 根据模型包围盒计算统一缩放值，使最大边长等于 targetSize。
 * 适用于把不同来源、不同尺寸的 GLB 模型归一化到统一视觉大小。
 */
export function computeModelScale(
  model: THREE.Object3D,
  targetSize = 2.5,
  minScale = 0.3,
  maxScale = 5
): ModelScalerResult {
  const box = new THREE.Box3().setFromObject(model)
  const size = new THREE.Vector3()
  box.getSize(size)
  const maxDim = Math.max(size.x, size.y, size.z)
  const rawScale = maxDim > 0 ? targetSize / maxDim : 1
  const scale = Math.max(minScale, Math.min(maxScale, rawScale))
  return { scale, originalSize: size, maxDimension: maxDim }
}

/**
 * 模型尺寸归一化组件。
 * 不渲染任何可见对象，仅计算并通知父组件应使用的缩放值。
 */
export default function ModelScaler({
  model,
  targetSize = 2.5,
  minScale = 0.3,
  maxScale = 5,
  onScale,
}: ModelScalerProps) {
  const result = useMemo(
    () => computeModelScale(model, targetSize, minScale, maxScale),
    [model, targetSize, minScale, maxScale]
  )

  useEffect(() => {
    onScale?.(result)
  }, [result, onScale])

  return null
}