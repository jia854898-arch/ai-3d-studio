// 未来接入AI接口的类型定义
export interface ReferenceImage {
  id: string
  file: File
  preview: string
  type: 'front' | 'angle' | 'side'
  name: string
  size: number
  /** 图片自然宽度（px），用于 AI 结构识别 */
  width?: number
  /** 图片自然高度（px），用于 AI 结构识别 */
  height?: number
}

export interface LabelTexture {
  id: string
  file: File
  preview: string
  name: string
  size: number
}

export type LightPreset = 'studio' | 'tech-blue' | 'luxury' | 'custom'

export interface LightingConfig {
  preset: LightPreset
  intensity: number
  colorTemperature: number
  lightX: number
  lightY: number
  lightZ: number
  shadowIntensity: number
}

export type CameraView = 'front' | 'angle' | 'side' | 'top'

export type ModelShape = 'bottle' | 'box' | 'can' | 'jar'

/** 当前选中的产品模型 ID（来自 20 个产品模型库） */
export type ActiveModelId = string | null

/** 输出分辨率 */
export type ResolutionOption = '1080x1080' | '1600x1200' | '1920x1080' | '1080x1920' | '3840x2160' | '2160x3840'

/** 背景样式 */
export type BackgroundStyle = 'white' | 'light-gray' | 'dark' | 'transparent' | 'scene' | 'blue' | 'warm'

/** 模型展台类型 */
export type ModelStandType = 'white-cube' | 'marble-pedestal' | 'wooden-board' | 'white-cylinder'

export interface ModelStandOption {
  value: ModelStandType
  label: string
  description: string
  /** 3D 场景中的展台颜色 */
  color: string
  /** 展台材质 */
  material: 'matte' | 'glossy' | 'glass' | 'wood' | 'metal'
  /** 展台顶面高度（模型放置位置） */
  topHeight: number
}

export interface RenderConfig {
  resolution: ResolutionOption
  format: 'png' | 'jpg'
  background: BackgroundStyle
}

/** AI 生成流水线步骤 */
export type PipelineStep = 'idle' | 'uploading' | 'analyzing' | 'generating' | 'loading' | 'success' | 'error'

export interface AIGenerateState {
  isGenerating: boolean
  progress: number
  step: PipelineStep
  error?: string
}

/**
 * AI 生成的 3D 模型元数据
 * - Phase 2: modelUrl 直接来自 Tripo / Meshy 返回的临时下载链接
 */
export interface GeneratedModel {
  /** GLB / GLTF / OBJ 资源地址 */
  modelUrl: string
  /** 文件格式：Phase 2 默认都是 GLB */
  format: 'glb' | 'gltf' | 'obj'
  /** 任务ID（方便轮询和日志排查） */
  taskId?: string
  /** 使用的 Provider 名称 */
  provider: 'tripo' | 'meshy' | 'stable3d' | 'openai' | 'demo' | 'ark'
  /** 创建时间 */
  createdAt: number
  /** 标签贴图 URL（可选，Phase 4 做 UV 贴合时再用） */
  labelTexturePreview?: string
}

export interface AppState {
  referenceImages: ReferenceImage[]
  labelTexture: LabelTexture | null
  lighting: LightingConfig
  cameraView: CameraView
  modelShape: ModelShape
  autoRotate: boolean
  renderConfig: RenderConfig
  aiState: AIGenerateState
  generatedModel: GeneratedModel | null
}

// ==================== Tripo 生成模式（仅 Geometry 白模） ====================

export type TripoGenerateMode = 'hd-geometry' | 'fast-geometry'

export interface TripoModelConfig {
  /** Tripo API 模型版本标识 */
  model: string
  /** UI 显示名称 */
  label: string
  /** 适用场景说明 */
  description: string
  /** 该模式默认 API 参数 — 白模只关注 geometry 质量 */
  params: {
    /** 是否生成纹理 — 白模工作流固定 false */
    texture: false
    /** 是否生成 PBR 贴图 — 白模工作流固定 false */
    pbr: false
    /** 几何质量：H3.1 用 detailed，P1 用 standard */
    geometry_quality: 'standard' | 'detailed'
  }
}

/** Tripo 图片转 3D 双模式配置 — 仅输出 Geometry 白模
 *  - hd-geometry:   v3.1 系列，高质量商品白模
 *  - fast-geometry: P1 系列，快速预览白模
 */
export const TRIPO_GENERATE_MODES: Record<TripoGenerateMode, TripoModelConfig> = {
  'hd-geometry': {
    model: 'v3.1-20260211',
    label: '高清白模',
    description: '高质量商品白模，用于最终贴图与渲染',
    params: {
      texture: false,
      pbr: false,
      geometry_quality: 'detailed',
    },
  },
  'fast-geometry': {
    model: 'P1-20260311',
    label: '快速白模',
    description: '快速预览白模，用于构图与位置确认',
    params: {
      texture: false,
      pbr: false,
      geometry_quality: 'standard',
    },
  },
}

/** 默认使用高清白模模式 */
export const DEFAULT_TRIPO_GENERATE_MODE: TripoGenerateMode = 'hd-geometry'

// ==================== AI 服务接口 ====================

