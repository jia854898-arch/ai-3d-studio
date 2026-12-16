export interface GenerateResult {
  ok: boolean
  taskId?: string
  error?: string
  code?: string
  message?: string
}

export async function resizeToDataUrl(file: File, max = 1200): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(300, Math.round(bitmap.width * scale))
  const h = Math.max(300, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(bitmap, 0, 0, w, h)
  const isPng = file.type === 'image/png' || file.type === 'image/webp'
  return canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.92)
}

export async function createTask(imageDataUrl: string, subdivision: 'low' | 'medium' | 'high'): Promise<GenerateResult> {
  try {
    const res = await fetch('/api/generate-3d', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: imageDataUrl, subdivision }),
    })
    const data = await res.json()
    if (data.taskId) return { ok: true, taskId: data.taskId }
    return { ok: false, code: data.error, error: data.message || '创建生成任务失败' }
  } catch {
    return { ok: false, code: 'NETWORK', error: '无法连接生成服务' }
  }
}

export interface TaskStatus {
  status: string
  fileUrl?: string | null
  error?: string
}

export async function queryTask(taskId: string): Promise<TaskStatus> {
  const res = await fetch(`/api/task/${taskId}`)
  const data = await res.json()
  return { status: data.status, fileUrl: data.fileUrl, error: data.error || data.message }
}

export function pollTask(taskId: string, onTick: (s: TaskStatus, elapsed: number) => void, timeoutMs = 15 * 60 * 1000): Promise<TaskStatus> {
  return new Promise((resolve, reject) => {
    const started = Date.now()
    const timer = setInterval(async () => {
      try {
        const s = await queryTask(taskId)
        onTick(s, Date.now() - started)
        if (s.status === 'succeeded') {
          clearInterval(timer)
          resolve(s)
        } else if (s.status === 'failed' || s.status === 'cancelled') {
          clearInterval(timer)
          reject(new Error(s.error || '生成任务失败'))
        } else if (Date.now() - started > timeoutMs) {
          clearInterval(timer)
          reject(new Error('生成超时（15 分钟），可改用贴图模式'))
        }
      } catch (e) {
        clearInterval(timer)
        reject(e as Error)
      }
    }, 5000)
  })
}
