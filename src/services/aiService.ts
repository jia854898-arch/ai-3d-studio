/**
 * ============================================================
 * AI Service Provider — 通过后端代理调用 Tripo V3 API
 * ============================================================
 *
 * 安全架构：
 *   - API Key 存储在服务端环境变量中，不暴露给前端
 *   - 前端通过 Vite 代理 → Express 后端 → Tripo V3 API
 *   - 未配置 Key 或 API 调用失败时直接报错，不再 fallback 到 Demo
 *
 * 调用流程（V3 image-to-model，仅 Geometry 白模）：
 *   1. POST /api/tripo/upload   → 上传图片获取 file_token
 *   2. POST /api/tripo/task     → JSON 创建 image-to-model 任务（texture=false, pbr=false）
 *   3. GET  /api/tripo/task/:id → 轮询任务状态获取 model_url
 *
 * 生成模式：
 *   - hd-geometry:   v3.1-20260211，geometry_quality=detailed
 *                    高质量商品白模，用于贴图与渲染
 *   - fast-geometry: P1-20260311，geometry_quality=standard
 *                    快速预览白模
 *
 * 使用方式：
 *   1. 在 .env 中设置 TRIPO_API_KEY=你的key
 *   2. 启动：npm run dev:all  (同时启动前后端)
 */

import type { AIServiceProvider, ReferenceImage, PipelineStep, TripoGenerateMode } from '../types/app'
import { progressToStep, TRIPO_GENERATE_MODES, DEFAULT_TRIPO_GENERATE_MODE } from '../types/app'

const DEFAULT_TIMEOUT_MS = 10 * 60 * 1000
const POLL_INTERVAL_MS = 2500

// 后端代理地址（Vite 开发服务器会代理到 Express 后端）
const TRIPO_PROXY = '/api/tripo'
const ARK_PROXY = '/api/ark'

// P1 快速预览模式额外参数
const P1_FAST_DEFAULTS = {
  face_limit: 5000,
  enable_image_autofix: true,
}

// ---------------------------------------------------------------------------
// 1) Tripo AI 实现 — 通过后端代理（V3 H3.1 / P1 双模式）
//    参考文档：https://developers.tripo3d.com/docs/generation-image-to-model
// ---------------------------------------------------------------------------

export class TripoAIProvider implements AIServiceProvider {
  readonly name = 'tripo' as const

  async generateModelFromImages(
    images: ReferenceImage[],
    onProgress?: (progress: number, step: PipelineStep) => void,
    options: { mode?: TripoGenerateMode } = {}
  ): Promise<{ modelUrl: string; format: 'glb'; taskId?: string }> {
    if (images.length === 0) throw new Error('Tripo: 需要至少 1 张参考图片')

    const mode = options.mode ?? DEFAULT_TRIPO_GENERATE_MODE
    const modeConfig = TRIPO_GENERATE_MODES[mode]

    try {
      onProgress?.(0.05, 'analyzing')

      // Step 1: 上传图片到 Tripo，获取 file_token
      const uploadForm = new FormData()
      uploadForm.append('file', images[0].file, images[0].name)

      console.log(`[TripoAI] 上传图片到 Tripo (模式: ${modeConfig.label})...`)
      const uploadRes = await fetch(`${TRIPO_PROXY}/upload`, {
        method: 'POST',
        body: uploadForm,
      })

      if (!uploadRes.ok) {
        const errText = await uploadRes.text()
        throw new Error(`Tripo 文件上传失败 [${uploadRes.status}]: ${errText}`)
      }

      const uploadJson = await uploadRes.json()
      if (uploadJson.code !== 0) {
        // 明确处理 Tripo 错误码，让用户看到真实原因
        const errorMsg = getTripoErrorMessage(uploadJson.code, uploadJson)
        console.error(`[TripoAI] 文件上传失败: ${errorMsg}`)
        throw new Error(errorMsg)
      }

      const fileToken = uploadJson.data.file_token
      console.log(`[TripoAI] 文件上传成功: ${fileToken}`)
      onProgress?.(0.15, 'generating')

      // Step 2: 创建 image-to-model 任务（JSON 格式）
      // 白模工作流：关闭 texture 与 pbr，只请求 geometry
      // H3.1 使用 model + texture=false + pbr=false + geometry_quality
      // P1   使用 model + texture=false + pbr=false + face_limit + enable_image_autofix
      const basePayload = {
        input: fileToken,
        model: modeConfig.model,
        texture: modeConfig.params.texture,
        pbr: modeConfig.params.pbr,
      }

      const taskPayload = mode === 'fast-geometry'
        ? {
            ...basePayload,
            face_limit: P1_FAST_DEFAULTS.face_limit,
            enable_image_autofix: P1_FAST_DEFAULTS.enable_image_autofix,
          }
        : {
            ...basePayload,
            geometry_quality: modeConfig.params.geometry_quality,
          }

      console.log(`[TripoAI] 创建 ${modeConfig.model} 任务...`, taskPayload)
      const createRes = await fetch(`${TRIPO_PROXY}/task`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskPayload),
      })

