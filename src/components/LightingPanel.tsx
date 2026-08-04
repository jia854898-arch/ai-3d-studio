import { useCallback, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Sun,
  Lamp,
  Sparkles,
  Settings2,
  Lightbulb,
  Palette,
  Layers,
  SlidersHorizontal,
  Wand2,
} from 'lucide-react'
import type { LightingConfig, LightPreset, StudioLightSystem } from '../types/app'
import { LIGHT_PRESETS } from '../types/app'
import { cn } from '../lib/utils'
import LightingEditor from './3d/LightingEditor'

interface Props {
  lighting: LightingConfig
  onLightingChange: (config: LightingConfig) => void
  studioLightSystem?: StudioLightSystem
  onStudioLightSystemChange?: (system: StudioLightSystem) => void
}

type LightingTab = 'preset' | 'professional'

const PRESET_OPTIONS: Array<{
  value: LightPreset
  label: string
  description: string
  icon: React.ReactNode
  gradient: string
}> = [
  {
    value: 'studio',
    label: '商业摄影棚',
    description: '白底柔光 · 电商主图',
    icon: <Sun className="w-4 h-4" />,
    gradient: 'from-yellow-500/30 to-orange-500/20'
  },
  {
    value: 'tech-blue',
    label: '科技蓝光',
    description: '冷色轮廓 · 科技产品',
    icon: <Sparkles className="w-4 h-4" />,
    gradient: 'from-blue-500/30 to-cyan-500/20'
  },
  {
    value: 'luxury',
    label: '奢侈品展示',
    description: '暗部聚光 · 高级广告',
    icon: <Lamp className="w-4 h-4" />,
    gradient: 'from-amber-500/30 to-yellow-600/20'
  },
  {
    value: 'custom',
    label: '自定义灯光',
    description: '自由调整参数',
    icon: <Settings2 className="w-4 h-4" />,
    gradient: 'from-purple-500/30 to-pink-500/20'
  }
]

