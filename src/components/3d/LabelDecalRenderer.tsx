import { useMemo, useRef, useCallback } from 'react'
import { createPortal, useFrame } from '@react-three/fiber'
import { Decal, useTexture, TransformControls } from '@react-three/drei'
import * as THREE from 'three'
import type { ProductLabel, LabelMaterialParams } from '../../types/app'

interface LabelDecalRendererProps {
  /** GLB 模型根节点 */
  model: THREE.Group | null
  /** 标签列表 */
  labels: ProductLabel[]
  /** 标签材质参数 */
  labelMaterial: LabelMaterialParams
  /** 当前选中标签 ID */
  selectedLabelId: string | null
  /** 标签变化回调 */
  onLabelChange: (label: ProductLabel) => void
}

const DEG2RAD = Math.PI / 180

/**
 * 在模型表面渲染标签 Decal 贴花。
 * 使用 drei Decal 组件将标签纹理投影到最近的 mesh 上。
 * 选中标签会显示 TransformControls，支持在 3D 视图中拖拽。
 */
export default function LabelDecalRenderer({
  model,
  labels,
  labelMaterial,
  selectedLabelId,
  onLabelChange,
}: LabelDecalRendererProps) {
  const meshes = useMemo(() => {
    const list: THREE.Mesh[] = []
    model?.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        list.push(child)
      }
    })
    return list
  }, [model])

  return (
    <>
      {labels.map((label) => {
        if (!label.visible) return null
        const targetMesh = findNearestMesh(meshes, label.transform.position)
        if (!targetMesh) return null
        return (
          <SingleLabelDecal
            key={label.id}
            mesh={targetMesh}
            label={label}
            labelMaterial={labelMaterial}
            isSelected={selectedLabelId === label.id}
            onChange={onLabelChange}
          />
        )
      })}
    </>
  )
}

interface SingleLabelDecalProps {
  mesh: THREE.Mesh
  label: ProductLabel
  labelMaterial: LabelMaterialParams
  isSelected: boolean
  onChange: (label: ProductLabel) => void
}

function SingleLabelDecal({ mesh, label, labelMaterial, isSelected, onChange }: SingleLabelDecalProps) {
  const groupRef = useRef<THREE.Group>(null)
  const texture = useTexture(label.texture.preview)
  texture.flipY = false

  const position: [number, number, number] = [
    label.transform.position.x,
    label.transform.position.y,
    label.transform.position.z,
  ]
  const rotation: [number, number, number] = [
    label.transform.rotation.x * DEG2RAD,
    label.transform.rotation.y * DEG2RAD,
    label.transform.rotation.z * DEG2RAD,
  ]
  const scale: [number, number, number] = [
    label.transform.scale.x,
    label.transform.scale.y,
    label.transform.scale.z,
  ]

  // 如果 autoFit，每帧让贴花面向摄像机/模型法线方向
  useFrame(() => {
    if (!groupRef.current || !label.transform.autoFit) return
    // 简单 autoFit：保持贴花朝向外侧（模型局部 +Z 方向旋转）
    // 更精确的做法需要读取 mesh 表面法线，这里保持用户设置的 rotation
  })

  const handleTransformChange = useCallback(() => {
    if (!groupRef.current) return
    const p = groupRef.current.position
    const r = groupRef.current.rotation
    const s = groupRef.current.scale
    onChange({
      ...label,
      transform: {
        position: {
          x: Number(p.x.toFixed(4)),
          y: Number(p.y.toFixed(4)),
          z: Number(p.z.toFixed(4)),
        },
        rotation: {
          x: Number((r.x / DEG2RAD).toFixed(2)),
          y: Number((r.y / DEG2RAD).toFixed(2)),
          z: Number((r.z / DEG2RAD).toFixed(2)),
        },
        scale: {
          x: Number(s.x.toFixed(4)),
          y: Number(s.y.toFixed(4)),
          z: Number(s.z.toFixed(4)),
        },
        autoFit: label.transform.autoFit,
      },
    })
  }, [label, onChange])

  const decalNode = (
    <Decal
      position={position}
      rotation={rotation}
      scale={scale}
    >
      <meshPhysicalMaterial
        map={texture}
        transparent={labelMaterial.opacity < 1}
        opacity={labelMaterial.opacity}
        roughness={labelMaterial.roughness}
        metalness={labelMaterial.reflectivity * 0.8}
        clearcoat={labelMaterial.glossiness}
        clearcoatRoughness={1 - labelMaterial.glossiness}
        side={labelMaterial.side === 'double' ? THREE.DoubleSide : THREE.FrontSide}
        depthTest
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-1}
      />
    </Decal>
  )

  return (
    <>
      {createPortal(decalNode, mesh)}
      {isSelected && (
        <TransformControls
          mode="translate"
          onChange={handleTransformChange}
          showX
          showY
          showZ
        >
          <group ref={groupRef} position={position} rotation={rotation} scale={scale}>
            {/* 仅作为 TransformControls 的操控目标，不渲染可见内容 */}
            <mesh visible={false}>
              <boxGeometry args={[0.1, 0.1, 0.01]} />
            </mesh>
          </group>
        </TransformControls>
      )}
    </>
  )
}

function findNearestMesh(meshes: THREE.Mesh[], position: { x: number; y: number; z: number }): THREE.Mesh | null {
  if (meshes.length === 0) return null
  const point = new THREE.Vector3(position.x, position.y, position.z)
  let nearest: THREE.Mesh = meshes[0]
  let minDist = Infinity
  meshes.forEach((mesh) => {
    const worldPos = new THREE.Vector3()
    mesh.getWorldPosition(worldPos)
    const dist = point.distanceToSquared(worldPos)
    if (dist < minDist) {
      minDist = dist
      nearest = mesh
    }
  })
  return nearest
}