      if (!createRes.ok) {
        const errText = await createRes.text()
        throw new Error(`Tripo 创建任务失败 [${createRes.status}]: ${errText}`)
      }

      const createJson = await createRes.json()
      if (createJson.code !== 0) {
        throw new Error(`Tripo 创建任务失败 code=${createJson.code}: ${JSON.stringify(createJson)}`)
      }

      const taskId = createJson.data.task_id
      console.log(`[TripoAI] 任务已创建: ${taskId}`)
      onProgress?.(0.25, 'generating')

      // Step 3: 轮询任务状态
      const startedAt = Date.now()
      let lastSeenProgress = 0.25

      while (true) {
        if (Date.now() - startedAt > DEFAULT_TIMEOUT_MS) {
          throw new Error('Tripo 任务超时（10 分钟）')
        }

        const pollRes = await fetch(`${TRIPO_PROXY}/task/${taskId}`, {
          method: 'GET',
        })
        const pollJson = await pollRes.json()
        const task = pollJson.data

        if (task.status === 'failed' || task.status === 'cancel') {
          throw new Error(`Tripo 任务失败: ${task.error_message || task.status}`)
        }

        const tripoPct = task.progress != null ? task.progress / 100 : lastSeenProgress
        const localProgress = 0.25 + tripoPct * 0.6
        lastSeenProgress = localProgress
        onProgress?.(localProgress, progressToStep(localProgress))

        if (task.status === 'success' && task.output?.model_url) {
          onProgress?.(0.85, 'loading')
          const url = task.output.model_url
          console.log(`[TripoAI] 模型生成成功: ${url}`)
          // 通过后端代理下载模型，避免浏览器直接访问 tripo-data CDN 的 CORS 限制
          const proxyUrl = `${TRIPO_PROXY}/model?url=${encodeURIComponent(url)}`
          console.log(`[TripoAI] 使用代理地址加载: ${proxyUrl}`)
          onProgress?.(1, 'success')
          return {
            modelUrl: proxyUrl,
            format: 'glb',
            taskId
          }
        }

        await new Promise(r => setTimeout(r, POLL_INTERVAL_MS))
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.error(`[TripoAI] API 调用失败: ${message}`)
      // 真实 API 失败直接抛出，不再 fallback 到 Demo
      throw err
    }
  }
}

/**
 * 将 Tripo API 错误码翻译为中文提示
 */
function getTripoErrorMessage(code: number, response: any): string {
  const message = response?.message || response?.suggestion || ''
  switch (code) {
    case -1: return '服务器未配置 API Key，请在 .env.local 中设置 TRIPO_API_KEY'
    case 2:  return `API Key 无效 — ${message || '请检查 Key 是否正确，或前往 platform.tripo3d.com 重新创建'}`
    case 403: return `权限不足 — ${message || 'API Key 没有访问该资源的权限'}`
    case 429: return `请求过于频繁 — ${message || '请稍后再试'}`
    default: return `Tripo API 错误 (code=${code}): ${message || JSON.stringify(response)}`
  }
}

// ---------------------------------------------------------------------------
// 2) Hitem3D（火山方舟）实现 — 图生 3D 异步任务
//    参考文档：POST /api/v3/contents/generations/tasks + GET 同路径/:id
//    产物为 zip 包（--ff 2 时内含 .glb），由后端 /api/ark/model 解包流式返回
// ---------------------------------------------------------------------------

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolveP, rejectP) => {
    const reader = new FileReader()
    reader.onload = () => resolveP(reader.result as string)
    reader.onerror = () => rejectP(new Error('读取图片文件失败'))
    reader.readAsDataURL(file)
  })
}

export class ArkHitemProvider implements AIServiceProvider {
  readonly name = 'ark' as const

