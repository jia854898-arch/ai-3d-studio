import { Suspense, useRef, useEffect, useMemo, useState, useCallback, Component, forwardRef, useImperativeHandle, type ErrorInfo, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  OrbitControls,
  Float,
  Html,
  TransformControls,
} from '@react-three/drei'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Eye,
  Play,
  Pause,
  RotateCcw,
  Box,
  Loader2,
  AlertTriangle,
  Move3D,
  MousePointer2,
  ZoomIn,
  Compass,
  Brain,
  Sparkles,
  Download,
  Upload,
  XCircle,
} from 'lucide-react'
import type {
  LightingConfig,
  CameraView,
  GeneratedModel,
  PipelineStep,
  BackgroundStyle,
  ModelStandType,
  StudioLightSystem,
  StudioLight,
  ProductRenderState,
  ProductLabel,
} from '../types/app'
import { CAMERA_VIEW_ANGLES, AI_PROVIDERS, BACKGROUND_STYLES, MODEL_STAND_OPTIONS } from '../types/app'
import { cn } from '../lib/utils'
import LightPicker from './3d/LightPicker'
import BaseMaterialApplier from './3d/BaseMaterialApplier'
import LabelDecalRenderer from './3d/LabelDecalRenderer'

// ==================== 错误边界 ====================

interface ThreeErrorBoundaryProps { children: ReactNode }
interface ThreeErrorBoundaryState { hasError: boolean; message?: string }
class ThreeErrorBoundary extends Component<ThreeErrorBoundaryProps, ThreeErrorBoundaryState> {
  state: ThreeErrorBoundaryState = { hasError: false }
  static getDerivedStateFromError(error: Error): ThreeErrorBoundaryState {
    return { hasError: true, message: error?.message || '未知渲染错误' }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Viewer3D] R3F 渲染错误（已捕获）：', error, info)
  }
  render() {
    if (this.state.hasError) {
      return (
        <Html center style={{ pointerEvents: 'none' }}>
          <div className="glass-card px-5 py-4 flex items-center gap-3 pointer-events-none max-w-[320px]">
            <AlertTriangle className="w-6 h-6 text-yellow-500 flex-shrink-0" />
            <div>
              <p className="text-sm text-ink-900 font-medium">3D 渲染模块启动失败</p>
              <p className="text-[11px] text-ink-500 mt-1 leading-relaxed break-all">
                {this.state.message?.slice(0, 80) || '请检查浏览器 WebGL 支持 / GPU 驱动'}
              </p>
            </div>
          </div>
        </Html>
      )
    }
    return this.props.children
  }
}

/** 捕获 GLB 加载失败，不导致整个 Canvas 空白 */
interface GLBErrorBoundaryProps { children: ReactNode; fallbackUrl?: string }
interface GLBErrorBoundaryState { hasError: boolean; errorMessage?: string }
class GLBLoadErrorBoundary extends Component<GLBErrorBoundaryProps, GLBErrorBoundaryState> {
  state: GLBErrorBoundaryState = { hasError: false }
  static getDerivedStateFromError(error: Error): GLBErrorBoundaryState {
    console.error('[GLBLoadErrorBoundary] GLB 加载失败:', error?.message || error)
    return { hasError: true, errorMessage: error?.message || 'GLB 模型加载失败' }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[GLBLoadErrorBoundary] 详细错误:', error, info)
  }
  render() {
    if (this.state.hasError) {
      return <FallbackModel errorMessage={this.state.errorMessage} />
    }
    return this.props.children
  }
}

// ==================== Props ====================

interface Props {
  lighting: LightingConfig
  /** 专业灯光系统（启用时替代 lighting） */
  studioLightSystem: StudioLightSystem
  /** 专业灯光系统变化回调 */
  onStudioLightSystemChange: (system: StudioLightSystem) => void
  cameraView: CameraView
  onCameraViewChange: (view: CameraView) => void
  autoRotate: boolean
  onAutoRotateChange: (v: boolean) => void
  /** 产品渲染状态：白模材质 + 标签 + 标签材质 */
  productRenderState: ProductRenderState
  /** 产品渲染状态变化回调 */
  onProductRenderStateChange: (state: ProductRenderState) => void
  isGenerating: boolean
  aiStep: PipelineStep
  generatedModel: GeneratedModel | null
  /** 当前选中的背景样式 */
  backgroundStyle: BackgroundStyle
  /** 当前选中的模型展台 */
  modelStand: ModelStandType
  /** 灯光位置变化回调（预设模式下） */
  onLightPositionChange?: (x: number, y: number, z: number) => void
}

