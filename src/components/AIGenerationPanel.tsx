import { motion } from 'framer-motion'
import { Sparkles, Settings2, Box, Zap } from 'lucide-react'
import type { GenerateMode } from '../types/app'
import { ARK_GENERATE_MODES, DEFAULT_GENERATE_MODE } from '../types/app'
import { cn } from '../lib/utils'

interface AIGenerationPanelProps {
  mode: GenerateMode
  onModeChange: (mode: GenerateMode) => void
  disabled?: boolean
}

export default function AIGenerationPanel({ mode, onModeChange, disabled = false }: AIGenerationPanelProps) {
  const config = ARK_GENERATE_MODES[mode]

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
          <h3 className="text-sm font-semibold text-ink-900">AI 3D 生成</h3>
          <p className="text-[11px] text-ink-500 mt-0.5">火山方舟 Seed3D · 图生 3D</p>
        </div>
      </div>

      {/* 模式切换 */}
      <div className="flex p-1 rounded-xl bg-surface-100 border border-black/[0.04] mb-4">
        {(Object.keys(ARK_GENERATE_MODES) as GenerateMode[]).map((m) => {
          const cfg = ARK_GENERATE_MODES[m]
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
              {m === DEFAULT_GENERATE_MODE ? (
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
          <span>当前参数</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <ParamItem label="模型" value={config.model} />
          <ParamItem
            label="细分等级"
            value={config.params.subdivision_level === 'medium' ? '中（50万面）' : '低（10万面）'}
          />
          <ParamItem label="输出格式" value={config.params.file_format.toUpperCase()} />
          <ParamItem label="纹理/PBR" value={config.params.textured ? '开启' : '关闭'} />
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
