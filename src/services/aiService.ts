/**
 * ============================================================
 * AI Service Provider — 通过后端代理调用火山方舟 Hitem3D-2.0 API
 * ============================================================
 *
 * 安全架构：
 *   - API Key 存储在服务端环境变量中，不暴露给前端
 *   - 前端 → Express 后端代理 → 方舟 Hitem3D 任务 API
 *   - API 调用失败时直接报错，不做静默 fallback
 *
 * 调用流程（Hitem3D-2.0 图生 3D，异步任务）：
 *   1. POST /api/ark/task       → 提交 base64 图片创建任务，返回任务 id
 *   2. GET  /api/ark/task/:id   → 轮询任务状态（queued/running/succeeded/failed）
 *   3. GET  /api/ark/model      → 后端下载产物 zip 并解出 GLB 返回
 *
 * 模式：
 *   - hd:   1536pro + 200万面，几何+PBR纹理直出，用于最终交付
 *   - fast: 1536 + 20万面，快速确认构图与位置
 *
 * 使用方式：
 *   1. 在 .env 中设置 ARK_API_KEY=你的key
 *   2. 启动：npm run dev:all  (同时启动前后端)
 */

import type { AIServiceProvider, ReferenceImage, PipelineStep, GenerateMode } from '../types/app'
import { progressToStep, ARK_GENERATE_MODES, DEFAULT_GENERATE_MODE } from '../types/app'

const DEFAULT_TIMEOUT_MS = 20 * 60 * 1000
const POLL_INTERVAL_MS = 3000
/** Hitem3D 实测约 10-18 分钟，进度按 12 分钟收敛 */
const PROGRESS_RAMP_MS = 12 * 60 * 1000

// 后端代理地址（开发模式由 Vite 代理，生产模式同源）
const ARK_PROXY = '/api/ark'

// ---------------------------------------------------------------------------
// 1) 方舟 Hitem3D-2.0 实现 — 通过后端代理（hd / fast 双模式）
//    参考文档：https://docs.volcengine.com/docs/ark/3d-generation
// ---------------------------------------------------------------------------

export class ArkAIProvider implements AIServiceProvider {
  readonly name = 'ark' as const

  async generateModelFromImages(
    images: ReferenceImage[],
    onProgress?: (progress: number, step: PipelineStep) => void,
    options: { mode?: GenerateMode } = {}
  ): Promise<{ modelUrl: string; format: 'glb'; taskId?: string }> {
    if (images.length === 0) throw new Error('Hitem3D: 需要至少 1 张参考图片')

    const mode = options.mode ?? DEFAULT_GENERATE_MODE
    const modeConfig = ARK_GENERATE_MODES[mode]

    try {
      onProgress?.(0.05, 'analyzing')

      // Step 1: 图片压缩并转 base64 data URI（serverless 请求窗口有限，需控制体积）
      const dataUrl = await fileToCompressedDataUrl(images[0].file)
      onProgress?.(0.15, 'uploading')

      // Step 2: 创建图生 3D 任务（网络错误自动重试 1 次，兜住 FaaS 冷启动/回收竞态）
      console.log(`[Ark3D] 创建任务 (模式: ${modeConfig.label}, ${modeConfig.params.resolution}/${modeConfig.params.face}面)...`)
      const taskPayload = JSON.stringify({
        image_base64: dataUrl,
        resolution: modeConfig.params.resolution,
        face: modeConfig.params.face,
        request_type: modeConfig.params.request_type,
      })

      let createRes: Response | null = null
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          createRes = await fetch(`${ARK_PROXY}/task`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: taskPayload,
          })
          break
        } catch (netErr) {
          if (attempt === 2) {
            throw new Error('无法连接后端服务（实例可能正在启动），请重试。若多次失败请稍后再试')
          }
          console.warn('[Ark3D] 创建任务网络错误，3 秒后重试…', netErr)
          await new Promise(r => setTimeout(r, 3000))
        }
      }

      const createJson = await createRes!.json().catch(() => ({}))
      if (!createRes!.ok) {
        throw new Error(getArkErrorMessage(createRes!.status, createJson))
      }

      const taskId: string = createJson.id
      if (!taskId) throw new Error(`方舟未返回任务 ID: ${JSON.stringify(createJson).slice(0, 200)}`)
      console.log(`[Ark3D] 任务已创建: ${taskId}`)
      onProgress?.(0.25, 'generating')

      // Step 3: 轮询任务状态（方舟不返回百分比，按耗时渐进）
      const startedAt = Date.now()

      while (true) {
        if (Date.now() - startedAt > DEFAULT_TIMEOUT_MS) {
          throw new Error('Hitem3D 任务超时（20 分钟），请稍后在历史记录中查看结果')
        }

        await new Promise(r => setTimeout(r, POLL_INTERVAL_MS))

        const pollRes = await fetch(`${ARK_PROXY}/task/${taskId}`)
        const task = await pollRes.json()

        if (task.status === 'failed' || task.status === 'cancelled') {
          const detail = task.error?.message || task.error?.code || task.status
          throw new Error(`方舟任务${task.status === 'failed' ? '失败' : '被取消'}: ${detail}`)
        }

        // queued/running：按已等待时间映射 0.25 → 0.85（约 12 分钟收敛）
        const elapsedRatio = Math.min((Date.now() - startedAt) / PROGRESS_RAMP_MS, 1)
        const localProgress = 0.25 + elapsedRatio * 0.6
        onProgress?.(localProgress, progressToStep(localProgress))

        if (task.status === 'succeeded' && task.content?.file_url) {
          onProgress?.(0.85, 'loading')
          console.log(`[Ark3D] 任务成功，产物: ${String(task.content.file_url).slice(0, 80)}...`)
          // 产物是 zip（内含 glb），由后端解包后经代理地址返回
          const proxyUrl = `${ARK_PROXY}/model?url=${encodeURIComponent(task.content.file_url)}`
          onProgress?.(1, 'success')
          return { modelUrl: proxyUrl, format: 'glb', taskId }
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.error(`[Ark3D] API 调用失败: ${message}`)
      throw err
    }
  }
}

