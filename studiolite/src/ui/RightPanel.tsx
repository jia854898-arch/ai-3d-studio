import { useState } from 'react'
import { useStudio } from '../store'
import { BACKDROP_COLORS, CAMERA_PRESETS, LIGHT_PRESETS } from '../types'
import type { TransformMode } from '../types'

type Tab = 'object' | 'light' | 'camera'

const SWATCHES = ['#e8c8b8', '#dfe6e3', '#2e3440', '#c0392b', '#7fa886', '#e6a93c', '#b5714f', '#4a4458', '#e8e2d6', '#8d6e63', '#ffffff', '#111111']

function Slider({ label, value, min, max, step, unit, onChange }: { label: string; value: number; min: number; max: number; step: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <label className="block text-xs text-studio-sub">
      <div className="mb-1 flex justify-between">
        <span>{label}</span>
        <span className="text-studio-ink">{value}{unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="studio-range w-full" />
    </label>
  )
}

export default function RightPanel() {
  const [tab, setTab] = useState<Tab>('object')
  const selectedId = useStudio((s) => s.selectedId)
  const tabs: { id: Tab; label: string }[] = [
    { id: 'object', label: '对象' },
    { id: 'light', label: '灯光' },
    { id: 'camera', label: '相机' },
  ]

  return (
    <aside className="hidden md:flex w-80 shrink-0 flex-col border-l border-studio-line bg-studio-panel">
      <div className="flex border-b border-studio-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 py-2.5 text-sm transition-colors ${tab === t.id ? 'text-studio-accent font-semibold border-b-2 border-studio-accent' : 'text-studio-sub hover:text-studio-ink'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'object' && <ObjectTab hasSelection={!!selectedId} />}
        {tab === 'light' && <LightTab />}
        {tab === 'camera' && <CameraTab />}
      </div>
    </aside>
  )
}

function ObjectTab({ hasSelection }: { hasSelection: boolean }) {
  const obj = useStudio((s) => s.objects.find((o) => o.id === s.selectedId))
  const updateObject = useStudio((s) => s.updateObject)
  const removeObject = useStudio((s) => s.removeObject)
  const addObject = useStudio((s) => s.addObject)
  const mode = useStudio((s) => s.mode)
  const setMode = useStudio((s) => s.setMode)
  const snap = useStudio((s) => s.snap)
  const toggleSnap = useStudio((s) => s.toggleSnap)

  if (!hasSelection || !obj)
    return (
      <div className="mt-8 text-center text-xs leading-relaxed text-studio-sub">
        <div className="text-3xl">👆</div>
        <p className="mt-2">点击场景中的对象进行编辑</p>
        <p className="mt-1">支持拖拽移动 · 旋转 · 缩放<br />Delete 键删除选中对象</p>
      </div>
    )

  const modes: { id: TransformMode; label: string }[] = [
    { id: 'translate', label: '移动' },
    { id: 'rotate', label: '旋转' },
    { id: 'scale', label: '缩放' },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="text-sm font-semibold text-studio-ink">{obj.name}</div>
        <div className="text-[11px] text-studio-sub">{obj.kind === 'asset' ? '素材库对象' : obj.kind === 'model' ? 'AI 生成模型' : '贴图展示卡'}</div>
      </div>

      <div className="flex gap-1.5">
        {modes.map((mm) => (
          <button
            key={mm.id}
            onClick={() => setMode(mm.id)}
            className={`flex-1 rounded-lg py-1.5 text-xs transition-colors ${mode === mm.id ? 'bg-studio-ink text-white' : 'bg-studio-bg text-studio-sub hover:bg-studio-line'}`}
          >
            {mm.label}
          </button>
        ))}
      </div>

      <label className="flex items-center justify-between text-xs text-studio-sub">
        网格吸附（0.25m）
        <button onClick={toggleSnap} className={`h-5 w-9 rounded-full transition-colors ${snap ? 'bg-studio-accent' : 'bg-studio-line'}`}>
          <span className={`block h-4 w-4 rounded-full bg-white shadow transition-transform ${snap ? 'translate-x-4.5 ml-0.5' : 'ml-0.5'}`} style={{ transform: snap ? 'translateX(16px)' : 'none' }} />
        </button>
      </label>

      <Slider label="旋转角度" value={Math.round((obj.rotationY * 180) / Math.PI)} min={-180} max={180} step={5} unit="°" onChange={(v) => updateObject(obj.id, { rotationY: (v * Math.PI) / 180 })} />
      <Slider label="缩放" value={Number(obj.scale.toFixed(2))} min={0.2} max={3} step={0.05} unit="×" onChange={(v) => updateObject(obj.id, { scale: v })} />
      <Slider label="左右位置 X" value={Number(obj.position[0].toFixed(2))} min={-2.5} max={2.5} step={0.05} unit="m" onChange={(v) => updateObject(obj.id, { position: [v, 0, obj.position[2]] })} />
      <Slider label="前后位置 Z" value={Number(obj.position[2].toFixed(2))} min={-2.5} max={2.5} step={0.05} unit="m" onChange={(v) => updateObject(obj.id, { position: [obj.position[0], 0, v] })} />

      {obj.kind === 'asset' && (
        <div>
          <div className="mb-1.5 text-xs text-studio-sub">材质颜色</div>
          <div className="flex flex-wrap gap-1.5">
            {SWATCHES.map((c) => (
              <button
                key={c}
                onClick={() => updateObject(obj.id, { color: c })}
                className={`h-6 w-6 rounded-full border-2 transition-transform hover:scale-110 ${obj.color === c ? 'border-studio-ink' : 'border-white shadow'}`}
                style={{ background: c }}
              />
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-2 pt-1">
        <button
          onClick={() => addObject({ kind: obj.kind, name: obj.name, assetId: obj.assetId, modelUrl: obj.modelUrl, image: obj.image, color: obj.color, position: [obj.position[0] + 0.4, 0, obj.position[2] + 0.2] })}
          className="flex-1 rounded-lg bg-studio-bg py-2 text-xs text-studio-ink hover:bg-studio-line"
        >
          复制一件
        </button>
        <button onClick={() => removeObject(obj.id)} className="flex-1 rounded-lg bg-red-50 py-2 text-xs text-red-600 hover:bg-red-100">
          删除
        </button>
      </div>
    </div>
  )
}

function LightTab() {
  const lights = useStudio((s) => s.lights)
  const setLights = useStudio((s) => s.setLights)
  const backdrop = useStudio((s) => s.backdrop)
  const setBackdrop = useStudio((s) => s.setBackdrop)

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-1.5 text-xs text-studio-sub">灯光预设</div>
        <div className="grid grid-cols-2 gap-1.5">
          {Object.entries(LIGHT_PRESETS).map(([id, p]) => (
            <button
              key={id}
              onClick={() => setLights({ preset: id, ambient: p.ambient })}
              className={`rounded-lg py-2 text-xs transition-colors ${lights.preset === id ? 'bg-studio-ink text-white' : 'bg-studio-bg text-studio-sub hover:bg-studio-line'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <Slider label="灯光亮度" value={lights.intensity} min={0.2} max={2} step={0.05} unit="×" onChange={(v) => setLights({ intensity: v })} />
      <Slider label="色温" value={lights.temperature} min={2500} max={7500} step={100} unit="K" onChange={(v) => setLights({ temperature: v })} />
      <Slider label="环境光" value={lights.ambient} min={0} max={1} step={0.05} onChange={(v) => setLights({ ambient: v })} />

      <div className="border-t border-studio-line pt-3">
        <div className="mb-1.5 text-xs text-studio-sub">背景纸颜色</div>
        <div className="flex gap-2">
          {BACKDROP_COLORS.map((b) => (
            <button
              key={b.color}
              title={b.label}
              onClick={() => setBackdrop({ color: b.color })}
              className={`h-8 flex-1 rounded-lg border-2 transition-transform hover:scale-105 ${backdrop.color === b.color ? 'border-studio-accent' : 'border-transparent shadow'}`}
              style={{ background: b.color }}
            />
          ))}
        </div>
        <div className="mt-3 mb-1.5 text-xs text-studio-sub">地面质感</div>
        <div className="flex gap-1.5">
          {(['matte', 'glossy'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setBackdrop({ floor: f })}
              className={`flex-1 rounded-lg py-1.5 text-xs ${backdrop.floor === f ? 'bg-studio-ink text-white' : 'bg-studio-bg text-studio-sub hover:bg-studio-line'}`}
            >
              {f === 'matte' ? '哑光纸面' : '亮面反光'}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function CameraTab() {
  const camera = useStudio((s) => s.camera)
  const setCamera = useStudio((s) => s.setCamera)
  const jumpCamera = useStudio((s) => s.jumpCamera)
  const requestCapture = useStudio((s) => s.requestCapture)
  const [capturing, setCapturing] = useState(false)

  const shoot = (res: '1080' | '4k') => {
    setCapturing(true)
    setTimeout(() => {
      requestCapture(res)
      setTimeout(() => setCapturing(false), 600)
    }, 50)
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-1.5 text-xs text-studio-sub">机位预设</div>
        <div className="grid grid-cols-2 gap-1.5">
          {Object.entries(CAMERA_PRESETS).map(([id, p]) => (
            <button key={id} onClick={() => jumpCamera(p.pos, p.fov)} className="rounded-lg bg-studio-bg py-2 text-xs text-studio-sub hover:bg-studio-line hover:text-studio-ink">
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <Slider label="镜头焦距（FOV）" value={camera.fov} min={18} max={65} step={1} unit="°" onChange={(v) => setCamera({ fov: v })} />
      <div>
        <div className="mb-1.5 text-xs text-studio-sub">取景比例</div>
        <div className="flex gap-1.5">
          {(['free', '1:1', '4:3', '16:9', '3:4'] as const).map((a) => (
            <button
              key={a}
              onClick={() => setCamera({ aspect: a })}
              className={`flex-1 rounded-lg py-1.5 text-xs ${camera.aspect === a ? 'bg-studio-ink text-white' : 'bg-studio-bg text-studio-sub hover:bg-studio-line'}`}
            >
              {a === 'free' ? '自由' : a}
            </button>
          ))}
        </div>
      </div>
      <div className="border-t border-studio-line pt-4">
        <div className="mb-2 text-xs text-studio-sub">拍照导出</div>
        <div className="flex gap-2">
          <button onClick={() => shoot('1080')} disabled={capturing} className="flex-1 rounded-xl bg-studio-accent py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            📷 1080P
          </button>
          <button onClick={() => shoot('4k')} disabled={capturing} className="flex-1 rounded-xl bg-studio-ink py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            📸 4K
          </button>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-studio-sub">按当前机位与取景比例离屏高清渲染，自动下载 PNG。</p>
      </div>
    </div>
  )
}