export interface AIServiceProvider {
  name: 'tripo' | 'meshy' | 'stable3d' | 'openai' | 'ark'

  /**
   * 根据参考图片生成 3D 模型
   * Tripo / Meshy 都是「创建任务 → 轮询 → 拿到 model_url」的异步模式
   *
   * @param options.mode - Tripo 专用：'hd' 高清商品模式 或 'fast' 快速预览模式
   */
  generateModelFromImages(
    images: ReferenceImage[],
    onProgress?: (progress: number, step: PipelineStep) => void,
    options?: { mode?: TripoGenerateMode }
  ): Promise<{
    modelUrl: string
    format: 'glb' | 'gltf' | 'obj'
    taskId?: string
  }>

  /** 生成模型缩略图预览（Phase 3 再接入） */
  generatePreviewThumbnail?(modelUrl: string): Promise<string>
}

// ==================== 产品渲染状态（白模 + 标签 + 材质） ====================

/** 白模材质预设 */
export type BaseMaterialPreset =
  | 'matte-white'
  | 'glossy-white'
  | 'plastic-white'
  | 'ceramic-white'
  | 'glass-white'

/** 标签材质预设 */
export type LabelMaterialPreset =
  | 'paper'
  | 'laminated'
  | 'matte-film'
  | 'glossy-film'
  | 'metal-film'
  | 'transparent'

/** 白模材质参数 — 通过 MeshPhysicalMaterial 模拟 */
export interface BaseMaterialParams {
  /** 粗糙度 0~1 */
  roughness: number
  /** 金属度 0~1 */
  metalness: number
  /** 透明度 0~1 */
  opacity: number
  /** 法线强度 0~2 */
  normalScale: number
  /** 基础颜色 */
  color: string
  /** 清漆层强度 0~1（用于覆膜/陶瓷感） */
  clearcoat: number
  /** 清漆层粗糙度 0~1 */
  clearcoatRoughness: number
  /** 透光率 0~1（用于玻璃/塑料） */
  transmission: number
}

/** 标签材质参数 */
export interface LabelMaterialParams {
  /** 光泽度 0~1 */
  glossiness: number
  /** 粗糙度 0~1 */
  roughness: number
  /** 反射强度 0~1 */
  reflectivity: number
  /** 透明度 0~1 */
  opacity: number
  /** 印刷效果/凹陷感 0~1 */
  printEffect: number
  /** 是否双面渲染 */
  side: 'front' | 'double'
}

/** 标签在模型表面的变换 — 通过 Decal 实现 */
export interface LabelTransform {
  /** 世界空间位置（贴花中心点） */
  position: { x: number; y: number; z: number }
  /** 欧拉角旋转（度） */
  rotation: { x: number; y: number; z: number }
  /** 缩放 */
  scale: { x: number; y: number; z: number }
  /** 是否自动贴合模型表面法线 */
  autoFit: boolean
}

/** 产品标签 */
export interface ProductLabel {
  id: string
  name: string
  texture: LabelTexture
  transform: LabelTransform
  visible: boolean
}

/** 产品渲染状态 — 白模材质 + 标签 + 标签材质 */
export interface ProductRenderState {
  baseMaterial: {
    preset: BaseMaterialPreset
    params: BaseMaterialParams
  }
  labels: ProductLabel[]
  labelMaterial: {
    preset: LabelMaterialPreset
    params: LabelMaterialParams
  }
  /** 当前选中编辑的标签 ID */
  selectedLabelId: string | null
}

// ---------- 材质预设默认参数 ----------

export const BASE_MATERIAL_PRESETS: Record<
  BaseMaterialPreset,
  { label: string; description: string; params: BaseMaterialParams }
> = {
  'matte-white': {
    label: '哑光白',
    description: '柔和无反光的纸质/哑光塑料质感',
    params: {
      roughness: 0.9,
      metalness: 0,
      opacity: 1,
      normalScale: 0,
      color: '#f5f5f5',
      clearcoat: 0,
      clearcoatRoughness: 0.5,
      transmission: 0,
    },
  },
  'glossy-white': {
    label: '高光白',
    description: '光滑亮面，类似亮漆/光面塑料',
    params: {
      roughness: 0.15,
      metalness: 0,
      opacity: 1,
      normalScale: 0,
      color: '#ffffff',
      clearcoat: 0.6,
      clearcoatRoughness: 0.1,
      transmission: 0,
    },
  },
  'plastic-white': {
    label: '塑料白',
    description: '标准塑料质感，轻微反光',
    params: {
      roughness: 0.35,
      metalness: 0,
      opacity: 1,
      normalScale: 0.1,
      color: '#f8f8f8',
      clearcoat: 0.2,
      clearcoatRoughness: 0.2,
      transmission: 0,
    },
  },
  'ceramic-white': {
    label: '陶瓷白',
    description: '釉面陶瓷，光滑带细微高光',
    params: {
      roughness: 0.2,
      metalness: 0,
      opacity: 1,
      normalScale: 0.05,
      color: '#fefefe',
      clearcoat: 0.8,
      clearcoatRoughness: 0.05,
      transmission: 0,
    },
  },
  'glass-white': {
    label: '玻璃白',
    description: '半透明磨砂玻璃质感',
    params: {
      roughness: 0.15,
      metalness: 0,
      opacity: 0.4,
      normalScale: 0,
      color: '#ffffff',
      clearcoat: 1,
      clearcoatRoughness: 0,
      transmission: 0.7,
    },
  },
}

