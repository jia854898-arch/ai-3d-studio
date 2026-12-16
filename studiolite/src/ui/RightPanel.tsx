import { useState } from 'react'
import { useStudio } from '../store'
import { BACKDROP_COLORS, CAMERA_PRESETS, LIGHT_PRESETS } from '../types'
import type { StudioObject, TransformMode } from '../types'

type Tab = 'object' | 'light' | 'backdrop' | 'camera'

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

function Toggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange} className={`h-5 w-9 shrink-0 rounded-full transition-colors ${on ? 'bg-studio-accent' : 'bg-studio-line'}`}>
      <span className="ml-0.5 block h-4 w-4 rounded-full bg-white shadow" style={{ transform: on ? 'translateX(16px)' : 'none' }} />
    </button>
  )
}

export default function RightPanel() {
  const [tab, setTab] = useState<Tab>('object')
  const selectedId = useStudio((s) => s.selectedId)
  const tabs: { id: Tab; label: string }[] = [
    { id: 'object', label: '对象' },
    { id: 'light', label: '灯光' },
    { id: 'backdrop', label: '背景' },
    { id: 'camera', label: '相机' },
  ]

  return (
    <aside className="hidden md:flex w-80 shrink-0 flex-col border-l border-studio-line bg-studio-panel">
      <div className="flex border-b border-studio-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 py-2.5 text-[13px] transition-colors ${tab === t.id ? 'text-studio-accent font-semibold border-b-2 border-studio-accent' : 'text-studio-sub hover:text-studio-ink'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'object' && <ObjectTab hasSelection={!!selectedId} />}
        {tab === 'light' && <LightTab />}
        {tab === 'backdrop' && <BackdropTab />}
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
        <p className="mt-2">点击场景中的产品或灯具进行编辑</p>
        <p className="mt-1">产品支持上下左右拖拽摆放<br />灯具拖动改光位 · 旋转改照射方向<br />Delete 键删除选中对象</p>
      </div>
    )

  const isLight = obj.kind === 'light'
  const modes: { id: TransformMode; label: string }[] = [
    { id: 'translate', label: '移动' },
    { id: 'rotate', label: '旋转' },
    ...(isLight ? [] : [{ id: 'scale' as TransformMode, label: '缩放' }]),
  ]

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="text-sm font-semibold text-studio-ink">{obj.name}</div>
        <div className="text-[11px] text-studio-sub">{obj.kind === 'asset' ? '素材库对象' : obj.kind === 'model' ? 'AI 生成模型' : obj.kind === 'card' ? '贴图展示卡' : '实物摄影灯'}</div>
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
        网格吸附
        <Toggle on={snap} onChange={toggleSnap} />
      </label>

      <Slider label="左右位置 X" value={Number(obj.position[0].toFixed(2))} min={-4} max={4} step={0.05} unit="m" onChange={(v) => updateObject(obj.id, { position: [v, obj.position[1], obj.position[2]] })} />
      <Slider label="前后位置 Z" value={Number(obj.position[2].toFixed(2))} min={-4} max={4} step={0.05} unit="m" onChange={(v) => updateObject(obj.id, { position: [obj.position[0], obj.position[1], v] })} />
      <Slider label="离地高度 Y" value={Number(obj.position[1].toFixed(2))} min={0} max={3} step={0.05} unit="m" onChange={(v) => updateObject(obj.id, { position: [obj.position[0], v, obj.position[2]] })} />
      <Slider label="旋转角度" value={Math.round((obj.rotationY * 180) / Math.PI)} min={-180} max={180} step={5} unit="°" onChange={(v) => updateObject(obj.id, { rotationY: (v * Math.PI) / 180 })} />
      {!isLight && <Slider label="缩放" value={Number(obj.scale.toFixed(2))} min={0.2} max={3} step={0.05} unit="×" onChange={(v) => updateObject(obj.id, { scale: v })} />}

      {!isLight && obj.kind === 'asset' && (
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

      {!isLight && (
        <div className="flex gap-2 pt-1">
          <button
            onClick={() => addObject({ kind: obj.kind, name: obj.name, assetId: obj.assetId, modelUrl: obj.modelUrl, image: obj.image, color: obj.color, position: [obj.position[0] + 0.4, obj.position[1], obj.position[2] + 0.2] })}
            className="flex-1 rounded-lg bg-studio-bg py-2 text-xs text-studio-ink hover:bg-studio-line"
          >
            复制一件
          </button>
          <button onClick={() => removeObject(obj.id)} className="flex-1 rounded-lg bg-red-50 py-2 text-xs text-red-600 hover:bg-red-100">
            删除
          </button>
        </div>
      )}
    </div>
  )
}

function LightCard({ obj }: { obj: StudioObject }) {
  const selected = useStudio((s) => s.selectedId === obj.id)
  const select = useStudio((s) => s.select)
  const updateLight = useStudio((s) => s.updateLight)
  const removeObject = useStudio((s) => s.removeObject)
  const lp = obj.light!

  return (
    <div className={`rounded-xl border transition-colors ${selected ? 'border-studio-accent bg-studio-accentSoft/40' : 'border-studio-line bg-studio-bg'}`}>
      <button onClick={() => select(selected ? null : obj.id)} className="flex w-full items-center gap-2 px-3 py-2 text-left">
        <span className="text-base">{lp.fixture === 'softbox' ? '🔲' : '🔦'}</span>
        <span className="flex-1 truncate text-xs font-semibold text-studio-ink">{obj.name}</span>
        <span className="text-[10px] text-studio-sub">{lp.intensity.toFixed(1)}× · {lp.temperature}K</span>
        <span className={`text-[10px] ${selected ? 'rotate-180' : ''} text-studio-sub transition-transform`}>▾</span>
      </button>
      {selected && (
        <div className="flex flex-col gap-3 border-t border-studio-line px-3 py-3">
          <Slider label="灯头俯仰" value={Math.round((lp.pitch * 180) / Math.PI)} min={-60} max={80} step={2} unit="°" onChange={(v) => updateLight(obj.id, { pitch: (v * Math.PI) / 180 })} />
          <Slider label="亮度" value={Number(lp.intensity.toFixed(2))} min={0} max={3} step={0.05} unit="×" onChange={(v) => updateLight(obj.id, { intensity: v })} />
          <Slider label="色温" value={lp.temperature} min={2500} max={8000} step={100} unit="K" onChange={(v) => updateLight(obj.id, { temperature: v })} />
          <label className="flex items-center justify-between text-xs text-studio-sub">
            投射阴影
            <Toggle on={lp.castShadow} onChange={() => updateLight(obj.id, { castShadow: !lp.castShadow })} />
          </label>
          <button onClick={() => removeObject(obj.id)} className="rounded-lg bg-red-50 py-1.5 text-xs text-red-600 hover:bg-red-100">
            删除这盏灯
          </button>
        </div>
      )}
    </div>
  )
}

function LightTab() {
  const lights = useStudio((s) => s.lights)
  const setLights = useStudio((s) => s.setLights)
  const applyRig = useStudio((s) => s.applyRig)
  const addLight = useStudio((s) => s.addLight)
  const fixtures = useStudio((s) => s.objects.filter((o) => o.kind === 'light'))

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-1.5 text-xs text-studio-sub">打光预设（一键复位三盏灯位）</div>
        <div className="grid grid-cols-2 gap-1.5">
          {Object.entries(LIGHT_PRESETS).map(([id, p]) => (
            <button
              key={id}
              onClick={() => applyRig(id)}
              className={`rounded-lg py-2 text-xs transition-colors ${lights.preset === id ? 'bg-studio-ink text-white' : 'bg-studio-bg text-studio-sub hover:bg-studio-line'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs text-studio-sub">
          <span>灯具（点卡片编辑参数，场景中直接拖拽）</span>
          <span>{fixtures.length}/6</span>
        </div>
        <div className="flex flex-col gap-1.5">
          {fixtures.map((f) => (
            <LightCard key={f.id} obj={f} />
          ))}
        </div>
        <div className="mt-2 flex gap-1.5">
          <button onClick={() => addLight('softbox')} className="flex-1 rounded-lg bg-studio-accentSoft py-1.5 text-xs text-studio-accent hover:bg-orange-100">
            + 柔光箱
          </button>
          <button onClick={() => addLight('barrel')} className="flex-1 rounded-lg bg-studio-accentSoft py-1.5 text-xs text-studio-accent hover:bg-orange-100">
            + 桶灯
          </button>
        </div>
      </div>

      <Slider label="环境光（补底）" value={lights.ambient} min={0} max={1} step={0.05} onChange={(v) => setLights({ ambient: v })} />
      <p className="text-[11px] leading-relaxed text-studio-sub">提示：选中灯具后可用移动手柄把灯拖到任意位置（含抬高），旋转手柄改变照射方位，卡片内调俯仰。</p>
    </div>
  )
}

function BackdropTab() {
  const backdrop = useStudio((s) => s.backdrop)
  const setBackdrop = useStudio((s) => s.setBackdrop)

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-1.5 text-xs text-studio-sub">背景模式</div>
        <div className="flex gap-1.5">
          {(
            [
              ['infinite', '无限纯色'],
              ['cyclorama', '弧形天幕'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setBackdrop({ mode: id })}
              className={`flex-1 rounded-lg py-2 text-xs ${backdrop.mode === id ? 'bg-studio-ink text-white' : 'bg-studio-bg text-studio-sub hover:bg-studio-line'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-studio-sub">
          {backdrop.mode === 'infinite' ? '无影墙效果：画面只有产品与柔和落地影，颜色可任意自定义。' : '无缝弧形背景纸：地面平滑过渡到背景墙，可选地面质感。'}
        </p>
      </div>

      <div>
        <div className="mb-1.5 text-xs text-studio-sub">背景颜色</div>
        <div className="flex gap-2">
          {BACKDROP_COLORS.map((b) => (
            <button
              key={b.color}
              title={b.label}
              onClick={() => setBackdrop({ color: b.color })}
              className={`h-8 flex-1 rounded-lg border-2 transition-transform hover:scale-105 ${backdrop.color.toLowerCase() === b.color ? 'border-studio-accent' : 'border-transparent shadow'}`}
              style={{ background: b.color }}
            />
          ))}
        </div>
        <label className="mt-3 flex items-center justify-between rounded-xl border border-studio-line bg-studio-bg px-3 py-2.5 text-xs text-studio-sub">
          <span className="flex items-center gap-2">
            <input
              type="color"
              value={backdrop.color}
              onChange={(e) => setBackdrop({ color: e.target.value })}
              className="h-6 w-9 cursor-pointer rounded border-none bg-transparent p-0"
            />
            自定义任意颜色
          </span>
          <span className="font-mono text-[11px] text-studio-ink">{backdrop.color}</span>
        </label>
      </div>

      {backdrop.mode === 'cyclorama' && (
        <div>
          <div className="mb-1.5 text-xs text-studio-sub">地面质感</div>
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
      )}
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
        <div className="mb-1.5 text-xs text-studio-sub">机位预设（自动对准中心产品）</div>
        <div className="grid grid-cols-3 gap-1.5">
          {Object.entries(CAMERA_PRESETS).map(([id, p]) => (
            <button key={id} onClick={() => jumpCamera(p.offset, p.fov)} className="rounded-lg bg-studio-bg py-2 text-xs text-studio-sub hover:bg-studio-line hover:text-studio-ink">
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
        <div className="mb-2 text-xs text-studio-sub">拍照导出（自动隐藏灯具、保留光线）</div>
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
