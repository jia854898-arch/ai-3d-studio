import { useRef, useCallback, useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Upload, ImagePlus, Trash2, Wand2, Loader2, CheckCircle2 } from 'lucide-react'
import type { ReferenceImage, ReferenceImage as RefImg, ModelShape } from '../types/app'
import { detectModelShapeFromImage, MODEL_SHAPE_META } from '../types/app'
import { analyzeProductImage } from '../services/ai3dService'
import type { ImageAnalysisResult } from '../services/ai3dService'
import { cn } from '../lib/utils'

interface Props {
  referenceImages: ReferenceImage[]
  onAddReferenceImage: (image: ReferenceImage) => void
  onRemoveReferenceImage: (id: string) => void
  onAutoDetectShape?: (shape: ModelShape, evidence: { width: number; height: number }) => void
  autoDetectedShape?: ModelShape | null
  onShapeChange?: (shape: ModelShape) => void
  onAIAnalysisResult?: (result: ImageAnalysisResult) => void
  aiAnalysisResult?: ImageAnalysisResult | null
  /** 用户输入的产品名称 */
  productName: string
  onProductNameChange: (name: string) => void
}

const MAX_REFERENCE_IMAGES = 5
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
/** 与 Hitem3D-2.0 图片约束一致：单张 ≤ 10MB */
const MAX_FILE_SIZE = 10 * 1024 * 1024

