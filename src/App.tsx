import { useState, useCallback, useEffect, useMemo, useRef, Component, type ErrorInfo, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Header from './components/Header'
import type { NavItem } from './components/Header'
import UploadPanel from './components/UploadPanel'
import Viewer3D from './components/Viewer3D'
import type { Viewer3DHandle } from './components/Viewer3D'
import LightingPanel from './components/LightingPanel'
import RenderExportPanel from './components/RenderExportPanel'
import ProgressOverlay from './components/ProgressOverlay'
import NavPanel from './components/NavPanel'
import ModelStandPanel from './components/ModelStandPanel'
import AIGenerationPanel from './components/AIGenerationPanel'
import LabelEditorPanel from './components/LabelEditorPanel'
import MaterialEditorPanel from './components/MaterialEditorPanel'
import PhotographyPanel from './components/photography/PhotographyPanel'
import type {
  ReferenceImage,
  LightingConfig,
  CameraView,
  ModelShape,
  RenderConfig,
  AIGenerateState,
  GeneratedModel,
  AIServiceProvider,
  AIProviderName,
  PipelineStep,
  ModelStandType,
  StudioLightSystem,
  TripoGenerateMode,
  ProductRenderState,
  PhotographyModeState,
} from './types/app'
import { LIGHT_PRESETS, AI_PROVIDERS, getDefaultStudioLightSystem, TRIPO_GENERATE_MODES, DEFAULT_TRIPO_GENERATE_MODE, getDefaultProductRenderState, getDefaultPhotographyModeState } from './types/app'
import { detectAIService } from './services/aiService'
import { analyzeProductImage } from './services/ai3dService'
import type { ImageAnalysisResult } from './services/ai3dService'
import { cn } from './lib/utils'

// ==================== Viewer3D 崩溃保护边界 ====================

interface ViewerGuardState { hasError: boolean; errorMessage?: string }
class ViewerGuard extends Component<{ children: ReactNode }, ViewerGuardState> {
  state: ViewerGuardState = { hasError: false }
  static getDerivedStateFromError(error: Error): ViewerGuardState {
    console.error('[ViewerGuard] 3D 查看器崩溃:', error?.message || error)
    return { hasError: true, errorMessage: error?.message || '3D 渲染错误' }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ViewerGuard] 详细错误:', error, info)
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 p-4 flex flex-col min-w-0">
          <div className="flex-1 glass-panel border-gradient relative overflow-hidden min-h-0 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <p className="text-sm font-medium text-ink-900 mb-1">3D 渲染模块出错</p>
              <p className="text-xs text-ink-500 mb-4 max-w-xs">
                {this.state.errorMessage?.slice(0, 80) || '请刷新页面重试'}
              </p>
              <button
                onClick={() => this.setState({ hasError: false })}
                className="px-4 py-2 text-sm rounded-lg bg-accent-blue text-white hover:bg-accent-blue/90 transition-colors"
              >
                重试
              </button>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ==================== App 主组件 ====================

export default function App() {
  // 上传内容
  const [referenceImages, setReferenceImages] = useState<ReferenceImage[]>([])

  // 产品渲染状态：白模材质 + 标签 + 标签材质
  const [productRenderState, setProductRenderState] = useState<ProductRenderState>(getDefaultProductRenderState)

  // 灯光 / 视角 / 自动旋转
  const [lighting, setLighting] = useState<LightingConfig>(LIGHT_PRESETS.studio)
  const [studioLightSystem, setStudioLightSystem] = useState<StudioLightSystem>(getDefaultStudioLightSystem)
  const [cameraView, setCameraView] = useState<CameraView>('angle')
  const [modelShape, setModelShape] = useState<ModelShape>('bottle')
  const [autoRotate, setAutoRotate] = useState(false)

  // AI 图片分析结果（仅用于展示，不再匹配模型库）
  const [aiAnalysisResult, setAiAnalysisResult] = useState<ImageAnalysisResult | null>(null)

  // 用户输入的产品名称
  const [productName, setProductName] = useState('')

  // 自动识别形状证据
  const [autoShapeEvidence, setAutoShapeEvidence] = useState<{ width: number; height: number } | null>(null)

  // 渲染配置
  const [renderConfig, setRenderConfig] = useState<RenderConfig>({
    resolution: '1920x1080',
    format: 'png',
    background: 'white'
  })

  // 模型展台
  const [modelStand, setModelStand] = useState<ModelStandType>('white-cube')

  // 商品摄影模式状态
  const [photographyMode, setPhotographyMode] = useState<PhotographyModeState>(getDefaultPhotographyModeState)

  // Tripo 生成模式：高清商品模式 / 快速预览模式
  const [tripoGenerateMode, setTripoGenerateMode] = useState<TripoGenerateMode>(DEFAULT_TRIPO_GENERATE_MODE)

  // AI 生成流水线状态
  const [aiState, setAiState] = useState<AIGenerateState>({
    isGenerating: false,
    progress: 0,
    step: 'idle'
  })

  // AI 生成的真实模型
  const [generatedModel, setGeneratedModel] = useState<GeneratedModel | null>(null)

  // 顶部导航
  const [activeNav, setActiveNav] = useState<NavItem>('model-lib')
  const [panelOpen, setPanelOpen] = useState(false)

  const viewerRef = useRef<Viewer3DHandle>(null)

  // -------- AI Provider（Phase 2）--------
  // 启动时探测后端已配置的 provider（优先 Hitem3D/火山方舟，回退 Tripo）
  const [aiServiceInfo, setAiServiceInfo] = useState<{ provider: AIProviderName; service: AIServiceProvider } | null>(null)
  useEffect(() => {
    detectAIService().then(setAiServiceInfo)
  }, [])
  const activeProvider: AIProviderName | undefined = aiServiceInfo?.provider
  const aiService: AIServiceProvider | undefined = aiServiceInfo?.service

  const handleAddReferenceImage = useCallback((image: ReferenceImage) => {
    setReferenceImages(prev => [...prev, image])
  }, [])

  const handleRemoveReferenceImage = useCallback((id: string) => {
    setReferenceImages(prev => prev.filter(img => img.id !== id))
  }, [])

  /** 上传图片后自动识别形状 */
  const handleAutoDetectShape = useCallback((shape: ModelShape, evidence: { width: number; height: number }) => {
    setAutoShapeEvidence(evidence)
    setModelShape(prev => prev === shape ? prev : shape)
  }, [])

  /** 上传图片后 AI 分析结果（仅展示，不再自动匹配模型库） */
  const handleAIAnalysisResult = useCallback((result: ImageAnalysisResult) => {
    setAiAnalysisResult(result)
  }, [])

  /**
   * 生成 3D 模型 — 新流水线
   *
   * 流程：图片上传 → AI视觉分析 → 调用AI 3D生成接口 → 生成独立GLB模型 → 返回模型地址 → Viewer动态加载
   *
   * 流程：
   * 1) AI 视觉分析（基于图片宽高比的诚实推测）
   * 2) 调用真实 AI 3D 生成 API（Tripo/Meshy）
   * 3) 返回 GLB 模型地址给 Viewer 加载
   */
  const handleGenerate3D = useCallback(async () => {
    if (!aiService || referenceImages.length === 0 || aiState.isGenerating) return

    console.log('[App] ========== start generate ==========')
    console.log('[App] 参考图片:', referenceImages[0])

    setAiState({ isGenerating: true, progress: 0, step: 'uploading' })
    // 注意：不要在这里 setGeneratedModel(null)，否则会卸载正在加载的 GLB 导致 Canvas 崩溃
    // 旧模型会保留直到新模型生成完成

    const progressCb = (progress: number, step: PipelineStep) => {
      setAiState(prev => ({ ...prev, progress, step }))
    }

    try {
      // ═══ 阶段 1: AI 视觉分析 ═══
      progressCb(0.05, 'analyzing')
      const firstImage = referenceImages[0]
      const analysis = await analyzeProductImage(firstImage, productName)
      setAiAnalysisResult(analysis)
      progressCb(0.2, 'analyzing')

      // ═══ 阶段 2: 调用 AI 3D 生成接口 ═══
      let modelUrl: string
      let providerName: GeneratedModel['provider']
      let taskId: string | undefined

      // 真实 AI 生成（Tripo / Meshy）
      console.log(`[App] 使用 ${aiService.name.toUpperCase()} [${TRIPO_GENERATE_MODES[tripoGenerateMode].label}] 生成模型...`)
      progressCb(0.25, 'generating')
      const res = await aiService.generateModelFromImages(referenceImages, progressCb, { mode: tripoGenerateMode })
      modelUrl = res.modelUrl
      providerName = aiService.name as GeneratedModel['provider']
      taskId = res.taskId

      console.log('[App] 模型地址 modelUrl:', modelUrl)

      // ═══ 阶段 3: 设置生成结果，触发 Viewer 加载 ═══
      progressCb(0.95, 'loading')

      setGeneratedModel({
        modelUrl,
        format: 'glb',
        taskId,
        provider: providerName,
        createdAt: Date.now(),
      })

      progressCb(1, 'success')

      // 短暂显示完成状态后清空
      window.setTimeout(() => {
        setAiState(prev => ({ ...prev, isGenerating: false, step: 'idle' }))
      }, 1500)

    } catch (err: any) {
      console.error('[App] 生成失败：', err)
      setAiState({
        isGenerating: false,
        progress: 0,
        step: 'error',
        error: err?.message || '生成失败'
      })

      // 3 秒后自动清除错误状态
      window.setTimeout(() => {
        setAiState(prev => {
          if (prev.step === 'error') {
            return { ...prev, step: 'idle', error: undefined }
          }
          return prev
        })
      }, 4000)
    }
  }, [referenceImages, aiState.isGenerating, aiService, tripoGenerateMode])

  const handleRender = useCallback(() => {
    const dataUrl = viewerRef.current?.captureImage(
      renderConfig.format,
      renderConfig.format === 'jpg' ? 0.95 : undefined
    )
    if (!dataUrl) {
      alert('渲染失败：无法捕获 3D 画面，请确保模型已加载')
      return
    }

    // 创建下载链接
    const link = document.createElement('a')
    link.download = `3d-render-${Date.now()}.${renderConfig.format}`
    link.href = dataUrl
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }, [renderConfig])

  return (
    <div className="h-screen w-screen flex flex-col bg-surface-50 relative overflow-hidden text-ink-700">
      {/* 背景装饰 */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-1/4 w-[480px] h-[480px] bg-accent-blue/[0.03] rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 left-1/4 w-[520px] h-[520px] bg-accent-purple/[0.02] rounded-full blur-3xl" />
      </div>

      <Header activeNav={activeNav} onNavChange={(nav) => { setActiveNav(nav); setPanelOpen(true) }} />

      {/* 新布局：左大屏 3D + 右侧堆叠面板 */}
      <div className="flex-1 flex overflow-hidden relative z-10">
        {/* ═══ 左：3D 模型预览（主要区域） ═══ */}
        <motion.main
          initial={{ scale: 0.98, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="flex-1 p-4 flex flex-col min-w-0"
        >
          <div className="flex-1 glass-panel border-gradient relative overflow-hidden min-h-0">
            <ViewerGuard>
              <Viewer3D
                ref={viewerRef}
                lighting={lighting}
                studioLightSystem={studioLightSystem}
                onStudioLightSystemChange={setStudioLightSystem}
                cameraView={cameraView}
                onCameraViewChange={setCameraView}
                autoRotate={autoRotate}
                onAutoRotateChange={setAutoRotate}
                productRenderState={productRenderState}
                onProductRenderStateChange={setProductRenderState}
                isGenerating={aiState.isGenerating}
                aiStep={aiState.step}
                generatedModel={generatedModel}
                backgroundStyle={renderConfig.background}
                modelStand={modelStand}
                photographyMode={photographyMode}
                onPhotographyModeChange={setPhotographyMode}
              />
            </ViewerGuard>
          </div>

          {/* 底栏：状态 + 生成按钮 */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="mt-4 flex items-center justify-between gap-4 px-2"
          >
            <div className="text-sm text-ink-500 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                已上传 <span className="text-ink-900 font-medium">{referenceImages.length}</span> 张参考图
              </span>
              {productRenderState.labels.length > 0 && (
                <span className="text-ink-500">
                  · 已贴 <span className="text-ink-900 font-medium">{productRenderState.labels.length}</span> 个标签
                </span>
              )}
              {aiAnalysisResult && (
                <span className="px-2 py-0.5 rounded-md bg-accent-blue/10 text-accent-blue border border-accent-blue/20 text-[11px] font-medium flex items-center gap-1">
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
                  </svg>
                  AI 识别：{aiAnalysisResult.productName}
                  <span className="text-ink-400 font-normal">
                    ({(aiAnalysisResult.confidence * 100).toFixed(0)}%)
                  </span>
                </span>
              )}
              {generatedModel && !aiState.isGenerating && (
                <span className="px-2 py-0.5 rounded-md bg-accent-green/10 text-accent-green border border-accent-green/20 text-[11px] font-medium">
                  {generatedModel.provider === 'demo'
                    ? '示例模型已就绪（API 未调用）'
                    : `${AI_PROVIDERS.find(p => p.name === generatedModel.provider)?.label || 'AI'} 模型已就绪`
                  }
                </span>
              )}
              {aiState.step === 'error' && (
                <span className="px-2 py-0.5 rounded-md bg-red-500/10 text-red-500 border border-red-500/20 text-[11px] font-medium">
                  生成失败
                </span>
              )}
              {aiState.isGenerating && (
                <span className="px-2 py-0.5 rounded-md bg-yellow-500/10 text-yellow-600 border border-yellow-500/20 text-[11px] font-medium">
                  {aiState.step === 'uploading' && '上传中'}
                  {aiState.step === 'analyzing' && 'AI 分析中'}
                  {aiState.step === 'generating' && 'AI 生成中'}
                  {aiState.step === 'loading' && '加载模型中'}
                  {aiState.step === 'success' && '完成'}
                  {aiState.step === 'idle' && '准备中'}
                </span>
              )}
              <span className="text-ink-300">|</span>
              <span className="text-[11px] text-ink-500 flex items-center gap-1.5">
                AI 后端：
                {activeProvider ? (
                  <span className="text-accent-blue font-medium">
                    {AI_PROVIDERS.find(p => p.name === activeProvider)?.label}
                  </span>
                ) : (
                  <span className="text-ink-400">Mock 模式</span>
                )}
              </span>
            </div>

            <button
              className="btn-primary text-base px-8 py-3 min-w-[200px]"
              onClick={handleGenerate3D}
              disabled={referenceImages.length === 0 || aiState.isGenerating}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5" />
              </svg>
              {aiState.isGenerating ? '生成中...' : '生成 3D 白模'}
            </button>
          </motion.div>
        </motion.main>

        {/* ═══ 右：堆叠面板（上传 → AI 生成 → 标签 → 材质 → 灯光 → 渲染） ═══ */}
        <motion.aside
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="w-[360px] flex-shrink-0 p-4 pl-0 overflow-y-auto flex flex-col gap-4"
        >
          {photographyMode.enabled && (
            <PhotographyPanel state={photographyMode} onChange={setPhotographyMode} />
          )}
          <UploadPanel
            referenceImages={referenceImages}
            onAddReferenceImage={handleAddReferenceImage}
            onRemoveReferenceImage={handleRemoveReferenceImage}
            onAutoDetectShape={handleAutoDetectShape}
            autoDetectedShape={modelShape}
            onShapeChange={setModelShape}
            onAIAnalysisResult={handleAIAnalysisResult}
            aiAnalysisResult={aiAnalysisResult}
            productName={productName}
            onProductNameChange={setProductName}
          />
          <AIGenerationPanel
            mode={tripoGenerateMode}
            onModeChange={setTripoGenerateMode}
            disabled={aiState.isGenerating}
          />
          <LabelEditorPanel
            state={productRenderState}
            onChange={setProductRenderState}
            disabled={!generatedModel}
          />
          <MaterialEditorPanel
            state={productRenderState}
            onChange={setProductRenderState}
          />
          <LightingPanel
            lighting={lighting}
            onLightingChange={setLighting}
            studioLightSystem={studioLightSystem}
            onStudioLightSystemChange={setStudioLightSystem}
          />
          <ModelStandPanel value={modelStand} onChange={setModelStand} />
          <RenderExportPanel config={renderConfig} onChange={setRenderConfig} onRender={handleRender} />
        </motion.aside>
      </div>

      <AnimatePresence>
        {(aiState.isGenerating || aiState.step === 'error') && (
          <ProgressOverlay progress={aiState.progress} step={aiState.step} />
        )}
      </AnimatePresence>

      {/* 导航面板 */}
      {panelOpen && (
        <NavPanel
          activeNav={activeNav}
          onClose={() => setPanelOpen(false)}
        />
      )}
    </div>
  )
}