export const LABEL_MATERIAL_PRESETS: Record<
  LabelMaterialPreset,
  { label: string; description: string; params: LabelMaterialParams }
> = {
  paper: {
    label: '普通纸',
    description: '无覆膜纸标签，哑光吸光',
    params: {
      glossiness: 0.1,
      roughness: 0.9,
      reflectivity: 0,
      opacity: 1,
      printEffect: 0.2,
      side: 'front',
    },
  },
  laminated: {
    label: '覆膜',
    description: '亮膜覆膜标签，光滑反光',
    params: {
      glossiness: 0.85,
      roughness: 0.15,
      reflectivity: 0.3,
      opacity: 1,
      printEffect: 0.1,
      side: 'front',
    },
  },
  'matte-film': {
    label: '磨砂',
    description: '磨砂膜标签，柔光无强烈反光',
    params: {
      glossiness: 0.3,
      roughness: 0.6,
      reflectivity: 0.1,
      opacity: 1,
      printEffect: 0.15,
      side: 'front',
    },
  },
  'glossy-film': {
    label: '亮膜',
    description: '高光亮膜标签，强反光',
    params: {
      glossiness: 0.95,
      roughness: 0.08,
      reflectivity: 0.5,
      opacity: 1,
      printEffect: 0.05,
      side: 'front',
    },
  },
  'metal-film': {
    label: '金属膜',
    description: '金属质感标签，高反射',
    params: {
      glossiness: 0.8,
      roughness: 0.2,
      reflectivity: 0.8,
      opacity: 1,
      printEffect: 0.1,
      side: 'front',
    },
  },
  transparent: {
    label: '透明标签',
    description: '透明底材，可看到瓶身',
    params: {
      glossiness: 0.6,
      roughness: 0.2,
      reflectivity: 0.2,
      opacity: 0.5,
      printEffect: 0.1,
      side: 'double',
    },
  },
}

export function getDefaultBaseMaterialParams(): BaseMaterialParams {
  return { ...BASE_MATERIAL_PRESETS['matte-white'].params }
}

export function getDefaultLabelMaterialParams(): LabelMaterialParams {
  return { ...LABEL_MATERIAL_PRESETS.paper.params }
}

