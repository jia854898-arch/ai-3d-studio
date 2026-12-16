import { create } from 'zustand'
import type { BackdropState, CameraSettings, LightState, StudioObject, SavedScene, TransformMode, Vec3 } from './types'
import { MAX_OBJECTS } from './types'

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

const SCENES_KEY = 'studiolite.scenes.v1'

function readScenes(): Record<string, SavedScene> {
  try {
    return JSON.parse(localStorage.getItem(SCENES_KEY) || '{}')
  } catch {
    return {}
  }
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
  cameraJump: { pos: Vec3; fov: number; stamp: number } | null

  addObject: (partial: Omit<StudioObject, 'id' | 'position' | 'rotationY' | 'scale'> & { position?: Vec3 }) => string | null
  updateObject: (id: string, patch: Partial<StudioObject>) => void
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
  jumpCamera: (pos: Vec3, fov: number) => void
  notify: (msg: string | null) => void
  clearScene: () => void
  loadSceneData: (s: SavedScene) => void
}

let placeCount = 0

export const useStudio = create<StudioState>((set, get) => ({
  objects: [],
  selectedId: null,
  mode: 'translate',
  snap: true,
  lights: { preset: 'classic', intensity: 1, temperature: 5500, ambient: 0.55 },
  backdrop: { color: '#f2efe9', floor: 'matte' },
  camera: { fov: 35, aspect: 'free' },
  capture: null,
  toast: null,
  orbitEnabled: true,
  cameraJump: null,

  addObject: (partial) => {
    if (get().objects.length >= MAX_OBJECTS) {
      get().notify(`场景对象已达上限（${MAX_OBJECTS} 件）`)
      return null
    }
    const angle = (placeCount++ % 8) * ((Math.PI * 2) / 8)
    const r = placeCount % 3 === 1 ? 0.9 : 0
    const obj: StudioObject = {
      id: uid(),
      rotationY: 0,
      scale: 1,
      position: [Math.sin(angle) * r, 0, Math.cos(angle) * r - 0.2],
      ...partial,
    }
    set((s) => ({ objects: [...s.objects, obj], selectedId: obj.id }))
    return obj.id
  },
  updateObject: (id, patch) =>
    set((s) => ({ objects: s.objects.map((o) => (o.id === id ? { ...o, ...patch } : o)) })),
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
  jumpCamera: (pos, fov) => set({ cameraJump: { pos, fov, stamp: Date.now() } }),
  notify: (toast) => set({ toast }),
  clearScene: () => set({ objects: [], selectedId: null }),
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
