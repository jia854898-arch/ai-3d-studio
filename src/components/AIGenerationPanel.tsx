import { motion } from 'framer-motion'
import { Sparkles, Settings2, Box, Zap } from 'lucide-react'
import type { TripoGenerateMode } from '../types/app'
import { TRIPO_GENERATE_MODES, DEFAULT_TRIPO_GENERATE_MODE } from '../types/app'
import { cn } from '../lib/utils'

interface AIGenerationPanelProps {
  mode: TripoGenerateMode
  onModeChange: (mode: TripoGenerateMode) => void
  disabled?: boolean
}

export default function AIGenerationPanel({ mode, onModeChange, disabled = false }: AIGenerationPanelProps) {
  const config = TRIPO_GENERATE_MODES[mode]

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-4 flex-shrink-0"
    >
      {/* 标题 */}
      <div className="flex items-center gap-2.5 mb-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent-cyan/20 to-accent-blue/20 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-accent-cyan" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink-900">AI 白模生成</h3>
          <p className="text-[11px] text-ink-500 mt-0.5">Geometry Only</p>
        </div>
      </div>

      {/* 模式切换 */}
      <div className="flex p-1 rounded-xl bg-surface-100 border border-black/[0.04] mb-4">
        {(Object.keys(TRIPO_GENERATE_MODES) as TripoGenerateMode[]).map((m) => {
          const cfg = TRIPO_GENERATE_MODES[m]
          const active = mode === m
          return (
            <button
              key={m}
              onClick={() => onModeChange(m)}
              disabled={disabled}
              title={cfg.description}
              className={cn(
                'flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-medium transition-all',
                active ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-700'
              )}
            >
              {m === DEFAULT_TRIPO_GENERATE_MODE ? (
                <Box className="w-3.5 h-3.5" />
              ) : (
                <Zap className="w-3.5 h-3.5" />
              )}
              {cfg.label}
            </button>
          )
        })}
      </div>

      {/* 当前参数展示 */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-[11px] text-ink-500">
          <Settings2 className="w-3.5 h-3.5" />
          <span>当前参数（只生成白模）</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <ParamItem label="模型" value={config.model} />
          <ParamItem label="纹理" value={config.params.texture ? '开启' : '关闭'} />
          <ParamItem label="PBR" value={config.params.pbr ? '开启' : '关闭'} />
          <ParamItem
            label="几何质量"
            value={config.params.geometry_quality === 'detailed' ? '精细' : '标准'}
          />
        </div>
      </div>
    </motion.div>
  )
}

function ParamItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-2.5 py-2 rounded-lg bg-surface-100/60 border border-black/[0.04]">
      <p className="text-[10px] text-ink-400 mb-0.5">{label}</p>
      <p className="text-xs font-medium text-ink-900 truncate">{value}</p>
    </div>
  )
}