export function createProductLabelId(): string {
  return `label-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export function createProductLabel(texture: LabelTexture, overrides: Partial<ProductLabel> = {}): ProductLabel {
  return {
    id: createProductLabelId(),
    name: overrides.name ?? texture.name ?? '标签',
    texture,
    transform: overrides.transform ?? {
      position: { x: 0, y: 0, z: 0.05 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 0.1 },
      autoFit: true,
    },
    visible: overrides.visible ?? true,
  }
}

export function getDefaultProductRenderState(): ProductRenderState {
  return {
    baseMaterial: {
      preset: 'matte-white',
      params: getDefaultBaseMaterialParams(),
    },
    labels: [],
    labelMaterial: {
      preset: 'paper',
      params: getDefaultLabelMaterialParams(),
    },
    selectedLabelId: null,
  }
}

// ==================== POST /api/generate-3d 接口类型 ====================

export interface Generate3DRequest {
  imageUrl: string
  prompt: string
  productType: string
}

export interface Generate3DResponse {
  modelUrl: string
  textureUrl: string
  metadata: {
    productType: string
    format: string
    provider: string
    taskId: string
    generatedAt: number
  }
}

// ---------- 进度步长映射（给 Provider 内部使用） ----------
//
// 5 阶段流水线：
//   0% ~ 5%   : uploading   → 上传图片
//   5% ~ 25%  : analyzing   → AI 视觉分析图片
//  25% ~ 85% : generating  → 调用 AI 3D 生成接口
//  85% ~ 95% : loading     → 下载 GLB 模型
//  95% ~ 100%: success     → 完成
//
export function progressToStep(progress: number): PipelineStep {
  if (progress >= 0.95) return 'success'
  if (progress >= 0.85) return 'loading'
  if (progress >= 0.25) return 'generating'
  if (progress >= 0.05) return 'analyzing'
  return 'uploading'
}



// 灯光预设配置
export const LIGHT_PRESETS: Record<LightPreset, LightingConfig> = {
  studio: {
    preset: 'studio',
    intensity: 1.2,
    colorTemperature: 5500,
    lightX: 2,
    lightY: 4,
    lightZ: 3,
    shadowIntensity: 0.3
  },
  'tech-blue': {
    preset: 'tech-blue',
    intensity: 1.0,
    colorTemperature: 8000,
    lightX: -3,
    lightY: 3,
    lightZ: 4,
    shadowIntensity: 0.5
  },
  luxury: {
    preset: 'luxury',
    intensity: 0.8,
    colorTemperature: 3200,
    lightX: 1,
    lightY: 5,
    lightZ: 2,
    shadowIntensity: 0.7
  },
  custom: {
    preset: 'custom',
    intensity: 1.0,
    colorTemperature: 5500,
    lightX: 2,
    lightY: 4,
    lightZ: 3,
    shadowIntensity: 0.4
  }
}

export const CAMERA_VIEW_ANGLES: Record<CameraView, [number, number, number]> = {
  front: [0, 0, 5],
  angle: [3.5, 2.5, 4.5],
  side: [5, 0, 0],
  top: [0, 6, 0.1]
}

// ============================
// 专业 3D 灯光编辑系统
// ============================

export type StudioLightType = 'directional' | 'point' | 'spot' | 'rectArea'
export type ShadowQuality = 'low' | 'medium' | 'high'
export type StudioLightPresetName = 'studio' | 'white-background' | 'commercial' | 'tech-blue' | 'warm'
export type LightTransformMode = 'translate' | 'rotate' | 'scale'

export interface StudioLight {
  id: string
  name: string
  type: StudioLightType
  color: string
  intensity: number
  position: { x: number; y: number; z: number }
  rotation?: { x: number; y: number; z: number }
  target?: { x: number; y: number; z: number }
  castShadow: boolean
  shadowQuality: ShadowQuality
  width?: number
  height?: number
  shadowLightId?: string
}

export interface StudioLightSystem {
  enabled: boolean
  lights: StudioLight[]
  ambientIntensity: number
  /** 当前在 3D 视图中选中的灯光 ID */
  selectedLightId: string | null
  /** 当前 TransformControls 变换模式 */
  transformMode: LightTransformMode
}

export const SHADOW_QUALITY_MAP_SIZE: Record<ShadowQuality, number> = {
  low: 512,
  medium: 1024,
  high: 2048,
}

export function createStudioLightId(): string {
  return `light-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export function duplicateStudioLight(light: StudioLight): StudioLight {
  return {
    ...light,
    id: createStudioLightId(),
    name: `${light.name} 副本`,
  }
}

export function createStudioLight(
  type: StudioLightType,
  overrides: Partial<StudioLight> = {}
): StudioLight {
  const base: StudioLight = {
    id: createStudioLightId(),
    name: overrides.name ?? 'New Light',
    type,
    color: overrides.color ?? '#ffffff',
    intensity: overrides.intensity ?? 1.0,
    position: overrides.position ?? { x: 2, y: 4, z: 3 },
    castShadow: overrides.castShadow ?? true,
    shadowQuality: overrides.shadowQuality ?? 'medium',
  }

  if (type === 'rectArea') {
    base.width = overrides.width ?? 2
    base.height = overrides.height ?? 1
    base.rotation = overrides.rotation ?? { x: 0, y: 0, z: 0 }
  }

  if (type === 'directional' || type === 'spot') {
    base.target = overrides.target ?? { x: 0, y: 0, z: 0 }
  }

  return base
}

export function createThreePointLighting(): StudioLight[] {
  return [
    createStudioLight('directional', {
      name: 'Key Light',
      position: { x: 5, y: 8, z: 5 },
      intensity: 1.5,
      color: '#ffffff',
      target: { x: 0, y: 0, z: 0 },
      shadowQuality: 'high',
    }),
    createStudioLight('directional', {
      name: 'Fill Light',
      position: { x: -5, y: 4, z: 3 },
      intensity: 0.8,
      color: '#e8f0ff',
      target: { x: 0, y: 0, z: 0 },
      castShadow: false,
    }),
    createStudioLight('directional', {
      name: 'Rim Light',
      position: { x: 0, y: 5, z: -5 },
      intensity: 1.2,
      color: '#fff4e0',
      target: { x: 0, y: 0, z: 0 },
      castShadow: false,
    }),
  ]
}

export const STUDIO_LIGHT_PRESETS: Record<StudioLightPresetName, StudioLightSystem> = {
  studio: {
    enabled: true,
    ambientIntensity: 0.3,
    selectedLightId: null,
    transformMode: 'translate',
    lights: [
      createStudioLight('directional', {
        name: 'Key Light',
        position: { x: 2, y: 4, z: 3 },
        intensity: 1.2,
        color: '#ffffff',
        target: { x: 0, y: 0, z: 0 },
        shadowQuality: 'medium',
      }),
      createStudioLight('directional', {
        name: 'Fill Light',
        position: { x: -2, y: 3, z: 2 },
        intensity: 0.5,
        color: '#f0f4ff',
        target: { x: 0, y: 0, z: 0 },
        castShadow: false,
      }),
    ],
  },
  'white-background': {
    enabled: true,
    ambientIntensity: 0.5,
    selectedLightId: null,
    transformMode: 'translate',
    lights: [
      createStudioLight('directional', {
        name: 'Top Light',
        position: { x: 0, y: 6, z: 2 },
        intensity: 1.5,
        color: '#ffffff',
        target: { x: 0, y: 0, z: 0 },
        shadowQuality: 'medium',
      }),
      createStudioLight('directional', {
        name: 'Front Fill',
        position: { x: 0, y: 2, z: 5 },
        intensity: 0.9,
        color: '#ffffff',
        target: { x: 0, y: 0, z: 0 },
        castShadow: false,
      }),
      createStudioLight('point', {
        name: 'Background Light',
        position: { x: 0, y: 3, z: -4 },
        intensity: 0.6,
        color: '#ffffff',
        castShadow: false,
      }),
    ],
  },
  commercial: {
    enabled: true,
    ambientIntensity: 0.15,
    selectedLightId: null,
    transformMode: 'translate',
    lights: [
      createStudioLight('directional', {
        name: 'Key Light',
        position: { x: 4, y: 7, z: 4 },
        intensity: 1.6,
        color: '#fff8f0',
        target: { x: 0, y: 0, z: 0 },
        shadowQuality: 'high',
      }),
      createStudioLight('directional', {
        name: 'Fill Light',
        position: { x: -4, y: 3, z: 2 },
        intensity: 0.4,
        color: '#e0e8ff',
        target: { x: 0, y: 0, z: 0 },
        castShadow: false,
      }),
      createStudioLight('spot', {
        name: 'Rim Light',
        position: { x: 0, y: 6, z: -5 },
        intensity: 1.4,
        color: '#fff0d0',
        target: { x: 0, y: 0, z: 0 },
        castShadow: false,
      }),
    ],
  },
  'tech-blue': {
    enabled: true,
    ambientIntensity: 0.2,
    selectedLightId: null,
    transformMode: 'translate',
    lights: [
      createStudioLight('directional', {
        name: 'Key Light',
        position: { x: 3, y: 5, z: 4 },
        intensity: 1.3,
        color: '#d6eaff',
        target: { x: 0, y: 0, z: 0 },
        shadowQuality: 'high',
      }),
      createStudioLight('directional', {
        name: 'Blue Rim',
        position: { x: -3, y: 4, z: -4 },
        intensity: 1.0,
        color: '#60a5fa',
        target: { x: 0, y: 0, z: 0 },
        castShadow: false,
      }),
      createStudioLight('point', {
        name: 'Cool Fill',
        position: { x: 2, y: 2, z: -2 },
        intensity: 0.5,
        color: '#93c5fd',
        castShadow: false,
      }),
    ],
  },
  warm: {
    enabled: true,
    ambientIntensity: 0.25,
    selectedLightId: null,
    transformMode: 'translate',
    lights: [
      createStudioLight('directional', {
        name: 'Warm Key',
        position: { x: 3, y: 5, z: 3 },
        intensity: 1.4,
        color: '#ffe4c4',
        target: { x: 0, y: 0, z: 0 },
        shadowQuality: 'medium',
      }),
      createStudioLight('directional', {
        name: 'Soft Fill',
        position: { x: -3, y: 3, z: 2 },
        intensity: 0.6,
        color: '#fff5e6',
        target: { x: 0, y: 0, z: 0 },
        castShadow: false,
      }),
      createStudioLight('rectArea', {
        name: 'Warm Window',
        position: { x: 0, y: 4, z: -4 },
        intensity: 2.0,
        color: '#ffedd5',
        width: 3,
        height: 2,
        rotation: { x: 0, y: 0, z: 0 },
        castShadow: true,
        shadowQuality: 'high',
      }),
    ],
  },
}

export function getDefaultStudioLightSystem(): StudioLightSystem {
  return {
    ...STUDIO_LIGHT_PRESETS.studio,
    lights: STUDIO_LIGHT_PRESETS.studio.lights.map(l => ({ ...l })),
  }
}

export const RESOLUTION_OPTIONS = [
  { value: '1080x1080', label: '1080 × 1080', ratio: '1:1 正方形' },
  { value: '1600x1200', label: '1600 × 1200', ratio: '4:3 标准比例' },
  { value: '1920x1080', label: '1920 × 1080', ratio: '16:9 宽屏' },
  { value: '1080x1920', label: '1080 × 1920', ratio: '9:16 竖屏' },
  { value: '3840x2160', label: '3840 × 2160', ratio: '4K 超高清' },
  { value: '2160x3840', label: '2160 × 3840', ratio: '4K 竖屏' },
] as const

export const BACKGROUND_STYLES: Array<{
  value: BackgroundStyle
  label: string
  description: string
  previewClass: string
  /** 传给 Viewer3D 的场景配置 */
  scene: { bgColor: string; fogColor: string; environment: 'city' | 'night' | 'studio' | 'sunset' | 'dawn' | 'apartment' }
}> = [
  { value: 'white', label: '纯白背景', description: '电商白底图', previewClass: 'bg-white',
    scene: { bgColor: '#ffffff', fogColor: '#ffffff', environment: 'studio' } },
  { value: 'light-gray', label: '浅灰渐变', description: '柔和专业感', previewClass: 'bg-gradient-to-br from-gray-100 to-gray-200',
    scene: { bgColor: '#f5f5f5', fogColor: '#f5f5f5', environment: 'apartment' } },
  { value: 'dark', label: '深色背景', description: '高端质感', previewClass: 'bg-gradient-to-br from-gray-800 to-gray-900',
    scene: { bgColor: '#1a1a2e', fogColor: '#1a1a2e', environment: 'night' } },
  { value: 'blue', label: '蓝色氛围', description: '科技感', previewClass: 'bg-gradient-to-br from-blue-500/20 to-indigo-600/20',
    scene: { bgColor: '#e8f0fe', fogColor: '#e8f0fe', environment: 'city' } },
  { value: 'warm', label: '暖色氛围', description: '奢华调性', previewClass: 'bg-gradient-to-br from-amber-100 to-orange-200',
    scene: { bgColor: '#fef7ed', fogColor: '#fef7ed', environment: 'sunset' } },
  { value: 'transparent', label: '透明背景', description: 'PNG 免抠素材', previewClass: 'bg-[conic-gradient(at_top_right,_#e5e5e5,_#f5f5f5,_#e5e5e5,_#f5f5f5)]',
    scene: { bgColor: '#ffffff', fogColor: '#ffffff', environment: 'studio' } },
  { value: 'scene', label: '场景保留', description: '保留当前环境', previewClass: 'bg-gradient-to-br from-surface-100 via-accent-blue/10 to-surface-100',
    scene: { bgColor: '#fafbfc', fogColor: '#fafbfc', environment: 'city' } },
]

/** 模型展台选项 */
export const MODEL_STAND_OPTIONS: ModelStandOption[] = [
  { value: 'white-cube', label: '白色正方体', description: '大型展示方块', color: '#f5f5f5', material: 'matte', topHeight: 0.8 },
  { value: 'marble-pedestal', label: '大理石底座', description: '圆形石纹展台', color: '#e8e4df', material: 'matte', topHeight: 0.65 },
  { value: 'wooden-board', label: '长方形木板', description: '橡木展示平台', color: '#c4a882', material: 'wood', topHeight: 0.6 },
  { value: 'white-cylinder', label: '圆柱体展台', description: '白色圆柱底座', color: '#f0f0f0', material: 'matte', topHeight: 0.75 },
]

/** Phase 2 支持的 AI Provider 列表 */
export const AI_PROVIDERS = [
  { name: 'tripo' as const, label: 'Tripo AI',    website: 'https://platform.tripo3d.com' },
  { name: 'meshy' as const, label: 'Meshy AI',  website: 'https://www.meshy.ai/dashboard/api-key-management' },
  { name: 'ark' as const, label: 'Hitem3D (火山方舟)', website: 'https://console.volcengine.com/ark/region:ark+cn-beijing/openManagement' }
]

export type AIProviderName = (typeof AI_PROVIDERS)[number]['name']

// ============================
// 形状自动识别（启发式，基于宽高比；可扩展填充率提升准确度）
// 放在 types 里导出，方便 UploadPanel 调 + tailtest 单测
// ============================
export interface ShapeDetectionOptions {
  /**
   * 0~1 的产品填充率（非透明像素占整图比例）。
   * 未提供时按「中等填充 0.6」默认处理。
   */
  fillRatio?: number
  /**
   * 用户输入的产品名称。当名称包含明确类型关键词（如“瓶”“盒”“罐”）时，
   * 优先按名称判断，而不是仅看图片宽高比。
   */
  productName?: string
}

const SHAPE_KEYWORDS: Record<ModelShape, string[]> = {
  bottle: ['瓶', 'bottle', 'vial', 'flask', '管', 'tube', '喷雾', 'spray', '泵头', 'pump', '精华', '精油', '洗发水', '沐浴露'],
  box: ['盒', 'box', '礼盒', '套装', 'pack', 'carton', 'package'],
  can: ['罐', 'can', '圆筒', 'cylinder', '气雾罐', '喷雾罐', '易拉罐', '饮料罐'],
  jar: ['罐', 'jar', '面霜', '膏', 'cream', '膏体', '面膜罐', '广口罐'],
}

function inferShapeFromProductName(productName: string): ModelShape | null {
  if (!productName) return null
  const lower = productName.toLowerCase()
  for (const [type, keywords] of Object.entries(SHAPE_KEYWORDS)) {
    if (keywords.some(k => lower.includes(k.toLowerCase()))) {
      return type as ModelShape
    }
  }
  return null
}

/**
 * 根据上传图片的自然宽高 + 产品名称关键词，启发式判断最贴近的示例模型形状。
 * 阈值基于常见电商主图比例：
 *   - jar:    高/宽 < 1.15 （矮胖，或宽度 ≥ 高度）
 *   - box:    1.15 ≤ 高/宽 < 1.45 （方正包装）
 *   - can:    1.45 ≤ 高/宽 < 2.0 （饮料罐 / 圆罐）
 *   - bottle: 高/宽 ≥ 2.0 （细长瓶子）
 *
 * 当 productName 包含明确类型词时优先按名称判断。
 * 返回值供 Viewer3D 切换 modelShape；用户也可以手动改。
 */
export function detectModelShapeFromImage(
  width: number,
  height: number,
  opts: ShapeDetectionOptions = {}
): ModelShape {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return 'bottle'
  }

  // 优先按产品名称关键词判断
  const nameBased = inferShapeFromProductName(opts.productName || '')
  if (nameBased) return nameBased

  const aspectH = height / width // 高/宽比
  const fillRatio = typeof opts.fillRatio === 'number'
    ? Math.max(0, Math.min(1, opts.fillRatio))
    : 0.6

  // 低填充率说明产品在画面里占比小，通常产品并没有那么「细长」，稍微向下偏保守判断
  const lowFill = fillRatio < 0.35

  if (aspectH >= 2.0) {
    // 高瘦 -> bottle；边界值附近且填充率低时 -> can
    return lowFill && aspectH < 2.3 ? 'can' : 'bottle'
  }
  if (aspectH >= 1.45) {
    return 'can'
  }
  if (aspectH >= 1.15) {
    return 'box'
  }
  // aspectH < 1.15
  return aspectH >= 0.85 ? 'jar' : 'box'
}

