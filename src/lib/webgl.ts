/**
 * WebGL 可用性预检 — 在挂载 R3F Canvas 之前调用，
 * 避免不支持 WebGL 的环境进入"崩溃 → 重试 → 再崩溃"死循环。
 */

export interface WebGLCheck {
  supported: boolean
  /** 中文原因摘要 */
  reason: string
  /** 技术细节（用于诊断复制） */
  details?: string
}

let cached: WebGLCheck | null = null

export function detectWebGL(force = false): WebGLCheck {
  if (cached && !force) return cached

  try {
    const canvas = document.createElement('canvas')
    const gl = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as WebGLRenderingContext | null

    if (!gl) {
      cached = {
        supported: false,
        reason: '无法创建 WebGL 上下文',
        details: 'canvas.getContext("webgl") 返回 null — 通常因为浏览器禁用了硬件加速，或显卡驱动/显存不可用',
      }
      return cached
    }

    // 探测到可用：主动释放上下文，避免占用浏览器 WebGL 上下文配额
    const lose = gl.getExtension('WEBGL_lose_context')
    lose?.loseContext()

    cached = { supported: true, reason: 'WebGL 可用' }
    return cached
  } catch (e: any) {
    cached = {
      supported: false,
      reason: 'WebGL 检测异常',
      details: String(e?.message || e),
    }
    return cached
  }
}
