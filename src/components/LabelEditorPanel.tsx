import { useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Tags,
  Upload,
  Trash2,
  Eye,
  EyeOff,
  Move,
  RotateCw,
  Maximize2,
  Magnet,
  Check,
} from 'lucide-react'
import type { ProductRenderState, ProductLabel, LabelTexture } from '../types/app'
import { createProductLabel } from '../types/app'
import { cn } from '../lib/utils'

interface LabelEditorPanelProps {
  state: ProductRenderState
  onChange: (state: ProductRenderState) => void
  disabled?: boolean
}

export default function LabelEditorPanel({ state, onChange, disabled = false }: LabelEditorPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const selectedLabel = state.labels.find((l) => l.id === state.selectedLabelId) ?? null

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      const url = URL.createObjectURL(file)
      const texture: LabelTexture = {
        id: `label-tex-${Date.now()}`,
        file,
        preview: url,
        name: file.name,
        size: file.size,
      }
      const newLabel = createProductLabel(texture)
      onChange({
        ...state,
        labels: [...state.labels, newLabel],
        selectedLabelId: newLabel.id,
      })

      // 清空 input，允许重复上传同一张图
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    },
    [state, onChange]
  )

  const updateSelectedLabel = useCallback(
    (partial: Partial<ProductLabel>) => {
      if (!selectedLabel) return
      onChange({
        ...state,
        labels: state.labels.map((l) => (l.id === selectedLabel.id ? { ...l, ...partial } : l)),
      })
    },
    [selectedLabel, state, onChange]
  )

  const updateTransform = useCallback(
    (key: keyof ProductLabel['transform'], value: number | boolean, axis?: 'x' | 'y' | 'z') => {
      if (!selectedLabel) return
      const transform = { ...selectedLabel.transform }
      if (axis) {
        ;(transform[key] as Record<string, number>)[axis] = value as number
      } else {
        ;(transform[key] as boolean) = value as boolean
      }
      updateSelectedLabel({ transform })
    },
    [selectedLabel, updateSelectedLabel]
  )

  const removeLabel = useCallback(
    (id: string) => {
      onChange({
        ...state,
        labels: state.labels.filter((l) => l.id !== id),
        selectedLabelId: state.selectedLabelId === id ? null : state.selectedLabelId,
      })
    },
    [state, onChange]
  )

  const toggleVisibility = useCallback(
    (label: ProductLabel) => {
      updateSelectedLabel({ visible: !label.visible })
    },
    [updateSelectedLabel]
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-4 flex-shrink-0"
    >
      {/* 标题 */}
      <div className="flex items-center gap-2.5 mb-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center">
          <Tags className="w-4 h-4 text-amber-500" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink-900">产品标签</h3>
          <p className="text-[11px] text-ink-500 mt-0.5">Label & UV</p>
        </div>
      </div>

      {/* 上传按钮 */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
        disabled={disabled}
      />
      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={disabled}
        className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-surface-100 hover:bg-surface-200 border border-black/[0.04] text-[11px] font-medium text-ink-700 transition-colors mb-3 disabled:opacity-50"
      >
        <Upload className="w-3.5 h-3.5" />
        上传标签图片
      </button>

      {/* 标签列表 */}
      <div className="space-y-2 mb-3">
        <AnimatePresence initial={false}>
          {state.labels.map((label) => (
            <motion.div
              key={label.id}
              layout
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onClick={() => onChange({ ...state, selectedLabelId: label.id })}
              className={cn(
                'flex items-center gap-2 p-2 rounded-xl border cursor-pointer transition-colors',
                state.selectedLabelId === label.id
                  ? 'bg-amber-500/10 border-amber-500/30'
                  : 'bg-surface-100/60 border-black/[0.04] hover:bg-surface-100'
              )}
            >
              <img
                src={label.texture.preview}
                alt={label.name}
                className="w-10 h-10 rounded-lg object-cover bg-white border border-black/[0.04]"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-ink-900 truncate">{label.name}</p>
                <p className="text-[10px] text-ink-500 truncate">
                  {label.visible ? '显示中' : '已隐藏'}
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  toggleVisibility(label)
                }}
                className="p-1.5 rounded-lg text-ink-500 hover:bg-surface-200 transition-colors"
              >
                {label.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  removeLabel(label.id)
                }}
                className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
        {state.labels.length === 0 && (
          <div className="text-center py-4 text-[11px] text-ink-400 bg-surface-100/40 rounded-xl border border-dashed border-black/[0.06]">
            暂无标签，点击上方上传
          </div>
        )}
      </div>

      {/* 选中标签的变换编辑 */}
      {selectedLabel && (
        <div className="space-y-3 pt-3 border-t border-black/[0.04]">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-ink-500 uppercase tracking-wider">位置 / 旋转 / 缩放</p>
            <button
              onClick={() => updateSelectedLabel({ transform: { ...selectedLabel.transform, autoFit: !selectedLabel.transform.autoFit } })}
              className={cn(
                'flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium transition-colors',
                selectedLabel.transform.autoFit
                  ? 'bg-accent-blue/10 text-accent-blue'
                  : 'bg-surface-100 text-ink-500'
              )}
            >
              <Magnet className="w-3 h-3" />
              自动贴合
              {selectedLabel.transform.autoFit && <Check className="w-3 h-3" />}
            </button>
          </div>

          <VectorControl
            icon={<Move className="w-3 h-3" />}
            label="位置"
            value={selectedLabel.transform.position}
            step={0.01}
            onChange={(axis, value) => updateTransform('position', value, axis)}
          />
          <VectorControl
            icon={<RotateCw className="w-3 h-3" />}
            label="旋转"
            value={selectedLabel.transform.rotation}
            step={1}
            onChange={(axis, value) => updateTransform('rotation', value, axis)}
          />
          <VectorControl
            icon={<Maximize2 className="w-3 h-3" />}
            label="缩放"
            value={selectedLabel.transform.scale}
            step={0.01}
            onChange={(axis, value) => updateTransform('scale', value, axis)}
          />
        </div>
      )}
    </motion.div>
  )
}

interface VectorControlProps {
  icon: React.ReactNode
  label: string
  value: { x: number; y: number; z: number }
  step: number
  onChange: (axis: 'x' | 'y' | 'z', value: number) => void
}

function VectorControl({ icon, label, value, step, onChange }: VectorControlProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 text-[11px] text-ink-500">
        {icon}
        <span>{label}</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {(['x', 'y', 'z'] as const).map((axis) => (
          <div key={axis} className="relative">
            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-medium text-ink-400 uppercase">
              {axis}
            </span>
            <input
              type="number"
              step={step}
              value={Number(value[axis].toFixed(3))}
              onChange={(e) => onChange(axis, parseFloat(e.target.value) || 0)}
              className="w-full pl-5 pr-2 py-1.5 text-[11px] text-ink-900 bg-surface-100 border border-black/[0.04] rounded-lg focus:outline-none focus:ring-1 focus:ring-accent-blue"
            />
          </div>
        ))}
      </div>
    </div>
  )
}