export interface ModelShapeMeta {
  label: string
  hint: string
}
export const MODEL_SHAPE_META: Record<ModelShape, ModelShapeMeta> = {
  bottle: { label: '瓶子',   hint: '细长主图 · 高宽比 ≥ 2'   },
  box:    { label: '盒子',   hint: '方正包装 · 高宽比 1.15~1.45' },
  can:    { label: '饮料罐', hint: '中高圆筒 · 高宽比 1.45~2.0' },
  jar:    { label: '广口罐', hint: '矮胖容器 · 高宽比 < 1.15'  }
}

// ============================
// 商品摄影模式（Product Photography Mode）
// ============================

export type PhotographyCameraPreset = 'front' | 'angle' | 'top' | 'low'
export type PhotographyFocalLength = 24 | 35 | 50 | 85
export type PhotographyBackgroundPreset = 'white' | 'gray' | 'black' | 'gradient' | 'brand'
export type PhotographySchemePreset = 'ecommerce-white' | 'premium' | 'tech' | 'luxury' | 'food'

export interface PhotographyModeState {
  /** 是否启用商品摄影模式 */
  enabled: boolean
  /** 当前相机机位预设 */
  cameraPreset: PhotographyCameraPreset
  /** 当前镜头焦距（mm） */
  focalLength: PhotographyFocalLength
  /** 当前背景预设 */
  backgroundPreset: PhotographyBackgroundPreset
  /** 自定义背景色（当 backgroundPreset 为 brand 时使用） */
  backgroundColor: string
  /** 是否显示地面 */
  floorEnabled: boolean
  /** 地面颜色 */
  floorColor: string
  /** 地面反射强度 0~1 */
  floorReflection: number
  /** 地面阴影强度 0~1 */
  floorShadowIntensity: number
  /** 当前摄影方案预设 */
  schemePreset: PhotographySchemePreset
}

