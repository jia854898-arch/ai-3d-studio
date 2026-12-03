import { Link } from 'react-router-dom'
import { Suspense, lazy } from 'react'
import CanvasBoundary from './CanvasBoundary'
import { trackEvent } from '../../lib/analytics'

const Hero3DShowcase = lazy(() => import('./Hero3DShowcase'))

export default function HeroSection() {
  return (
    <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
      {/* 背景渐变 */}
      <div className="absolute inset-0 bg-gradient-to-b from-h3d-bg via-h3d-bg/95 to-h3d-bg" />

      {/* 品牌色光晕装饰 */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[500px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(ellipse, rgba(144,97,160,0.15) 0%, rgba(236,193,108,0.06) 45%, transparent 70%)' }}
      />

      {/* 3D 实时展示区（WebGL 不可用时自动降级为渐变光晕） */}
      <div className="absolute inset-0 opacity-70">
        <CanvasBoundary>
          <Suspense fallback={null}>
            <Hero3DShowcase />
          </Suspense>
        </CanvasBoundary>
      </div>

      {/* 内容 */}
      <div className="relative z-10 max-w-5xl mx-auto px-6 text-center pointer-events-none">
        <h1 className="text-5xl md:text-[54px] md:leading-[64.8px] font-semibold mb-6 leading-tight">
          创建 3D 模型
          <br />
          如此简单
        </h1>

        <p className="text-[17px] text-h3d-text-secondary mb-12 max-w-2xl mx-auto">
          上传产品图片，AI 自动生成高质量 3D 模型。支持电商产品展示、包装设计、商业摄影替代。
        </p>

        <div className="pointer-events-auto">
          <Link
            to="/workspace"
            onClick={() => trackEvent('cta_click', { location: 'hero', action: 'get_started' })}
            className="inline-flex items-center gap-3 px-10 py-4 rounded-full font-bold text-black text-base bg-gradient-to-b from-[#E3BDF5] to-[#FFD176] hover:shadow-cta-glow hover:scale-105 transition-all"
            style={{ boxShadow: '0 8px 32px rgba(133,104,135,0.34), 0 4px 16px rgba(255,209,118,0.24)' }}
          >
            开始创作
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </Link>
        </div>

        {/* 功能标签 */}
        <div className="mt-16 flex flex-wrap justify-center gap-4 pointer-events-auto">
          {['图片转 3D', 'AI 材质贴图', '多视角渲染', '高清导出'].map((tag) => (
            <span
              key={tag}
              className="px-4 py-2 rounded-full text-sm text-h3d-text-muted border border-h3d-border bg-h3d-card/50"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* 底部渐变遮罩 */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-h3d-bg to-transparent pointer-events-none" />
    </section>
  )
}
