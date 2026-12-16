import { useRef, useState } from 'react'
import { ASSETS, ASSET_GROUPS } from '../catalog'
import { useStudio, listScenes, saveScene, deleteScene } from '../store'
import { createTask, pollTask, resizeToDataUrl, type TaskStatus } from '../services/ai'

type Tab = 'assets' | 'ai' | 'scenes'

export default function LeftPanel() {
  const [tab, setTab] = useState<Tab>('assets')
  const [group, setGroup] = useState('全部')
  const addObject = useStudio((s) => s.addObject)
  const notify = useStudio((s) => s.notify)

  const tabs: { id: Tab; label: string }[] = [
    { id: 'assets', label: '素材库' },
    { id: 'ai', label: 'AI 生成' },
    { id: 'scenes', label: '场景' },
  ]

  return (
    <aside className="hidden md:flex w-72 shrink-0 flex-col border-r border-studio-line bg-studio-panel">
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

      {tab === 'assets' && (
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex flex-wrap gap-1.5 p-3 pb-1">
            {['全部', ...ASSET_GROUPS].map((g) => (
              <button
                key={g}
                onClick={() => setGroup(g)}
                className={`rounded-full px-2.5 py-1 text-xs transition-colors ${group === g ? 'bg-studio-ink text-white' : 'bg-studio-bg text-studio-sub hover:bg-studio-line'}`}
              >
                {g}
              </button>
            ))}
          </div>
          <div className="grid flex-1 grid-cols-3 content-start gap-2 overflow-y-auto p-3">
            {ASSETS.filter((a) => group === '全部' || a.group === group).map((a) => (
              <button
                key={a.id}
                title={`${a.name}（${a.group}）`}
                onClick={() => {
                  const id = addObject({ kind: 'asset', assetId: a.id, name: a.name, color: a.defaultColor })
                  if (id) notify(`「${a.name}」已放在画面中心`)
                }}
                className="group flex flex-col items-center gap-1 rounded-xl border border-studio-line bg-studio-bg px-1 py-2.5 transition-all hover:border-studio-accent hover:shadow-panel"
              >
                <span className="text-xl transition-transform group-hover:scale-110">{a.emoji}</span>
                <span className="w-full truncate text-center text-[10px] text-studio-ink">{a.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === 'ai' && <AiTab />}
      {tab === 'scenes' && <ScenesTab />}
    </aside>
  )
}

function AiTab() {
  const [preview, setPreview] = useState<string | null>(null)
  const [fileName, setFileName] = useState('')
  const [sub, setSub] = useState<'low' | 'medium' | 'high'>('medium')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [failed, setFailed] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const addObject = useStudio((s) => s.addObject)
  const notify = useStudio((s) => s.notify)

  const onFile = async (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return notify('请选择图片文件')
    setFailed(null)
    const dataUrl = await resizeToDataUrl(file)
    setPreview(dataUrl)
    setFileName(file.name)
  }

  const addAsCard = () => {
    if (!preview) return
    addObject({ kind: 'card', name: '贴图展示卡', image: preview })
    notify('已作为贴图展示卡放在画面中心')
  }

  const generate = async () => {
    if (!preview || busy) return
    setBusy(true)
    setFailed(null)
    setProgress('正在创建生成任务…')
    try {
      const res = await createTask(preview, sub)
      if (!res.ok) {
        if (res.code === 'NO_KEY') {
          setFailed('服务端未配置豆包 API Key，已切换为贴图展示卡')
          addAsCard()
        } else {
          setFailed(res.error || '生成失败')
        }
        return
      }
      notify('AI 生成任务已提交，通常需要几分钟，可先继续摆场景')
      setProgress('任务排队中…')
      const final = await pollTask(res.taskId!, (s: TaskStatus, elapsed: number) => {
        const min = Math.floor(elapsed / 60000)
        const sec = Math.floor((elapsed % 60000) / 1000)
        setProgress(`模型生成中 ${s.status === 'running' ? '· 渲染中' : '· 排队'}（${min}分${sec}秒）`)
      })
      if (final.fileUrl) {
        addObject({ kind: 'model', name: fileName.replace(/\.[^.]+$/, '') || 'AI 产品', modelUrl: final.fileUrl })
        notify('AI 3D 模型已放入场景')
      } else {
        setFailed('任务成功但未返回模型文件')
      }
    } catch (e) {
      setFailed((e as Error).message)
    } finally {
      setBusy(false)
      setProgress('')
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-3">
      <p className="text-xs leading-relaxed text-studio-sub">
        上传一张产品图，由豆包 3D 视觉模型生成带纹理的立体模型并放入摄影棚。生成需几分钟；失败时可降级为贴图展示卡。
      </p>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          onFile(e.dataTransfer.files?.[0])
        }}
        className="flex h-40 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-studio-line bg-studio-bg transition-colors hover:border-studio-accent"
      >
        {preview ? (
          <img src={preview} alt="产品参考图" className="max-h-full max-w-full object-contain" />
        ) : (
          <div className="text-center text-studio-sub">
            <div className="text-3xl">🖼️</div>
            <div className="mt-1 text-xs">点击或拖入产品图（png/jpg/webp）</div>
          </div>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />

      <label className="flex items-center justify-between text-xs text-studio-sub">
        模型精度
        <select value={sub} onChange={(e) => setSub(e.target.value as any)} className="rounded-lg border border-studio-line bg-white px-2 py-1 text-xs text-studio-ink">
          <option value="low">低（快速）</option>
          <option value="medium">中（推荐）</option>
          <option value="high">高（较慢）</option>
        </select>
      </label>

      <button
        onClick={generate}
        disabled={!preview || busy}
        className="rounded-xl bg-studio-accent py-2.5 text-sm font-semibold text-white transition-opacity disabled:opacity-40"
      >
        {busy ? '生成中…' : '✨ 生成 3D 模型'}
      </button>

      {busy && progress && (
        <div className="rounded-xl bg-studio-accentSoft p-3 text-xs text-studio-accent">
          <div className="mb-1.5 font-semibold">{progress}</div>
          <div className="h-1 overflow-hidden rounded bg-white/70">
            <div className="h-full w-1/3 animate-pulse rounded bg-studio-accent" />
          </div>
          <div className="mt-1.5 text-[11px] opacity-80">可关闭面板继续编辑，完成后自动放入场景</div>
        </div>
      )}

      {failed && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {failed}
          <button onClick={addAsCard} className="mt-2 block rounded-lg bg-studio-ink px-3 py-1.5 text-white">
            改用贴图展示卡
          </button>
        </div>
      )}
    </div>
  )
}

function ScenesTab() {
  const [name, setName] = useState('')
  const [version, setVersion] = useState(0)
  const loadSceneData = useStudio((s) => s.loadSceneData)
  const clearScene = useStudio((s) => s.clearScene)
  const notify = useStudio((s) => s.notify)
  const scenes = listScenes()

  return (
    <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-3">
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="场景名称"
          className="min-w-0 flex-1 rounded-lg border border-studio-line bg-studio-bg px-2.5 py-1.5 text-sm outline-none focus:border-studio-accent"
        />
        <button
          onClick={() => {
            if (!name.trim()) return notify('请先输入场景名称')
            saveScene(name.trim())
            setName('')
            setVersion((v) => v + 1)
          }}
          className="rounded-lg bg-studio-ink px-3 py-1.5 text-sm text-white"
        >
          保存
        </button>
      </div>
      {scenes.length === 0 && <p className="mt-4 text-center text-xs text-studio-sub">暂无已保存场景（存于本浏览器）</p>}
      {scenes.map((s) => (
        <div key={s.name + s.updatedAt} className="flex items-center gap-2 rounded-xl border border-studio-line bg-studio-bg p-2.5">
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm text-studio-ink">{s.name}</div>
            <div className="text-[11px] text-studio-sub">
              {s.objects.filter((o) => o.kind !== 'light').length} 件对象 · {new Date(s.updatedAt).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>
          <button
            onClick={() => {
              loadSceneData(s)
              notify(`已加载场景「${s.name}」`)
            }}
            className="rounded-lg bg-studio-accentSoft px-2.5 py-1 text-xs text-studio-accent"
          >
            加载
          </button>
          <button
            onClick={() => {
              deleteScene(s.name)
              setVersion((v) => v + 1)
            }}
            className="rounded-lg px-1.5 py-1 text-xs text-studio-sub hover:text-red-600"
          >
            删除
          </button>
        </div>
      ))}
      <button
        onClick={() => {
          clearScene()
          notify('已清空产品道具（保留灯具）')
        }}
        className="mt-2 rounded-lg border border-studio-line py-1.5 text-xs text-studio-sub hover:border-red-300 hover:text-red-600"
      >
        清空当前场景
      </button>
      <p className="mt-1 text-[11px] leading-relaxed text-studio-sub">注：AI 生成的模型链接 7 天后过期，长期保存请导出照片。</p>
      <span className="hidden">{version}</span>
    </div>
  )
}