export interface PhotographyModelSize {
  width: number
  height: number
  depth: number
}

export const PHOTOGRAPHY_CAMERA_PRESETS: Record<
  PhotographyCameraPreset,
  { label: string; description: string }
> = {
  front: { label: '正面商品图', description: '标准电商正面展示' },
  angle: { label: '45°商业展示', description: '经典斜侧立体感' },
  top:   { label: '顶部俯拍',   description: '俯视产品细节' },
  low:   { label: '低角度高级感', description: '仰拍强调气势' },
}

export const PHOTOGRAPHY_FOCAL_LENGTHS: PhotographyFocalLength[] = [24, 35, 50, 85]

export const PHOTOGRAPHY_BACKGROUND_PRESETS: Record<
  PhotographyBackgroundPreset,
  { label: string; color: string }
> = {
  white:    { label: '纯白电商背景', color: '#ffffff' },
  gray:     { label: '浅灰高级背景', color: '#e8e8e8' },
  black:    { label: '黑色奢侈背景', color: '#111111' },
  gradient: { label: '渐变背景',     color: '#f0f4ff' },
  brand:    { label: '品牌色背景',   color: '#6366f1' },
}

export interface PhotographySchemeConfig {
  label: string
  description: string
  backgroundPreset: PhotographyBackgroundPreset
  backgroundColor?: string
  cameraPreset: PhotographyCameraPreset
  focalLength: PhotographyFocalLength
  floorEnabled: boolean
  floorColor: string
  floorReflection: number
  floorShadowIntensity: number
  /** 摄影模式专用灯光参数（与 StudioLightSystem 解耦） */
  lights: Array<{
    name: string
    type: 'rectArea' | 'directional' | 'spot' | 'point'
    position: [number, number, number]
    target?: [number, number, number]
    intensity: number
    color: string
    width?: number
    height?: number
  }>
}

