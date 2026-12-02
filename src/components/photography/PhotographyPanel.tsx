import { useCallback, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  Camera,
  Aperture,
  Palette,
  Grid3X3,
  Sunset,
  Sparkles,
  Box,
  Layers,
  Target,
} from 'lucide-react'
import type {
  PhotographyModeState,
  PhotographyCameraPreset,
  PhotographyFocalLength,
  PhotographyBackgroundPreset,
  PhotographySchemePreset,
} from '../../types/app'
import {
  PHOTOGRAPHY_CAMERA_PRESETS,
  PHOTOGRAPHY_FOCAL_LENGTHS,
  PHOTOGRAPHY_BACKGROUND_PRESETS,
  PHOTOGRAPHY_SCHEME_PRESETS,
  applyPhotographyScheme,
} from '../../types/app'
import { cn } from '../../lib/utils'

interface Props {
  state: PhotographyModeState
  onChange: (state: PhotographyModeState) => void
}

const SCHEME_OPTIONS: Array<{
  value: PhotographySchemePreset
  icon: React.ReactNode
  gradient: string
}> = [
  {
    value: 'ecommerce-white',
    icon: <Box className="w-4 h-4" />,
    gradient: 'from-slate-400/30 to-white/30',
  },
  {
    value: 'premium',
    icon: <Sparkles className="w-4 h-4" />,
    gradient: 'from-amber-500/30 to-orange-500/20',
  },
  {
    value: 'tech',
    icon: <Target className="w-4 h-4" />,
    gradient: 'from-blue-500/30 to-cyan-500/20',
  },
  {
    value: 'luxury',
    icon: <Layers className="w-4 h-4" />,
    gradient: 'from-purple-500/30 to-pink-500/20',
  },
  {
    value: 'food',
    icon: <Sunset className="w-4 h-4" />,
    gradient: 'from-orange-400/30 to-amber-300/20',
  },
]

