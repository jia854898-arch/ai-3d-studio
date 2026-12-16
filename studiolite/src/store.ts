import { create } from 'zustand'
import type { BackdropState, CameraSettings, FixtureKind, LightState, StudioObject, SavedScene, TransformMode, Vec3 } from './types'
import { LIGHT_PRESETS, MAX_LIGHTS, MAX_OBJECTS, aimAtCenter } from './types'

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

const SCENES_KEY = 'studiolite.scenes.v1'

function readScenes(): Record<string, SavedScene> {
  try {
    return JSON.parse(localStorage.getItem(SCENES_KEY) || '{}')
  } catch {
    return {}
  }
}

export function defaultLights(preset = 'classic'): StudioObject[] {
  const rig = LIGHT_PRESETS[preset] || LIGHT_PRESETS.classic
  return rig.fixtures.map((f, i) => ({
    id: uid(),
    kind: 'light' as const,
    name: ['主光柔光箱', '辅光柔光箱', '轮廓桶灯'][i] || '摄影灯',
    position: f.position,
    rotationY: f.rotationY,
    scale: 1,
    light: { fixture: f.fixture, pitch: f.pitch, intensity: f.intensity, temperature: f.temperature, castShadow: f.castShadow },
  }))
}

/** 最近放置产品的中心点：机位预设的拍摄目标 */
export function productCenter(objects: StudioObject[]): Vec3 {
  const last = [...objects].reverse().find((o) => o.kind !== 'light')
  if (!last) return [0, 0.45, 0]
  return [last.position[0], last.position[1] + 0.28 * last.scale, last.position[2]]
}

export interface CaptureRequest {
  resolution: '1080' | '4k'
  stamp: number
}

interface StudioState {
  objects: StudioObject[]
  selectedId: string | null
  mode: TransformMode
  snap: boolean
  lights: LightState
  backdrop: BackdropState
  camera: CameraSettings
  capture: CaptureRequest | null
  toast: string | null
  orbitEnabled: boolean
  cameraJump: { pos: Vec3; fov: number; target: Vec3; stamp: number } | null

  addObject: (partial: Omit<StudioObject, 'id' | 'position' | 'rotationY' | 'scale'> & { position?: Vec3 }) => string | null
  addLight: (fixture: FixtureKind) => void
  applyRig: (preset: string) => void
  updateObject: (id: string, patch: Partial<StudioObject>) => void
  updateLight: (id: string, patch: Partial<NonNullable<StudioObject['light']>>) => void
  removeObject: (id: string) => void
  select: (id: string | null) => void
  setMode: (m: TransformMode) => void
  toggleSnap: () => void
  setLights: (patch: Partial<LightState>) => void
  setBackdrop: (patch: Partial<BackdropState>) => void
  setCamera: (patch: Partial<CameraSettings>) => void
  requestCapture: (resolution: '1080' | '4k') => void
  clearCapture: () => void
  setOrbitEnabled: (v: boolean) => void
  jumpCamera: (offset: Vec3, fov: number) => void
  notify: (msg: string | null) => void
  clearScene: () => void
  loadSceneData: (s: SavedScene) => void
}

