import { motion } from 'framer-motion'
import { Download, Image, Monitor, Layers, Palette } from 'lucide-react'
import type { RenderConfig } from '../types/app'
import { RESOLUTION_OPTIONS, BACKGROUND_STYLES } from '../types/app'
import { cn } from '../lib/utils'

interface Props {
  config: RenderConfig
  onChange: (config: RenderConfig) => void
  onRender: () => void
}

const FORMAT_OPTIONS: Array<{ value: RenderConfig['format']; label: string; desc: string }> = [
  { value: 'png', label: 'PNG', desc: '无损 · 支持透明' },
  { value: 'jpg', label: 'JPG', desc: '高压缩 · 体积小' }
]

export default function RenderExportPanel({ config, onChange, onRender }: Props) {
  const updateConfig = (partial: Partial<RenderConfig>) => {
    onChange({ ...config, ...partial })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="glass-card p-4 flex-shrink-0"
    >
      {/* 标题 */}
      <div className="flex items-center gap-2.5 mb-4">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-500/15 to-emerald-500/15 border border-green-500/25 flex items-center justify-center">
          <Download className="w-4 h-4 text-green-600" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink-900">高清渲染输出</h3>
          <p className="text-[11px] text-ink-500 mt-0.5">Render & Export</p>
        </div>
      </div>

      {/* 分辨率选择 */}
      <div className="mb-4">
        <label className="text-[11px] font-medium text-ink-500 mb-2 block uppercase tracking-wider flex items-center gap-1.5">
          <Monitor className="w-3.5 h-3.5" />
          输出分辨率
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {RESOLUTION_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => updateConfig({ resolution: opt.value })}
              className={cn(
                'flex flex-col items-center p-2.5 rounded-xl transition-all',
                config.resolution === opt.value
                  ? 'bg-surface-100 border border-black/[0.06] shadow-soft'
                  : 'bg-surface-100 border border-black/[0.04] hover:bg-surface-100'
              )}
            >
              <span className={cn(
                'text-xs font-semibold',
                config.resolution === opt.value ? 'text-ink-900' : 'text-ink-600'
              )}>
                {opt.label}
              </span>
              <span className="text-[10px] text-ink-400 mt-0.5">{opt.ratio}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 文件格式 */}
      <div className="mb-4">
        <label className="text-[11px] font-medium text-ink-500 mb-2 block uppercase tracking-wider flex items-center gap-1.5">
          <Image className="w-3.5 h-3.5" />
          文件格式
        </label>
        <div className="grid grid-cols-2 gap-2">
          {FORMAT_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => updateConfig({ format: opt.value })}
              className={cn(
                'p-2.5 rounded-xl text-left transition-all',
                config.format === opt.value
                  ? 'bg-surface-100 border border-black/[0.06] shadow-soft'
                  : 'bg-surface-100 border border-black/[0.04] hover:bg-surface-100'
              )}
            >
              <p className={cn(
                'text-xs font-bold tracking-wide',
                config.format === opt.value ? 'text-ink-900' : 'text-ink-500'
              )}>
                {opt.label}
              </p>
              <p className="text-[10px] text-ink-500 mt-0.5">{opt.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* 背景样式 */}
      <div className="mb-5">
        <label className="text-[11px] font-medium text-ink-500 mb-2 block uppercase tracking-wider flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5" />
          背景样式
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {BACKGROUND_STYLES.map(opt => (
            <button
              key={opt.value}
              onClick={() => updateConfig({ background: opt.value })}
              className={cn(
                'flex items-center gap-2 p-2 rounded-xl transition-all text-left',
                config.background === opt.value
                  ? 'bg-surface-100 border border-black/[0.06] shadow-soft'
                  : 'bg-surface-100 border border-black/[0.04] hover:bg-surface-100'
              )}
            >
              <div className={cn(
                'w-7 h-7 rounded-md border border-black/[0.08] flex-shrink-0',
                opt.previewClass,
                opt.value === 'transparent' && 'border-dashed'
              )} />
              <div className="min-w-0 flex-1">
                <p className={cn(
                  'text-[11px] font-medium truncate',
                  config.background === opt.value ? 'text-ink-900' : 'text-ink-600'
                )}>
                  {opt.label}
                </p>
                <p className="text-[10px] text-ink-400">{opt.description}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 渲染按钮 */}
      <button
        onClick={onRender}
        className="w-full group relative overflow-hidden rounded-xl p-0.5 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400 transition-all shadow-card"
      >
        <div className="w-full h-full rounded-[11px] bg-surface-100 px-4 py-3 flex items-center justify-center gap-2.5">
          <Download className="w-4 h-4 text-green-600 group-hover:-translate-y-0.5 transition-transform" />
          <span className="font-semibold text-sm text-ink-900">生成高清渲染图</span>
        </div>
      </button>

      <p className="mt-3 text-[10px] text-ink-500 text-center leading-relaxed">
        选择背景样式后模型预览实时变化 · 文件将自动下载
      </p>
    </motion.div>
  )
}