export const PHOTOGRAPHY_SCHEME_PRESETS: Record<PhotographySchemePreset, PhotographySchemeConfig> = {
  'ecommerce-white': {
    label: '电商白底',
    description: '白背景 + 柔光 + 正面摄影',
    backgroundPreset: 'white',
    cameraPreset: 'front',
    focalLength: 50,
    floorEnabled: true,
    floorColor: '#ffffff',
    floorReflection: 0.1,
    floorShadowIntensity: 0.4,
    lights: [
      { name: 'Key Light',  type: 'rectArea', position: [-2, 3, 4], target: [0, 0, 0], intensity: 3, color: '#ffffff', width: 2, height: 1.5 },
      { name: 'Fill Light', type: 'rectArea', position: [2, 2.5, 3], target: [0, 0, 0], intensity: 1, color: '#ffffff', width: 1.5, height: 1 },
      { name: 'Rim Light',  type: 'rectArea', position: [0, 3, -3], target: [0, 0, 0], intensity: 1.5, color: '#ffffff', width: 1.5, height: 1 },
    ],
  },
  premium: {
    label: '高级产品',
    description: '45度镜头 + 三点布光 + 高反差',
    backgroundPreset: 'gray',
    cameraPreset: 'angle',
    focalLength: 50,
    floorEnabled: true,
    floorColor: '#e8e8e8',
    floorReflection: 0.2,
    floorShadowIntensity: 0.6,
    lights: [
      { name: 'Key Light',  type: 'rectArea', position: [-3, 4, 4], target: [0, 0.5, 0], intensity: 4, color: '#fff8f0', width: 2, height: 1.5 },
      { name: 'Fill Light', type: 'rectArea', position: [2.5, 2.5, 2], target: [0, 0, 0], intensity: 0.8, color: '#e8f0ff', width: 1.5, height: 1 },
      { name: 'Rim Light',  type: 'spot',     position: [0, 4, -4], target: [0, 0.5, 0], intensity: 2.5, color: '#fff0d0' },
    ],
  },
  tech: {
    label: '科技产品',
    description: '蓝色环境光 + 强轮廓',
    backgroundPreset: 'gradient',
    backgroundColor: '#0f172a',
    cameraPreset: 'angle',
    focalLength: 35,
    floorEnabled: true,
    floorColor: '#0f172a',
    floorReflection: 0.3,
    floorShadowIntensity: 0.5,
    lights: [
      { name: 'Key Light',  type: 'rectArea', position: [-2.5, 3, 4], target: [0, 0, 0], intensity: 3, color: '#dbeafe', width: 2, height: 1.5 },
      { name: 'Blue Rim',   type: 'rectArea', position: [2.5, 3, -3], target: [0, 0, 0], intensity: 3, color: '#60a5fa', width: 1.5, height: 1 },
      { name: 'Cool Fill',  type: 'point',    position: [0, 2, 2], intensity: 0.6, color: '#93c5fd' },
    ],
  },
  luxury: {
    label: '奢侈品',
    description: '黑背景 + 强轮廓',
    backgroundPreset: 'black',
    cameraPreset: 'low',
    focalLength: 85,
    floorEnabled: true,
    floorColor: '#111111',
    floorReflection: 0.4,
    floorShadowIntensity: 0.7,
    lights: [
      { name: 'Key Light',  type: 'rectArea', position: [-2, 4, 4], target: [0, 0.5, 0], intensity: 4, color: '#fff4e6', width: 1.5, height: 1 },
      { name: 'Fill Light', type: 'rectArea', position: [2, 2, 2.5], target: [0, 0, 0], intensity: 0.5, color: '#e8e8e8', width: 1.5, height: 1 },
      { name: 'Rim Light',  type: 'spot',     position: [0, 3.5, -4], target: [0, 0.8, 0], intensity: 3.5, color: '#ffffff' },
    ],
  },
  food: {
    label: '食品包装',
    description: '暖色灯光 + 柔和阴影',
    backgroundPreset: 'brand',
    backgroundColor: '#fff7ed',
    cameraPreset: 'angle',
    focalLength: 50,
    floorEnabled: true,
    floorColor: '#fff7ed',
    floorReflection: 0.1,
    floorShadowIntensity: 0.35,
    lights: [
      { name: 'Warm Key',  type: 'rectArea', position: [-2.5, 3.5, 4], target: [0, 0, 0], intensity: 3.5, color: '#ffedd5', width: 2, height: 1.5 },
      { name: 'Soft Fill', type: 'rectArea', position: [2, 2.5, 2.5], target: [0, 0, 0], intensity: 1, color: '#fff7ed', width: 1.5, height: 1 },
      { name: 'Warm Rim',  type: 'rectArea', position: [0, 3, -3], target: [0, 0, 0], intensity: 1.5, color: '#fed7aa', width: 1.5, height: 1 },
    ],
  },
}

