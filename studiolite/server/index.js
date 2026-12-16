// 光影棚 StudioLite 服务端：静态托管 + 方舟 Seed3D 代理（零第三方依赖，Node 20）
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.resolve(__dirname, process.env.STUDIO_DIST || '../dist')
const PORT = Number(process.env.PORT || 8000)
const ARK_BASE = 'https://ark.cn-beijing.volces.com/api/v3'
const MODEL_ID = process.env.ARK_3D_MODEL || 'doubao-seed3d-2-0-260328'
const MAX_BODY = 14 * 1024 * 1024
const DAILY_LIMIT = Number(process.env.STUDIO_DAILY_LIMIT || 5)

// 本地开发时读 .env（部署环境通过 runtime environment 注入）
function loadEnvFile() {
  for (const p of [path.resolve(__dirname, '../.env'), path.resolve(__dirname, '.env')]) {
    try {
      for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
        const m = line.match(/^([A-Z_]+)=(.*)$/)
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim()
      }
    } catch { /* ignore */ }
  }
}
loadEnvFile()

const apiKey = () => process.env.ARK_API_KEY || ''

// ---- 简易内存限流（按 IP，每日 N 次生成）----
const usage = new Map()
function rateOk(ip) {
  const day = new Date().toISOString().slice(0, 10)
  const rec = usage.get(ip)
  if (!rec || rec.day !== day) {
    usage.set(ip, { day, count: 1 })
    return true
  }
  if (rec.count >= DAILY_LIMIT) return false
  rec.count++
  return true
}