/** 暴露给父组件的方法 */
export interface Viewer3DHandle {
  /** 捕获当前 3D 画面为 DataURL，返回 base64 图片 */
  captureImage: (format?: 'png' | 'jpg', quality?: number) => string | null
}

// ==================== 主组件 ====================

const Viewer3D = forwardRef<Viewer3DHandle, Props>(function Viewer3D(props, ref) {
  const {
    lighting,
    studioLightSystem,
    onStudioLightSystemChange,
    cameraView,
    onCameraViewChange,
    autoRotate,
    onAutoRotateChange,
    productRenderState,
    onProductRenderStateChange,
    isGenerating,
    aiStep,
    generatedModel,
    backgroundStyle,
    modelStand,
    onLightPositionChange,
  } = props

  const controlsRef = useRef<any>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [freeAngle, setFreeAngle] = useState(true)

  // 根据 backgroundStyle 获取场景配置
  const sceneConfig = useMemo(() => {
    const found = BACKGROUND_STYLES.find(s => s.value === backgroundStyle)
    return found?.scene ?? BACKGROUND_STYLES[0].scene
  }, [backgroundStyle])

  // 展台顶面 Y 坐标（模型放置位置）
  // 缩放因子 1.8：让展台在预览画面中占据约 1/3
  const STAND_SCALE = 1.8
  const standOption = useMemo(() =>
    MODEL_STAND_OPTIONS.find(s => s.value === modelStand) ?? MODEL_STAND_OPTIONS[0],
  [modelStand])
  const standTopY = -2.6 + standOption.topHeight * STAND_SCALE

  // 暴露捕获方法给父组件
  useImperativeHandle(ref, () => ({
    captureImage(format = 'png', quality = 0.95) {
      const canvas = containerRef.current?.querySelector('canvas')
      if (!canvas) {
        console.warn('[Viewer3D] 未找到 Canvas 元素')
        return null
      }
      try {
        if (format === 'jpg') {
          return canvas.toDataURL('image/jpeg', quality)
        }
        return canvas.toDataURL('image/png')
      } catch (err) {
        console.error('[Viewer3D] Canvas 截图失败:', err)
        return null
      }
    }
  }), [])

  const hasRealModel = !!generatedModel?.modelUrl

  const pipelineLabel = useMemo(() => {
    if (!isGenerating && aiStep !== 'error') return null
    switch (aiStep) {
      case 'uploading': return { icon: Upload, text: '正在上传图片...', color: 'text-slate-500' }
      case 'analyzing': return { icon: Brain, text: 'AI 正在分析图片...', color: 'text-blue-500' }
      case 'generating': return { icon: Sparkles, text: 'AI 正在创建模型...', color: 'text-purple-500' }
      case 'loading': return { icon: Download, text: '正在加载生成 GLB...', color: 'text-cyan-500' }
      case 'success': return { icon: Box, text: '模型已就绪', color: 'text-green-500' }
      case 'error': return { icon: XCircle, text: 'AI模型生成失败，加载示例模型', color: 'text-red-500' }
      default: return null
    }
  }, [isGenerating, aiStep])

  return (
    <div className="w-full h-full relative" ref={containerRef}>
      {/* 3D Canvas */}
      <Canvas
        shadows
        camera={{ position: CAMERA_VIEW_ANGLES.angle, fov: 40, near: 0.1, far: 200 }}
        gl={{ antialias: true, alpha: false, preserveDrawingBuffer: true }}
        className="w-full h-full"
        dpr={[1, 2]}
        onCreated={(state) => {
          if (!(state?.gl?.capabilities?.isWebGL2 ?? false)) {
            console.warn('[Viewer3D] 当前浏览器无 WebGL2 支持')
          }
        }}
      >
        <color attach="background" args={[sceneConfig.bgColor]} />

        <ThreeErrorBoundary>
          <Suspense fallback={<SceneLoading isReal={hasRealModel} />}>
            <CameraController view={cameraView} controlsRef={controlsRef} freeAngle={freeAngle} />

            {studioLightSystem.enabled ? (
              <>
                <ambientLight intensity={studioLightSystem.ambientIntensity} />
                <StudioLightSystemRenderer
                  system={studioLightSystem}
                  onChange={onStudioLightSystemChange}
                />
              </>
            ) : (
              <>
                <SceneLighting config={lighting} />
                <MovableStudioLight
                  position={[lighting.lightX, lighting.lightY, lighting.lightZ]}
                  onPositionChange={onLightPositionChange}
                />
              </>
            )}

            <ModelStand3D type={modelStand} />

            <ModelRoot autoRotate={autoRotate} standTopY={standTopY}>
              {hasRealModel && (
                <GLBLoadErrorBoundary>
                  <RealGLBModel
                    url={generatedModel!.modelUrl}
                    baseMaterial={productRenderState.baseMaterial}
                    labels={productRenderState.labels}
                    labelMaterial={productRenderState.labelMaterial}
                    selectedLabelId={productRenderState.selectedLabelId}
                    onLabelChange={(label) => {
                      onProductRenderStateChange({
                        ...productRenderState,
                        labels: productRenderState.labels.map((l) => (l.id === label.id ? label : l)),
                      })
                    }}
                  />
                </GLBLoadErrorBoundary>
              )}
            </ModelRoot>
          </Suspense>
        </ThreeErrorBoundary>

        <OrbitControls
          ref={controlsRef}
          enablePan={freeAngle}
          minDistance={freeAngle ? 2 : 3}
          maxDistance={freeAngle ? 30 : 14}
          minPolarAngle={freeAngle ? 0.02 : 0.2}
          maxPolarAngle={freeAngle ? Math.PI - 0.02 : Math.PI / 2 + 0.15}
          enableDamping
          dampingFactor={0.06}
          screenSpacePanning
        />
      </Canvas>

      {/* 顶部工具栏 */}
      <div className="absolute top-4 left-4 right-4 flex items-start justify-between pointer-events-none">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card px-3 py-2 pointer-events-auto"
        >
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 pr-2 border-r border-black/[0.06]">
              <Eye className="w-3.5 h-3.5 text-ink-500" />
              <span className="text-xs font-medium text-ink-900">模型预览</span>
            </div>
            <span className={cn(
              'px-2 py-0.5 text-[10px] rounded-md border',
              hasRealModel && aiStep !== 'error'
                ? 'bg-accent-cyan/15 text-accent-cyan border-accent-cyan/30'
                : aiStep === 'error'
                  ? 'bg-red-500/15 text-red-600 border-red-500/30'
                  : isGenerating
                    ? 'bg-yellow-500/15 text-yellow-700 border-yellow-500/30'
                    : 'bg-surface-100 text-ink-500 border-black/[0.04]'
            )}>
              {aiStep === 'error'
                ? '生成失败'
                : isGenerating
                  ? pipelineLabel?.text || 'AI 生成中'
                  : hasRealModel
                    ? `${AI_PROVIDERS.find(p => p.name === generatedModel?.provider)?.label || 'AI'} 生成`
                    : '等待上传图片'
              }
            </span>
            <span
              className={cn(
                'px-2 py-0.5 text-[10px] rounded-md border',
                freeAngle
                  ? 'bg-accent-blue/15 text-accent-blue border-accent-blue/30'
                  : 'bg-surface-100 text-ink-500 border-black/[0.04]'
              )}
            >
              <Compass className="w-3 h-3 inline mr-1" />
              自由视角 {freeAngle ? '开' : '关'}
            </span>
          </div>
        </motion.div>
      </div>

      {/* 真实模型信息条 */}
      <AnimatePresence>
        {hasRealModel && generatedModel && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute top-20 left-4 glass-card px-3 py-2 pointer-events-auto text-xs max-w-[320px]"
          >
            <div className="flex items-start gap-2">
              <div className="w-7 h-7 rounded-lg bg-accent-cyan/15 border border-accent-cyan/30 flex items-center justify-center flex-shrink-0">
                <Box className="w-3.5 h-3.5 text-accent-cyan" />
              </div>
              <div className="min-w-0">
                <p className="text-ink-900 font-medium">
                  {generatedModel.provider === 'demo'
                    ? 'Mock 模型'
                    : `${AI_PROVIDERS.find(p => p.name === generatedModel.provider)?.label || 'AI'} 生成`
                  }
                </p>
                <p className="text-[10px] text-ink-500 mt-0.5 truncate">
                  Task ID: {generatedModel.taskId || '—'}
                </p>
                <p className="text-[10px] text-ink-500">
                  格式：{generatedModel.format.toUpperCase()}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 左下角视角切换 */}
      <motion.div
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.2 }}
        className="absolute bottom-4 left-4 flex flex-col gap-2"
      >
        <div className="relative group">
          <div className="absolute -inset-[1px] rounded-2xl bg-gradient-to-r from-accent-blue/60 via-accent-purple/60 to-accent-cyan/60 opacity-75 blur-[2px] group-hover:opacity-100 transition-opacity duration-500" />
          <div className="absolute -inset-[1px] rounded-2xl bg-gradient-to-r from-accent-blue/40 via-accent-purple/40 to-accent-cyan/40 animate-gradient-xy" />
          <div className="relative flex items-center gap-1 p-1.5 rounded-2xl bg-white/80 backdrop-blur-xl border border-white/40 shadow-lg shadow-black/[0.06]">
            <ViewButton label="正面" active={!freeAngle && cameraView === 'front'} onClick={() => { setFreeAngle(false); onCameraViewChange('front') }} />
            <ViewButton label="45°"  active={!freeAngle && cameraView === 'angle'} onClick={() => { setFreeAngle(false); onCameraViewChange('angle') }} />
            <ViewButton label="侧面" active={!freeAngle && cameraView === 'side'}  onClick={() => { setFreeAngle(false); onCameraViewChange('side') }} />
            <ViewButton label="顶部" active={!freeAngle && cameraView === 'top'}   onClick={() => { setFreeAngle(false); onCameraViewChange('top') }} />
          </div>
        </div>

        <div className="glass-card px-3 py-2 text-[11px] text-ink-500 leading-relaxed space-y-1 max-w-[220px] select-none">
          <div className="flex items-center gap-1.5 text-ink-700 font-medium mb-1">
            <MousePointer2 className="w-3.5 h-3.5 text-accent-blue" />
            自由操作
          </div>
          <div className="flex items-center gap-1.5"><span className="text-ink-400">左键拖动</span> <span>旋转角度</span></div>
          <div className="flex items-center gap-1.5"><ZoomIn className="w-3 h-3 text-ink-400" /><span className="text-ink-400">滚轮</span> <span>缩放远近</span></div>
          {freeAngle && (
            <div className="flex items-center gap-1.5"><Move3D className="w-3 h-3 text-ink-400" /><span className="text-ink-400">右键拖动</span> <span>平移画面</span></div>
          )}
        </div>
      </motion.div>

      {/* 右下角控制 */}
      <motion.div
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.2 }}
        className="absolute bottom-4 right-4 flex flex-col gap-2 items-end"
      >
        <div className="glass-card p-1.5 flex items-center gap-1">
          <button
            onClick={() => setFreeAngle(v => !v)}
            className={cn(
              'px-2 h-8 rounded-lg flex items-center gap-1.5 text-[11px] font-medium transition-all',
              freeAngle
                ? 'bg-gradient-to-r from-accent-blue to-accent-purple text-white shadow-glow'
                : 'text-ink-500 hover:bg-surface-200 hover:text-ink-900'
            )}
          >
            <Move3D className="w-3.5 h-3.5" />
            自由视角
          </button>

          <div className="w-px h-5 mx-0.5 bg-white/[0.06]" />

          <button
            onClick={() => onAutoRotateChange(!autoRotate)}
            className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center transition-all',
              autoRotate ? 'bg-accent-blue/15 text-accent-blue' : 'text-ink-500 hover:bg-surface-100 hover:text-ink-900'
            )}
            title={autoRotate ? '暂停自动旋转' : '自动旋转展示'}
          >
            {autoRotate ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            onClick={() => controlsRef.current?.reset?.()}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-500 hover:bg-surface-100 hover:text-ink-900 transition-all"
            title="重置视角"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </motion.div>

      {/* AI 生成状态覆盖 */}
      <AnimatePresence>
        {(isGenerating || aiStep === 'error') && pipelineLabel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none z-10"
          >
            <div className="flex flex-col items-center gap-4 pointer-events-none">
              {/* 旋转加载环 或 错误图标 */}
              {aiStep === 'error' ? (
                <div className="w-16 h-16 rounded-full bg-red-500/10 border-2 border-red-500/30 flex items-center justify-center">
                  <XCircle className="w-8 h-8 text-red-500" />
                </div>
              ) : (
                <div className="w-32 h-32 relative">
                  <div className="absolute inset-0 rounded-full border-4 border-accent-blue/20" />
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-0 rounded-full border-4 border-transparent border-t-accent-blue border-r-accent-purple"
                  />
                </div>
              )}
              {/* 状态文字 */}
              <div className="glass-card px-4 py-2 flex items-center gap-2">
                {pipelineLabel.icon && <pipelineLabel.icon className={cn('w-4 h-4', pipelineLabel.color)} />}
                <span className="text-sm font-medium text-ink-900">{pipelineLabel.text}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
})

