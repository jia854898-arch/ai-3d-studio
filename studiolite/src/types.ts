export type Vec3 = [number, number, number]
export type ObjectKind = 'asset' | 'model' | 'card' | 'light'
export type TransformMode = 'translate' | 'rotate' | 'scale'
export type Aspect = 'free' | '1:1' | '4:3' | '16:9' | '3:4'
export type FixtureKind = 'softbox' | 'barrel'

export interface LightProps {
  fixture: FixtureKind
  /** 灯头俯仰角（弧度，正值向下） */
  pitch: number
  intensity: number
  temperature: number
  castShadow: boolean
}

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
  light?: LightProps
}

export interface LightState {
  preset: string
  intensity: number
  temperature: number
  ambient: number
}

export interface BackdropState {
  mode: 'infinite' | 'cyclorama'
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

/** 预设 = 三盏灯（主/辅/轮廓）的摆位与参数，仿 C4D 棚拍打光 */
export interface LightRig {
  label: string
  ambient: number
  fixtures: { position: Vec3; rotationY: number; pitch: number; intensity: number; temperature: number; castShadow: boolean; fixture: FixtureKind }[]
}

export const LIGHT_PRESETS: Record<string, LightRig> = {
  classic: {
    label: '经典三点',
    ambient: 0.45,
    fixtures: [
      { position: [2.6, 0, 2.4], rotationY: -0.82, pitch: 0.5, intensity: 1.4, temperature: 5500, castShadow: true, fixture: 'softbox' },
      { position: [-3.0, 0, 2.2], rotationY: 0.94, pitch: 0.32, intensity: 0.65, temperature: 5500, castShadow: false, fixture: 'softbox' },
      { position: [-1.8, 0, -2.8], rotationY: 2.6, pitch: -0.5, intensity: 1.1, temperature: 6500, castShadow: false, fixture: 'barrel' },
    ],
  },
  rembrandt: {
    label: '伦勃朗',
    ambient: 0.28,
    fixtures: [
      { position: [2.2, 0, 1.6], rotationY: -0.95, pitch: 0.72, intensity: 1.6, temperature: 5000, castShadow: true, fixture: 'softbox' },
      { position: [-3.4, 0, 2.6], rotationY: 0.92, pitch: 0.2, intensity: 0.35, temperature: 5000, castShadow: false, fixture: 'softbox' },
      { position: [2.6, 0, -2.6], rotationY: -2.35, pitch: -0.42, intensity: 1.3, temperature: 6800, castShadow: false, fixture: 'barrel' },
    ],
  },
  butterfly: {
    label: '蝴蝶顶光',
    ambient: 0.4,
    fixtures: [
      { position: [0, 0, 2.0], rotationY: 0, pitch: 1.05, intensity: 1.5, temperature: 5600, castShadow: true, fixture: 'softbox' },
      { position: [0, 0, 3.2], rotationY: 0.0, pitch: 0.18, intensity: 0.5, temperature: 5600, castShadow: false, fixture: 'softbox' },
      { position: [0, 0, -3.0], rotationY: Math.PI, pitch: -0.35, intensity: 0.9, temperature: 6500, castShadow: false, fixture: 'barrel' },
    ],
  },
  neon: {
    label: '霓虹氛围',
    ambient: 0.2,
    fixtures: [
      { position: [2.8, 0, 1.2], rotationY: -1.2, pitch: 0.3, intensity: 1.2, temperature: 3200, castShadow: true, fixture: 'barrel' },
      { position: [-2.8, 0, 1.8], rotationY: 1.05, pitch: 0.4, intensity: 0.8, temperature: 7500, castShadow: false, fixture: 'softbox' },
      { position: [-2.2, 0, -2.6], rotationY: 2.7, pitch: -0.3, intensity: 1.6, temperature: 7500, castShadow: false, fixture: 'barrel' },
    ],
  },
}

export const BACKDROP_COLORS = [
  { color: '#f2efe9', label: '米白' },
  { color: '#d9d6d0', label: '浅灰' },
  { color: '#9aa3a0', label: '灰绿' },
  { color: '#c9a88a', label: '驼色' },
  { color: '#8d99ae', label: '雾蓝' },
  { color: '#2b2b30', label: '墨黑' },
]

/** 机位预设：offset 为相对拍摄目标点的相机偏移（米），预设自动对准画面中心的产品 */
export const CAMERA_PRESETS: Record<string, { offset: Vec3; fov: number; label: string }> = {
  front: { offset: [0, 0.55, 3.4], fov: 35, label: '正面' },
  angle45: { offset: [2.4, 1.0, 2.4], fov: 35, label: '45° 斜侧' },
  top: { offset: [0, 3.4, 1.1], fov: 40, label: '高角度' },
  low: { offset: [0, 0.05, 3.0], fov: 50, label: '低角度' },
  closeup: { offset: [0.35, 0.2, 1.45], fov: 28, label: '特写' },
  full: { offset: [0, 1.3, 5.4], fov: 35, label: '全景' },
  bird: { offset: [0.01, 4.0, 0.01], fov: 45, label: '垂直俯拍' },
  side: { offset: [3.4, 0.45, 0.01], fov: 35, label: '正侧面' },
  hero: { offset: [1.0, 0.02, 2.4], fov: 32, label: '英雄仰拍' },
}

export const MAX_OBJECTS = 30
export const MAX_LIGHTS = 6

/** 灯头高度：柔光箱中心离地约 1.55m，桶灯约 1.7m */
export const HEAD_HEIGHT: Record<FixtureKind, number> = { softbox: 1.55, barrel: 1.7 }

/** 计算对准场景中心 (0, 0.5, 0) 所需的朝向角 */
export function aimAtCenter(position: Vec3, fixture: FixtureKind) {
  const [x, , z] = position
  const headY = HEAD_HEIGHT[fixture]
  const dy = headY - 0.5
  const dh = Math.max(0.001, Math.hypot(x, z))
  return { rotationY: Math.atan2(-x, -z), pitch: Math.atan2(dy, dh) }
}
