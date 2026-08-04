import { motion } from 'framer-motion'
import { Box } from 'lucide-react'
import type { ModelStandType } from '../types/app'
import { MODEL_STAND_OPTIONS } from '../types/app'
import { cn } from '../lib/utils'

interface Props {
  value: ModelStandType
  onChange: (stand: ModelStandType) => void
}

/** 展台预览图标 */
function StandPreview({ standType }: { standType: ModelStandType }) {
  const baseClasses = 'w-full h-full rounded-lg border border-black/[0.08] flex items-end justify-center overflow-hidden'
  const topClasses: Record<ModelStandType, string> = {
    'white-cube': 'bg-[#f5f5f5]',
    'marble-pedestal': 'bg-[#e8e4df]',
    'wooden-board': 'bg-[#c4a882]',
    'white-cylinder': 'bg-[#f0f0f0]',
  }

  return (
    <div className={cn(baseClasses, topClasses[standType])}>
      {standType === 'white-cube' && (
        <div className="w-3/5 h-3/5 bg-white border border-black/[0.06] rounded-sm mb-1" />
      )}
      {standType === 'marble-pedestal' && (
        <div className="w-full">
          <div className="w-3/5 h-1.5 mx-auto bg-white/60 rounded-t-sm" />
          <div className="w-4/5 h-2 mx-auto bg-white/40 rounded-t-sm" />
          <div className="w-full h-2.5 bg-white/20 rounded-t-lg" />
        </div>
      )}
      {standType === 'wooden-board' && (
        <div className="w-full flex flex-col items-center">
          <div className="w-4/5 h-2 bg-[#d4b896] rounded-t-sm border-t border-[#b8956e]/30" />
          <div className="w-4/5 h-0.5 bg-[#8b7355]/40" />
          <div className="w-3/5 h-1.5 bg-[#8b7355]/30 rounded-t-sm" />
        </div>
      )}
      {standType === 'white-cylinder' && (
        <div className="w-full flex flex-col items-center">
          <div className="w-3/5 h-1.5 rounded-full bg-white/60 mb-0.5" />
          <div className="w-3/5 h-2.5 bg-white/40" />
          <div className="w-4/5 h-1.5 rounded-full bg-white/20" />
        </div>
      )}
    </div>
  )
}

export default function ModelStandPanel({ value, onChange }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="glass-card p-4 flex-shrink-0"
    >
      <div className="flex items-center gap-2.5 mb-4">
        <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/15 flex items-center justify-center">
          <Box className="w-4 h-4 text-amber-600" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink-900">模型展台</h3>
          <p className="text-[11px] text-ink-500">选择展示容器</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {MODEL_STAND_OPTIONS.map(opt => (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={cn(
              'flex flex-col items-center p-2.5 rounded-xl transition-all text-center',
              value === opt.value
                ? 'bg-amber-500/5 border border-amber-500/20 shadow-soft'
                : 'bg-surface-100 border border-black/[0.04] hover:bg-surface-100 hover:border-amber-500/10'
            )}
          >
            <div className="w-12 h-12 mb-2">
              <StandPreview standType={opt.value} />
            </div>
            <p className={cn(
              'text-[11px] font-medium',
              value === opt.value ? 'text-ink-900' : 'text-ink-600'
            )}>
              {opt.label}
            </p>
            <p className="text-[10px] text-ink-400 mt-0.5">{opt.description}</p>
          </button>
        ))}
      </div>
    </motion.div>
  )
}