export default Viewer3D

// ===================== 子组件 =====================

function SceneLoading({ isReal }: { isReal: boolean }) {
  return (
    <Html center style={{ pointerEvents: 'none' }}>
      <div className="glass-card px-5 py-4 flex items-center gap-3 pointer-events-none">
        <Loader2 className="w-5 h-5 text-accent-blue animate-spin" />
        <div>
          <p className="text-sm text-ink-900 font-medium">
            {isReal ? '正在加载 AI 生成模型...' : '初始化场景...'}
          </p>
          <p className="text-[11px] text-ink-500 mt-0.5">
            {isReal ? 'GLB 下载 + 材质解析' : '准备 3D 渲染环境'}
          </p>
        </div>
      </div>
    </Html>
  )
}

function ViewButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'relative px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-300',
        'tracking-wide min-w-[44px]',
        active
          ? 'bg-gradient-to-r from-accent-blue to-accent-purple text-white shadow-md shadow-accent-blue/25'
          : 'text-ink-600 hover:bg-white/60 hover:text-ink-900'
      )}
    >
      <span className={cn('relative z-10', active && 'drop-shadow-sm')}>{label}</span>
    </button>
  )
}

function CameraController({
  view,
  controlsRef,
  freeAngle,
}: {
  view: CameraView
  controlsRef: React.MutableRefObject<any>
  freeAngle: boolean
}) {
  const { camera } = useThree()
  const targetRef = useRef(new THREE.Vector3(...CAMERA_VIEW_ANGLES[view]))
  const isTransitioningRef = useRef(false)

  useEffect(() => {
    targetRef.current.set(...CAMERA_VIEW_ANGLES[view])
    isTransitioningRef.current = true
    const timer = window.setTimeout(() => {
      isTransitioningRef.current = false
    }, 600)
    return () => window.clearTimeout(timer)
  }, [view])

  useFrame(() => {
    // 自由视角下，只在点击视角按钮后的过渡期间移动 camera；过渡完成后不约束
    if (freeAngle && !isTransitioningRef.current) return

    camera.position.lerp(targetRef.current, 0.08)
    camera.lookAt(0, 0, 0)

    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0)
      controlsRef.current.update()
    }

    // 接近目标后结束过渡
    if (camera.position.distanceTo(targetRef.current) < 0.05) {
      isTransitioningRef.current = false
    }
  })

  return null
}

