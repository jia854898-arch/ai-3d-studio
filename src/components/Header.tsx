import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Box, History, Heart, Download, Sparkles, Layers, Menu, X } from 'lucide-react'
import { cn } from '../lib/utils'
import type { BackendStatusInfo } from '../lib/useBackendStatus'

interface Props {
  activeNav: NavItem
  onNavChange: (nav: NavItem) => void
  backendStatus: BackendStatusInfo
}

export type NavItem = 'model-lib' | 'history' | 'favorites' | 'export'

const NAV_ITEMS: Array<{ id: NavItem; label: string; icon: React.ReactNode; shortcut?: string }> = [
  { id: 'model-lib', label: '模型库', icon: <Box className="w-4 h-4" />, shortcut: '1' },
  { id: 'history', label: '历史记录', icon: <History className="w-4 h-4" />, shortcut: '2' },
  { id: 'favorites', label: '收藏', icon: <Heart className="w-4 h-4" />, shortcut: '3' },
  { id: 'export', label: '导出中心', icon: <Download className="w-4 h-4" />, shortcut: '4' },
]

export default function Header({ activeNav, onNavChange, backendStatus }: Props) {
  const [menuOpen, setMenuOpen] = useState(false)

  const STATUS_UI: Record<BackendStatusInfo['status'], { dot: string; text: string; short: string }> = {
    checking: { dot: 'bg-ink-300', text: 'text-ink-400', short: '检测中' },
    ready: { dot: 'bg-accent-green animate-pulse shadow-[0_0_6px_rgba(52,211,153,0.5)]', text: 'text-ink-500', short: 'SYSTEM READY' },
    'no-key': { dot: 'bg-amber-400', text: 'text-amber-600', short: 'KEY 未配置' },
    offline: { dot: 'bg-red-500', text: 'text-red-500', short: '后端不可达' },
  }
  const s = STATUS_UI[backendStatus.status]

  const pickNav = (nav: NavItem) => {
    onNavChange(nav)
    setMenuOpen(false)
  }

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="h-14 flex-shrink-0 flex items-center justify-between px-4 md:px-5 border-b border-black/[0.06] bg-white/80 backdrop-blur-2xl relative z-20"
    >
      {/* Logo + 标题 */}
      <div className="flex items-center gap-3">
        <div className="relative w-8 h-8 flex items-center justify-center">
          <div className="absolute inset-0 bg-gradient-to-br from-accent-blue via-accent-purple to-accent-pink rounded-lg opacity-30 blur-md" />
          <div className="relative w-8 h-8 rounded-lg bg-gradient-to-br from-accent-blue/90 to-accent-purple/90 flex items-center justify-center shadow-glow">
            <Layers className="w-4 h-4 text-white" strokeWidth={1.5} />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <h1 className="font-semibold text-sm text-ink-900 tracking-tight">
            AI Product Studio
          </h1>
          <span className="text-[10px] text-ink-500 font-mono tracking-wider">BETA</span>
        </div>
      </div>

      {/* 中心导航（桌面） */}
      <nav className="hidden md:flex items-center gap-1">
        {NAV_ITEMS.map(item => (
          <button
            key={item.id}
            onClick={() => pickNav(item.id)}
            className={cn(
              'btn-ghost gap-2 px-3 py-1.5',
              activeNav === item.id && 'active'
            )}
          >
            {item.icon}
            <span className="text-xs font-medium">{item.label}</span>
            {item.shortcut && (
              <kbd className="hidden lg:inline-flex items-center justify-center w-4 h-4 rounded text-[9px] font-mono text-ink-400 bg-surface-200 border border-black/[0.04] ml-1">
                {item.shortcut}
              </kbd>
            )}
          </button>
        ))}
      </nav>

      {/* 右侧状态（桌面） */}
      <div className="hidden md:flex items-center gap-4">
        <div className="flex items-center gap-2 cursor-help" title={backendStatus.label}>
          <span className={cn('w-1.5 h-1.5 rounded-full', s.dot)} />
          <span className={cn('text-[10px] font-mono', s.text)}>{s.short}</span>
        </div>
        <div className="flex items-center gap-2 text-ink-500">
          <Sparkles className="w-3.5 h-3.5 text-accent-purple" />
          <span className="text-[10px] font-mono tracking-wider">v1.0 LIGHT</span>
        </div>
      </div>

      {/* 汉堡菜单（移动端） */}
      <button
        onClick={() => setMenuOpen(v => !v)}
        aria-label={menuOpen ? '关闭菜单' : '打开菜单'}
        aria-expanded={menuOpen}
        className="md:hidden p-2 rounded-lg text-ink-700 hover:bg-surface-100 transition-colors"
      >
        {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="md:hidden absolute left-0 right-0 top-full border-b border-black/[0.06] bg-white/95 backdrop-blur-2xl shadow-lg py-2 px-3 flex flex-col gap-1"
          >
            {NAV_ITEMS.map(item => (
              <button
                key={item.id}
                onClick={() => pickNav(item.id)}
                className={cn(
                  'flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  activeNav === item.id
                    ? 'bg-accent-blue/10 text-accent-blue'
                    : 'text-ink-700 hover:bg-surface-100'
                )}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  )
}