export default function LightingPanel({
  lighting,
  onLightingChange,
  studioLightSystem,
  onStudioLightSystemChange,
}: Props) {
  const [activeTab, setActiveTab] = useState<LightingTab>('preset')

  const updateConfig = useCallback((partial: Partial<LightingConfig>) => {
    onLightingChange({ ...lighting, ...partial })
  }, [lighting, onLightingChange])

  const handlePresetChange = useCallback((preset: LightPreset) => {
    if (preset === 'custom') {
      onLightingChange({
        ...lighting,
        preset: 'custom'
      })
    } else {
      onLightingChange({ ...LIGHT_PRESETS[preset], preset })
    }
  }, [lighting, onLightingChange])

  const kelvinToLabel = (k: number) => {
    if (k < 3500) return '暖色'
    if (k < 5500) return '自然光'
    if (k < 7500) return '冷白'
    return '冷蓝'
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-4 flex-shrink-0"
    >
      {/* 标题 */}
      <div className="flex items-center gap-2.5 mb-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center">
          <Lightbulb className="w-4 h-4 text-amber-400" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink-900">灯光渲染</h3>
          <p className="text-[11px] text-ink-500 mt-0.5">Lighting & Studio</p>
        </div>
      </div>

      {/* Tab 切换 */}
      <div className="flex p-1 rounded-xl bg-surface-100 border border-black/[0.04] mb-4">
        <button
          onClick={() => setActiveTab('preset')}
          className={cn(
            'flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-medium transition-all',
            activeTab === 'preset'
              ? 'bg-white text-ink-900 shadow-sm'
              : 'text-ink-500 hover:text-ink-700'
          )}
        >
          <Wand2 className="w-3.5 h-3.5" />
          预设
        </button>
        <button
          onClick={() => setActiveTab('professional')}
          className={cn(
            'flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-medium transition-all',
            activeTab === 'professional'
              ? 'bg-white text-ink-900 shadow-sm'
              : 'text-ink-500 hover:text-ink-700'
          )}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          专业灯光
        </button>
      </div>

      {activeTab === 'preset' && (
        <>
          {/* 预设选择 */}
      <div className="mb-5">
        <label className="text-[11px] font-medium text-ink-500 mb-2 block uppercase tracking-wider">
          预设方案
        </label>
        <div className="grid grid-cols-2 gap-2">
          {PRESET_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => handlePresetChange(opt.value)}
              className={cn(
                'relative p-3 rounded-xl text-left transition-all duration-200 overflow-hidden',
                lighting.preset === opt.value
                  ? 'bg-surface-100 border border-black/[0.06] shadow-soft'
                  : 'bg-surface-100 border border-black/[0.04] hover:bg-surface-100'
              )}
            >
              <div className={cn(
                'absolute inset-0 opacity-50 bg-gradient-to-br',
                lighting.preset === opt.value ? opt.gradient : 'opacity-0'
              )} />
              <div className="relative">
                <div className={cn(
                  'w-7 h-7 rounded-lg flex items-center justify-center mb-2',
                  lighting.preset === opt.value
                    ? 'bg-surface-200 text-ink-900'
                    : 'bg-surface-100 text-ink-500'
                )}>
                  {opt.icon}
                </div>
                <p className={cn(
                  'text-xs font-medium',
                  lighting.preset === opt.value ? 'text-ink-900' : 'text-ink-700'
                )}>
                  {opt.label}
                </p>
                <p className="text-[10px] text-ink-500 mt-0.5 leading-tight">
                  {opt.description}
                </p>
              </div>
              {lighting.preset === opt.value && (
                <motion.div
                  layoutId="preset-active"
                  className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-accent-blue shadow-glow"
                />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* 参数调节 */}
      <div className="space-y-4">
        {/* 亮度 */}
        <SliderControl
          label="亮度"
          icon={<Sun className="w-3.5 h-3.5" />}
          value={lighting.intensity}
          min={0.1}
          max={3}
          step={0.1}
          display={`${Math.round(lighting.intensity * 100)}%`}
          onChange={v => updateConfig({ intensity: v })}
        />

        {/* 色温 */}
        <SliderControl
          label="色温"
          icon={<Palette className="w-3.5 h-3.5" />}
          value={lighting.colorTemperature}
          min={2000}
          max={10000}
          step={100}
          display={`${lighting.colorTemperature}K · ${kelvinToLabel(lighting.colorTemperature)}`}
          onChange={v => updateConfig({ colorTemperature: v })}
          colorTrack
        />

        {/* 阴影强度 */}
        <SliderControl
          label="阴影强度"
          icon={<Layers className="w-3.5 h-3.5" />}
          value={lighting.shadowIntensity}
          min={0}
          max={1}
          step={0.05}
          display={`${Math.round(lighting.shadowIntensity * 100)}%`}
          onChange={v => updateConfig({ shadowIntensity: v })}
        />

        {/* 光源方向（X/Z） */}
        <div className="p-3 rounded-xl bg-surface-100/60 border border-black/[0.04]">
          <label className="text-[11px] font-medium text-ink-500 mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v4M12 18v4M2 12h4M18 12h4" strokeLinecap="round" opacity={0.4} />
              </svg>
              光源位置
            </span>
            <span className="text-[10px] text-ink-400">X: {lighting.lightX.toFixed(1)} · Z: {lighting.lightZ.toFixed(1)}</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <MiniSlider
              label="水平 (X)"
              value={lighting.lightX}
              min={-5}
              max={5}
              step={0.1}
              onChange={v => updateConfig({ lightX: v })}
            />
            <MiniSlider
              label="垂直 (Z)"
              value={lighting.lightZ}
              min={-5}
              max={5}
              step={0.1}
              onChange={v => updateConfig({ lightZ: v })}
            />
          </div>
          <div className="mt-3">
            <MiniSlider
              label="高度 (Y)"
              value={lighting.lightY}
              min={0.5}
              max={10}
              step={0.1}
              onChange={v => updateConfig({ lightY: v })}
            />
          </div>
        </div>
      </div>

      {/* 重置按钮 */}
      <button
        onClick={() => handlePresetChange(lighting.preset !== 'custom' ? lighting.preset : 'studio')}
        className="mt-4 w-full btn-secondary text-xs py-2"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        重置当前预设
      </button>
        </>
      )}

      {activeTab === 'professional' && studioLightSystem && onStudioLightSystemChange && (
        <LightingEditor system={studioLightSystem} onChange={onStudioLightSystemChange} />
      )}

      {activeTab === 'professional' && (!studioLightSystem || !onStudioLightSystemChange) && (
        <div className="text-center py-6 rounded-xl bg-surface-100/40 border border-dashed border-black/[0.06]">
          <p className="text-[11px] text-ink-500">专业灯光系统未启用</p>
        </div>
      )}
    </motion.div>
  )
}

interface SliderControlProps {
  label: string
  icon?: React.ReactNode
  value: number
  min: number
  max: number
  step: number
  display: string
  onChange: (v: number) => void
  colorTrack?: boolean
}

function SliderControl({ label, icon, value, min, max, step, display, onChange, colorTrack }: SliderControlProps) {
  const percentage = ((value - min) / (max - min)) * 100

  return (
    <div>
      <label className="text-[11px] font-medium text-ink-500 mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-ink-700">
          <span className="text-ink-500">{icon}</span>
          {label}
        </span>
        <span className="text-[10px] text-accent-blue font-mono bg-accent-blue/10 px-1.5 py-0.5 rounded">
          {display}
        </span>
      </label>
      <div className="relative h-1.5 rounded-full bg-surface-500">
        <div
          className={cn(
            'absolute inset-y-0 left-0 rounded-full',
            colorTrack
              ? 'bg-gradient-to-r from-amber-400 via-yellow-200 to-blue-400'
              : 'bg-gradient-to-r from-accent-blue to-accent-purple'
          )}
          style={{ width: `${percentage}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={e => onChange(parseFloat(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <div
          className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white shadow-lg border-2 border-accent-blue pointer-events-none transition-all"
          style={{ left: `calc(${percentage}% - 8px)` }}
        />
      </div>
    </div>
  )
}

function MiniSlider({
  label, value, min, max, step, onChange
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (v: number) => void
}) {
  const percentage = ((value - min) / (max - min)) * 100
  return (
    <div>
      <div className="text-[10px] text-ink-500 mb-1.5 flex justify-between">
        <span>{label}</span>
        <span className="font-mono text-ink-700">{value.toFixed(1)}</span>
      </div>
      <div className="relative h-1 rounded-full bg-surface-500">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-accent-blue/70 to-accent-cyan/70"
          style={{ width: `${percentage}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={e => onChange(parseFloat(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <div
          className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow pointer-events-none"
          style={{ left: `calc(${percentage}% - 6px)` }}
        />
      </div>
    </div>
  )
}
