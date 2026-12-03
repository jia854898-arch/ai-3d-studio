import { Link } from 'react-router-dom'
import { trackEvent } from '../../lib/analytics'

export default function CTASection() {
  return (
    <section className="py-32 px-6">
      <div className="max-w-4xl mx-auto text-center">
        <h2 className="text-6xl font-semibold mb-8">
          想到它。
          <br />
          塑造它。
        </h2>

        <p className="text-xl text-h3d-text-secondary mb-12">
          让 AI 帮你把创意变成 3D 模型，无需专业建模经验。
        </p>

        <Link
          to="/workspace"
          onClick={() => trackEvent('cta_click', { location: 'cta_section', action: 'get_started' })}
          className="inline-flex items-center gap-3 px-12 py-5 rounded-full font-bold text-black text-xl bg-gradient-to-b from-[#E3BDF5] to-[#FFD176] hover:shadow-cta-glow hover:scale-105 transition-all"
        >
          开始创作
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
        </Link>
      </div>
    </section>
  )
}
