import { motion, AnimatePresence } from 'framer-motion'
import { Box, History, Heart, Download, X, Search, Star, Clock, FileDown, Package, ExternalLink, Trash2, MoreHorizontal } from 'lucide-react'
import type { NavItem } from './Header'
import { cn } from '../lib/utils'

interface Props {
  activeNav: NavItem
  onClose: () => void
}

// ==================== 模型库 ====================

const MODEL_LIBRARY = [
  { id: '1', name: '化妆品瓶 · 精华液', type: 'bottle', thumbnail: '', date: '2026-07-28', size: '2.4 MB', status: 'ready' },
  { id: '2', name: '保健品药瓶 · 60粒装', type: 'bottle', thumbnail: '', date: '2026-07-26', size: '3.1 MB', status: 'ready' },
  { id: '3', name: '食品包装袋 · 零食', type: 'pouch', thumbnail: '', date: '2026-07-25', size: '1.8 MB', status: 'ready' },
  { id: '4', name: '香水瓶 · 50ml', type: 'bottle', thumbnail: '', date: '2026-07-22', size: '4.2 MB', status: 'processing' },
  { id: '5', name: '饮料罐 · 330ml', type: 'can', thumbnail: '', date: '2026-07-20', size: '2.9 MB', status: 'ready' },
  { id: '6', name: '护肤品罐 · 面霜', type: 'jar', thumbnail: '', date: '2026-07-18', size: '3.5 MB', status: 'ready' },
  { id: '7', name: '洗发水瓶 · 500ml', type: 'bottle', thumbnail: '', date: '2026-07-15', size: '2.1 MB', status: 'ready' },
  { id: '8', name: '礼品盒 · 套装', type: 'box', thumbnail: '', date: '2026-07-12', size: '5.0 MB', status: 'error' },
]

// ==================== 历史记录 ====================

const HISTORY_ITEMS = [
  { id: 'h1', name: '化妆品瓶 · 精华液', date: '2026-08-03 14:22', provider: '方舟 Seed3D', status: 'success', duration: '12s' },
  { id: 'h2', name: '保健品药瓶', date: '2026-08-03 10:15', provider: 'Mock', status: 'success', duration: '8s' },
  { id: 'h3', name: '香水瓶 · 50ml', date: '2026-08-02 16:48', provider: 'Meshy AI', status: 'error', duration: '—' },
  { id: 'h4', name: '食品包装袋', date: '2026-08-02 09:30', provider: 'Mock', status: 'success', duration: '6s' },
  { id: 'h5', name: '护肤品罐', date: '2026-08-01 15:12', provider: '方舟 Seed3D', status: 'success', duration: '15s' },
]

// ==================== 收藏 ====================

const FAVORITES = [
  { id: 'f1', name: '化妆品瓶 · 精华液', type: 'bottle', date: '2026-07-28', rating: 5 },
  { id: 'f2', name: '香水瓶 · 50ml', type: 'bottle', date: '2026-07-22', rating: 4 },
  { id: 'f3', name: '护肤品罐 · 面霜', type: 'jar', date: '2026-07-18', rating: 5 },
]

// ==================== 导出中心 ====================

const EXPORT_ITEMS = [
  { id: 'e1', name: '化妆品瓶 · 精华液', format: 'GLB', date: '2026-08-03', size: '2.4 MB', status: 'completed' },
  { id: 'e2', name: '保健品药瓶 · 渲染图', format: 'PNG 4K', date: '2026-08-03', size: '8.2 MB', status: 'completed' },
  { id: 'e3', name: '香水瓶 · 50ml', format: 'GLB', date: '2026-08-02', size: '4.2 MB', status: 'completed' },
  { id: 'e4', name: '食品包装袋 · 白底图', format: 'JPG 2K', date: '2026-08-02', size: '3.1 MB', status: 'processing' },
]

