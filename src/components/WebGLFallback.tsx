import { useState } from 'react'
import { AlertTriangle, Copy, Check, RotateCcw } from 'lucide-react'
import type { WebGLCheck } from '../lib/webgl'

interface Props {
  check: WebGLCheck
  /** 重新探测 WebGL（由父组件驱动） */
  onRetry: () => void
}

const MAX_RETRIES = 3

/** WebGL 不可用时的中文引导卡片：说明原因 + 解决步骤 + 限次重试 + 复制诊断信息 */
export default function WebGLFallback({ check, onRetry }: Props) {
  const [retries, setRetries] = useState(0)
  const [copied, setCopied] = useState(false)
  const exhausted = retries >= MAX_RETRIES

  const handleRetry = () => {
    if (exhausted) return
    setRetries(r => r + 1)
    onRetry()
  }

  const copyDiagnostics = async () => {
    const text = [
      `问题: 3D 渲染不可用`,
      `原因: ${check.reason}`,
      check.details ? `细节: ${check.details}` : '',
      `UA: ${navigator.userAgent}`,
      `时间: ${new Date().toISOString()}`,
    ].filter(Boolean).join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      /* 剪贴板不可用时静默失败 */
    }
  }

  return (
    <div className="absolute inset-0 flex items-center justify-center p-4 overflow-y-auto">
      <div className="max-w-md w-full glass-card p-6 my-auto">
        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
          <AlertTriangle className="w-7 h-7 text-amber-500" />
        </div>

        <h3 className="text-base font-semibold text-ink-900 text-center mb-1">3D 渲染不可用</h3>
        <p className="text-xs text-ink-500 text-center mb-5">
          {check.reason} — 当前浏览器未能启用 WebGL，3D 预览无法加载。
          上传参考图与 AI 生成功能仍可正常使用。
        </p>

        <div className="rounded-xl bg-surface-100/70 border border-black/[0.04] p-4 mb-5">
          <p className="text-[11px] font-medium text-ink-700 mb-2">可以尝试以下方法恢复：</p>
          <ol className="text-[11px] text-ink-500 space-y-1.5 list-decimal list-inside leading-relaxed">
            <li>在浏览器设置中开启「硬件加速 / GPU 加速」，重启浏览器</li>
            <li>更新浏览器到最新版本（推荐 Chrome / Edge）</li>
            <li>关闭其他占用显卡的程序或过多标签页后重试</li>
            <li>若使用手机 / 平板，请换用主流浏览器再访问</li>
          </ol>
        </div>

        <div className="flex items-center justify-center gap-2.5">
          <button
            onClick={handleRetry}
            disabled={exhausted}
            className="btn-primary text-sm px-5 py-2 disabled:opacity-40"
          >
            <RotateCcw className="w-4 h-4" />
            {exhausted ? '重试次数已用完' : `重试（${retries}/${MAX_RETRIES}）`}
          </button>
          <button
            onClick={copyDiagnostics}
            className="btn-ghost text-sm px-4 py-2 gap-1.5"
          >
            {copied ? <Check className="w-4 h-4 text-accent-green" /> : <Copy className="w-4 h-4" />}
            {copied ? '已复制' : '复制诊断信息'}
          </button>
        </div>

        {exhausted && (
          <p className="text-[11px] text-ink-400 text-center mt-3 leading-relaxed">
            多次重试仍失败，说明当前环境暂不支持 WebGL 渲染。
            您仍可上传图片并使用 AI 生成 3D 模型，生成结果可在支持 WebGL 的设备上打开本页面查看。
          </p>
        )}
      </div>
    </div>
  )
}
