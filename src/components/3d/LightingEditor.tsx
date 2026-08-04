import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sun,
  Plus,
  Trash2,
  ChevronDown,
  ChevronRight,
  Move3D,
  Rotate3D,
  Maximize2,
  Copy,
  Layers,
  Palette,
  Lightbulb,
  ToggleLeft,
  ToggleRight,
  Settings2,
  MousePointer2,
  Camera,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  CircleDot,
} from 'lucide-react'
import type {
  StudioLight,
  StudioLightSystem,
  StudioLightType,
  ShadowQuality,
  StudioLightPresetName,
  LightTransformMode,
} from '../../types/app'
import {
  createStudioLight,
  SHADOW_QUALITY_MAP_SIZE,
  STUDIO_LIGHT_PRESETS,
} from '../../types/app'
import { cn } from '../../lib/utils'
import LightingPresets from './LightingPresets'

interface LightingEditorProps {
  system: StudioLightSystem
  onChange: (system: StudioLightSystem) => void
}

const TYPE_OPTIONS: Array<{ value: StudioLightType; label: string }> = [
  { value: 'directional', label: '方向光' },
  { value: 'point', label: '点光' },
  { value: 'spot', label: '聚光' },
  { value: 'rectArea', label: '矩形光' },
]

const SHADOW_QUALITY_OPTIONS: Array<{ value: ShadowQuality; label: string }> = [
  { value: 'low', label: '低' },
  { value: 'medium', label: '中' },
  { value: 'high', label: '高' },
]