export default function UploadPanel({
  referenceImages,
  onAddReferenceImage,
  onRemoveReferenceImage,
  onAutoDetectShape,
  autoDetectedShape,
  onShapeChange,
  onAIAnalysisResult,
  aiAnalysisResult,
  productName,
  onProductNameChange,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [rejectionMsg, setRejectionMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!rejectionMsg) return
    const t = window.setTimeout(() => setRejectionMsg(null), 6000)
    return () => window.clearTimeout(t)
  }, [rejectionMsg])

  const generateId = () => Math.random().toString(36).slice(2, 11)

  const readFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = e => resolve(e.target?.result as string)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  }

  const probeImageSize = (dataUrl: string): Promise<{ width: number; height: number }> => {
    return new Promise((resolve) => {
      const img = new Image()
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
      img.onerror = () => resolve({ width: 0, height: 0 })
      img.src = dataUrl
    })
  }

  const determineImageType = (index: number): RefImg['type'] => {
    if (index === 0) return 'front'
    if (index === 1) return 'angle'
    return 'side'
  }

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const all = Array.from(files)
    const unsupported = all.filter(f => !ACCEPTED_TYPES.includes(f.type))
    const typed = all.filter(f => ACCEPTED_TYPES.includes(f.type))
    const tooLarge = typed.filter(f => f.size > MAX_FILE_SIZE)
    const acceptable = typed.filter(f => f.size <= MAX_FILE_SIZE)

    const remainingSlots = MAX_REFERENCE_IMAGES - referenceImages.length
    const filesToProcess = acceptable.slice(0, Math.max(0, remainingSlots))
    const overflow = acceptable.slice(Math.max(0, remainingSlots))

    const rejectedParts: string[] = []
    if (unsupported.length > 0) rejectedParts.push(`${unsupported.map(f => f.name).join('、')}（格式不支持，仅 JPG / PNG / WEBP）`)
    if (tooLarge.length > 0) rejectedParts.push(`${tooLarge.map(f => f.name).join('、')}（超过 10MB）`)
    if (overflow.length > 0) rejectedParts.push(`${overflow.length} 张超出上限（最多 ${MAX_REFERENCE_IMAGES} 张）`)
    setRejectionMsg(rejectedParts.length > 0 ? `已忽略：${rejectedParts.join('；')}` : null)

    if (filesToProcess.length === 0) return

    let firstDetected: { shape: ModelShape; width: number; height: number } | null = null
    let firstImage: ReferenceImage | null = null

    for (const file of filesToProcess) {
      try {
        const preview = await readFile(file)
        const size = await probeImageSize(preview)
        const currentIndex = referenceImages.length + filesToProcess.indexOf(file)
        const image: ReferenceImage = {
          id: generateId(),
          file,
          preview,
          type: determineImageType(currentIndex),
          name: file.name,
          size: file.size,
          width: size.width,
          height: size.height,
        }
        onAddReferenceImage(image)

        if (!firstImage) firstImage = image

        if (!firstDetected && size.width > 0 && size.height > 0) {
          firstDetected = {
            shape: detectModelShapeFromImage(size.width, size.height, { productName }),
            width: size.width,
            height: size.height,
          }
        }
      } catch (e) {
        console.error('Failed to read file:', e)
      }
    }

    if (firstDetected) {
      onAutoDetectShape?.(firstDetected.shape, { width: firstDetected.width, height: firstDetected.height })
    }

    if (firstImage && onAIAnalysisResult) {
      setIsAnalyzing(true)
      try {
        const result = await analyzeProductImage(firstImage, productName)
        onAIAnalysisResult(result)
      } catch (e) {
        console.error('AI 图片分析失败:', e)
      } finally {
        setIsAnalyzing(false)
      }
    }
  }, [referenceImages.length, onAddReferenceImage, onAutoDetectShape, onAIAnalysisResult, productName])

  const handleDragOver = (e: React.DragEvent, setDrag: (v: boolean) => void) => {
    e.preventDefault()
    e.stopPropagation()
    setDrag(true)
  }

  const handleDragLeave = (e: React.DragEvent, setDrag: (v: boolean) => void) => {
    e.preventDefault()
    e.stopPropagation()
    setDrag(false)
  }

  const handleDrop = (e: React.DragEvent, cb: (f: FileList) => void, setDrag: (v: boolean) => void) => {
    e.preventDefault()
    e.stopPropagation()
    setDrag(false)
    if (e.dataTransfer.files?.length) {
      cb(e.dataTransfer.files)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* ── 模型参考图片（拉长 · 对称卡片） ── */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-accent-blue/10 border border-accent-blue/15 flex items-center justify-center">
              <ImagePlus className="w-4 h-4 text-accent-blue" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-ink-900">模型参考图片</h3>
              <p className="text-[11px] text-ink-500">正面 / 45° / 侧面</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {autoDetectedShape && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] rounded-md bg-accent-blue/10 text-accent-blue border border-accent-blue/20">
                <Wand2 className="w-3 h-3" />
                {MODEL_SHAPE_META[autoDetectedShape].label}
              </span>
            )}
            <span className={cn(
              'px-2 py-0.5 text-[10px] rounded-md font-medium',
              referenceImages.length > 0
                ? 'bg-accent-green/10 text-accent-green border border-accent-green/20'
                : 'bg-surface-100 text-ink-500 border border-black/[0.06]'
            )}>
              {referenceImages.length}/{MAX_REFERENCE_IMAGES}
            </span>
          </div>
        </div>

        {/* 上传区 — 拉长对称 */}
        <div
          className={cn(
            'relative rounded-xl border-2 border-dashed transition-all duration-200 cursor-pointer',
            isDragging
              ? 'border-accent-blue bg-accent-blue/5 scale-[1.01]'
              : referenceImages.length >= MAX_REFERENCE_IMAGES
                ? 'border-black/[0.06] bg-surface-100/50 opacity-60 cursor-not-allowed'
                : 'border-black/[0.10] hover:border-accent-blue/40 bg-surface-50/60 hover:bg-surface-100/60'
          )}
          onDragOver={(e) => handleDragOver(e, setIsDragging)}
          onDragLeave={(e) => handleDragLeave(e, setIsDragging)}
          onDrop={(e) => handleDrop(e, handleFiles, setIsDragging)}
          onClick={() => {
            if (referenceImages.length < MAX_REFERENCE_IMAGES) {
              fileInputRef.current?.click()
            }
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp"
            className="hidden"
            onChange={e => e.target.files && handleFiles(e.target.files)}
          />

          <div className="px-5 py-8 flex flex-col items-center justify-center text-center">
            <motion.div
              animate={isDragging ? { scale: 1.1, y: -2 } : { scale: 1, y: 0 }}
              className="w-12 h-12 rounded-xl bg-accent-blue/10 border border-accent-blue/15 flex items-center justify-center mb-3"
            >
              <Upload className="w-6 h-6 text-accent-blue" />
            </motion.div>
            <p className="text-sm font-medium text-ink-900 mb-1">
              {referenceImages.length >= MAX_REFERENCE_IMAGES ? '已达到最大数量' : '拖拽图片到此处'}
            </p>
            <p className="text-xs text-ink-500">
              或 <span className="text-accent-blue font-medium">点击选择</span> · JPG / PNG / WEBP
            </p>
          </div>
        </div>

        {/* 被忽略文件提示条 */}
        <AnimatePresence>
          {rejectionMsg && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-2.5 flex items-start gap-2 px-3 py-2 rounded-xl border border-red-500/25 bg-red-500/[0.06]"
              role="alert"
            >
              <X className="w-3.5 h-3.5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-[11px] text-ink-700 leading-relaxed break-words">{rejectionMsg}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 产品名称输入 */}
        <div className="mt-4">
          <label className="block text-[11px] font-medium text-ink-600 mb-1.5">
            产品名称
            <span className="text-ink-400 font-normal ml-1">（准确填写可提高识别效果）</span>
          </label>
          <input
            type="text"
            value={productName}
            onChange={(e) => onProductNameChange(e.target.value)}
            placeholder="例如：保健品药瓶、化妆品精华瓶、食品包装袋..."
            className="w-full px-3 py-2.5 text-sm rounded-xl border border-black/[0.10] bg-surface-50/60 
                       text-ink-900 placeholder:text-ink-400
                       focus:outline-none focus:border-accent-blue/40 focus:bg-white focus:ring-2 focus:ring-accent-blue/10
                       transition-all duration-200"
          />
        </div>

        {/* 已上传预览 */}
        <AnimatePresence mode="popLayout">
          {referenceImages.length > 0 && (
            <motion.div
              layout
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 grid grid-cols-3 gap-2.5"
            >
              {referenceImages.map((img, idx) => (
                <motion.div
                  key={img.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: idx * 0.05 }}
                  className="relative group aspect-[3/4] rounded-lg overflow-hidden border border-black/[0.06] bg-surface-100"
                >
                  <img src={img.preview} alt={img.name} className="w-full h-full object-cover" />
                  <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-medium bg-white/90 text-ink-700 shadow-sm">
                    {img.type === 'front' ? '正面' : img.type === 'angle' ? '45°' : '侧面'}
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); onRemoveReferenceImage(img.id) }}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-md bg-white/90 flex items-center justify-center
                             opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:text-white shadow-sm"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* 拍摄建议 */}
        <div className="mt-4 p-3 rounded-xl bg-surface-100/70 border border-black/[0.04]">
          <p className="text-[11px] font-medium text-ink-700 mb-1.5 flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 text-accent-cyan" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            拍摄建议
          </p>
          <ul className="text-[10px] text-ink-500 space-y-0.5 leading-relaxed">
            <li>· 清晰的产品正面照片，背景纯色效果更佳</li>
            <li>· 推荐补充 45° 斜视图提高识别准确度</li>
            <li>· 光线均匀，避免强烈阴影</li>
          </ul>
        </div>

        {/* AI 分析 */}
        <AnimatePresence>
          {isAnalyzing && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 p-3 rounded-xl bg-accent-blue/5 border border-accent-blue/15"
            >
              <div className="flex items-center gap-2.5">
                <Loader2 className="w-4 h-4 text-accent-blue animate-spin" />
                <div>
                  <p className="text-xs font-medium text-ink-900">AI 正在分析产品图片...</p>
                  <p className="text-[10px] text-ink-500 mt-0.5">识别产品类型、结构特征</p>
                </div>
              </div>
            </motion.div>
          )}
          {!isAnalyzing && aiAnalysisResult && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 p-3 rounded-xl bg-accent-blue/5 border border-accent-blue/15"
            >
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-accent-blue/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4 text-accent-blue" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-ink-900">AI 识别：{aiAnalysisResult.productName}</p>
                  <p className="text-[10px] text-ink-500 mt-1 leading-relaxed">{aiAnalysisResult.analysis}</p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    <span className="px-1.5 py-0.5 rounded-md bg-accent-blue/10 text-accent-blue text-[10px] font-medium border border-accent-blue/20">
                      置信度 {(aiAnalysisResult.confidence * 100).toFixed(0)}%
                    </span>
                    <span className="px-1.5 py-0.5 rounded-md bg-surface-100 text-ink-500 text-[10px] border border-black/[0.06]">
                      {aiAnalysisResult.structure.type === 'bottle' ? '圆柱形瓶身' :
                       aiAnalysisResult.structure.type === 'box' ? '方形包装' :
                       aiAnalysisResult.structure.type === 'jar' ? '广口罐型' :
                       aiAnalysisResult.structure.type === 'cylinder' ? '圆柱形' : '袋型'}
                    </span>
                    {aiAnalysisResult.structure.hasCap && (
                      <span className="px-1.5 py-0.5 rounded-md bg-surface-100 text-ink-500 text-[10px] border border-black/[0.06]">带瓶盖</span>
                    )}
                    <span className="px-1.5 py-0.5 rounded-md bg-surface-100 text-ink-500 text-[10px] border border-black/[0.06]">
                    {aiAnalysisResult.structure.packagingRatio}
                  </span>
                </div>

                {/* 手动修正形状 */}
                <div className="mt-3 pt-3 border-t border-black/[0.04]">
                  <p className="text-[10px] font-medium text-ink-500 mb-2 flex items-center gap-1">
                    <Wand2 className="w-3 h-3" />
                    识别有误？手动修正
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(Object.keys(MODEL_SHAPE_META) as ModelShape[]).map(shape => (
                      <button
                        key={shape}
                        onClick={() => onShapeChange?.(shape)}
                        className={cn(
                          'px-1.5 py-1.5 rounded-lg text-[10px] font-medium transition-all border',
                          autoDetectedShape === shape
                            ? 'bg-accent-blue/10 text-accent-blue border-accent-blue/30'
                            : 'bg-surface-100 text-ink-600 border-black/[0.04] hover:bg-surface-200'
                        )}
                      >
                        {MODEL_SHAPE_META[shape].label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

    </div>
  )
}