  async generateModelFromImages(
    images: ReferenceImage[],
    onProgress?: (progress: number, step: PipelineStep) => void,
    options: { mode?: TripoGenerateMode } = {}
  ): Promise<{ modelUrl: string; format: 'glb'; taskId?: string }> {
    if (images.length === 0) throw new Error('Hitem3D: 需要至少 1 张参考图片')

    const mode = options.mode ?? DEFAULT_TRIPO_GENERATE_MODE

    // Step 1: 图片转 base64 data URL（方舟以 URL 形式接收图片）
    onProgress?.(0.05, 'uploading')
    const imageDataUrl = await fileToDataUrl(images[0].file)

    // Step 2: 创建方舟 3D 生成任务
    onProgress?.(0.15, 'generating')
    const createRes = await fetch(`${ARK_PROXY}/task`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageDataUrl, mode }),
    })
    const createJson = await createRes.json()
    if (!createRes.ok || !createJson.id) {
      const msg = createJson?.error?.message || createJson?.message || JSON.stringify(createJson)
      throw new Error(`Hitem3D 创建任务失败 [${createRes.status}]: ${msg}`)
    }
    const taskId: string = createJson.id
    console.log(`[ArkAI] 任务已创建: ${taskId}`)

    // Step 3: 轮询任务状态（方舟无进度字段，按耗时模拟 0.2→0.8 的爬升）
    const startedAt = Date.now()
    while (true) {
      if (Date.now() - startedAt > DEFAULT_TIMEOUT_MS) {
        throw new Error('Hitem3D 任务超时（10 分钟）')
      }
      await new Promise(r => setTimeout(r, POLL_INTERVAL_MS))

      const pollRes = await fetch(`${ARK_PROXY}/task/${taskId}`)
      const pollJson = await pollRes.json()
      const status: string = pollJson.status

      if (status === 'failed' || status === 'cancelled') {
        const msg = pollJson?.error?.message || status
        throw new Error(`Hitem3D 任务失败: ${msg}`)
      }

      const elapsedMin = (Date.now() - startedAt) / 60000
      const simulated = 0.2 + 0.6 * (1 - Math.exp(-elapsedMin / 2))
      onProgress?.(simulated, 'generating')

      if (status === 'succeeded') {
        const fileUrl = pollJson?.content?.file_url
        if (!fileUrl) throw new Error('Hitem3D 任务成功但未返回 file_url')
        console.log(`[ArkAI] 模型生成成功: ${fileUrl}`)
        onProgress?.(0.85, 'loading')
        // 产物是 zip，由后端解包提取 GLB（同时规避 CDN CORS）
        const proxyUrl = `${ARK_PROXY}/model?url=${encodeURIComponent(fileUrl)}`
        onProgress?.(1, 'success')
        return { modelUrl: proxyUrl, format: 'glb', taskId }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 3) Meshy AI 实现（TODO: 后端代理待实现）
// ---------------------------------------------------------------------------

export class MeshyAIProvider implements AIServiceProvider {
  readonly name = 'meshy' as const

  async generateModelFromImages(
    _images: ReferenceImage[],
    _onProgress?: (progress: number, step: PipelineStep) => void,
    _options?: { mode?: TripoGenerateMode }
  ): Promise<{ modelUrl: string; format: 'glb'; taskId?: string }> {
    throw new Error('Meshy AI 后端代理尚未实现，请先使用 Tripo AI')
  }
}

// ---------------------------------------------------------------------------
// 工厂函数
// ---------------------------------------------------------------------------

export function createAIService(
  provider: 'tripo' | 'meshy' | 'ark'
): AIServiceProvider {
  switch (provider) {
    case 'tripo':
      return new TripoAIProvider()
    case 'meshy':
      return new MeshyAIProvider()
    case 'ark':
      return new ArkHitemProvider()
  }
}

/**
 * 探测后端已配置的 AI provider
 *   - 优先使用火山方舟 Hitem3D（/api/ark/health 且 hasApiKey）
 *   - 否则回退 Tripo
 *   API Key 由后端代理管理，前端不再持有
 */
export async function detectAIService(): Promise<{ provider: 'tripo' | 'ark'; service: AIServiceProvider }> {
  try {
    const res = await fetch(`${ARK_PROXY}/health`)
    const data = await res.json()
    if (data.hasApiKey) {
      console.info(`[aiService] 使用火山方舟 Hitem3D 后端代理 (模型: ${data.model})`)
      return { provider: 'ark', service: new ArkHitemProvider() }
    }
  } catch {
    // 后端不可用或未实现 Ark 时回退 Tripo
  }
  console.info('[aiService] 使用 Tripo AI 后端代理 (H3.1 / P1 双模式)')
  return { provider: 'tripo', service: new TripoAIProvider() }
}