/** File → data:image/<fmt>;base64,... */
function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('图片读取失败'))
    }
    reader.onerror = () => reject(new Error('图片读取失败'))
    reader.readAsDataURL(file)
  })
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片解码失败'))
    img.src = src
  })
}

/**
 * 压缩图片为 base64 data URI：
 * 长边 > 2048px 或原图 base64 > 1.5MB 时，经 canvas 缩放并输出 JPEG(0.85)（白底合成透明区域）。
 * 目的：大幅缩小 POST 体积，适配 serverless 请求窗口与 Hitem3D 约束（<10MB、<4096²）。
 */
async function fileToCompressedDataUrl(file: File): Promise<string> {
  const original = await fileToDataUrl(file)
  try {
    const MAX_SIDE = 2048
    const img = await loadImage(original)
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))

    if (scale === 1 && original.length <= 1.5 * 1024 * 1024) {
      return original // 已足够小，保留原图质量
    }

    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) return original
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const compressed = canvas.toDataURL('image/jpeg', 0.85)
    console.log(`[Ark3D] 图片压缩: ${(original.length / 1024 / 1024).toFixed(2)}MB → ${(compressed.length / 1024 / 1024).toFixed(2)}MB (${canvas.width}x${canvas.height})`)
    return compressed
  } catch {
    return original
  }
}

/**
 * 将方舟 HTTP 错误翻译为中文提示
 */
function getArkErrorMessage(status: number, body: any): string {
  const message = body?.error?.message || body?.message || ''
  switch (status) {
    case 400: return `图片不符合要求 — ${message || '需为 jpg/jpeg/png/webp，单张不超过 10MB，总像素小于 4096×4096'}`
    case 401: case 403: return `API Key 无效或无权限 — ${message || '请检查 ARK_API_KEY，或前往 console.volcengine.com/ark 重新创建'}`
    case 404: return `模型未开通或 Model ID 不存在 — ${message || '请先在火山方舟开通 hitem3d-2-0-251223 模型服务'}`
    case 429: return `请求过于频繁或超出配额 — ${message || '请稍后再试'}`
    case 500: return `方舟服务错误 — ${message || '请稍后重试'}`
    default: return `方舟 API 错误 [HTTP ${status}]: ${message || JSON.stringify(body).slice(0, 200)}`
  }
}

// ---------------------------------------------------------------------------
// 2) Meshy AI 实现（TODO: 后端代理待实现）
// ---------------------------------------------------------------------------

export class MeshyAIProvider implements AIServiceProvider {
  readonly name = 'meshy' as const

  async generateModelFromImages(
    _images: ReferenceImage[],
    _onProgress?: (progress: number, step: PipelineStep) => void,
    _options?: { mode?: GenerateMode }
  ): Promise<{ modelUrl: string; format: 'glb'; taskId?: string }> {
    throw new Error('Meshy AI 后端代理尚未实现，请先使用火山方舟 Hitem3D')
  }
}

// ---------------------------------------------------------------------------
// 工厂函数
// ---------------------------------------------------------------------------

export function createAIService(
  provider: 'ark' | 'meshy'
): AIServiceProvider {
  switch (provider) {
    case 'ark':
      return new ArkAIProvider()
    case 'meshy':
      return new MeshyAIProvider()
  }
}

/**
 * 创建默认 Service
 *   - 默认使用火山方舟 Hitem3D-2.0
 *   - API Key 由后端代理管理，前端不持有
 */
export function createAIServiceFromEnv(): { provider: 'ark'; service: AIServiceProvider } {
  console.info('[aiService] 使用火山方舟 Hitem3D-2.0 后端代理 (hd / fast 双模式)')
  return { provider: 'ark', service: new ArkAIProvider() }
}
