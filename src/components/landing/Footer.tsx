import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="border-t border-h3d-border bg-h3d-bg">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid md:grid-cols-4 gap-12 mb-12">
          {/* 品牌 */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-400 to-orange-300" />
              <span className="text-xl font-semibold">AI 3D Studio</span>
            </div>
            <p className="text-h3d-text-secondary text-sm">
              AI 驱动的 3D 模型生成平台，让电商产品展示更专业。
            </p>
          </div>

          {/* 产品 */}
          <div>
            <h4 className="font-semibold mb-4">产品</h4>
            <ul className="space-y-3 text-h3d-text-secondary">
              <li><Link to="/workspace" className="hover:text-white transition-colors">工作台</Link></li>
              <li><a href="#features" className="hover:text-white transition-colors">功能</a></li>
              <li><a href="#pricing" className="hover:text-white transition-colors">定价</a></li>
            </ul>
          </div>

          {/* 资源 */}
          <div>
            <h4 className="font-semibold mb-4">资源</h4>
            <ul className="space-y-3 text-h3d-text-secondary">
              <li><a href="#" className="hover:text-white transition-colors">文档</a></li>
              <li><a href="#" className="hover:text-white transition-colors">API</a></li>
              <li><a href="#" className="hover:text-white transition-colors">更新日志</a></li>
            </ul>
          </div>

          {/* 联系 */}
          <div>
            <h4 className="font-semibold mb-4">联系</h4>
            <ul className="space-y-3 text-h3d-text-secondary">
              <li><a href="#" className="hover:text-white transition-colors">支持</a></li>
              <li><a href="#" className="hover:text-white transition-colors">反馈</a></li>
              <li><a href="#" className="hover:text-white transition-colors">关于我们</a></li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-h3d-border flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-h3d-text-secondary text-sm">
            © 2025 AI 3D Studio. All rights reserved.
          </p>
          <div className="flex gap-6 text-h3d-text-secondary">
            <a href="#" className="hover:text-white transition-colors">隐私政策</a>
            <a href="#" className="hover:text-white transition-colors">服务条款</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
