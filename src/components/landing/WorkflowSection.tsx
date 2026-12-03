import { Link } from 'react-router-dom'
import { trackEvent } from '../../lib/analytics'

const steps = [
  {
    number: '01',
    title: '上传产品图片',
    description: '支持正面、45°、侧面多张参考图，AI 自动识别产品形状和特征。',
  },
  {
    number: '02',
    title: 'AI 生成 3D 模型',
    description: '调用 Tripo AI / Meshy AI 等先进模型，生成高精度 3D 白模。',
  },
  {
    number: '03',
    title: '渲染与导出',
    description: '调整灯光、材质、视角，高清渲染后导出 PNG/JPG，直接用于电商详情页。',
  },
]

export default function WorkflowSection() {
  return (
    <section id="workflow" className="py-32 px-6 bg-gradient-to-b from-h3d-bg to-h3d-card/30">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-20">
          <h2 className="text-5xl font-semibold mb-6">工作流程</h2>
          <p className="text-xl text-h3d-text-secondary">
            三步完成从图片到 3D 模型的转换，无需专业建模经验。
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {steps.map((step, idx) => (
            <div
              key={idx}
              className="relative p-8 rounded-[28px] bg-h3d-card border border-h3d-border"
            >
              <div className="text-7xl font-bold text-white/5 mb-4">{step.number}</div>
              <h3 className="text-2xl font-semibold mb-4">{step.title}</h3>
              <p className="text-h3d-text-secondary leading-relaxed">
                {step.description}
              </p>

              {idx < steps.length - 1 && (
                <div className="hidden md:block absolute top-1/2 -right-4 w-8 h-0.5 bg-gradient-to-r from-white/10 to-transparent" />
              )}
            </div>
          ))}
        </div>

        <div className="mt-16 text-center">
          <Link
            to="/workspace"
            onClick={() => trackEvent('cta_click', { location: 'workflow', action: 'get_started' })}
            className="inline-flex items-center gap-3 px-10 py-4 rounded-full font-bold text-black text-lg bg-gradient-to-b from-[#E3BDF5] to-[#FFD176] hover:shadow-cta-glow hover:scale-105 transition-all"
          >
            立即体验
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  )
}
