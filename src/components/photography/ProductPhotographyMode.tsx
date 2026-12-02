import { useMemo } from 'react'
import type { ReactNode } from 'react'
import type { PhotographyModeState, PhotographyModelSize, StudioLightSystem } from '../../types/app'
import { PHOTOGRAPHY_SCHEME_PRESETS } from '../../types/app'
import CameraPresets from './CameraPresets'
import StudioLighting from './StudioLighting'
import StudioBackground from './StudioBackground'

interface ProductPhotographyModeProps {
  /** 是否启用摄影模式 */
  enabled: boolean
  /** 摄影模式状态 */
  state: PhotographyModeState
  /** 当前模型尺寸 */
  modelSize: PhotographyModelSize
  /** 模型中心高度（用于相机 LookAt） */
  modelCenterY?: number
  /** 当前专业灯光系统状态 */
  studioLightSystem: StudioLightSystem
  /** 灯光系统变化回调 */
  onStudioLightSystemChange: (system: StudioLightSystem) => void
  /** 子节点：模型、展台等 */
  children?: ReactNode
}

/**
 * 商品摄影模式总控组件。
 *
 * 当 enabled 为 true 时，自动接管：
 * - 相机机位与焦距（CameraPresets）
 * - 摄影棚三点布光（StudioLighting）
 * - 背景与地面（StudioBackground）
 *
 * 子节点继续正常渲染模型和展台。
 */
export default function ProductPhotographyMode({
  enabled,
  state,
  modelSize,
  modelCenterY = 0.6,
  studioLightSystem,
  onStudioLightSystemChange,
  children,
}: ProductPhotographyModeProps) {
  const scheme = useMemo(
    () => PHOTOGRAPHY_SCHEME_PRESETS[state.schemePreset],
    [state.schemePreset]
  )

  return (
    <>
      <CameraPresets
        enabled={enabled}
        preset={state.cameraPreset}
        focalLength={state.focalLength}
        modelSize={modelSize}
        modelCenterY={modelCenterY}
      />
      <StudioLighting
        enabled={enabled}
        lights={scheme.lights}
        studioLightSystem={studioLightSystem}
        onStudioLightSystemChange={onStudioLightSystemChange}
      />
      <StudioBackground
        enabled={enabled}
        preset={state.backgroundPreset}
        customColor={state.backgroundColor}
        floorEnabled={state.floorEnabled}
        floorColor={state.floorColor}
        floorReflection={state.floorReflection}
        floorShadowIntensity={state.floorShadowIntensity}
        modelSize={modelSize}
      />
      {children}
    </>
  )
}