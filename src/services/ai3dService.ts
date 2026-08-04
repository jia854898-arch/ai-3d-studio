/**
 * AI 3D 模型生成服务
 *
 * 流水线：图片上传 → 结构分析 → 调用AI 3D生成接口 → 返回GLB模型 → Viewer动态加载
 *
 * 当前阶段：
 *   - analyzeProductImage: 仅根据图片宽高比推断产品结构，不猜产品名称
 *   - 真实 3D 生成由 aiService.ts 中的 TripoAIProvider 调用后端代理完成
 *   - 产品名称由用户在 UI 中手动输入，确保准确
 */
import type { ReferenceImage } from '../types/app'

// ==================== 图片结构分析结果 ====================

export interface ImageAnalysisResult {
  /** 产品名称（来自用户输入，非 AI 猜测） */
  productName: string
  /** 产品类型 */
  productType: string
  /** 置信度 0-1 */
  confidence: number
  /** 产品结构分析 */
  structure: {
    type: 'cylinder' | 'box' | 'bottle' | 'jar' | 'bag'
    height: 'tall' | 'medium' | 'short'
    width: 'wide' | 'medium' | 'narrow'
    hasCap: boolean
    capType?: 'screw' | 'flip' | 'pump' | 'spray' | 'cork' | 'ring-pull' | 'none'
    packagingRatio: string
  }
  /** 详细分析描述 */
  analysis: string
}

// ==================== 宽高比 → 结构推断 ====================

function inferStructureFromAspectRatio(width: number, height: number): ImageAnalysisResult['structure']['type'] {
  const ratio = height / width
  if (ratio >= 2.0) return 'bottle'
  if (ratio >= 1.4) return 'bottle'
  if (ratio >= 1.1) return 'box'
  if (ratio >= 0.8) return 'jar'
  return 'box'
}

// ==================== 图片结构分析 ====================

const STRUCT_LABELS: Record<string, string> = {
  bottle: '瓶型',
  box: '方盒型',
  jar: '罐型',
  cylinder: '圆柱型',
  bag: '袋型',
}

/**
 * 分析产品图片结构（仅基于宽高比，诚实标注为"自动推测"）
 *
 * @param image - 参考图片
 * @param productName - 用户输入的产品名称（必填，确保准确）
 */
export async function analyzeProductImage(
  image: ReferenceImage,
  productName?: string
): Promise<ImageAnalysisResult> {
  await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 400))

  const w = image.width || 800
  const h = image.height || 800
  const aspectRatio = h / w

  const inferredStructure = inferStructureFromAspectRatio(w, h)

  const structureAnalysis = {
    type: inferredStructure,
    height: (aspectRatio >= 2.0 ? 'tall' : aspectRatio >= 1.2 ? 'medium' : 'short') as ImageAnalysisResult['structure']['height'],
    width: (aspectRatio <= 0.8 ? 'wide' : aspectRatio >= 1.5 ? 'narrow' : 'medium') as ImageAnalysisResult['structure']['width'],
    hasCap: ['bottle', 'jar'].includes(inferredStructure),
    capType: (inferredStructure === 'bottle' ? 'screw' : inferredStructure === 'jar' ? 'screw' : 'none') as ImageAnalysisResult['structure']['capType'],
    packagingRatio: aspectRatio >= 2.0 ? '2:1 高宽比（细长瓶型）' : aspectRatio >= 1.4 ? '1.4:1 瓶型比例' : aspectRatio >= 1.1 ? '1.1:1 方盒比例' : '1:1~0.8:1 罐型/扁平比例',
  }

  const structLabel = STRUCT_LABELS[inferredStructure] || inferredStructure
  const name = productName || '产品'

  return {
    productName: name,
    productType: inferredStructure,
    confidence: 0.35, // 诚实标注低置信度 — 仅基于宽高比推测
    structure: structureAnalysis,
    analysis: `自动推测：${structLabel}结构。图片宽高比 ${aspectRatio.toFixed(2)}:1，推断为${structureAnalysis.height === 'tall' ? '高' : structureAnalysis.height === 'short' ? '矮' : '中等'}${structureAnalysis.width === 'narrow' ? '窄' : structureAnalysis.width === 'wide' ? '宽' : '标准'}产品。建议在下方输入框中填写准确的产品名称。`,
  }
}

