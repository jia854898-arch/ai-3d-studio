/**
 * AI 3D Model Studio — 后端 API 代理服务器
 * ============================================================
 * 透明代理火山方舟（Volcengine Ark）Seed3D 图生 3D API，
 * 避免 API Key 暴露在前端。
 *
 * 启动：node server/index.js
 * 端口：默认 3001（可通过 PORT 环境变量修改）
 *
 * 接口：
 *   POST /api/ark/task        → 创建 Seed3D 图生 3D 任务（JSON，图片为 base64 data URI）
 *   GET  /api/ark/task/:id    → 查询任务状态（queued/running/succeeded/failed/cancelled）
 *   GET  /api/ark/model?url=..→ 下载任务产物 zip、解出 .glb 并流式返回（解决 CORS）
 *   GET  /api/ark/health      → 健康检查
 *
 * 模型与参数（doubao-seed3d-2-0-260328）：
 *   - subdivision_level: high(100万面) / medium(50万面) / low(10万面)
 *   - file_format: glb（默认）/ obj / usd / usdz
 *   - 产物为 zip 包，内含与 file_format 一致的文件，24 小时后清理
 */

import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { existsSync } from 'fs'
import { readFile, writeFile, mkdir } from 'fs/promises'
import { createHash } from 'crypto'
import { resolve, dirname, join } from 'path'
import { fileURLToPath } from 'url'
import { ProxyAgent } from 'undici'
import { unzipSync } from 'fflate'

// 加载 .env.local（优先级高于 .env）
const __dirname = dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: resolve(__dirname, '..', '.env.local') })
dotenv.config({ path: resolve(__dirname, '..', '.env') })

const PORT = process.env.PORT || 3001
const ARK_API_KEY = process.env.ARK_API_KEY || process.env.TRIPO_API_KEY || ''
const ARK_BASE = 'https://ark.cn-beijing.volces.com/api/v3'
const ARK_MODEL = 'doubao-seed3d-2-0-260328'

// 支持通过系统代理访问外网
const PROXY_URL = process.env.HTTPS_PROXY || process.env.HTTP_PROXY
const fetchDispatcher = PROXY_URL ? new ProxyAgent(PROXY_URL) : undefined

const app = express()

app.use(cors())
// 文件上传走 base64，任务请求体可达数十 MB
app.use('/api/ark/task', express.json({ limit: '64mb' }))
app.use(express.json({ limit: '1mb' }))

/** 健康检查 */
app.get('/api/ark/health', (_req, res) => {
  res.json({
    status: 'ok',
    provider: 'ark-seed3d',
    hasApiKey: !!ARK_API_KEY
  })
})

/**
 * POST /api/ark/task
 * 创建方舟 Seed3D 图生 3D 任务
 * 请求体：{ image_base64: "data:image/png;base64,...", subdivision_level?: "high|medium|low", file_format?: "glb" }
 */
app.post('/api/ark/task', async (req, res) => {
  try {
    if (!ARK_API_KEY) {
      return res.status(500).json({ error: { code: 'no_api_key', message: '服务器未配置 ARK_API_KEY' } })
    }

    const { image_base64, subdivision_level, file_format } = req.body || {}
    if (!image_base64 || typeof image_base64 !== 'string' || !image_base64.startsWith('data:image/')) {
      return res.status(400).json({ error: { code: 'invalid_image', message: '缺少 image_base64（data:image/... 格式）' } })
    }

    const level = ['high', 'medium', 'low'].includes(subdivision_level) ? subdivision_level : 'medium'
    const format = ['glb', 'obj', 'usd', 'usdz'].includes(file_format) ? file_format : 'glb'

    // 方舟图片约束：base64 方式请求体 ≤ 64MB
    if (image_base64.length > 56 * 1024 * 1024) {
      return res.status(400).json({ error: { code: 'image_too_large', message: '图片过大（base64 超过 56MB），请压缩后重试' } })
    }

    const content = [
      { type: 'text', text: `--subdivisionlevel ${level} --fileformat ${format}` },
      { type: 'image_url', image_url: { url: image_base64 } },
    ]

    const response = await fetch(`${ARK_BASE}/contents/generations/tasks`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${ARK_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ model: ARK_MODEL, content }),
      dispatcher: fetchDispatcher,
    })

    const data = await response.json()
    if (!response.ok) {
      console.error('[ark] 创建任务失败:', response.status, JSON.stringify(data).slice(0, 300))
      return res.status(response.status).json(data)
    }

    console.log('[ark] 任务已创建:', data.id)
    res.json({ id: data.id, model: ARK_MODEL, subdivision_level: level, file_format: format })
  } catch (err) {
    console.error('[ark] POST /task 失败:', err.message)
    res.status(500).json({ error: { code: 'proxy_error', message: err.message } })
  }
})