function StudioLightSystemRenderer({
  system,
  onChange,
}: {
  system: StudioLightSystem
  onChange: (system: StudioLightSystem) => void
}) {
  return <LightPicker system={system} onChange={onChange} />
}

function SceneLighting({ config }: { config: LightingConfig }) {
  const lightColor = useMemo(() => {
    const temp = config.colorTemperature
    const t = temp / 100
    let r, g, b
    if (t <= 66) {
      r = 255
      g = Math.min(255, Math.max(0, 99.4708025861 * Math.log(t) - 161.1195681661))
      b = t <= 19 ? 0 : Math.min(255, Math.max(0, 138.5177312231 * Math.log(t - 10) - 305.0447927307))
    } else {
      r = Math.min(255, Math.max(0, 329.698727446 * Math.pow(t - 60, -0.1332047592)))
      g = Math.min(255, Math.max(0, 288.1221695283 * Math.pow(t - 60, -0.0755148492)))
      b = 255
    }
    return new THREE.Color(r / 255, g / 255, b / 255)
  }, [config.colorTemperature])

  return (
    <>
      <ambientLight intensity={0.3 * config.intensity} color={lightColor} />
      <directionalLight
        position={[config.lightX, config.lightY, config.lightZ]}
        intensity={config.intensity}
        color={lightColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0001}
        shadow-camera-near={0.1}
        shadow-camera-far={50}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      <pointLight
        position={[-config.lightX, config.lightY * 0.7, -config.lightZ]}
        intensity={config.intensity * 0.4}
        color={lightColor}
        distance={20}
      />
      <spotLight
        position={[0, config.lightY * 1.2, -config.lightZ * 1.5]}
        intensity={config.intensity * 0.5}
        color={config.preset === 'tech-blue' ? '#60a5fa' : lightColor}
        angle={0.4}
        penumbra={0.5}
      />
    </>
  )
}

