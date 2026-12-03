import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import HeroSection from './HeroSection'
import FeaturesSection from './FeaturesSection'
import WorkflowSection from './WorkflowSection'
import CTASection from './CTASection'
import Footer from './Footer'
import { trackEvent } from '../../lib/analytics'

export default function LandingPage() {
  useEffect(() => {
    // 设置 body class 为 landing
    document.body.className = 'landing'

    // 页面加载埋点
    trackEvent('page_view', { page: 'landing' })

    return () => {
      document.body.className = ''
    }
  }, [])

  return (
    <div className="min-h-screen bg-h3d-bg text-h3d-text">
      {/* 导航栏 */}
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl bg-h3d-bg/70 border-b border-h3d-border">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-400 to-orange-300" />
            <span className="text-xl font-semibold">AI 3D Studio</span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-h3d-text-muted hover:text-white transition-colors">功能</a>
            <a href="#workflow" className="text-h3d-text-muted hover:text-white transition-colors">工作流程</a>
            <Link to="/workspace" className="text-h3d-text-muted hover:text-white transition-colors">工作台</Link>
            <a href="#pricing" className="text-h3d-text-muted hover:text-white transition-colors">定价</a>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => trackEvent('cta_click', { location: 'nav', action: 'login' })}
              className="text-h3d-text-muted hover:text-white transition-colors"
            >
              登录
            </button>
            <Link
              to="/workspace"
              onClick={() => trackEvent('cta_click', { location: 'nav', action: 'get_started' })}
              className="px-6 py-2.5 rounded-full font-bold text-black bg-gradient-to-b from-[#E3BDF5] to-[#FFD176] hover:shadow-cta-glow transition-all"
            >
              开始创作
            </Link>
          </div>
        </div>
      </nav>

      {/* 主内容 */}
      <main className="pt-20">
        <HeroSection />
        <FeaturesSection />
        <WorkflowSection />
        <CTASection />
      </main>

      <Footer />
    </div>
  )
}
