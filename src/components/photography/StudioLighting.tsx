import { useEffect, useMemo } from 'react'
import type { PhotographySchemeConfig, StudioLightSystem, StudioLightType } from '../../types/app'
import { createStudioLight } from '../../types/app'

interface StudioLightingProps {
  /** 是否启用摄影模式灯光 */
  enabled: boolean
  /** 灯光配置（来自当前摄影方案） */
  lights: PhotographySchemeConfig['lights']
  /** 当前专业灯光系统状态 */
  studioLightSystem: StudioLightSystem
  /** 灯光系统变化回调 */
  onStudioLightSystemChange: (system: StudioLightSystem) => void
}

/**
 * 摄影棚三点布光系统。
 *
 * 负责把当前摄影方案的灯光配置同步到 StudioLightSystem，
 * 从而复用现有的 LightPicker / LightingEditor 进行交互编辑。
 *
 * 进入摄影模式时：
 * - 自动创建 Key / Fill / Rim 灯光
 * - 保留用户后续手动调整的结果，直到切换方案或关闭摄影模式
 */
export default function StudioLighting({
  enabled,
  lights,
  studioLightSystem,
  onStudioLightSystemChange,
}: StudioLightingProps) {
  // 把摄影方案灯光转换为 StudioLight 对象
  const schemeLights = useMemo(() => {
    return lights.map((light) => {
      const type: StudioLightType = light.type === 'rectArea' ? 'rectArea' : light.type
      return createStudioLight(type, {
        name: light.name,
        position: { x: light.position[0], y: light.position[1], z: light.position[2] },
        target: light.target
          ? { x: light.target[0], y: light.target[1], z: light.target[2] }
          : { x: 0, y: 0, z: 0 },
        intensity: light.intensity,
        color: light.color,
        width: light.width,
        height: light.height,
        castShadow: type === 'rectArea' || type === 'directional' || type === 'spot',
      })
    })
  }, [lights])

  // 进入摄影模式时：用方案灯光替换当前灯光
  // 关闭摄影模式时：恢复原灯光系统（可选，这里保持用户调整结果）
  useEffect(() => {
    if (!enabled) return

    onStudioLightSystemChange({
      ...studioLightSystem,
      enabled: true,
      lights: schemeLights,
      selectedLightId: null,
      transformMode: 'translate',
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, schemeLights])

  return null
}