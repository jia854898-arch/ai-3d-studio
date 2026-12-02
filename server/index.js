/**
 * AI 3D Model Studio — 后端 API 代理服务器
 * ============================================================
 * 透明代理 Tripo AI 与火山方舟 Hitem3D API，避免 API Key 暴露在前端
 *
 * 启动：node server/index.js
 * 端口：默认 3001（可通过 PORT 环境变量修改）
 *
 * Tripo 接口：
 *   POST /api/tripo/upload       → 上传文件获取 file_token
 *   POST /api/tripo/task         → 代理 Tripo 创建任务 (JSON)
 *   GET  /api/tripo/task/:id     → 代理 Tripo 查询任务
 *   GET  /api/tripo/model?url=.. → 代理下载 Tripo GLB 模型（解决浏览器 CORS）
 *   GET  /api/tripo/health       → 健康检查
 *
 * 火山方舟 Hitem3D 接口：
 *   POST /api/ark/task           → 创建 3D 生成任务（接收 base64 图片）
 *   GET  /api/ark/task/:id       → 查询任务状态
 *   GET  /api/ark/model?url=..   → 下载 Ark 生成的 zip 并提取 GLB
 *   GET  /api/ark/health         → 健康检查
 */

import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { existsSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { ProxyAgent } from 'undici'
import AdmZip from 'adm-zip'

// 加载 .env.local（优先级高于 .env）
const __dirname = dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: resolve(__dirname, '..', '.env.local') })
dotenv.config({ path: resolve(__dirname, '..', '.env') })

const PORT = process.env.PORT || 3001
const TRIPO_API_KEY = process.env.TRIPO_API_KEY || ''
const TRIPO_BASE = 'https://openapi.tripo3d.ai/v3'

// 火山方舟 Hitem3D 配置
const ARK_API_KEY = process.env.ARK_API_KEY || ''
const ARK_BASE = process.env.ARK_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3'
const ARK_MODEL_ID = process.env.ARK_MODEL_ID || 'hitem3d-2-0--251223'

// 支持通过系统代理访问外部 API
const PROXY_URL = process.env.HTTPS_PROXY || process.env.HTTP_PROXY
const fetchDispatcher = PROXY_URL ? new ProxyAgent(PROXY_URL) : undefined
if (PROXY_URL) {
  console.log(`[proxy] 使用代理: ${PROXY_URL}`)
} else {
  console.log('[proxy] 未配置代理，直接连接')
}

const app = express()

app.use(cors())
// JSON 解析：base64 图片（10MB 图片约 13MB JSON）需要更大的上限
app.use(express.json({ limit: '20mb' }))
// raw body 解析（用于 multipart/form-data 文件上传透传）
app.use(express.raw({ type: 'multipart/form-data', limit: '20mb' }))

// ==================== Tripo 路由 ====================

/** 健康检查 */
app.get('/api/tripo/health', (_req, res) => {
  res.json({ status: 'ok', provider: 'tripo', hasApiKey: !!TRIPO_API_KEY })
})

