import { useState } from 'react'
import { motion } from 'framer-motion'
import { AlertCircle, ChevronDown, ChevronUp, RotateCcw, X } from 'lucide-react'

interface Props {
  /** 中文错误摘要（来自 aiService 的错误翻译） */
  message: string
  /** 附加技术细节，如任务 ID / 后端信息 */
  detail?: string
  onRetry: () => void
  onDismiss: () => void
}

/**
 * 持久错误条：生成失败后常驻显示，直到用户重试 / 关闭 / 开始新任务。
 * 不再依赖 3 秒自动消失的浮层，避免用户丢失错误上下文。
 */
export default function ErrorBanner({ message, detail, onRetry, onDismiss }: Props) {
  const [expanded, setExpanded] = useState(false)

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      className="mt-3 rounded-xl border border-red-500/25 bg-red-500/[0.06] px-4 py-3"
      role="alert"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />

        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-ink-900 leading-snug">生成失败</p>
          <p className="text-xs text-ink-600 mt-0.5 break-words">{message}</p>

          {(expanded && detail) && (
            <p className="text-[11px] text-ink-400 font-mono mt-2 p-2 rounded-lg bg-white/60 border border-black/[0.04] break-all whitespace-pre-wrap">
              {detail}
            </p>
          )}

          {detail && (
            <button
              onClick={() => setExpanded(v => !v)}
              className="flex items-center gap-1 text-[11px] text-ink-500 hover:text-ink-700 mt-1.5 transition-colors"
            >
              {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              {expanded ? '收起详情' : '查看详情'}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            onClick={onRetry}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500 text-white hover:bg-red-600 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            重试
          </button>
          <button
            onClick={onDismiss}
            aria-label="关闭错误提示"
            className="p-1.5 rounded-lg text-ink-400 hover:text-ink-700 hover:bg-red-500/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  )
}
