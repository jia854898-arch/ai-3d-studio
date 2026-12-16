import { useEffect } from 'react'
import { useStudio } from './store'
import Viewport from './scene/Viewport'
import LeftPanel from './ui/LeftPanel'
import RightPanel from './ui/RightPanel'
import { ASPECT_RATIO } from './ui/aspect'
import type { TransformMode } from './types'

function Toast() {
  const toast = useStudio((s) => s.toast)
  const notify = useStudio((s) => s.notify)
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => notify(null), 3800)
    return () => clearTimeout(t)
  }, [toast, notify])
  if (!toast) return null
  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-studio-ink/90 px-4 py-2 text-xs text-white shadow-panel">
      {toast}
    </div>
  )
}

function AspectOverlay() {
  const aspect = useStudio((s) => s.camera.aspect)
  const ratio = ASPECT_RATIO[aspect]
  if (!ratio) return null
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
      <div className="relative max-h-full max-w-full" style={{ aspectRatio: String(ratio), height: '100%' }}>
        <div className="absolute inset-0 rounded-sm ring-1 ring-white/60" style={{ boxShadow: '0 0 0 9999px rgba(20,18,15,0.45)' }} />
        <span className="absolute left-2 top-1.5 text-[10px] text-white/80">{aspect} 取景</span>
      </div>
    </div>
  )
}

function ModeToolbar() {
  const mode = useStudio((s) => s.mode)
  const setMode = useStudio((s) => s.setMode)
  const snap = useStudio((s) => s.snap)
  const toggleSnap = useStudio((s) => s.toggleSnap)
  const selectedId = useStudio((s) => s.selectedId)
  const modes: { id: TransformMode; label: string }[] = [
    { id: 'translate', label: '✥ 移动' },
    { id: 'rotate', label: '⟳ 旋转' },
    { id: 'scale', label: '⤢ 缩放' },
  ]
  if (!selectedId) return null
  return (
    <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-2xl bg-white/90 p-1.5 shadow-panel backdrop-blur">
      {modes.map((mm) => (
        <button
          key={mm.id}
          onClick={() => setMode(mm.id)}
          className={`rounded-xl px-3 py-1.5 text-xs transition-colors ${mode === mm.id ? 'bg-studio-ink text-white' : 'text-studio-sub hover:bg-studio-bg'}`}
        >
          {mm.label}
        </button>
      ))}
      <span className="mx-1 h-4 w-px bg-studio-line" />
      <button onClick={toggleSnap} className={`rounded-xl px-3 py-1.5 text-xs ${snap ? 'bg-studio-accentSoft text-studio-accent' : 'text-studio-sub hover:bg-studio-bg'}`}>
        吸附 {snap ? '开' : '关'}
      </button>
    </div>
  )
}

function WebGLWarning() {
  useEffect(() => {
    try {
      const c = document.createElement('canvas')
      if (!c.getContext('webgl2') && !c.getContext('webgl')) throw new Error()
    } catch {
      useStudio.getState().notify('当前浏览器不支持 WebGL，无法显示 3D 场景，请更换 Chrome/Edge 最新版')
    }
  }, [])
  return null
}

export default function App() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-studio-bg font-sans text-studio-ink">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-studio-line bg-studio-panel px-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-studio-ink text-white">📷</div>
        <div>
          <div className="text-sm font-bold leading-tight">光影棚 StudioLite</div>
          <div className="text-[10px] text-studio-sub">3D 虚拟摄影棚 · 摆放 · 调光 · 取景 · AI 生成</div>
        </div>
        <div className="ml-auto hidden text-[11px] text-studio-sub sm:block">
          拖拽旋转视角 · 滚轮缩放 · 点击对象编辑
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <LeftPanel />
        <main className="relative min-w-0 flex-1">
          <Viewport />
          <AspectOverlay />
          <ModeToolbar />
          <div className="absolute left-3 top-3 rounded-lg bg-white/80 px-2.5 py-1 text-[11px] text-studio-sub shadow backdrop-blur md:hidden">
            📱 移动端可旋转浏览，编辑请使用电脑
          </div>
        </main>
        <RightPanel />
      </div>
      <Toast />
      <WebGLWarning />
    </div>
  )
}