export default function PhotographyPanel({ state, onChange }: Props) {
  const scheme = useMemo(
    () => PHOTOGRAPHY_SCHEME_PRESETS[state.schemePreset],
    [state.schemePreset]
  )

  const updateState = useCallback(
    (partial: Partial<PhotographyModeState>) => {
      onChange({ ...state, ...partial })
    },
    [state, onChange]
  )

  const handleSchemeChange = useCallback(
    (preset: PhotographySchemePreset) => {
      onChange(applyPhotographyScheme(state, preset))
    },
    [state, onChange]
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-4 flex-shrink-0"
    >
      {/* 标题 */}
      <div className="flex items-center gap-2.5 mb-4">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent-purple/20 to-accent-cyan/20 flex items-center justify-center">
          <Camera className="w-4 h-4 text-accent-purple" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink-900">商品摄影模式</h3>
          <p className="text-[11px] text-ink-500 mt-0.5">Product Photography</p>
        </div>
      </div>

      {/* 摄影方案预设 */}
      <div className="mb-5">
        <label className="text-[11px] font-medium text-ink-500 mb-2 block uppercase tracking-wider">
          摄影方案
        </label>
        <div className="grid grid-cols-1 gap-2">
          {SCHEME_OPTIONS.map((opt) => {
            const config = PHOTOGRAPHY_SCHEME_PRESETS[opt.value]
            const active = state.schemePreset === opt.value
            return (
              <button
                key={opt.value}
                onClick={() => handleSchemeChange(opt.value)}
                className={cn(
                  'relative p-3 rounded-xl text-left transition-all duration-200 overflow-hidden',
                  active
                    ? 'bg-surface-100 border border-black/[0.06] shadow-soft'
                    : 'bg-surface-100 border border-black/[0.04] hover:bg-surface-100'
                )}
              >
                <div
                  className={cn(
                    'absolute inset-0 opacity-50 bg-gradient-to-br',
                    active ? opt.gradient : 'opacity-0'
                  )}
                />
                <div className="relative flex items-center gap-3">
                  <div
                    className={cn(
                      'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
                      active
                        ? 'bg-surface-200 text-ink-900'
                        : 'bg-surface-100 text-ink-500'
                    )}
                  >
                    {opt.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'text-xs font-medium',
                        active ? 'text-ink-900' : 'text-ink-700'
                      )}
                    >
                      {config.label}
                    </p>
                    <p className="text-[10px] text-ink-500 mt-0.5 leading-tight">
                      {config.description}
                    </p>
                  </div>
                </div>
                {active && (
                  <motion.div
                    layoutId="photo-scheme-active"
                    className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-accent-purple shadow-glow"
                  />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* 相机机位 */}
      <div className="mb-5">
        <label className="text-[11px] font-medium text-ink-500 mb-2 block uppercase tracking-wider flex items-center gap-1.5">
          <Grid3X3 className="w-3.5 h-3.5" />
          相机机位
        </label>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(PHOTOGRAPHY_CAMERA_PRESETS) as PhotographyCameraPreset[]).map(
            (preset) => {
              const config = PHOTOGRAPHY_CAMERA_PRESETS[preset]
              const active = state.cameraPreset === preset
              return (
                <button
                  key={preset}
                  onClick={() => updateState({ cameraPreset: preset })}
                  className={cn(
                    'p-2.5 rounded-xl text-left transition-all',
                    active
                      ? 'bg-surface-100 border border-black/[0.06] shadow-soft'
                      : 'bg-surface-100 border border-black/[0.04] hover:bg-surface-100'
                  )}
                >
                  <p
                    className={cn(
                      'text-[11px] font-medium',
                      active ? 'text-ink-900' : 'text-ink-700'
                    )}
                  >
                    {config.label}
                  </p>
                  <p className="text-[10px] text-ink-500 mt-0.5 leading-tight">
                    {config.description}
                  </p>
                </button>
              )
            }
          )}
        </div>
      </div>

      {/* 镜头焦距 */}
      <div className="mb-5">
        <label className="text-[11px] font-medium text-ink-500 mb-2 block uppercase tracking-wider flex items-center gap-1.5">
          <Aperture className="w-3.5 h-3.5" />
          镜头焦距
        </label>
        <div className="flex p-1 rounded-xl bg-surface-100 border border-black/[0.04]">
          {PHOTOGRAPHY_FOCAL_LENGTHS.map((fl) => (
            <button
              key={fl}
              onClick={() => updateState({ focalLength: fl })}
              className={cn(
                'flex-1 py-1.5 rounded-lg text-[11px] font-medium transition-all',
                state.focalLength === fl
                  ? 'bg-white text-ink-900 shadow-sm'
                  : 'text-ink-500 hover:text-ink-700'
              )}
            >
              {fl}mm
            </button>
          ))}
        </div>
      </div>

      {/* 背景预设 */}
      <div className="mb-5">
        <label className="text-[11px] font-medium text-ink-500 mb-2 block uppercase tracking-wider flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5" />
          摄影背景
        </label>
        <div className="grid grid-cols-2 gap-2">
          {(
            Object.keys(PHOTOGRAPHY_BACKGROUND_PRESETS) as PhotographyBackgroundPreset[]
          ).map((preset) => {
            const config = PHOTOGRAPHY_BACKGROUND_PRESETS[preset]
            const active = state.backgroundPreset === preset
            return (
              <button
                key={preset}
                onClick={() => updateState({ backgroundPreset: preset })}
                className={cn(
                  'p-2 rounded-xl text-left transition-all flex items-center gap-2',
                  active
                    ? 'bg-surface-100 border border-black/[0.06] shadow-soft'
                    : 'bg-surface-100 border border-black/[0.04] hover:bg-surface-100'
                )}
              >
                <div
                  className="w-6 h-6 rounded-md border border-black/[0.08] flex-shrink-0"
                  style={{ backgroundColor: config.color }}
                />
                <span
                  className={cn(
                    'text-[11px] font-medium',
                    active ? 'text-ink-900' : 'text-ink-700'
                  )}
                >
                  {config.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 品牌色自定义 */}
      {state.backgroundPreset === 'brand' && (
        <div className="mb-5 p-3 rounded-xl bg-surface-100/60 border border-black/[0.04]">
          <label className="text-[11px] font-medium text-ink-500 mb-2 block">
            自定义背景色
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={state.backgroundColor}
              onChange={(e) => updateState({ backgroundColor: e.target.value })}
              className="w-8 h-8 rounded-lg border border-black/[0.08] cursor-pointer"
            />
            <input
              type="text"
              value={state.backgroundColor}
              onChange={(e) => updateState({ backgroundColor: e.target.value })}
              className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-black/[0.06] text-[11px] text-ink-700 font-mono"
            />
          </div>
        </div>
      )}

      {/* 地面设置 */}
      <div className="p-3 rounded-xl bg-surface-100/60 border border-black/[0.04]">
        <div className="flex items-center justify-between mb-3">
          <label className="text-[11px] font-medium text-ink-500 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            摄影棚地面
          </label>
          <button
            onClick={() => updateState({ floorEnabled: !state.floorEnabled })}
            className={cn(
              'w-9 h-5 rounded-full transition-colors relative',
              state.floorEnabled ? 'bg-accent-purple' : 'bg-surface-300'
            )}
          >
            <span
              className={cn(
                'absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform',
                state.floorEnabled && 'translate-x-4'
              )}
            />
          </button>
        </div>

        {state.floorEnabled && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={state.floorColor}
                onChange={(e) => updateState({ floorColor: e.target.value })}
                className="w-8 h-8 rounded-lg border border-black/[0.08] cursor-pointer"
              />
              <span className="text-[11px] text-ink-700 font-mono">{state.floorColor}</span>
            </div>

            <MiniSlider
              label="反射强度"
              value={state.floorReflection}
              min={0}
              max={1}
              step={0.05}
              onChange={(v) => updateState({ floorReflection: v })}
            />
            <MiniSlider
              label="阴影强度"
              value={state.floorShadowIntensity}
              min={0}
              max={1}
              step={0.05}
              onChange={(v) => updateState({ floorShadowIntensity: v })}
            />
          </div>
        )}
      </div>

      {/* 当前方案提示 */}
      <div className="mt-4 p-3 rounded-xl bg-accent-purple/5 border border-accent-purple/10">
        <p className="text-[10px] text-ink-500 leading-relaxed">
          当前方案：<span className="text-accent-purple font-medium">{scheme.label}</span>
          <br />
          {scheme.description}
        </p>
      </div>
    </motion.div>
  )
}

function MiniSlider({
  label,
  value,
  min,
  max,
  step,
  onChange,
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
        <span className="font-mono text-ink-700">{Math.round(value * 100)}%</span>
      </div>
      <div className="relative h-1 rounded-full bg-surface-500">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-accent-purple/70 to-accent-cyan/70"
          style={{ width: `${percentage}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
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