/**
 * GET /api/ark/task/:taskId
 * 查询任务状态，原样透传方舟响应（含 status / content.file_url / error）
 */
app.get('/api/ark/task/:taskId', async (req, res) => {
  try {
    if (!ARK_API_KEY) {
      return res.status(500).json({ error: { code: 'no_api_key', message: '未配置 API Key' } })
    }

    const response = await fetch(`${ARK_BASE}/contents/generations/tasks/${req.params.taskId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${ARK_API_KEY}` },
      dispatcher: fetchDispatcher,
    })

    const data = await response.json()
    res.status(response.status).json(data)
  } catch (err) {
    console.error('[ark] GET /task 失败:', err.message)
    res.status(500).json({ error: { code: 'proxy_error', message: err.message } })
  }
})

/** 产物缓存目录（运行期可写） */
const CACHE_DIR = join(process.env.TMPDIR || '/tmp', 'ark-model-cache')

/**
 * GET /api/ark/model?url=<zip file_url>
 * 下载方舟产物 zip，解出 .glb 缓存到临时目录并返回。
 * 仅允许火山引擎 TOS 域名，避免任意 URL 代理。
 */
app.get('/api/ark/model', async (req, res) => {
  try {
    const fileUrl = req.query.url
    if (!fileUrl || typeof fileUrl !== 'string') {
      return res.status(400).json({ error: { code: 'bad_request', message: '缺少 url 参数' } })
    }

    const u = new URL(fileUrl)
    if (u.protocol !== 'https:' || !(u.hostname === 'volces.com' || u.hostname.endsWith('.volces.com'))) {
      return res.status(400).json({ error: { code: 'bad_request', message: '仅允许代理火山引擎产物地址' } })
    }

    const key = createHash('sha1').update(fileUrl).digest('hex')
    const cached = join(CACHE_DIR, `${key}.glb`)
    if (existsSync(cached)) {
      const buf = await readFile(cached)
      res.setHeader('Content-Type', 'model/gltf-binary')
      res.setHeader('Cache-Control', 'public, max-age=3600')
      return res.end(buf)
    }

    console.log('[ark] 下载产物 zip:', fileUrl.slice(0, 90))
    const response = await fetch(fileUrl, { dispatcher: fetchDispatcher })
    if (!response.ok) {
      throw new Error(`下载产物失败 [${response.status}]`)
    }
    const zipBuf = new Uint8Array(await response.arrayBuffer())

    // 解出主模型文件（.glb 优先，其余按请求格式）
    const entries = unzipSync(zipBuf)
    const names = Object.keys(entries).filter(n => !n.endsWith('/'))
    const pick = names.find(n => n.toLowerCase().endsWith('.glb')) || names[0]
    if (!pick) throw new Error('产物 zip 中没有模型文件')

    await mkdir(CACHE_DIR, { recursive: true })
    await writeFile(cached, entries[pick])
    console.log('[ark] 解包完成:', pick, `${entries[pick].length} bytes`)

    res.setHeader('Content-Type', 'model/gltf-binary')
    res.setHeader('Cache-Control', 'public, max-age=3600')
    res.end(Buffer.from(entries[pick]))
  } catch (err) {
    console.error('[ark] GET /model 失败:', err.message)
    res.status(500).json({ error: { code: 'model_fetch_failed', message: err.message } })
  }
})

// ---------- 静态资源托管（生产环境） ----------
// 部署时 Vite 构建产物与 server/ 位于同一输出目录，静态根为 server 的上级目录。
// 仅当该目录存在已构建的前端（index.html + assets/）时启用，避免影响本地开发。
const STATIC_ROOT = resolve(__dirname, '..')
if (existsSync(resolve(STATIC_ROOT, 'index.html')) && existsSync(resolve(STATIC_ROOT, 'assets'))) {
  app.use(express.static(STATIC_ROOT, { index: 'index.html' }))
  // SPA 回退：非 API 的 GET 请求返回 index.html
  app.get(/^(?!\/api\/).*/, (_req, res, next) => {
    if (_req.method !== 'GET') return next()
    res.sendFile(resolve(STATIC_ROOT, 'index.html'))
  })
  console.log('[static] 已启用静态托管:', STATIC_ROOT)
}

// ---------- 启动 ----------

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  火山方舟 Seed3D API 代理服务器已启动`)
  console.log(`  → http://localhost:${PORT}`)
  console.log(`  → POST /api/ark/task        (创建图生3D任务)`)
  console.log(`  → GET  /api/ark/task/:id    (查询任务状态)`)
  console.log(`  → GET  /api/ark/model       (解包产物 zip → 返回 GLB)`)
  console.log(`  → GET  /api/ark/health      (健康检查)`)
  console.log(`  → Ark Key: ${ARK_API_KEY ? '已配置 \u2713' : '未配置 \u2717'}\n`)
})