export function getDefaultPhotographyModeState(): PhotographyModeState {
  const scheme = PHOTOGRAPHY_SCHEME_PRESETS['ecommerce-white']
  return {
    enabled: false,
    cameraPreset: scheme.cameraPreset,
    focalLength: scheme.focalLength,
    backgroundPreset: scheme.backgroundPreset,
    backgroundColor: PHOTOGRAPHY_BACKGROUND_PRESETS[scheme.backgroundPreset].color,
    floorEnabled: scheme.floorEnabled,
    floorColor: scheme.floorColor,
    floorReflection: scheme.floorReflection,
    floorShadowIntensity: scheme.floorShadowIntensity,
    schemePreset: 'ecommerce-white',
  }
}

export function applyPhotographyScheme(
  state: PhotographyModeState,
  scheme: PhotographySchemePreset
): PhotographyModeState {
  const config = PHOTOGRAPHY_SCHEME_PRESETS[scheme]
  return {
    ...state,
    schemePreset: scheme,
    cameraPreset: config.cameraPreset,
    focalLength: config.focalLength,
    backgroundPreset: config.backgroundPreset,
    backgroundColor: config.backgroundColor ?? PHOTOGRAPHY_BACKGROUND_PRESETS[config.backgroundPreset].color,
    floorEnabled: config.floorEnabled,
    floorColor: config.floorColor,
    floorReflection: config.floorReflection,
    floorShadowIntensity: config.floorShadowIntensity,
  }
}
