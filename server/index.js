/**
 * AI 3D Model Studio — 后端 API 代理服务器
 * ============================================================
 * 透明代理 Tripo AI API，避免 API Key 暴露在前端
 *
 * 启动：node server/index.js
 * 端口：默认 3001（可通过 PORT 环境变量修改）
 *
 * 接口：
 *   POST /api/tripo/upload       → 上传文件获取 file_token
 *   POST /api/tripo/task         → 代理 Tripo 创建任务 (JSON)
 *   GET  /api/tripo/task/:id     → 代理 Tripo 查询任务
 *   GET  /api/tripo/model?url=.. → 代理下载 Tripo GLB 模型（解决浏览器 CORS）
 *   GET  /api/tripo/health       → 健康检查
 *
 * 支持的模型与参数：
 *   - H3.1-20260211（高清商品模式）: texture=true, pbr=true,
 *     texture_quality=detailed, geometry_quality=detailed
 *   - P1-20260311（快速预览模式）: texture=true, pbr=true,
 *     texture_quality=standard, face_limit=5000, enable_image_autofix=true
 */

import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { existsSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { ProxyAgent } from 'undici'

// 加载 .env.local（优先级高于 .env）
const __dirname = dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: resolve(__dirname, '..', '.env.local') })
dotenv.config({ path: resolve(__dirname, '..', '.env') })

const PORT = process.env.PORT || 3001
const TRIPO_API_KEY = process.env.TRIPO_API_KEY || ''
const TRIPO_BASE = 'https://openapi.tripo3d.ai/v3'

// 支持通过系统代理访问 Tripo 国际站
const PROXY_URL = process.env.HTTPS_PROXY || process.env.HTTP_PROXY
const fetchDispatcher = PROXY_URL ? new ProxyAgent(PROXY_URL) : undefined
if (PROXY_URL) {
  console.log(`[proxy] 使用代理: ${PROXY_URL}`)
} else {
  console.log('[proxy] 未配置代理，直接连接')
}

const app = express()

app.use(cors())
// JSON 解析（用于 task 创建请求）
app.use(express.json({ limit: '1mb' }))
// raw body 解析（用于 multipart/form-data 文件上传透传）
app.use(express.raw({ type: 'multipart/form-data', limit: '20mb' }))

// ---------- 路由 ----------

/** 健康检查 */
app.get('/api/tripo/health', (_req, res) => {
  res.json({
    status: 'ok',
    provider: 'tripo',
    hasApiKey: !!TRIPO_API_KEY
  })
})

/**
 * POST /api/tripo/upload
 * 上传文件到 Tripo，获取 file_token
 * 请求格式：multipart/form-data（直接透传）
 */
app.post('/api/tripo/upload', async (req, res) => {
  try {
    if (!TRIPO_API_KEY) {
      return res.status(500).json({ code: -1, message: '服务器未配置 TRIPO_API_KEY' })
    }

    const targetUrl = `${TRIPO_BASE}/files`
    console.log('[proxy] 上传目标:', targetUrl)
    console.log('[proxy] Key 前缀:', TRIPO_API_KEY.slice(0, 8) + '...')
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
    console.error('[proxy] 详细错误:', err)
    console.error('[proxy] 目标地址:', `${TRIPO_BASE}/files`)
    res.status(500).json({ code: -1, message: err.message, detail: err.cause?.message || err.code || 'unknown' })
  }
})

/**
 * POST /api/tripo/task
 * 代理转发：创建 Tripo 图片转 3D 任务
 * 请求格式：application/json
 * 请求体示例（H3.1 高清商品模式）：
 *   { input: "file_token", model: "H3.1-20260211", texture: true, pbr: true,
 *     texture_quality: "detailed", geometry_quality: "detailed" }
 * 请求体示例（P1 快速预览模式）：
 *   { input: "file_token", model: "P1-20260311", texture: true, pbr: true,
 *     texture_quality: "standard", face_limit: 5000, enable_image_autofix: true }
 */
app.post('/api/tripo/task', async (req, res) => {
  try {
    if (!TRIPO_API_KEY) {
      return res.status(500).json({ code: -1, message: '服务器未配置 TRIPO_API_KEY' })
    }

    const response = await fetch(`${TRIPO_BASE}/generation/image-to-model`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${TRIPO_API_KEY}`,
        'Content-Type': 'application/json',
      },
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

/**
 * GET /api/tripo/task/:taskId
 * 代理转发：查询 Tripo 任务状态
 */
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

/**
 * GET /api/tripo/model
 * 代理下载 Tripo 生成的 GLB 模型文件
 * 解决浏览器直接访问 tripo-data CDN 时遇到的 CORS 限制
 */
app.get('/api/tripo/model', async (req, res) => {
  try {
    const modelUrl = req.query.url
    if (!modelUrl || typeof modelUrl !== 'string') {
      return res.status(400).json({ code: -1, message: '缺少 url 参数' })
    }

    console.log('[proxy] 下载模型:', modelUrl.slice(0, 80) + '...')
    const response = await fetch(modelUrl, {
      method: 'GET',
      dispatcher: fetchDispatcher,
    })

    if (!response.ok) {
      const text = await response.text()
      throw new Error(`下载模型失败 [${response.status}]: ${text}`)
    }

    // 透传响应头
    const contentType = response.headers.get('content-type') || 'model/gltf-binary'
    const contentLength = response.headers.get('content-length')
    res.setHeader('Content-Type', contentType)
    if (contentLength) res.setHeader('Content-Length', contentLength)
    res.setHeader('Cache-Control', 'public, max-age=300')

    // 流式转发响应体
    const reader = response.body.getReader()
    const pump = async () => {
      const { done, value } = await reader.read()
      if (done) {
        res.end()
        return
      }
      res.write(Buffer.from(value))
      await pump()
    }
    await pump()
  } catch (err) {
    console.error('[proxy] GET /model 失败:', err.message)
    res.status(500).json({ code: -1, message: err.message })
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
  console.log(`\n  Tripo V3 (H3.1 / P1) API 代理服务器已启动`)
  console.log(`  → http://localhost:${PORT}`)
  console.log(`  → POST /api/tripo/upload    (上传文件 → file_token)`)
  console.log(`  → POST /api/tripo/task      (JSON 创建任务)`)
  console.log(`  → GET  /api/tripo/task/:id  (查询任务状态)`)
  console.log(`  → GET  /api/tripo/model     (代理下载 GLB 模型)`)
  console.log(`  → GET  /api/tripo/health    (健康检查)`)
  console.log(`  → Tripo Key: ${TRIPO_API_KEY ? '已配置 \u2713' : '未配置 \u2717 (Demo 模式)'}\n`)
})