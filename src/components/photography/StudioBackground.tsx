import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type {
  PhotographyBackgroundPreset,
  PhotographyModelSize,
} from '../../types/app'
import { PHOTOGRAPHY_BACKGROUND_PRESETS } from '../../types/app'

interface StudioBackgroundProps {
  /** 是否启用摄影模式背景 */
  enabled: boolean
  /** 背景预设 */
  preset: PhotographyBackgroundPreset
  /** 自定义背景色（brand 预设时使用） */
  customColor?: string
  /** 是否显示地面 */
  floorEnabled: boolean
  /** 地面颜色 */
  floorColor: string
  /** 地面反射强度 0~1 */
  floorReflection: number
  /** 地面阴影强度 0~1 */
  floorShadowIntensity: number
  /** 模型尺寸，用于决定地面大小 */
  modelSize: PhotographyModelSize
}

/**
 * 摄影棚背景与地面系统。
 *
 * 功能：
 * 1. 根据预设/自定义颜色设置场景背景色
 * 2. 渲染无限地面（大平面）
 * 3. 地面接收阴影并带有可控反射
 * 4. 地面大小随模型尺寸自动调整
 */
export default function StudioBackground({
  enabled,
  preset,
  customColor,
  floorEnabled,
  floorColor,
  floorReflection,
  floorShadowIntensity,
  modelSize,
}: StudioBackgroundProps) {
  const { scene } = useThree()

  const backgroundColor = useMemo(() => {
    if (preset === 'brand' && customColor) return customColor
    return PHOTOGRAPHY_BACKGROUND_PRESETS[preset].color
  }, [preset, customColor])

  // 设置场景背景色
  useEffect(() => {
    if (!enabled) return
    const oldBg = scene.background
    scene.background = new THREE.Color(backgroundColor)
    return () => {
      scene.background = oldBg
    }
  }, [enabled, backgroundColor, scene])

  // 地面大小：至少 6x6，且为模型最大边长的 4 倍以上
  const floorSize = useMemo(() => {
    const maxDim = Math.max(modelSize.width, modelSize.depth, 1)
    return Math.max(8, maxDim * 5)
  }, [modelSize])

  if (!enabled) return null

  return (
    <>
      {floorEnabled && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -2.6, 0]}
          receiveShadow
        >
          <planeGeometry args={[floorSize, floorSize]} />
          <meshStandardMaterial
            color={floorColor}
            roughness={1 - floorReflection}
            metalness={floorReflection * 0.3}
            transparent
            opacity={0.85 + floorShadowIntensity * 0.1}
          />
        </mesh>
      )}
    </>
  )
}