export default function LightingEditor({ system, onChange }: LightingEditorProps) {
  const updateSystem = useCallback((partial: Partial<StudioLightSystem>) => {
    onChange({ ...system, ...partial })
  }, [system, onChange])

  const updateLight = useCallback((id: string, partial: Partial<StudioLight>) => {
    onChange({
      ...system,
      lights: system.lights.map(l => (l.id === id ? { ...l, ...partial } : l)),
    })
  }, [system, onChange])

  const addLight = useCallback((type: StudioLightType) => {
    const names: Record<StudioLightType, string> = {
      directional: '方向光',
      point: '点光',
      spot: '聚光',
      rectArea: '矩形光',
    }
    const newLight = createStudioLight(type, {
      name: `${names[type]} ${system.lights.length + 1}`,
      position: { x: 2 + system.lights.length * 0.5, y: 4, z: 3 },
    })
    onChange({ ...system, lights: [...system.lights, newLight], enabled: true })
  }, [system, onChange])

  const removeLight = useCallback((id: string) => {
    onChange({
      ...system,
      lights: system.lights.filter(l => l.id !== id),
      selectedLightId: system.selectedLightId === id ? null : system.selectedLightId,
    })
  }, [system, onChange])

  const applyPreset = useCallback((presetSystem: StudioLightSystem) => {
    onChange({ ...presetSystem, enabled: true })
  }, [onChange])

  const setTransformMode = useCallback((mode: LightTransformMode) => {
    onChange({ ...system, transformMode: mode })
  }, [system, onChange])

  const selectLight = useCallback((id: string | null) => {
    onChange({ ...system, selectedLightId: id })
  }, [system, onChange])

  const duplicateLight = useCallback((id: string) => {
    const light = system.lights.find(l => l.id === id)
    if (!light) return
    const copy: StudioLight = {
      ...light,
      id: `light-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: `${light.name} 副本`,
    }
    onChange({
      ...system,
      lights: [...system.lights, copy],
      selectedLightId: copy.id,
    })
  }, [system, onChange])

  const snapLightToPosition = useCallback((id: string, position: { x: number; y: number; z: number }) => {
    onChange({
      ...system,
      lights: system.lights.map(l => {
        if (l.id !== id) return l
        const updated = { ...l, position }
        if (l.type === 'directional' || l.type === 'spot') {
          updated.target = { x: 0, y: 0, z: 0 }
        }
        return updated
      }),
    })
  }, [system, onChange])

  const detectCurrentPreset = useCallback((): StudioLightPresetName | null => {
    const entries = Object.entries(STUDIO_LIGHT_PRESETS) as [StudioLightPresetName, StudioLightSystem][]
    for (const [name, preset] of entries) {
      if (
        preset.ambientIntensity === system.ambientIntensity &&
        preset.lights.length === system.lights.length &&
        preset.lights.every((pl, i) => {
          const l = system.lights[i]
          return (
            l &&
            pl.name === l.name &&
            pl.type === l.type &&
            pl.color === l.color &&
            pl.intensity === l.intensity &&
            pl.position.x === l.position.x &&
            pl.position.y === l.position.y &&
            pl.position.z === l.position.z
          )
        })
      ) {
        return name
      }
    }
    return null
  }, [system])

  const currentPreset = detectCurrentPreset()

  return (
    <div className="space-y-4">
      {/* 启用开关 */}
      <div className="flex items-center justify-between p-3 rounded-xl bg-surface-100/60 border border-black/[0.04]">
        <div className="flex items-center gap-2">
          <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', system.enabled ? 'bg-accent-blue/15 text-accent-blue' : 'bg-surface-200 text-ink-500')}>
            <Lightbulb className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-ink-900">专业灯光系统</p>
            <p className="text-[10px] text-ink-500">{system.enabled ? '已启用' : '已禁用，使用预设模式'}</p>
          </div>
        </div>
        <button
          onClick={() => updateSystem({ enabled: !system.enabled })}
          className={cn('transition-colors', system.enabled ? 'text-accent-blue' : 'text-ink-400')}
        >
          {system.enabled ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6" />}
        </button>
      </div>

      {/* 预设和三点布光 */}
      <div>
        <label className="text-[11px] font-medium text-ink-500 mb-2 block uppercase tracking-wider">预设与布光</label>
        <LightingPresets currentPreset={currentPreset} onApplyPreset={applyPreset} compact />
      </div>

      {system.enabled && (
        <>
          {/* 环境光强度 */}
          <SliderControl
            label="环境光强度"
            icon={<Sun className="w-3.5 h-3.5" />}
            value={system.ambientIntensity}
            min={0}
            max={1}
            step={0.05}
            display={`${Math.round(system.ambientIntensity * 100)}%`}
            onChange={v => updateSystem({ ambientIntensity: v })}
          />

          {/* 变换模式（当选中灯光时） */}
          {system.selectedLightId && (
            <div className="p-3 rounded-xl bg-surface-100/60 border border-black/[0.04] space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-medium text-ink-500 flex items-center gap-1.5">
                  <MousePointer2 className="w-3 h-3" /> 变换模式
                </label>
                <span className="text-[9px] text-ink-400">快捷键 G/R/S</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <ModeButton
                  active={system.transformMode === 'translate'}
                  onClick={() => setTransformMode('translate')}
                  icon={<Move3D className="w-3 h-3" />}
                  label="移动"
                />
                <ModeButton
                  active={system.transformMode === 'rotate'}
                  onClick={() => setTransformMode('rotate')}
                  icon={<Rotate3D className="w-3 h-3" />}
                  label="旋转"
                />
                <ModeButton
                  active={system.transformMode === 'scale'}
                  onClick={() => setTransformMode('scale')}
                  icon={<Maximize2 className="w-3 h-3" />}
                  label="缩放"
                />
              </div>
            </div>
          )}

          {/* 快捷定位（当选中灯光时） */}
          {system.selectedLightId && (
            <div className="p-3 rounded-xl bg-surface-100/60 border border-black/[0.04] space-y-3">
              <label className="text-[10px] font-medium text-ink-500 flex items-center gap-1.5">
                <Camera className="w-3 h-3" /> 吸附到摄影机视角
              </label>
              <div className="grid grid-cols-2 gap-2">
                <SnapButton
                  label="左前45°主光"
                  icon={<ArrowLeft className="w-3 h-3" />}
                  onClick={() => snapLightToPosition(system.selectedLightId!, { x: -4, y: 5, z: 4 })}
                />
                <SnapButton
                  label="右前45°补光"
                  icon={<ArrowRight className="w-3 h-3" />}
                  onClick={() => snapLightToPosition(system.selectedLightId!, { x: 4, y: 4, z: 3 })}
                />
                <SnapButton
                  label="顶部柔光"
                  icon={<ArrowUp className="w-3 h-3" />}
                  onClick={() => snapLightToPosition(system.selectedLightId!, { x: 0, y: 7, z: 0 })}
                />
                <SnapButton
                  label="背部轮廓光"
                  icon={<CircleDot className="w-3 h-3" />}
                  onClick={() => snapLightToPosition(system.selectedLightId!, { x: 0, y: 4, z: -6 })}
                />
                <SnapButton
                  label="环绕光"
                  icon={<Camera className="w-3 h-3" />}
                  onClick={() => snapLightToPosition(system.selectedLightId!, { x: 0, y: 3.5, z: 5 })}
                  className="col-span-2"
                />
              </div>
            </div>
          )}

          {/* 添加灯光 */}
          <div>
            <label className="text-[11px] font-medium text-ink-500 mb-2 block uppercase tracking-wider">添加灯光</label>
            <div className="grid grid-cols-2 gap-2">
              {TYPE_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => addLight(opt.value)}
                  className="flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg bg-surface-100 hover:bg-surface-200 border border-black/[0.04] text-[11px] font-medium text-ink-700 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 灯光列表 */}
          <div className="space-y-2">
            <label className="text-[11px] font-medium text-ink-500 block uppercase tracking-wider">
              灯光列表 ({system.lights.length})
            </label>
            <AnimatePresence initial={false}>
              {system.lights.map(light => (
                <LightItem
                  key={light.id}
                  light={light}
                  selected={light.id === system.selectedLightId}
                  onUpdate={updateLight}
                  onSelect={selectLight}
                  onDuplicate={duplicateLight}
                  onRemove={removeLight}
                />
              ))}
            </AnimatePresence>
            {system.lights.length === 0 && (
              <div className="text-center py-6 rounded-xl bg-surface-100/40 border border-dashed border-black/[0.06]">
                <p className="text-[11px] text-ink-500">暂无灯光，点击上方按钮添加</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

interface LightItemProps {
  light: StudioLight
  selected: boolean
  onUpdate: (id: string, partial: Partial<StudioLight>) => void
  onSelect: (id: string | null) => void
  onDuplicate: (id: string) => void
  onRemove: (id: string) => void
}

function LightItem({ light, selected, onUpdate, onSelect, onDuplicate, onRemove }: LightItemProps) {
  const [expanded, setExpanded] = useState(selected)

  // 当 3D 中选中该灯光时自动展开
  useEffect(() => {
    if (selected) setExpanded(true)
  }, [selected])

  const typeLabel = TYPE_OPTIONS.find(t => t.value === light.type)?.label ?? light.type

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className={cn(
        'rounded-xl border overflow-hidden transition-colors',
        selected
          ? 'bg-accent-blue/5 border-accent-blue/30'
          : 'bg-surface-100/60 border-black/[0.04]'
      )}
    >
      {/* 头部 */}
      <div
        onClick={() => onSelect(selected ? null : light.id)}
        className="w-full flex items-center justify-between p-3 cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={cn(
              'w-6 h-6 rounded-full flex-shrink-0 border border-white/40 shadow-sm',
              selected && 'ring-2 ring-accent-blue ring-offset-1'
            )}
            style={{ backgroundColor: light.color }}
          />
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink-900 truncate">{light.name}</p>
            <p className="text-[10px] text-ink-500">{typeLabel} · 强度 {light.intensity.toFixed(1)}</p>
          </div>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={e => { e.stopPropagation(); onDuplicate(light.id) }}
            className="p-1.5 rounded-md text-ink-400 hover:text-accent-blue hover:bg-accent-blue/10 transition-colors"
            title="复制"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={e => { e.stopPropagation(); onRemove(light.id) }}
            className="p-1.5 rounded-md text-ink-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
            title="删除"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={e => { e.stopPropagation(); setExpanded(v => !v) }}
            className="p-1.5 rounded-md text-ink-400 hover:text-ink-600 transition-colors"
          >
            {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* 展开详情 */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3 space-y-3">
              {/* 名称 */}
              <TextInput
                label="名称"
                value={light.name}
                onChange={v => onUpdate(light.id, { name: v })}
              />

              {/* 颜色 */}
              <ColorInput
                label="颜色"
                value={light.color}
                onChange={v => onUpdate(light.id, { color: v })}
              />

              {/* 强度 */}
              <SliderControl
                label="强度"
                icon={<Sun className="w-3 h-3" />}
                value={light.intensity}
                min={0}
                max={10}
                step={0.1}
                display={light.intensity.toFixed(1)}
                onChange={v => onUpdate(light.id, { intensity: v })}
              />

              {/* 位置 */}
              <div>
                <label className="text-[10px] font-medium text-ink-500 mb-1.5 flex items-center gap-1">
                  <Move3D className="w-3 h-3" /> 位置
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <NumberInput label="X" value={light.position.x} onChange={v => onUpdate(light.id, { position: { ...light.position, x: v } })} />
                  <NumberInput label="Y" value={light.position.y} onChange={v => onUpdate(light.id, { position: { ...light.position, y: v } })} />
                  <NumberInput label="Z" value={light.position.z} onChange={v => onUpdate(light.id, { position: { ...light.position, z: v } })} />
                </div>
              </div>

              {/* RectArea 尺寸与旋转 */}
              {light.type === 'rectArea' && (
                <>
                  <div>
                    <label className="text-[10px] font-medium text-ink-500 mb-1.5">矩形尺寸</label>
                    <div className="grid grid-cols-2 gap-2">
                      <NumberInput label="宽" value={light.width ?? 2} onChange={v => onUpdate(light.id, { width: v })} min={0.1} step={0.1} />
                      <NumberInput label="高" value={light.height ?? 1} onChange={v => onUpdate(light.id, { height: v })} min={0.1} step={0.1} />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-ink-500 mb-1.5">旋转</label>
                    <div className="grid grid-cols-3 gap-2">
                      <NumberInput label="X" value={light.rotation?.x ?? 0} onChange={v => onUpdate(light.id, { rotation: { ...(light.rotation ?? { x: 0, y: 0, z: 0 }), x: v } })} step={0.1} />
                      <NumberInput label="Y" value={light.rotation?.y ?? 0} onChange={v => onUpdate(light.id, { rotation: { ...(light.rotation ?? { x: 0, y: 0, z: 0 }), y: v } })} step={0.1} />
                      <NumberInput label="Z" value={light.rotation?.z ?? 0} onChange={v => onUpdate(light.id, { rotation: { ...(light.rotation ?? { x: 0, y: 0, z: 0 }), z: v } })} step={0.1} />
                    </div>
                  </div>
                </>
              )}

              {/* 阴影 */}
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-medium text-ink-500 flex items-center gap-1">
                  <Layers className="w-3 h-3" /> 投射阴影
                </label>
                <button
                  onClick={() => onUpdate(light.id, { castShadow: !light.castShadow })}
                  className={cn('transition-colors', light.castShadow ? 'text-accent-blue' : 'text-ink-400')}
                >
                  {light.castShadow ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                </button>
              </div>

              {light.castShadow && (
                <div>
                  <label className="text-[10px] font-medium text-ink-500 mb-1.5 block">阴影质量</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SHADOW_QUALITY_OPTIONS.map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => onUpdate(light.id, { shadowQuality: opt.value })}
                        className={cn(
                          'px-2 py-1.5 rounded-lg text-[10px] font-medium transition-colors border',
                          light.shadowQuality === opt.value
                            ? 'bg-accent-blue/15 text-accent-blue border-accent-blue/30'
                            : 'bg-white text-ink-600 border-black/[0.04] hover:bg-surface-100'
                        )}
                      >
                        {opt.label}
                        <span className="block text-[8px] text-ink-400 font-normal">{SHADOW_QUALITY_MAP_SIZE[opt.value]}px</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ==================== 通用输入组件 ====================

function TextInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-[10px] font-medium text-ink-500 mb-1.5 block">{label}</label>
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-black/[0.06] text-xs text-ink-900 focus:outline-none focus:border-accent-blue/50"
      />
    </div>
  )
}

function NumberInput({
  label,
  value,
  onChange,
  min = -50,
  max = 50,
  step = 0.1,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
}) {
  return (
    <div>
      <label className="text-[9px] text-ink-400 mb-1 block">{label}</label>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={Number(value.toFixed(3))}
        onChange={e => onChange(parseFloat(e.target.value) || 0)}
        className="w-full px-2 py-1 rounded-lg bg-white border border-black/[0.06] text-[11px] text-ink-900 focus:outline-none focus:border-accent-blue/50"
      />
    </div>
  )
}

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center justify-between">
      <label className="text-[10px] font-medium text-ink-500 flex items-center gap-1">
        <Palette className="w-3 h-3" /> {label}
      </label>
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-mono text-ink-500 uppercase">{value}</span>
        <input
          type="color"
          value={value}
          onChange={e => onChange(e.target.value)}
          className="w-7 h-7 rounded-md border border-black/[0.06] cursor-pointer"
        />
      </div>
    </div>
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
}

function SliderControl({ label, icon, value, min, max, step, display, onChange }: SliderControlProps) {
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
        <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-accent-blue to-accent-purple" style={{ width: `${percentage}%` }} />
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

function ModeButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex flex-col items-center justify-center gap-1 py-2 rounded-lg text-[10px] font-medium border transition-all',
        active
          ? 'bg-accent-blue/15 text-accent-blue border-accent-blue/30'
          : 'bg-white text-ink-600 border-black/[0.04] hover:bg-surface-100'
      )}
    >
      {icon}
      {label}
    </button>
  )
}

function SnapButton({
  label,
  icon,
  onClick,
  className,
}: {
  label: string
  icon: React.ReactNode
  onClick: () => void
  className?: string
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg bg-white hover:bg-surface-100 border border-black/[0.04] text-[10px] font-medium text-ink-700 transition-colors',
        className
      )}
    >
      {icon}
      {label}
    </button>
  )
}
