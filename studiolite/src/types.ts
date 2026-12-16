export type Vec3 = [number, number, number]
export type ObjectKind = 'asset' | 'model' | 'card'
export type TransformMode = 'translate' | 'rotate' | 'scale'
export type Aspect = 'free' | '1:1' | '4:3' | '16:9' | '3:4'

export interface StudioObject {
  id: string
  kind: ObjectKind
  name: string
  assetId?: string
  modelUrl?: string
  image?: string
  color?: string
  position: Vec3
  rotationY: number
  scale: number
}

export interface LightState {
  preset: string
  intensity: number
  temperature: number
  ambient: number
}

export interface BackdropState {
  color: string
  floor: 'matte' | 'glossy'
}

export interface CameraSettings {
  fov: number
  aspect: Aspect
}

export interface SavedScene {
  name: string
  updatedAt: number
  objects: StudioObject[]
  lights: LightState
  backdrop: BackdropState
  camera: CameraSettings
}

export const LIGHT_PRESETS: Record<string, { key: [number, number, number]; fill: [number, number, number]; rim: number; ambient: number; label: string }> = {
  classic: { key: [3.2, 5.5, 3.5], fill: [-4, 2.5, 4], rim: 5, ambient: 0.55, label: '经典棚拍' },
  rembrandt: { key: [4.5, 6, 1.5], fill: [-3, 2, 4.5], rim: 6.5, ambient: 0.3, label: '伦勃朗' },
  butterfly: { key: [0, 6.5, 4.5], fill: [0, 1.5, 6], rim: 4, ambient: 0.5, label: '蝴蝶光' },
  neon: { key: [4, 4, -4], fill: [-5, 2, 2], rim: 8, ambient: 0.22, label: '霓虹氛围' },
}

export const BACKDROP_COLORS = [
  { color: '#f2efe9', label: '米白' },
  { color: '#d9d6d0', label: '浅灰' },
  { color: '#9aa3a0', label: '灰绿' },
  { color: '#c9a88a', label: '驼色' },
  { color: '#8d99ae', label: '雾蓝' },
  { color: '#2b2b30', label: '墨黑' },
]

export const CAMERA_PRESETS: Record<string, { pos: Vec3; fov: number; label: string }> = {
  front: { pos: [0, 1.1, 4.2], fov: 35, label: '正面' },
  angle45: { pos: [3, 1.6, 3], fov: 35, label: '45°' },
  top: { pos: [0, 4.2, 1.6], fov: 40, label: '俯拍' },
  low: { pos: [0, 0.45, 3.6], fov: 50, label: '低角度' },
}

export const MAX_OBJECTS = 30