export default function NavPanel({ activeNav, onClose }: Props) {
  const title = {
    'model-lib': '模型库',
    'history': '历史生成记录',
    'favorites': '我的收藏',
    'export': '导出中心',
  }[activeNav]

  const icon = {
    'model-lib': <Box className="w-4 h-4" />,
    'history': <History className="w-4 h-4" />,
    'favorites': <Heart className="w-4 h-4" />,
    'export': <Download className="w-4 h-4" />,
  }[activeNav]

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: 400, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 400, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="absolute right-0 top-0 bottom-0 w-[380px] z-30 flex flex-col"
      >
        {/* 面板容器 */}
        <div className="flex-1 m-2 ml-0 glass-panel border-gradient overflow-hidden flex flex-col">
          {/* 头部 */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-black/[0.06] flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-surface-100 border border-black/[0.04] flex items-center justify-center text-ink-700">
                {icon}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-ink-900">{title}</h3>
                <p className="text-[10px] text-ink-500 mt-0.5">
                  {activeNav === 'model-lib' && `${MODEL_LIBRARY.length} 个模型`}
                  {activeNav === 'history' && `${HISTORY_ITEMS.length} 条记录`}
                  {activeNav === 'favorites' && `${FAVORITES.length} 个收藏`}
                  {activeNav === 'export' && `${EXPORT_ITEMS.length} 个文件`}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-500 hover:bg-surface-100 hover:text-ink-900 transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 搜索栏 */}
          <div className="px-4 py-3 border-b border-black/[0.04] flex-shrink-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-400" />
              <input
                type="text"
                placeholder={`搜索${title}...`}
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-surface-100 border border-black/[0.04] text-sm text-ink-700 placeholder:text-ink-400 focus:outline-none focus:border-accent-blue/40 focus:ring-1 focus:ring-accent-blue/20 transition-all"
              />
            </div>
          </div>

          {/* 内容区 */}
          <div className="flex-1 overflow-y-auto px-4 py-3">
            {activeNav === 'model-lib' && <ModelLibraryContent />}
            {activeNav === 'history' && <HistoryContent />}
            {activeNav === 'favorites' && <FavoritesContent />}
            {activeNav === 'export' && <ExportContent />}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

// ==================== 模型库内容 ====================

function ModelLibraryContent() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {MODEL_LIBRARY.map(model => (
        <motion.div
          key={model.id}
          whileHover={{ scale: 1.02 }}
          className="glass-card p-2.5 cursor-pointer group"
        >
          {/* 缩略图 */}
          <div className="aspect-square rounded-lg bg-surface-100 border border-black/[0.04] mb-2.5 flex items-center justify-center overflow-hidden">
            <div className="flex flex-col items-center gap-1.5">
              <Package className="w-8 h-8 text-ink-400" />
              <span className="text-[9px] text-ink-500 uppercase tracking-wider">{model.type}</span>
            </div>
          </div>
          {/* 信息 */}
          <div className="space-y-1">
            <p className="text-[11px] font-medium text-ink-700 truncate">{model.name}</p>
            <div className="flex items-center justify-between text-[10px] text-ink-500">
              <span>{model.size}</span>
              <span className={cn(
                'w-1.5 h-1.5 rounded-full',
                model.status === 'ready' && 'bg-accent-green',
                model.status === 'processing' && 'bg-yellow-500',
                model.status === 'error' && 'bg-red-500',
              )} />
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  )
}

// ==================== 历史记录内容 ====================

function HistoryContent() {
  return (
    <div className="space-y-2">
      {HISTORY_ITEMS.map(item => (
        <motion.div
          key={item.id}
          whileHover={{ x: 2 }}
          className="glass-card p-3 cursor-pointer group"
        >
          <div className="flex items-start gap-3">
            <div className={cn(
              'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
              item.status === 'success' ? 'bg-accent-green/10 border border-accent-green/20' : 'bg-red-500/10 border border-red-500/20'
            )}>
              {item.status === 'success'
                ? <Package className="w-4 h-4 text-accent-green" />
                : <X className="w-4 h-4 text-red-400" />
              }
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-ink-700 truncate">{item.name}</p>
                <MoreHorizontal className="w-3.5 h-3.5 text-ink-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="text-[10px] text-ink-500">{item.date}</span>
                <span className="text-[10px] text-ink-400">·</span>
                <span className="text-[10px] text-ink-500">{item.provider}</span>
                <span className="text-[10px] text-ink-400">·</span>
                <span className="text-[10px] text-ink-500">{item.duration}</span>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className={cn(
                  'px-1.5 py-0.5 rounded text-[9px] font-medium',
                  item.status === 'success'
                    ? 'bg-accent-green/10 text-accent-green border border-accent-green/20'
                    : 'bg-red-500/10 text-red-400 border border-red-500/20'
                )}>
                  {item.status === 'success' ? '生成成功' : '生成失败'}
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  )
}

// ==================== 收藏内容 ====================

function FavoritesContent() {
  return (
    <div className="space-y-2">
      {FAVORITES.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-14 h-14 rounded-2xl bg-surface-100 border border-black/[0.04] flex items-center justify-center mb-4">
            <Star className="w-6 h-6 text-ink-400" />
          </div>
          <p className="text-sm text-ink-500 font-medium">暂无收藏</p>
          <p className="text-xs text-ink-400 mt-1">收藏你喜欢的模型，方便快速访问</p>
        </div>
      ) : (
        FAVORITES.map(item => (
          <motion.div
            key={item.id}
            whileHover={{ x: 2 }}
            className="glass-card p-3 cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-surface-100 border border-black/[0.04] flex items-center justify-center flex-shrink-0">
                <Package className="w-4 h-4 text-ink-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-ink-700 truncate">{item.name}</p>
                <div className="flex items-center gap-1.5 mt-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={cn(
                        'w-3 h-3',
                        i < item.rating ? 'text-yellow-400 fill-yellow-400' : 'text-ink-400'
                      )}
                    />
                  ))}
                  <span className="text-[10px] text-ink-500 ml-1">{item.date}</span>
                </div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-ink-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
            </div>
          </motion.div>
        ))
      )}
    </div>
  )
}