// ==================== 3D 模型展台 ====================

function ModelStand3D({ type }: { type: ModelStandType }) {
  const stand = MODEL_STAND_OPTIONS.find(s => s.value === type) ?? MODEL_STAND_OPTIONS[0]

  // 展台缩放因子：让展台在画面中占据约 1/3
  const S = 1.8
  const baseY = -2.6

  // ⚠️ 所有 useMemo 必须在 switch 之前调用，保证 hooks 数量一致
  const cubeGeo = useMemo(() => new THREE.BoxGeometry(1.4 * S, 0.8 * S, 1.4 * S), [])
  const topGeo = useMemo(() => new THREE.CylinderGeometry(1.1 * S, 1.1 * S, 0.1 * S, 48), [])
  const midGeo = useMemo(() => new THREE.CylinderGeometry(0.45 * S, 0.6 * S, 0.45 * S, 48), [])
  const baseGeo = useMemo(() => new THREE.CylinderGeometry(1.0 * S, 1.1 * S, 0.15 * S, 48), [])
  const boardGeo = useMemo(() => new THREE.BoxGeometry(2.0 * S, 0.12 * S, 1.2 * S), [])
  const legGeo = useMemo(() => new THREE.CylinderGeometry(0.08 * S, 0.08 * S, 0.48 * S, 16), [])
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.9 * S, 0.95 * S, 0.75 * S, 48), [])

  const legPositions: [number, number, number][] = [
    [-0.8 * S, 0.3 * S, -0.45 * S], [0.8 * S, 0.3 * S, -0.45 * S],
    [-0.8 * S, 0.3 * S, 0.45 * S], [0.8 * S, 0.3 * S, 0.45 * S],
  ]

  switch (type) {
    case 'white-cube':
      return (
        <group position={[0, baseY, 0]}>
          <mesh geometry={cubeGeo} position={[0, 0.4, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#f5f5f5" roughness={0.3} metalness={0.02} />
          </mesh>
          <mesh position={[0, 0.8, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[1.42, 1.42]} />
            <meshStandardMaterial color="#fafafa" roughness={0.2} metalness={0.02} />
          </mesh>
        </group>
      )
    case 'marble-pedestal':
      return (
        <group position={[0, baseY, 0]}>
          <mesh geometry={topGeo} position={[0, 0.6, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#e8e4df" roughness={0.3} metalness={0.05} />
          </mesh>
          <mesh geometry={midGeo} position={[0, 0.325, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#ede9e4" roughness={0.35} metalness={0.05} />
          </mesh>
          <mesh geometry={baseGeo} position={[0, 0.025, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#ddd8d0" roughness={0.4} metalness={0.05} />
          </mesh>
        </group>
      )
    case 'wooden-board':
      return (
        <group position={[0, baseY, 0]}>
          <mesh geometry={boardGeo} position={[0, 0.54, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#c4a882" roughness={0.6} metalness={0} />
          </mesh>
          {legPositions.map((pos, i) => (
            <mesh key={i} geometry={legGeo} position={pos} castShadow receiveShadow>
              <meshStandardMaterial color="#8b7355" roughness={0.5} metalness={0} />
            </mesh>
          ))}
        </group>
      )
    case 'white-cylinder':
      return (
        <group position={[0, baseY, 0]}>
          <mesh geometry={cylGeo} position={[0, 0.375, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#f0f0f0" roughness={0.3} metalness={0.03} />
          </mesh>
          <mesh position={[0, 0.75, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[0.9, 48]} />
            <meshStandardMaterial color="#fafafa" roughness={0.2} metalness={0.02} />
          </mesh>
        </group>
      )
    default:
      return null
  }
}

// ==================== 可移动打光灯 ====================

function MovableStudioLight({
  position,
  onPositionChange,
}: {
  position: [number, number, number]
  onPositionChange?: (x: number, y: number, z: number) => void
}) {
  const [lightPos, setLightPos] = useState(position)

  useEffect(() => {
    setLightPos(position)
  }, [position])

  return (
    <TransformControls
      mode="translate"
      position={lightPos}
      onChange={(e) => {
        const obj = e?.target as THREE.Object3D | undefined
        if (obj && onPositionChange) {
          const p = obj.position
          onPositionChange(
            Math.round(p.x * 100) / 100,
            Math.round(p.y * 100) / 100,
            Math.round(p.z * 100) / 100
          )
        }
      }}
      onObjectChange={(e) => {
        const obj = e?.target as THREE.Object3D | undefined
        if (obj) {
          setLightPos([obj.position.x, obj.position.y, obj.position.z])
        }
      }}
    >
      <group>
        {/* 灯光指示器：发光球体 */}
        <mesh>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshBasicMaterial color="#fff4c0" />
        </mesh>
        {/* 光晕 */}
        <mesh>
          <sphereGeometry args={[0.2, 16, 16]} />
          <meshBasicMaterial color="#fff4c0" transparent opacity={0.3} />
        </mesh>
        {/* 方向指示锥 */}
        <mesh position={[0, -0.2, 0]}>
          <coneGeometry args={[0.08, 0.2, 8]} />
          <meshBasicMaterial color="#fff4c0" transparent opacity={0.6} />
        </mesh>
      </group>
    </TransformControls>
  )
}

function ModelRoot({
  children, autoRotate, standTopY
}: {
  children: React.ReactNode
  autoRotate: boolean
  standTopY: number
}) {
  const groupRef = useRef<THREE.Group>(null)
  useFrame((_, delta) => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.4
    }
  })
  return (
    <Float speed={2} rotationIntensity={0} floatIntensity={0.3}>
      <group ref={groupRef} position={[0, standTopY, 0]}>
        {children}
      </group>
    </Float>
  )
}

// ==================== 真实 GLB 模型加载（手动加载，不使用 Suspense） ====================

interface RealGLBModelProps {
  url: string
  baseMaterial: ProductRenderState['baseMaterial']
  labels: ProductLabel[]
  labelMaterial: ProductRenderState['labelMaterial']
  selectedLabelId: string | null
  onLabelChange: (label: ProductLabel) => void
}

function RealGLBModel({
  url,
  baseMaterial,
  labels,
  labelMaterial,
  selectedLabelId,
  onLabelChange,
}: RealGLBModelProps) {
  const group = useRef<THREE.Group>(null)
  const [gltfScene, setGltfScene] = useState<THREE.Group | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    console.log('[RealGLBModel] 开始加载 GLB:', url)
    setLoadError(null)
    setGltfScene(null)

    const loader = new GLTFLoader()
    loader.load(
      url,
      (gltf: { scene: THREE.Group }) => {
        console.log('[RealGLBModel] GLB 加载成功:', url)
        setGltfScene(gltf.scene)
      },
      (progress: { loaded: number; total: number }) => {
        if (progress.total > 0) {
          console.log('[RealGLBModel] 加载进度:', Math.round((progress.loaded / progress.total) * 100) + '%')
        }
      },
      (error: unknown) => {
        const err = error as { message?: string }
        console.error('[RealGLBModel] GLB 加载失败:', error)
        setLoadError(err?.message || 'GLB 加载失败')
      }
    )

    return () => {
      // 清理：如果组件卸载时还在加载，不需要做特殊处理
    }
  }, [url])

  // 居中对齐 + 缩放 (必须在条件 return 之前调用，保持 hooks 数量一致)
  useEffect(() => {
    if (!group.current || !gltfScene) return
    const g = group.current
    const box = new THREE.Box3().setFromObject(g)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)
    g.position.sub(center)
    g.position.y = 0
    const maxDim = Math.max(size.x, size.y, size.z)
    if (maxDim > 0) {
      g.scale.setScalar(3 / maxDim)
    }
    const boxAfter = new THREE.Box3().setFromObject(g)
    g.position.y += -boxAfter.min.y - 0.001
    g.traverse((obj: any) => {
      if (obj.isMesh) {
        obj.castShadow = true
        obj.receiveShadow = true
      }
    })
  }, [gltfScene])

  // 加载失败 → 显示备用模型
  if (loadError) {
    console.warn('[RealGLBModel] 切换到备用模型')
    return <FallbackModel errorMessage={loadError} />
  }

  // 加载中 → 显示加载提示
  if (!gltfScene) {
    return (
      <Html center style={{ pointerEvents: 'none' }}>
        <div className="glass-card px-4 py-2 flex items-center gap-2 pointer-events-none">
          <Loader2 className="w-4 h-4 text-accent-blue animate-spin" />
          <span className="text-sm text-ink-700">加载模型中...</span>
        </div>
      </Html>
    )
  }

  return (
    <group ref={group}>
      <primitive object={gltfScene} />
      <BaseMaterialApplier model={gltfScene} params={baseMaterial.params} />
      <LabelDecalRenderer
        model={gltfScene}
        labels={labels}
        labelMaterial={labelMaterial.params}
        selectedLabelId={selectedLabelId}
        onLabelChange={onLabelChange}
      />
    </group>
  )
}

// ==================== 备用模型：程序化瓶子 + 错误提示 ====================

function FallbackModel({ errorMessage }: { errorMessage?: string }) {
  const meshRef = useRef<THREE.Mesh>(null)

  // 程序化瓶子几何体（圆柱+半球顶）
  const bottleGeometry = useMemo(() => {
    // 瓶身：圆柱体
    const bodyGeo = new THREE.CylinderGeometry(0.8, 0.9, 2.5, 32)
    // 瓶颈：细圆柱体
    const neckGeo = new THREE.CylinderGeometry(0.35, 0.5, 0.8, 32)
    neckGeo.translate(0, 1.65, 0)
    // 瓶盖
    const capGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.4, 32)
    capGeo.translate(0, 2.25, 0)

    // 合并
    const merged = new THREE.BufferGeometry()
    // 简单方式：使用 Group 合并
    return { body: bodyGeo, neck: neckGeo, cap: capGeo }
  }, [])

  const material = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#6366f1',
    roughness: 0.3,
    metalness: 0.1,
  }), [])

  const capMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    roughness: 0.2,
    metalness: 0.5,
  }), [])

  return (
    <group>
      <mesh ref={meshRef} geometry={bottleGeometry.body} material={material} castShadow receiveShadow />
      <mesh geometry={bottleGeometry.neck} material={material} castShadow receiveShadow />
      <mesh geometry={bottleGeometry.cap} material={capMaterial} castShadow receiveShadow />

      {/* 错误提示标签 */}
      <Html center position={[0, 2.8, 0]} style={{ pointerEvents: 'none' }}>
        <div className="glass-card px-4 py-2 flex items-center gap-2 pointer-events-none whitespace-nowrap">
          <AlertTriangle className="w-4 h-4 text-yellow-500 flex-shrink-0" />
          <div>
            <p className="text-xs font-medium text-ink-900">AI模型生成失败，加载示例模型</p>
            {errorMessage && (
              <p className="text-[10px] text-ink-500 mt-0.5 max-w-[260px] truncate">
                {errorMessage.slice(0, 60)}
              </p>
            )}
          </div>
        </div>
      </Html>
    </group>
  )
}