export const useStudio = create<StudioState>((set, get) => ({
  objects: defaultLights('classic'),
  selectedId: null,
  mode: 'translate',
  snap: true,
  lights: { preset: 'classic', intensity: 1, temperature: 5500, ambient: 0.45 },
  backdrop: { mode: 'cyclorama', color: '#f2efe9', floor: 'matte' },
  camera: { fov: 35, aspect: 'free' },
  capture: null,
  toast: null,
  orbitEnabled: true,
  cameraJump: null,

  addObject: (partial) => {
    const s = get()
    const isLight = partial.kind === 'light'
    const count = (kind: boolean) => s.objects.filter((o) => (kind ? o.kind === 'light' : o.kind !== 'light')).length
    if (isLight ? count(true) >= MAX_LIGHTS : count(false) >= MAX_OBJECTS) {
      s.notify(isLight ? `灯具已达上限（${MAX_LIGHTS} 盏）` : `场景对象已达上限（${MAX_OBJECTS} 件）`)
      return null
    }
    const obj: StudioObject = {
      id: uid(),
      rotationY: 0,
      scale: 1,
      // 产品/道具/卡片一律放在画面正中心
      position: [0, 0, 0],
      ...partial,
    }
    set((st) => ({ objects: [...st.objects, obj], selectedId: obj.id }))
    return obj.id
  },

  addLight: (fixture) => {
    const s = get()
    if (s.objects.filter((o) => o.kind === 'light').length >= MAX_LIGHTS) {
      s.notify(`灯具已达上限（${MAX_LIGHTS} 盏）`)
      return
    }
    const pos: Vec3 = fixture === 'softbox' ? [3.2, 0, 0.6] : [0, 0, -3.2]
    const aim = aimAtCenter(pos, fixture)
    const obj: StudioObject = {
      id: uid(),
      kind: 'light',
      name: fixture === 'softbox' ? '柔光箱灯' : '桶灯',
      position: pos,
      rotationY: aim.rotationY,
      scale: 1,
      light: { fixture, pitch: aim.pitch, intensity: 1, temperature: 5500, castShadow: false },
    }
    set((st) => ({ objects: [...st.objects, obj], selectedId: obj.id }))
    s.notify('已添加摄影灯，拖动灯架改变位置，旋转/俯仰改变照射方向')
  },

  applyRig: (preset) => {
    const rig = LIGHT_PRESETS[preset]
    if (!rig) return
    const lights = defaultLights(preset)
    set((s) => ({
      objects: [...lights, ...s.objects.filter((o) => o.kind !== 'light')],
      lights: { ...s.lights, preset, ambient: rig.ambient },
      selectedId: null,
    }))
    get().notify(`已应用「${rig.label}」灯位`)
  },

  updateObject: (id, patch) =>
    set((s) => ({ objects: s.objects.map((o) => (o.id === id ? { ...o, ...patch } : o)) })),
  updateLight: (id, patch) =>
    set((s) => ({ objects: s.objects.map((o) => (o.id === id && o.light ? { ...o, light: { ...o.light, ...patch } } : o)) })),
  removeObject: (id) =>
    set((s) => ({
      objects: s.objects.filter((o) => o.id !== id),
      selectedId: s.selectedId === id ? null : s.selectedId,
    })),
  select: (id) => set({ selectedId: id }),
  setMode: (mode) => set({ mode }),
  toggleSnap: () => set((s) => ({ snap: !s.snap })),
  setLights: (patch) => set((s) => ({ lights: { ...s.lights, ...patch } })),
  setBackdrop: (patch) => set((s) => ({ backdrop: { ...s.backdrop, ...patch } })),
  setCamera: (patch) => set((s) => ({ camera: { ...s.camera, ...patch } })),
  requestCapture: (resolution) => set({ capture: { resolution, stamp: Date.now() } }),
  clearCapture: () => set({ capture: null }),
  setOrbitEnabled: (orbitEnabled) => set({ orbitEnabled }),
  jumpCamera: (offset, fov) => {
    const target = productCenter(get().objects)
    const pos: Vec3 = [target[0] + offset[0], Math.max(0.05, target[1] + offset[1]), target[2] + offset[2]]
    set({ cameraJump: { pos, fov, target, stamp: Date.now() } })
  },
  notify: (toast) => set({ toast }),
  clearScene: () => set((s) => ({ objects: s.objects.filter((o) => o.kind === 'light'), selectedId: null })),
  loadSceneData: (sc) =>
    set({ objects: sc.objects, lights: sc.lights, backdrop: sc.backdrop, camera: sc.camera, selectedId: null }),
}))

export function listScenes(): SavedScene[] {
  return Object.values(readScenes()).sort((a, b) => b.updatedAt - a.updatedAt)
}

export function saveScene(name: string) {
  const s = useStudio.getState()
  const scenes = readScenes()
  scenes[name] = {
    name,
    updatedAt: Date.now(),
    objects: s.objects,
    lights: s.lights,
    backdrop: s.backdrop,
    camera: s.camera,
  }
  try {
    localStorage.setItem(SCENES_KEY, JSON.stringify(scenes))
    s.notify(`场景「${name}」已保存`)
  } catch {
    s.notify('保存失败：本地存储空间不足，请删除旧场景或减少 AI 生成对象')
  }
}

export function deleteScene(name: string) {
  const scenes = readScenes()
  delete scenes[name]
  localStorage.setItem(SCENES_KEY, JSON.stringify(scenes))
}