// ==================== 导出中心内容 ====================

function ExportContent() {
  return (
    <div className="space-y-2">
      {/* 快捷导出 */}
      <div className="glass-card p-3 mb-3">
        <p className="text-[11px] font-medium text-ink-700 mb-2">快捷导出</p>
        <div className="grid grid-cols-2 gap-2">
          <button className="flex items-center gap-2 p-2.5 rounded-lg bg-surface-100 border border-black/[0.04] hover:bg-surface-200 transition-all text-left">
            <FileDown className="w-4 h-4 text-accent-blue" />
            <div>
              <p className="text-[11px] font-medium text-ink-700">导出 GLB</p>
              <p className="text-[10px] text-ink-500">3D 模型文件</p>
            </div>
          </button>
          <button className="flex items-center gap-2 p-2.5 rounded-lg bg-surface-100 border border-black/[0.04] hover:bg-surface-200 transition-all text-left">
            <FileDown className="w-4 h-4 text-accent-purple" />
            <div>
              <p className="text-[11px] font-medium text-ink-700">导出 PNG</p>
              <p className="text-[10px] text-ink-500">4K 渲染图</p>
            </div>
          </button>
          <button className="flex items-center gap-2 p-2.5 rounded-lg bg-surface-100 border border-black/[0.04] hover:bg-surface-200 transition-all text-left">
            <FileDown className="w-4 h-4 text-accent-cyan" />
            <div>
              <p className="text-[11px] font-medium text-ink-700">导出 JPG</p>
              <p className="text-[10px] text-ink-500">白底主图</p>
            </div>
          </button>
          <button className="flex items-center gap-2 p-2.5 rounded-lg bg-surface-100 border border-black/[0.04] hover:bg-surface-200 transition-all text-left">
            <FileDown className="w-4 h-4 text-accent-pink" />
            <div>
              <p className="text-[11px] font-medium text-ink-700">导出 USDZ</p>
              <p className="text-[10px] text-ink-500">AR 预览</p>
            </div>
          </button>
        </div>
      </div>

      {/* 导出历史 */}
      <p className="text-[11px] font-medium text-ink-500 mb-2 flex items-center gap-1.5">
        <Clock className="w-3.5 h-3.5" />
        导出历史
      </p>
      {EXPORT_ITEMS.map(item => (
        <motion.div
          key={item.id}
          whileHover={{ x: 2 }}
          className="glass-card p-3 cursor-pointer group"
        >
          <div className="flex items-center gap-3">
            <div className={cn(
              'w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0',
              item.status === 'completed' ? 'bg-accent-green/10 border border-accent-green/20' : 'bg-yellow-500/10 border border-yellow-500/20'
            )}>
              {item.status === 'completed'
                ? <Download className="w-4 h-4 text-accent-green" />
                : <Clock className="w-4 h-4 text-yellow-500" />
              }
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-ink-700 truncate">{item.name}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[10px] text-ink-500">{item.format}</span>
                <span className="text-[10px] text-ink-400">·</span>
                <span className="text-[10px] text-ink-500">{item.size}</span>
                <span className="text-[10px] text-ink-400">·</span>
                <span className="text-[10px] text-ink-500">{item.date}</span>
              </div>
            </div>
            <Download className="w-3.5 h-3.5 text-ink-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
          </div>
        </motion.div>
      ))}
    </div>
  )
}