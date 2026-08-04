import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { BaseMaterialParams } from '../../types/app'

interface BaseMaterialApplierProps {
  /** GLB 模型根节点 */
  model: THREE.Group | null
  /** 白模材质参数 */
  params: BaseMaterialParams
}

/**
 * 将白模材质应用到模型所有 Mesh。
 * 使用统一的 MeshPhysicalMaterial，通过参数变化模拟不同材质预设。
 */
export default function BaseMaterialApplier({ model, params }: BaseMaterialApplierProps) {
  const material = useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(params.color),
      roughness: params.roughness,
      metalness: params.metalness,
      transparent: params.opacity < 1 || params.transmission > 0,
      opacity: params.opacity,
      transmission: params.transmission,
      clearcoat: params.clearcoat,
      clearcoatRoughness: params.clearcoatRoughness,
      side: THREE.DoubleSide,
    })
  }, [
    params.color,
    params.roughness,
    params.metalness,
    params.opacity,
    params.transmission,
    params.clearcoat,
    params.clearcoatRoughness,
  ])

  useEffect(() => {
    if (!model) return

    const meshes: THREE.Mesh[] = []
    model.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        meshes.push(child)
      }
    })

    meshes.forEach((mesh) => {
      mesh.material = material
    })

    return () => {
      // 卸载时清理材质引用，但不 dispose，因为 material 由 useMemo 管理生命周期
      meshes.forEach((mesh) => {
        mesh.material = new THREE.MeshStandardMaterial()
      })
    }
  }, [model, material])

  return null
}