/** POST /api/tripo/upload */
app.post('/api/tripo/upload', async (req, res) => {
  try {
    if (!TRIPO_API_KEY) {
      return res.status(500).json({ code: -1, message: '服务器未配置 TRIPO_API_KEY' })
    }
    const targetUrl = `${TRIPO_BASE}/files`
    console.log('[proxy] 上传目标:', targetUrl)
    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${TRIPO_API_KEY}`,
        'Content-Type': req.headers['content-type'] || 'multipart/form-data',
      },
      body: req.body,
      dispatcher: fetchDispatcher,
    })
    const data = await response.json()
    console.log('[proxy] 文件上传结果:', data.code === 0 ? `file_token=${data.data?.file_token}` : data)
    res.status(response.status).json(data)
  } catch (err) {
    console.error('[proxy] POST /upload 失败:', err.message)
    res.status(500).json({ code: -1, message: err.message, detail: err.cause?.message || err.code || 'unknown' })
  }
})

/** POST /api/tripo/task */
app.post('/api/tripo/task', async (req, res) => {
  try {
    if (!TRIPO_API_KEY) {
      return res.status(500).json({ code: -1, message: '服务器未配置 TRIPO_API_KEY' })
    }
    const response = await fetch(`${TRIPO_BASE}/generation/image-to-model`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${TRIPO_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body),
      dispatcher: fetchDispatcher,
    })
    const data = await response.json()
    console.log('[proxy] 创建任务结果:', data.code === 0 ? `task_id=${data.data?.task_id}` : data)
    res.status(response.status).json(data)
  } catch (err) {
    console.error('[proxy] POST /task 失败:', err.message)
    res.status(500).json({ code: -1, message: err.message })
  }
})

/** GET /api/tripo/task/:taskId */
app.get('/api/tripo/task/:taskId', async (req, res) => {
  try {
    if (!TRIPO_API_KEY) {
      return res.status(500).json({ code: -1, message: '未配置 API Key' })
    }
    const response = await fetch(`${TRIPO_BASE}/tasks/${req.params.taskId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${TRIPO_API_KEY}` },
      dispatcher: fetchDispatcher,
    })
    const data = await response.json()
    res.status(response.status).json(data)
  } catch (err) {
    console.error('[proxy] GET /task 失败:', err.message)
    res.status(500).json({ code: -1, message: err.message })
  }
})

/** GET /api/tripo/model */
app.get('/api/tripo/model', async (req, res) => {
  try {
    const modelUrl = req.query.url
    if (!modelUrl || typeof modelUrl !== 'string') {
      return res.status(400).json({ code: -1, message: '缺少 url 参数' })
    }
    console.log('[proxy] 下载模型:', modelUrl.slice(0, 80) + '...')
    const response = await fetch(modelUrl, { method: 'GET', dispatcher: fetchDispatcher })
    if (!response.ok) {
      const text = await response.text()
      throw new Error(`下载模型失败 [${response.status}]: ${text}`)
    }
    const contentType = response.headers.get('content-type') || 'model/gltf-binary'
    const contentLength = response.headers.get('content-length')
    res.setHeader('Content-Type', contentType)
    if (contentLength) res.setHeader('Content-Length', contentLength)
    res.setHeader('Cache-Control', 'public, max-age=300')
    const reader = response.body.getReader()
    const pump = async () => {
      const { done, value } = await reader.read()
      if (done) { res.end(); return }
      res.write(Buffer.from(value))
      await pump()
    }
    await pump()
  } catch (err) {
    console.error('[proxy] GET /model 失败:', err.message)
    res.status(500).json({ code: -1, message: err.message })
  }
})

// ==================== 火山方舟 Hitem3D 路由 ====================

/** Ark 健康检查 */
app.get('/api/ark/health', (_req, res) => {
  res.json({
    status: 'ok',
    provider: 'ark',
    hasApiKey: !!ARK_API_KEY,
    model: ARK_MODEL_ID,
    base: ARK_BASE,
  })
})

/** POST /api/ark/task — 创建 3D 生成任务
 *  请求体: { imageDataUrl: string, mode?: 'hd-geometry'|'fast-geometry' }
 *  imageDataUrl: data:image/...;base64,... (前端上传文件的 base64)
 */
app.post('/api/ark/task', async (req, res) => {
  try {
    if (!ARK_API_KEY) {
      return res.status(500).json({ error: { code: 'MISSING_KEY', message: '服务器未配置 ARK_API_KEY' } })
    }
    const { imageDataUrl, mode } = req.body || {}
    if (!imageDataUrl || typeof imageDataUrl !== 'string') {
      return res.status(400).json({ error: { code: 'BAD_REQUEST', message: '缺少 imageDataUrl' } })
    }

    // 白模工作流：纯几何 + GLB 输出
    const resolution = mode === 'fast-geometry' ? '1536' : '1536pro'
    const faceCount = mode === 'fast-geometry' ? 200000 : 2000000
    const textCommand = `--ff 2 --resolution ${resolution} --face ${faceCount} --request_type 1`

    const content = [
      { type: 'text', text: textCommand },
      { type: 'image_url', image_url: { url: imageDataUrl } },
    ]

    const response = await fetch(`${ARK_BASE}/contents/generations/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ARK_API_KEY}` },
      body: JSON.stringify({ model: ARK_MODEL_ID, content }),
      dispatcher: fetchDispatcher,
    })

    const data = await response.json()
    console.log('[ark] 创建任务结果:', response.ok ? `id=${data.id}` : data)
    res.status(response.status).json(data)
  } catch (err) {
    console.error('[ark] POST /task 失败:', err.message)
    res.status(500).json({ error: { code: 'INTERNAL', message: err.message } })
  }
})

/** GET /api/ark/task/:taskId — 查询任务状态 */
app.get('/api/ark/task/:taskId', async (req, res) => {
  try {
    if (!ARK_API_KEY) {
      return res.status(500).json({ error: { code: 'MISSING_KEY', message: '未配置 ARK_API_KEY' } })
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
    res.status(500).json({ error: { code: 'INTERNAL', message: err.message } })
  }
})

/** GET /api/ark/model?url=<file_url> — 下载 Ark 生成的 zip 并提取 GLB
 *  Ark 返回的是 .zip 压缩包，内含模型文件（按 --ff 指定的格式）。
 */
app.get('/api/ark/model', async (req, res) => {
  try {
    const fileUrl = req.query.url
    if (!fileUrl || typeof fileUrl !== 'string') {
      return res.status(400).json({ code: -1, message: '缺少 url 参数' })
    }
    console.log('[ark] 下载模型包:', fileUrl.slice(0, 80) + '...')
    const response = await fetch(fileUrl, { method: 'GET', dispatcher: fetchDispatcher })
    if (!response.ok) {
      const text = await response.text()
      throw new Error(`下载失败 [${response.status}]: ${text}`)
    }

    const zipBuffer = Buffer.from(await response.arrayBuffer())
    const zip = new AdmZip(zipBuffer)
    const entries = zip.getEntries()

    // 优先取 .glb，其次取 .obj，最后取第一个文件
    const preferredOrder = ['.glb', '.obj', '.stl', '.fbx', '.usdz']
    let chosen = null
    for (const ext of preferredOrder) {
      chosen = entries.find(e => !e.isDirectory && e.entryName.toLowerCase().endsWith(ext))
      if (chosen) break
    }
    if (!chosen) {
      chosen = entries.find(e => !e.isDirectory)
    }
    if (!chosen) {
      throw new Error('zip 包内无模型文件')
    }

    const fileBuffer = chosen.getData()
    const ext = '.' + chosen.entryName.split('.').pop().toLowerCase()
    const mimeMap = {
      '.glb': 'model/gltf-binary',
      '.gltf': 'model/gltf+json',
      '.obj': 'model/obj',
      '.stl': 'application/vnd.ms-pki.stl',
      '.fbx': 'application/octet-stream',
      '.usdz': 'model/vnd.usdz+zip',
    }
    const contentType = mimeMap[ext] || 'application/octet-stream'
    console.log(`[ark] 提取模型: ${chosen.entryName} (${fileBuffer.length} bytes, ${contentType})`)
    res.setHeader('Content-Type', contentType)
    res.setHeader('Content-Length', fileBuffer.length)
    res.setHeader('Cache-Control', 'public, max-age=300')
    res.send(fileBuffer)
  } catch (err) {
    console.error('[ark] GET /model 失败:', err.message)
    res.status(500).json({ code: -1, message: err.message })
  }
})

// ==================== 静态资源托管（生产环境） ====================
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

// ==================== 启动 ====================

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  AI 3D Model Studio 代理服务器已启动`)
  console.log(`  → http://localhost:${PORT}`)
  console.log(`  → POST /api/ark/task      (创建 Hitem3D 任务)`)
  console.log(`  → GET  /api/ark/task/:id  (查询任务状态)`)
  console.log(`  → GET  /api/ark/model     (下载 zip 并提取 GLB)`)
  console.log(`  → GET  /api/ark/health    (健康检查)`)
  console.log(`  → Tripo Key: ${TRIPO_API_KEY ? '已配置 \u2713' : '未配置 \u2717'}`)
  console.log(`  → Ark Key:   ${ARK_API_KEY ? '已配置 \u2713' : '未配置 \u2717'} (模型: ${ARK_MODEL_ID})`)
})
