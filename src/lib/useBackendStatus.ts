import { useEffect, useState } from 'react'

export type BackendStatus = 'checking' | 'ready' | 'no-key' | 'offline'

export interface BackendStatusInfo {
  status: BackendStatus
  /** 中文说明，用于 tooltip / 文案 */
  label: string
}

const STATUS_LABELS: Record<BackendStatus, string> = {
  checking: '正在检测后端服务…',
  ready: '后端服务就绪，AI 生成可用',
  'no-key': '后端在线，但未配置 ARK_API_KEY，AI 生成不可用',
  offline: '后端服务不可达，请检查服务是否运行',
}

/**
 * 轮询后端 /api/ark/health，返回真实服务状态。
 * 默认每 10 秒检测一次（小于 FaaS 约 20 秒的空闲回收窗口，兼作实例保活）。
 */
export function useBackendStatus(intervalMs = 10000): BackendStatusInfo {
  const [status, setStatus] = useState<BackendStatus>('checking')

  useEffect(() => {
    let alive = true

    const check = async () => {
      try {
        const res = await fetch('/api/ark/health', { cache: 'no-store' })
        if (!res.ok) {
          if (alive) setStatus('offline')
          return
        }
        const data = await res.json()
        if (alive) setStatus(data.hasApiKey ? 'ready' : 'no-key')
      } catch {
        if (alive) setStatus('offline')
      }
    }

    check()
    const timer = window.setInterval(check, intervalMs)
    return () => {
      alive = false
      window.clearInterval(timer)
    }
  }, [intervalMs])

  return { status, label: STATUS_LABELS[status] }
}
