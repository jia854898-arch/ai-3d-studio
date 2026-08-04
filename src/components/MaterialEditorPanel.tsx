import { useState } from 'react'
import { motion } from 'framer-motion'
import { Palette, Box, Tag, Droplets, CircleDot } from 'lucide-react'
import type { ProductRenderState, BaseMaterialPreset, LabelMaterialPreset } from '../types/app'
import {
  BASE_MATERIAL_PRESETS,
  LABEL_MATERIAL_PRESETS,
} from '../types/app'
import { cn } from '../lib/utils'

type MaterialTab = 'base' | 'label'

interface MaterialEditorPanelProps {
  state: ProductRenderState
  onChange: (state: ProductRenderState) => void
}

export default function MaterialEditorPanel({ state, onChange }: MaterialEditorPanelProps) {
  const [activeTab, setActiveTab] = useState<MaterialTab>('base')

  const applyBasePreset = (preset: BaseMaterialPreset) => {
    onChange({
      ...state,
      baseMaterial: {
        preset,
        params: { ...BASE_MATERIAL_PRESETS[preset].params },
      },
    })
  }

  const updateBaseParams = (key: keyof ProductRenderState['baseMaterial']['params'], value: any) => {
    onChange({
      ...state,
      baseMaterial: {
        ...state.baseMaterial,
        params: { ...state.baseMaterial.params, [key]: value },
      },
    })
  }

  const applyLabelPreset = (preset: LabelMaterialPreset) => {
    onChange({
      ...state,
      labelMaterial: {
        preset,
        params: { ...LABEL_MATERIAL_PRESETS[preset].params },
      },
    })
  }

  const updateLabelParams = (key: keyof ProductRenderState['labelMaterial']['params'], value: any) => {
    onChange({
      ...state,
      labelMaterial: {
        ...state.labelMaterial,
        params: { ...state.labelMaterial.params, [key]: value },
      },
    })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-4 flex-shrink-0"
    >
      {/* 标题 */}
      <div className="flex items-center gap-2.5 mb-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500/20 to-purple-500/20 flex items-center justify-center">
          <Palette className="w-4 h-4 text-violet-500" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink-900">材质编辑</h3>
          <p className="text-[11px] text-ink-500 mt-0.5">Material Editor</p>
        </div>
      </div>

      {/* Tab 切换 */}
      <div className="flex p-1 rounded-xl bg-surface-100 border border-black/[0.04] mb-4">
        <TabButton
          active={activeTab === 'base'}
          onClick={() => setActiveTab('base')}
          icon={<Box className="w-3.5 h-3.5" />}
          label="白模材质"
        />
        <TabButton
          active={activeTab === 'label'}
          onClick={() => setActiveTab('label')}
          icon={<Tag className="w-3.5 h-3.5" />}
          label="标签材质"
        />
      </div>

      {activeTab === 'base' && (
        <div className="space-y-4">
          {/* 白模预设 */}
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(BASE_MATERIAL_PRESETS) as BaseMaterialPreset[]).map((preset) => {
              const cfg = BASE_MATERIAL_PRESETS[preset]
              const active = state.baseMaterial.preset === preset
              return (
                <button
                  key={preset}
                  onClick={() => applyBasePreset(preset)}
                  title={cfg.description}
                  className={cn(
                    'px-2 py-2 rounded-xl text-[11px] font-medium border transition-all text-left',
                    active
                      ? 'bg-violet-500/10 border-violet-500/30 text-violet-700'
                      : 'bg-surface-100 border-black/[0.04] text-ink-700 hover:bg-surface-200'
                  )}
                >
                  <span className="block truncate">{cfg.label}</span>
                </button>
              )
            })}
          </div>

          {/* 白模参数 */}
          <div className="space-y-3">
            <SliderControl
              icon={<Droplets className="w-3 h-3" />}
              label="粗糙度"
              value={state.baseMaterial.params.roughness}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => updateBaseParams('roughness', v)}
            />
            <SliderControl
              icon={<CircleDot className="w-3 h-3" />}
              label="金属度"
              value={state.baseMaterial.params.metalness}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => updateBaseParams('metalness', v)}
            />
            <SliderControl
              icon={<Droplets className="w-3 h-3" />}
              label="透明度"
              value={state.baseMaterial.params.opacity}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => updateBaseParams('opacity', v)}
            />
            <SliderControl
              icon={<CircleDot className="w-3 h-3" />}
              label="法线强度"
              value={state.baseMaterial.params.normalScale}
              min={0}
              max={2}
              step={0.01}
              onChange={(v) => updateBaseParams('normalScale', v)}
            />
            <SliderControl
              icon={<Droplets className="w-3 h-3" />}
              label="清漆层"
              value={state.baseMaterial.params.clearcoat}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => updateBaseParams('clearcoat', v)}
            />
            <SliderControl
              icon={<CircleDot className="w-3 h-3" />}
              label="透光率"
              value={state.baseMaterial.params.transmission}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => updateBaseParams('transmission', v)}
            />
            <div className="space-y-1.5">
              <label className="text-[11px] text-ink-500 flex items-center gap-1.5">
                <Palette className="w-3 h-3" />
                基础颜色
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={state.baseMaterial.params.color}
                  onChange={(e) => updateBaseParams('color', e.target.value)}
                  className="w-8 h-8 rounded-lg border border-black/[0.04] cursor-pointer"
                />
                <input
                  type="text"
                  value={state.baseMaterial.params.color}
                  onChange={(e) => updateBaseParams('color', e.target.value)}
                  className="flex-1 px-2 py-1.5 text-[11px] text-ink-900 bg-surface-100 border border-black/[0.04] rounded-lg focus:outline-none focus:ring-1 focus:ring-accent-blue"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'label' && (
        <div className="space-y-4">
          {/* 标签预设 */}
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(LABEL_MATERIAL_PRESETS) as LabelMaterialPreset[]).map((preset) => {
              const cfg = LABEL_MATERIAL_PRESETS[preset]
              const active = state.labelMaterial.preset === preset
              return (
                <button
                  key={preset}
                  onClick={() => applyLabelPreset(preset)}
                  title={cfg.description}
                  className={cn(
                    'px-2 py-2 rounded-xl text-[11px] font-medium border transition-all text-left',
                    active
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-700'
                      : 'bg-surface-100 border-black/[0.04] text-ink-700 hover:bg-surface-200'
                  )}
                >
                  <span className="block truncate">{cfg.label}</span>
                </button>
              )
            })}
          </div>

          {/* 标签参数 */}
          <div className="space-y-3">
            <SliderControl
              icon={<Droplets className="w-3 h-3" />}
              label="光泽度"
              value={state.labelMaterial.params.glossiness}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => updateLabelParams('glossiness', v)}
            />
            <SliderControl
              icon={<CircleDot className="w-3 h-3" />}
              label="粗糙度"
              value={state.labelMaterial.params.roughness}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => updateLabelParams('roughness', v)}
            />
            <SliderControl
              icon={<Droplets className="w-3 h-3" />}
              label="反射"
              value={state.labelMaterial.params.reflectivity}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => updateLabelParams('reflectivity', v)}
            />
            <SliderControl
              icon={<CircleDot className="w-3 h-3" />}
              label="透明度"
              value={state.labelMaterial.params.opacity}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => updateLabelParams('opacity', v)}
            />
            <SliderControl
              icon={<Droplets className="w-3 h-3" />}
              label="印刷效果"
              value={state.labelMaterial.params.printEffect}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => updateLabelParams('printEffect', v)}
            />
          </div>
        </div>
      )}
    </motion.div>
  )
}

interface TabButtonProps {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
}

function TabButton({ active, onClick, icon, label }: TabButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-medium transition-all',
        active ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-700'
      )}
    >
      {icon}
      {label}
    </button>
  )
}

interface SliderControlProps {
  icon: React.ReactNode
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
}

function SliderControl({ icon, label, value, min, max, step, onChange }: SliderControlProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] text-ink-500">
          {icon}
          <span>{label}</span>
        </div>
        <span className="text-[10px] font-medium text-ink-700 tabular-nums">
          {value.toFixed(2)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 bg-surface-200 rounded-lg appearance-none cursor-pointer accent-accent-blue"
      />
    </div>
  )
}
