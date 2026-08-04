import { motion } from 'framer-motion'
import type { PipelineStep } from '../types/app'
import { Sparkles, Brain, Box, Loader2, CheckCircle2, Upload, XCircle } from 'lucide-react'

interface Props {
  progress: number
  step: PipelineStep
}

const STEP_LABELS: Record<PipelineStep, { label: string; icon: React.ReactNode; color: string }> = {
  idle: { label: '准备就绪', icon: <Sparkles className="w-5 h-5" />, color: 'from-blue-500 to-cyan-500' },
  uploading: { label: '上传图片中', icon: <Upload className="w-5 h-5" />, color: 'from-slate-500 to-slate-600' },
  analyzing: { label: 'AI 分析图片结构', icon: <Brain className="w-5 h-5" />, color: 'from-blue-500 to-indigo-500' },
  generating: { label: 'AI 正在创建模型', icon: <Box className="w-5 h-5" />, color: 'from-purple-500 to-violet-500' },
  loading: { label: '加载生成 GLB 模型', icon: <Loader2 className="w-5 h-5" />, color: 'from-cyan-500 to-teal-500' },
  success: { label: '完成！', icon: <CheckCircle2 className="w-5 h-5" />, color: 'from-green-500 to-emerald-500' },
  error: { label: '生成失败', icon: <XCircle className="w-5 h-5" />, color: 'from-red-500 to-orange-500' },
}

const STEP_ORDER: PipelineStep[] = ['uploading', 'analyzing', 'generating', 'loading', 'success']

export default function ProgressOverlay({ progress, step }: Props) {
  const currentStep = STEP_LABELS[step]
  const percentage = Math.min(progress * 100, 100)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none"
    >
      {/* 背景遮罩 */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.7 }}
        className="absolute inset-0 bg-surface-50/90 backdrop-blur-sm"
      />

      {/* 主卡片 */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className="relative w-[420px] max-w-[90vw] glass-panel border-gradient p-6 overflow-hidden pointer-events-auto"
      >
        {/* 装饰光效 */}
        <div className="absolute -top-32 -right-32 w-64 h-64 bg-accent-purple/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-64 h-64 bg-accent-blue/20 rounded-full blur-3xl" />

        <div className="relative">
          {/* 顶部图标 */}
          <div className="flex items-center justify-center mb-5">
            {step !== 'error' && (
              <>
                <motion.div
                  animate={{ rotate: [0, 360] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
                  className="absolute w-20 h-20 rounded-full border border-glass-border"
                />
                <motion.div
                  animate={{ rotate: [360, 0] }}
                  transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
                  className="absolute w-24 h-24 rounded-full border border-dashed border-glass-border"
                />
              </>
            )}
            <div className={`relative w-14 h-14 rounded-2xl bg-gradient-to-br ${currentStep.color} flex items-center justify-center text-white shadow-lg shadow-accent-purple/30`}>
              {currentStep.icon}
            </div>
          </div>

          {/* 步骤文字 */}
          <div className="text-center mb-6">
            <motion.h3
              key={step}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-lg font-semibold text-ink-900 mb-1"
            >
              {currentStep.label}
            </motion.h3>
            <p className="text-sm text-ink-500">
              {step === 'uploading' && '正在上传产品图片...'}
              {step === 'analyzing' && '正在识别产品类型与结构特征...'}
              {step === 'generating' && '调用 AI 3D 生成接口，创建三维模型...'}
              {step === 'loading' && '下载并解析 GLB 模型文件...'}
              {step === 'success' && '3D 模型已生成完毕！'}
              {step === 'error' && '生成过程出错，请重试'}
            </p>
          </div>

          {/* 进度条 */}
          <div className="relative mb-3">
            <div className="h-2 bg-surface-200 rounded-full overflow-hidden">
              <motion.div
                className={`h-full rounded-full bg-gradient-to-r ${currentStep.color}`}
                initial={{ width: 0 }}
                animate={{ width: `${percentage}%` }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              />
            </div>

            {/* 进度条闪光 */}
            {step !== 'error' && (
              <motion.div
                className="absolute top-0 h-full w-16 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                animate={{
                  left: ['-20%', `${percentage}%`],
                  opacity: [0, 1, 0]
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: 'easeInOut'
                }}
              />
            )}
          </div>

          {/* 进度数字 */}
          <div className="flex items-center justify-between text-xs text-ink-500">
            <span>进度</span>
            <span className="font-mono font-semibold text-ink-900 text-sm">
              {percentage.toFixed(0)}%
            </span>
          </div>

          {/* 步骤时间线 */}
          <div className="mt-6 pt-5 border-t border-black/[0.06]">
            <div className="grid grid-cols-5 gap-2">
              {STEP_ORDER.map((s, idx) => {
                const stepInfo = STEP_LABELS[s]
                const currentIdx = STEP_ORDER.indexOf(step)
                const isActive = s === step && step !== 'error'
                const isComplete = currentIdx > idx || (s === 'success' && step === 'success')

                return (
                  <div key={s} className="flex flex-col items-center">
                    <motion.div
                      animate={isActive ? { scale: [1, 1.05, 1] } : {}}
                      transition={{ duration: 1.5, repeat: Infinity }}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center mb-1.5 transition-all ${
                        isComplete
                          ? `bg-gradient-to-br ${stepInfo.color} text-white shadow-md`
                          : isActive
                            ? 'bg-surface-200 text-ink-900 border border-black/[0.06]'
                            : 'bg-surface-100 text-ink-400'
                      }`}
                    >
                      {isComplete && !isActive ? (
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <div className="scale-75">{stepInfo.icon}</div>
                      )}
                    </motion.div>
                    <span className={`text-[9px] text-center leading-tight ${
                      isActive || isComplete ? 'text-ink-700' : 'text-ink-400'
                    }`}>
                      {idx === 0 ? '上传' : idx === 1 ? '分析' : idx === 2 ? '生成' : idx === 3 ? '加载' : '完成'}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