function json(res, code, data) {
  const body = JSON.stringify(data)
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(body)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (c) => {
      size += c.length
      if (size > MAX_BODY) {
        reject(new Error('BODY_TOO_LARGE'))
        req.destroy()
        return
      }
      chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

async function ark(pathname, options = {}) {
  const res = await fetch(ARK_BASE + pathname, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey()}`,
      ...(options.headers || {}),
    },
  })
  const data = await res.json().catch(() => ({}))
  return { status: res.status, data }
}

// ---- 最小 ZIP 解析：从 zip buffer 中取出第一个 .glb 条目（方舟可能打包返回 zip）----
function extractGlbFromZip(buf) {
  const eocdSig = 0x06054b50
  let eocd = -1
  for (let i = buf.length - 22; i >= 0; i--) {
    if (buf.readUInt32LE(i) === eocdSig) { eocd = i; break }
  }
  if (eocd < 0) return null
  const count = buf.readUInt16LE(eocd + 10)
  let off = buf.readUInt32LE(eocd + 16)
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(off) !== 0x02014b50) break
    const method = buf.readUInt16LE(off + 10)
    const compSize = buf.readUInt32LE(off + 20)
    const nameLen = buf.readUInt16LE(off + 28)
    const extraLen = buf.readUInt16LE(off + 30)
    const commentLen = buf.readUInt16LE(off + 32)
    const localOff = buf.readUInt32LE(off + 42)
    const name = buf.toString('utf8', off + 46, off + 46 + nameLen)
    if (name.toLowerCase().endsWith('.glb')) {
      const localNameLen = buf.readUInt16LE(localOff + 26)
      const localExtraLen = buf.readUInt16LE(localOff + 28)
      const dataStart = localOff + 30 + localNameLen + localExtraLen
      const raw = buf.subarray(dataStart, dataStart + compSize)
      return method === 0 ? Buffer.from(raw) : zlib.inflateRawSync(raw)
    }
    off += 46 + nameLen + extraLen + commentLen
  }
  return null
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent(req.url.split('?')[0])
  let filePath = path.normalize(path.join(DIST, urlPath))
  if (!filePath.startsWith(DIST)) return json(res, 403, { error: 'FORBIDDEN' })
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST, 'index.html')
    if (!fs.existsSync(filePath)) return json(res, 404, { error: 'NOT_BUILT', message: '前端尚未构建，请先运行 npm run build' })
  }
  const ext = path.extname(filePath)
  const isHtml = ext === '.html' || filePath.endsWith('index.html')
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': isHtml ? 'no-store' : 'public, max-age=31536000, immutable',
  })
  fs.createReadStream(filePath).pipe(res)
}

const ALLOWED_MODEL_HOSTS = ['volces.com', 'volcengine.com', 'volcengineapi.com', 'iesvmoc.com']

const server = http.createServer(async (req, res) => {
  try {
    const url = req.url.split('?')[0]

    if (url === '/api/health') return json(res, 200, { ok: true, hasKey: !!apiKey() })

    if (url === '/api/generate-3d' && req.method === 'POST') {
      if (!apiKey()) return json(res, 503, { error: 'NO_KEY', message: '服务端未配置 ARK_API_KEY，将使用贴图展示卡降级模式' })
      const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').toString().split(',')[0].trim()
      if (!rateOk(ip)) return json(res, 429, { error: 'RATE_LIMIT', message: `今日 AI 生成次数已达上限（${DAILY_LIMIT} 次），请明天再试或使用贴图模式` })
      const body = JSON.parse((await readBody(req)).toString('utf8'))
      const image = body.image
      if (typeof image !== 'string' || !image.startsWith('data:image/')) return json(res, 400, { error: 'BAD_IMAGE', message: '请上传 jpeg/png/webp 图片' })
      const sub = ['low', 'medium', 'high'].includes(body.subdivision) ? body.subdivision : 'medium'
      const { status, data } = await ark('/contents/generations/tasks', {
        method: 'POST',
        body: JSON.stringify({
          model: MODEL_ID,
          content: [
            { type: 'text', text: '生成高质量电商产品三维模型' },
            { type: 'image_url', image_url: { url: image } },
          ],
          file_format: 'glb',
          subdivision_level: sub,
        }),
      })
      if (!data.id) return json(res, 502, { error: 'ARK_CREATE_FAILED', message: (data.error && data.error.message) || `方舟创建任务失败（HTTP ${status}）` })
      return json(res, 200, { taskId: data.id })
    }

    const taskMatch = url.match(/^\/api\/task\/([\w-]+)$/)
    if (taskMatch && req.method === 'GET') {
      if (!apiKey()) return json(res, 503, { error: 'NO_KEY' })
      const { status, data } = await ark(`/contents/generations/tasks/${taskMatch[1]}`)
      if (status >= 400 && !data.status) return json(res, 502, { error: 'ARK_QUERY_FAILED', message: (data.error && data.error.message) || '查询任务失败' })
      const fileUrl = data.content && (data.content.file_url || (data.content.file_url && data.content.file_url.url))
      return json(res, 200, { status: data.status || 'unknown', fileUrl: typeof fileUrl === 'string' ? fileUrl : null, error: data.error ? data.error.message : undefined })
    }

    if (url === '/api/model' && req.method === 'GET') {
      const target = new URL(req.url, 'http://x').searchParams.get('url') || ''
      let u
      try { u = new URL(target) } catch { return json(res, 400, { error: 'BAD_URL' }) }
      if (u.protocol !== 'https:' || !ALLOWED_MODEL_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith('.' + h)))
        return json(res, 403, { error: 'HOST_NOT_ALLOWED' })
      const upstream = await fetch(target)
      if (!upstream.ok) return json(res, 502, { error: 'UPSTREAM', message: `模型下载失败 HTTP ${upstream.status}` })
      const buf = Buffer.from(await upstream.arrayBuffer())
      if (target.includes('.zip') || buf.subarray(0, 2).toString() === 'PK') {
        const glb = extractGlbFromZip(buf)
        if (!glb) return json(res, 502, { error: 'ZIP_NO_GLB', message: '压缩包中未找到 GLB 模型' })
        res.writeHead(200, { 'Content-Type': 'model/gltf-binary', 'Cache-Control': 'private, max-age=3600' })
        return res.end(glb)
      }
      res.writeHead(200, { 'Content-Type': 'model/gltf-binary', 'Cache-Control': 'private, max-age=3600' })
      return res.end(buf)
    }

    if (url.startsWith('/api/')) return json(res, 404, { error: 'NOT_FOUND' })

    serveStatic(req, res)
  } catch (err) {
    console.error('[studio]', err && err.message)
    if (!res.headersSent) json(res, 500, { error: 'INTERNAL', message: String(err && err.message) })
    else res.end()
  }
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`光影棚 StudioLite 服务已启动: http://0.0.0.0:${PORT} (dist: ${DIST}, key: ${apiKey() ? '已配置' : '未配置'})`)
})
