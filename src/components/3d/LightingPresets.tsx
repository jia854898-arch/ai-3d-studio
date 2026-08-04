import { useCallback } from 'react'
import {
  Sun,
  CircleDot,
  Sparkles,
  Gem,
  Flame,
  Camera,
} from 'lucide-react'
import type { StudioLightSystem, StudioLightPresetName } from '../../types/app'
import { STUDIO_LIGHT_PRESETS, createThreePointLighting } from '../../types/app'
import { cn } from '../../lib/utils'

interface LightingPresetsProps {
  currentPreset?: StudioLightPresetName | null
  onApplyPreset: (system: StudioLightSystem) => void
  onApplyThreePoint?: () => void
  compact?: boolean
}

const PRESET_META: Array<{
  value: StudioLightPresetName
  label: string
  description: string
  icon: React.ReactNode
  gradient: string
}> = [
  {
    value: 'studio',
    label: '默认摄影棚',
    description: '柔和主光 + 补光',
    icon: <Sun className="w-3.5 h-3.5" />,
    gradient: 'from-amber-400/20 to-orange-400/20',
  },
  {
    value: 'white-background',
    label: '电商白底',
    description: '高亮均匀 弱化阴影',
    icon: <CircleDot className="w-3.5 h-3.5" />,
    gradient: 'from-slate-200/30 to-white/30',
  },
  {
    value: 'commercial',
    label: '高级商业广告',
    description: '三点布光 强对比',
    icon: <Gem className="w-3.5 h-3.5" />,
    gradient: 'from-purple-400/20 to-pink-400/20',
  },
  {
    value: 'tech-blue',
    label: '科技蓝光',
    description: '冷色轮廓 科技感',
    icon: <Sparkles className="w-3.5 h-3.5" />,
    gradient: 'from-blue-400/20 to-cyan-400/20',
  },
  {
    value: 'warm',
    label: '暖色产品展示',
    description: '暖调柔光 舒适氛围',
    icon: <Flame className="w-3.5 h-3.5" />,
    gradient: 'from-orange-300/20 to-amber-300/20',
  },
]

export default function LightingPresets({
  currentPreset,
  onApplyPreset,
  onApplyThreePoint,
  compact = false,
}: LightingPresetsProps) {
  const handlePreset = useCallback((name: StudioLightPresetName) => {
    const preset = STUDIO_LIGHT_PRESETS[name]
    if (!preset) return
    // 深拷贝，避免后续编辑污染预设
    onApplyPreset({
      ...preset,
      lights: preset.lights.map(l => ({ ...l })),
    })
  }, [onApplyPreset])

  const handleThreePoint = useCallback(() => {
    if (onApplyThreePoint) {
      onApplyThreePoint()
      return
    }
    onApplyPreset({
      enabled: true,
      ambientIntensity: 0.2,
      selectedLightId: null,
      transformMode: 'translate',
      lights: createThreePointLighting(),
    })
  }, [onApplyPreset, onApplyThreePoint])

  return (
    <div className="space-y-3">
      {/* 三点布光快捷按钮 */}
      <button
        onClick={handleThreePoint}
        className="w-full relative overflow-hidden rounded-xl p-3 text-left transition-all bg-gradient-to-r from-accent-blue/10 to-accent-purple/10 border border-accent-blue/20 hover:border-accent-blue/40 hover:shadow-glow"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-accent-blue/15 text-accent-blue flex items-center justify-center">
            <Camera className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-ink-900">摄影棚模式</p>
            <p className="text-[10px] text-ink-500">一键生成 Key / Fill / Rim 三点布光</p>
          </div>
        </div>
      </button>

      {/* 预设网格 */}
      <div className={cn('grid gap-2', compact ? 'grid-cols-1' : 'grid-cols-2')}>
        {PRESET_META.map(meta => (
          <button
            key={meta.value}
            onClick={() => handlePreset(meta.value)}
            className={cn(
              'relative overflow-hidden rounded-xl p-2.5 text-left transition-all border',
              currentPreset === meta.value
                ? 'bg-surface-100 border-accent-blue/30 shadow-soft'
                : 'bg-surface-100 border-black/[0.04] hover:border-black/[0.08] hover:bg-white'
            )}
          >
            <div className={cn('absolute inset-0 opacity-40 bg-gradient-to-br', meta.gradient)} />
            <div className="relative">
              <div className={cn(
                'w-6 h-6 rounded-md flex items-center justify-center mb-1.5',
                currentPreset === meta.value ? 'text-accent-blue bg-accent-blue/10' : 'text-ink-500 bg-surface-200'
              )}>
                {meta.icon}
              </div>
              <p className={cn('text-[11px] font-medium', currentPreset === meta.value ? 'text-ink-900' : 'text-ink-700')}>
                {meta.label}
              </p>
              <p className="text-[9px] text-ink-500 leading-tight mt-0.5">{meta.description}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
