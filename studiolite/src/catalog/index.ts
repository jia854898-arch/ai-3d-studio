import * as THREE from 'three'

export interface AssetDef {
  id: string
  name: string
  group: string
  emoji: string
  defaultColor: string
  build: (color: string) => THREE.Group
}

const std = (color: string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...opts })

const glass = () =>
  new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.08, metalness: 0, transmission: 0.9, thickness: 0.4, transparent: true, opacity: 0.9 })

const dark = (c = '#22201d', rough = 0.4) => std(c, { roughness: rough, metalness: 0.35 })
const gold = () => std('#c8a86a', { roughness: 0.25, metalness: 0.85 })
const label = (c = '#f5f0e4') => std(c, { roughness: 0.7 })

function m(geo: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number] = [0, 0, 0], rot?: [number, number, number]) {
  const mesh = new THREE.Mesh(geo, mat)
  mesh.position.set(...pos)
  if (rot) mesh.rotation.set(...rot)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
const cyl = (rt: number, rb: number, h: number, seg = 48) => new THREE.CylinderGeometry(rt, rb, h, seg)
const lathe = (pts: [number, number][], seg = 48) =>
  new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg)

function group(...children: THREE.Object3D[]) {
  const g = new THREE.Group()
  children.forEach((c) => g.add(c))
  return g
}

export const ASSETS: AssetDef[] = [
  // ================= 保健品 =================
  {
    id: 'pillbottle', name: '药片瓶', group: '保健品', emoji: '💊', defaultColor: '#f2efe6',
    build: (c) => group(
      m(cyl(0.085, 0.085, 0.2, 36), std(c, { roughness: 0.45 }), [0, 0.1, 0]),
      m(cyl(0.07, 0.07, 0.04, 36), std('#c9c4b8', { roughness: 0.5 }), [0, 0.22, 0]),
      m(box(0.12, 0.1, 0.002), label('#e8dcc8'), [0, 0.1, 0.086]),
    ),
  },
  {
    id: 'softgel', name: '鱼油大罐', group: '保健品', emoji: '🐟', defaultColor: '#b8763a',
    build: (c) => group(
      m(lathe([[0, 0], [0.13, 0], [0.14, 0.03], [0.14, 0.24], [0.12, 0.27], [0.12, 0.29], [0, 0.29]]), std(c, { roughness: 0.3, transparent: true, opacity: 0.9 }), [0, 0, 0]),
      m(cyl(0.125, 0.125, 0.035, 36), dark('#2e2a24', 0.4), [0, 0.305, 0]),
      m(box(0.18, 0.12, 0.002), label(), [0, 0.14, 0.141]),
    ),
  },
  {
    id: 'proteincan', name: '蛋白粉罐', group: '保健品', emoji: '💪', defaultColor: '#3f4a5a',
    build: (c) => group(
      m(cyl(0.14, 0.13, 0.3, 40), std(c, { roughness: 0.4 }), [0, 0.15, 0]),
      m(cyl(0.145, 0.145, 0.04, 40), std('#d8d4ca', { roughness: 0.45 }), [0, 0.32, 0]),
      m(box(0.2, 0.16, 0.002), label('#e8e4da'), [0, 0.16, 0.141]),
    ),
  },
  {
    id: 'effervescent', name: '泡腾管', group: '保健品', emoji: '🫧', defaultColor: '#4a8fa8',
    build: (c) => group(
      m(cyl(0.055, 0.055, 0.26, 32), std(c, { roughness: 0.25 }), [0, 0.13, 0]),
      m(cyl(0.058, 0.058, 0.03, 32), std('#e8e2d6', { roughness: 0.4 }), [0, 0.275, 0]),
      m(box(0.07, 0.14, 0.002), label(), [0, 0.13, 0.056]),
    ),
  },
  {
    id: 'supgiftbox', name: '礼盒套装', group: '保健品', emoji: '🎁', defaultColor: '#8a3b3b',
    build: (c) => group(
      m(box(0.34, 0.16, 0.24), std(c, { roughness: 0.5 }), [0, 0.08, 0]),
      m(box(0.35, 0.04, 0.25), std('#d8c9a8', { roughness: 0.45, metalness: 0.2 }), [0, 0.18, 0]),
      m(box(0.03, 0.21, 0.26), gold(), [0, 0.105, 0]),
      m(box(0.35, 0.21, 0.03), gold(), [0, 0.105, 0]),
    ),
  },
  {
    id: 'dropbottle', name: '滴剂小瓶', group: '保健品', emoji: '💧', defaultColor: '#6b4a2e',
    build: (c) => group(
      m(lathe([[0, 0], [0.055, 0], [0.06, 0.02], [0.06, 0.14], [0.03, 0.17], [0.028, 0.19], [0, 0.19]]), std(c, { roughness: 0.18, transparent: true, opacity: 0.85 }), [0, 0, 0]),
      m(cyl(0.03, 0.03, 0.06, 24), dark('#1c1a18', 0.4), [0, 0.22, 0]),
      m(cyl(0.018, 0.018, 0.05, 16), std('#e8e4da', { roughness: 0.6 }), [0, 0.275, 0]),
    ),
  },
  {
    id: 'powderpouch', name: '营养站立袋', group: '保健品', emoji: '🧃', defaultColor: '#5a7a5e',
    build: (c) => group(
      m(box(0.22, 0.3, 0.09), std(c, { roughness: 0.6 }), [0, 0.15, 0]),
      m(box(0.22, 0.03, 0.09), std('#d8d3c8', { roughness: 0.7 }), [0, 0.315, 0]),
      m(box(0.14, 0.1, 0.002), label(), [0, 0.18, 0.046]),
    ),
  },
  {
    id: 'capsulebox', name: '胶囊盒', group: '保健品', emoji: '🟠', defaultColor: '#c97b3c',
    build: (c) => group(
      m(box(0.2, 0.1, 0.12), std(c, { roughness: 0.45 }), [0, 0.05, 0]),
      m(box(0.202, 0.025, 0.122), std('#f0e8d8', { roughness: 0.5 }), [0, 0.11, 0]),
      m(lathe([[0, 0], [0.02, 0], [0.025, 0.02], [0.025, 0.05], [0.02, 0.07], [0, 0.07]]), std('#e8b04a', { roughness: 0.3, transparent: true, opacity: 0.9 }), [0.06, 0.135, 0], [0, 0, Math.PI / 2]),
    ),
  },
  {
    id: 'oraldrop', name: '口服液棕瓶', group: '保健品', emoji: '🧪', defaultColor: '#7a5230',
    build: (c) => group(
      m(lathe([[0, 0], [0.05, 0], [0.055, 0.02], [0.055, 0.16], [0.03, 0.2], [0.028, 0.23], [0.036, 0.24], [0.036, 0.26], [0, 0.26]]), std(c, { roughness: 0.15, transparent: true, opacity: 0.85 }), [0, 0, 0]),
      m(cyl(0.03, 0.03, 0.02, 24), gold(), [0, 0.27, 0]),
      m(box(0.07, 0.1, 0.002), label(), [0, 0.1, 0.056]),
    ),
  },
  {
    id: 'vitaminjar', name: '维生素大瓶', group: '保健品', emoji: '🍊', defaultColor: '#e8e2d0',
    build: (c) => group(
      m(cyl(0.11, 0.11, 0.26, 40), std(c, { roughness: 0.4 }), [0, 0.13, 0]),
      m(cyl(0.09, 0.09, 0.05, 40), std('#4a7a52', { roughness: 0.45 }), [0, 0.285, 0]),
      m(box(0.16, 0.14, 0.002), std('#4a7a52', { roughness: 0.6 }), [0, 0.12, 0.111]),
    ),
  },
  // ================= 美妆个护 =================
  {
    id: 'perfume', name: '香水瓶', group: '美妆个护', emoji: '🌸', defaultColor: '#e8c8b8',
    build: (c) => group(
      m(lathe([[0, 0], [0.16, 0], [0.18, 0.05], [0.18, 0.34], [0.1, 0.42], [0.05, 0.46], [0.05, 0.5], [0, 0.5]]), glass(), [0, 0, 0]),
      m(box(0.26, 0.26, 0.26), std(c, { roughness: 0.35 }), [0, 0.17, 0]),
      m(cyl(0.035, 0.035, 0.08), dark('#d8d4cc', 0.3), [0, 0.5, 0]),
      m(cyl(0.06, 0.06, 0.1), gold(), [0, 0.58, 0]),
    ),
  },
  {
    id: 'cream', name: '面霜罐', group: '美妆个护', emoji: '🧴', defaultColor: '#dfe6e3',
    build: (c) => group(
      m(cyl(0.19, 0.17, 0.16), std(c, { roughness: 0.4 }), [0, 0.08, 0]),
      m(cyl(0.2, 0.2, 0.06), gold(), [0, 0.19, 0]),
      m(cyl(0.16, 0.16, 0.015), label('#efe9df'), [0, 0.225, 0]),
    ),
  },
  {
    id: 'tube', name: '洁面软管', group: '美妆个护', emoji: '🪄', defaultColor: '#c7d3c9',
    build: (c) => group(
      m(lathe([[0, 0], [0.11, 0], [0.12, 0.03], [0.12, 0.3], [0.09, 0.36], [0.03, 0.38], [0, 0.38]]), std(c, { roughness: 0.5 }), [0, 0.04, 0]),
      m(cyl(0.035, 0.035, 0.05), label('#f5f2ec'), [0, 0.42, 0]),
      m(box(0.24, 0.012, 0.001), std('#b8b3aa', { roughness: 0.6 }), [0, 0.22, 0.121]),
    ),
  },
  {
    id: 'soap', name: '精油皂', group: '美妆个护', emoji: '🧼', defaultColor: '#e6d3b3',
    build: (c) => group(
      m(box(0.34, 0.12, 0.22), std(c, { roughness: 0.65 }), [0, 0.06, 0]),
      m(box(0.34, 0.02, 0.22), std('#ffffff', { roughness: 0.7, transparent: true, opacity: 0.35 }), [0, 0.13, 0]),
    ),
  },
  {
    id: 'lipstick', name: '口红', group: '美妆个护', emoji: '💄', defaultColor: '#b8324a',
    build: (c) => group(
      m(box(0.09, 0.16, 0.09), dark('#17130f', 0.25), [0, 0.08, 0]),
      m(cyl(0.042, 0.042, 0.1), gold(), [0, 0.2, 0]),
      m(lathe([[0, 0], [0.036, 0], [0.036, 0.07], [0.02, 0.1], [0, 0.1]]), std(c, { roughness: 0.35 }), [0, 0.255, 0]),
    ),
  },
  {
    id: 'nail', name: '指甲油', group: '美妆个护', emoji: '💅', defaultColor: '#c9557f',
    build: (c) => group(
      m(lathe([[0, 0], [0.07, 0], [0.075, 0.02], [0.075, 0.12], [0.03, 0.14], [0.028, 0.16], [0, 0.16]]), std(c, { roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.9 }), [0, 0, 0]),
      m(cyl(0.032, 0.032, 0.09), dark('#0f0d0b', 0.3), [0, 0.2, 0]),
      m(cyl(0.02, 0.02, 0.05), gold(), [0, 0.27, 0]),
    ),
  },
  {
    id: 'compact', name: '气垫粉饼', group: '美妆个护', emoji: '🪞', defaultColor: '#d9c3a5',
    build: (c) => group(
      m(cyl(0.13, 0.13, 0.035, 40), std(c, { roughness: 0.3, metalness: 0.4 }), [0, 0.02, 0]),
      m(cyl(0.132, 0.132, 0.02, 40), std('#f5f0e8', { roughness: 0.25, metalness: 0.5 }), [0, 0.05, 0]),
    ),
  },
  {
    id: 'spray', name: '定妆喷雾', group: '美妆个护', emoji: '💨', defaultColor: '#a8c8d8',
    build: (c) => group(
      m(cyl(0.075, 0.075, 0.22, 36), std(c, { roughness: 0.2, transparent: true, opacity: 0.85 }), [0, 0.11, 0]),
      m(cyl(0.045, 0.045, 0.06), dark('#2a2a30', 0.4), [0, 0.25, 0]),
      m(box(0.03, 0.03, 0.05), dark('#2a2a30', 0.4), [0.04, 0.26, 0]),
    ),
  },
  {
    id: 'brushes', name: '化妆刷筒', group: '美妆个护', emoji: '🖌️', defaultColor: '#cbb8a0',
    build: (c) => group(
      m(cyl(0.09, 0.085, 0.16, 32), std(c, { roughness: 0.5 }), [0, 0.08, 0]),
      m(cyl(0.012, 0.012, 0.2), dark('#4a352a', 0.6), [-0.03, 0.24, 0], [0, 0, 0.12]),
      m(cyl(0.012, 0.012, 0.22), dark('#4a352a', 0.6), [0.01, 0.25, 0.01], [0.08, 0, -0.06]),
      m(cyl(0.012, 0.012, 0.19), dark('#4a352a', 0.6), [0.04, 0.23, -0.02], [-0.1, 0, -0.14]),
      m(cyl(0.022, 0.014, 0.05), std('#d8cfc0', { roughness: 0.9 }), [-0.048, 0.36, 0], [0, 0, 0.12]),
      m(cyl(0.024, 0.015, 0.05), std('#c9a08a', { roughness: 0.9 }), [0.002, 0.38, 0.012], [0.08, 0, -0.06]),
    ),
  },
  {
    id: 'palette', name: '眼影盘', group: '美妆个护', emoji: '🎨', defaultColor: '#8a6f5c',
    build: (c) => group(
      m(box(0.3, 0.03, 0.2), std(c, { roughness: 0.4 }), [0, 0.015, 0]),
      m(box(0.28, 0.008, 0.18), label('#efe6da'), [0, 0.034, 0]),
      m(box(0.06, 0.006, 0.05), std('#c98d6b', { roughness: 0.8 }), [-0.07, 0.041, -0.04]),
      m(box(0.06, 0.006, 0.05), std('#a86b52', { roughness: 0.8 }), [0, 0.041, -0.04]),
      m(box(0.06, 0.006, 0.05), std('#7a4f3e', { roughness: 0.8 }), [0.07, 0.041, -0.04]),
      m(box(0.06, 0.006, 0.05), std('#e0c8b0', { roughness: 0.6 }), [-0.07, 0.041, 0.04]),
      m(box(0.06, 0.006, 0.05), std('#5c3a2e', { roughness: 0.8 }), [0, 0.041, 0.04]),
      m(box(0.06, 0.006, 0.05), std('#d4a373', { roughness: 0.6 }), [0.07, 0.041, 0.04]),
    ),
  },
  // ================= 电子 =================
  {
    id: 'phone', name: '手机', group: '电子', emoji: '📱', defaultColor: '#2e3440',
    build: (c) => group(
      m(box(0.15, 0.32, 0.016), std(c, { roughness: 0.3, metalness: 0.7 }), [0, 0.16, 0]),
      m(box(0.135, 0.3, 0.002), dark('#0b0d10', 0.15), [0, 0.16, 0.009]),
      m(cyl(0.012, 0.012, 0.004, 24), dark('#1f2430', 0.2), [0.045, 0.28, 0.011], [Math.PI / 2, 0, 0]),
    ),
  },
  {
    id: 'earbudbox', name: '耳机盒', group: '电子', emoji: '🎧', defaultColor: '#f0ede6',
    build: (c) => group(
      m(new THREE.CapsuleGeometry(0.13, 0.1, 12, 32), std(c, { roughness: 0.35 }), [0, 0.13, 0], [0, 0, Math.PI / 2]),
      m(box(0.34, 0.006, 0.24), std('#c9c5bc', { roughness: 0.4 }), [0, 0.135, 0]),
    ),
  },
  {
    id: 'powerbank', name: '充电宝', group: '电子', emoji: '🔋', defaultColor: '#3a3f47',
    build: (c) => group(
      m(box(0.14, 0.28, 0.045), std(c, { roughness: 0.4, metalness: 0.5 }), [0, 0.14, 0]),
      m(box(0.1, 0.05, 0.002), dark('#12151a', 0.2), [0, 0.2, 0.0235]),
      m(box(0.03, 0.012, 0.006), dark('#0a0c0f', 0.3), [-0.035, 0.272, 0]),
      m(box(0.03, 0.012, 0.006), dark('#0a0c0f', 0.3), [0.035, 0.272, 0]),
    ),
  },
  {
    id: 'speaker', name: '蓝牙音箱', group: '电子', emoji: '🔊', defaultColor: '#4a4458',
    build: (c) => group(
      m(cyl(0.11, 0.11, 0.26, 40), std(c, { roughness: 0.8 }), [0, 0.13, 0]),
      m(cyl(0.112, 0.112, 0.2, 40), std('#2b2b33', { roughness: 0.95 }), [0, 0.13, 0]),
      m(cyl(0.115, 0.115, 0.02, 40), gold(), [0, 0.255, 0]),
      m(cyl(0.115, 0.115, 0.02, 40), gold(), [0, 0.005, 0]),
    ),
  },
  {
    id: 'earbuds', name: '真无线耳机', group: '电子', emoji: '🎵', defaultColor: '#f5f3ee',
    build: (c) => group(
      m(new THREE.SphereGeometry(0.05, 24, 18), std(c, { roughness: 0.3 }), [-0.09, 0.05, 0]),
      m(cyl(0.02, 0.024, 0.1), std(c, { roughness: 0.3 }), [-0.075, 0.02, 0], [0.3, 0, 0.25]),
      m(new THREE.SphereGeometry(0.05, 24, 18), std(c, { roughness: 0.3 }), [0.09, 0.05, 0]),
      m(cyl(0.02, 0.024, 0.1), std(c, { roughness: 0.3 }), [0.075, 0.02, 0], [0.3, 0, -0.25]),
    ),
  },
  {
    id: 'watch', name: '智能手表', group: '电子', emoji: '⌚', defaultColor: '#2f3640',
    build: (c) => group(
      m(box(0.16, 0.19, 0.05), std(c, { roughness: 0.35, metalness: 0.6 }), [0, 0.12, 0], [0.35, 0, 0]),
      m(box(0.13, 0.16, 0.004), dark('#0a0c10', 0.12), [0, 0.128, 0.028], [0.35, 0, 0]),
      m(box(0.14, 0.02, 0.03), std('#5a4634', { roughness: 0.7 }), [0, 0.24, -0.02], [0.35, 0, 0]),
      m(box(0.14, 0.02, 0.03), std('#5a4634', { roughness: 0.7 }), [0, 0.02, 0.02], [0.35, 0, 0]),
    ),
  },
  {
    id: 'camera', name: '复古相机', group: '电子', emoji: '📷', defaultColor: '#3d3a36',
    build: (c) => group(
      m(box(0.26, 0.17, 0.1), std(c, { roughness: 0.5 }), [0, 0.09, 0]),
      m(box(0.262, 0.05, 0.102), std('#b59a76', { roughness: 0.7 }), [0, 0.12, 0]),
      m(cyl(0.055, 0.06, 0.07, 32), dark('#17181c', 0.25), [0, 0.09, 0.08], [Math.PI / 2, 0, 0]),
      m(cyl(0.04, 0.04, 0.02, 32), std('#3a5a7a', { roughness: 0.1, metalness: 0.4 }), [0, 0.09, 0.12], [Math.PI / 2, 0, 0]),
      m(box(0.04, 0.02, 0.02), dark('#17181c', 0.3), [-0.08, 0.185, 0]),
    ),
  },
  {
    id: 'keyboard', name: '机械键盘', group: '电子', emoji: '⌨️', defaultColor: '#40464f',
    build: (c) => group(
      m(box(0.5, 0.03, 0.18), std(c, { roughness: 0.4, metalness: 0.4 }), [0, 0.015, 0]),
      m(box(0.46, 0.008, 0.14), dark('#1b1e23', 0.5), [0, 0.034, 0]),
      m(box(0.44, 0.006, 0.12), std('#5a626e', { roughness: 0.6 }), [0, 0.04, 0]),
    ),
  },
  {
    id: 'mouse', name: '无线鼠标', group: '电子', emoji: '🖱️', defaultColor: '#e8e5df',
    build: (c) => group(
      m(new THREE.SphereGeometry(0.085, 32, 20), std(c, { roughness: 0.4 }), [0, 0.05, 0]),
      m(box(0.012, 0.004, 0.09), std('#b9b5ac', { roughness: 0.5 }), [0, 0.1, 0.03], [0.4, 0, 0]),
    ),
  },
  {
    id: 'charger', name: '氮化镓充电器', group: '电子', emoji: '🔌', defaultColor: '#f0ede6',
    build: (c) => group(
      m(box(0.12, 0.12, 0.06), std(c, { roughness: 0.35 }), [0, 0.06, 0]),
      m(box(0.05, 0.012, 0.005), dark('#111111', 0.4), [0, 0.03, 0.031]),
      m(box(0.05, 0.012, 0.005), dark('#111111', 0.4), [0, 0.06, 0.031]),
      m(cyl(0.008, 0.008, 0.02, 12), gold(), [0.035, 0.02, -0.035], [Math.PI / 2, 0, 0]),
      m(cyl(0.008, 0.008, 0.02, 12), gold(), [-0.035, 0.02, -0.035], [Math.PI / 2, 0, 0]),
    ),
  },
  // ================= 食品饮品 =================
  {
    id: 'can', name: '易拉罐', group: '食品饮品', emoji: '🥫', defaultColor: '#c0392b',
    build: (c) => group(
      m(cyl(0.083, 0.083, 0.24, 40), std(c, { roughness: 0.3, metalness: 0.55 }), [0, 0.12, 0]),
      m(cyl(0.066, 0.083, 0.03, 40), std('#d7d7db', { roughness: 0.25, metalness: 0.85 }), [0, 0.255, 0]),
      m(cyl(0.066, 0.066, 0.008, 40), std('#b9b9bf', { roughness: 0.25, metalness: 0.85 }), [0, 0.241, 0]),
    ),
  },
  {
    id: 'bottle', name: '玻璃饮料瓶', group: '食品饮品', emoji: '🍾', defaultColor: '#7fa886',
    build: (c) => group(
      m(lathe([[0, 0], [0.09, 0], [0.1, 0.04], [0.1, 0.26], [0.07, 0.34], [0.035, 0.4], [0.032, 0.46], [0.045, 0.48], [0.045, 0.51], [0, 0.51]]), std(c, { roughness: 0.15, transparent: true, opacity: 0.85 }), [0, 0, 0]),
      m(cyl(0.038, 0.038, 0.02), dark('#3f3a33', 0.5), [0, 0.52, 0]),
    ),
  },
  {
    id: 'cup', name: '外带咖啡杯', group: '食品饮品', emoji: '☕', defaultColor: '#e8e2d6',
    build: (c) => group(
      m(cyl(0.11, 0.08, 0.24, 40), std(c, { roughness: 0.7 }), [0, 0.12, 0]),
      m(cyl(0.115, 0.11, 0.03, 40), dark('#5b4636', 0.6), [0, 0.255, 0]),
      m(cyl(0.05, 0.06, 0.05, 32), dark('#5b4636', 0.6), [0, 0.29, 0]),
    ),
  },
  {
    id: 'snack', name: '零食包装袋', group: '食品饮品', emoji: '🍿', defaultColor: '#e6a93c',
    build: (c) => group(
      m(box(0.24, 0.3, 0.07), std(c, { roughness: 0.5 }), [0, 0.19, 0]),
      m(box(0.26, 0.03, 0.09), std('#d8d3c8', { roughness: 0.8 }), [0, 0.35, 0]),
      m(box(0.26, 0.03, 0.09), std('#d8d3c8', { roughness: 0.8 }), [0, 0.025, 0]),
      m(box(0.16, 0.1, 0.002), std('#ffffff', { roughness: 0.6 }), [0, 0.22, 0.036]),
    ),
  },
  {
    id: 'box', name: '产品纸盒', group: '食品饮品', emoji: '📦', defaultColor: '#b5714f',
    build: (c) => group(
      m(box(0.22, 0.3, 0.14), std(c, { roughness: 0.65 }), [0, 0.15, 0]),
      m(box(0.222, 0.06, 0.142), std('#f0ebe2', { roughness: 0.7 }), [0, 0.24, 0]),
    ),
  },
  {
    id: 'milkcarton', name: '利乐牛奶盒', group: '食品饮品', emoji: '🥛', defaultColor: '#5b8db8',
    build: (c) => group(
      m(box(0.12, 0.24, 0.09), std(c, { roughness: 0.5 }), [0, 0.12, 0]),
      m(box(0.12, 0.05, 0.09), std('#c9d4de', { roughness: 0.5 }), [0, 0.265, 0], [0, 0, 0]),
      m(box(0.122, 0.05, 0.092), label('#f2f4f6'), [0, 0.16, 0]),
    ),
  },
  {
    id: 'jamjar', name: '果酱玻璃罐', group: '食品饮品', emoji: '🍓', defaultColor: '#c0504d',
    build: (c) => group(
      m(lathe([[0, 0], [0.09, 0], [0.1, 0.03], [0.1, 0.16], [0.085, 0.19], [0.085, 0.2], [0, 0.2]]), std(c, { roughness: 0.15, transparent: true, opacity: 0.88 }), [0, 0, 0]),
      m(cyl(0.088, 0.088, 0.025, 32), gold(), [0, 0.21, 0]),
    ),
  },
  {
    id: 'teacan', name: '茶叶听罐', group: '食品饮品', emoji: '🍵', defaultColor: '#4a6b52',
    build: (c) => group(
      m(cyl(0.1, 0.1, 0.2, 40), std(c, { roughness: 0.3, metalness: 0.55 }), [0, 0.1, 0]),
      m(cyl(0.104, 0.104, 0.03, 40), std('#d8cfa8', { roughness: 0.35, metalness: 0.5 }), [0, 0.21, 0]),
      m(box(0.12, 0.09, 0.002), label('#f0ead8'), [0, 0.1, 0.101]),
    ),
  },
  {
    id: 'sauce', name: '酱料瓶', group: '食品饮品', emoji: '🍯', defaultColor: '#c98a3d',
    build: (c) => group(
      m(lathe([[0, 0], [0.08, 0], [0.09, 0.04], [0.09, 0.18], [0.05, 0.24], [0.035, 0.27], [0.035, 0.3], [0, 0.3]]), std('#e8e4da', { roughness: 0.2, transparent: true, opacity: 0.9 }), [0, 0, 0]),
      m(cyl(0.04, 0.04, 0.04, 24), std(c, { roughness: 0.5 }), [0, 0.32, 0]),
      m(box(0.1, 0.08, 0.002), std(c, { roughness: 0.6 }), [0, 0.12, 0.091]),
    ),
  },
  {
    id: 'wineglass', name: '高脚杯', group: '食品饮品', emoji: '🍷', defaultColor: '#ffffff',
    build: () => group(
      m(lathe([[0, 0], [0.07, 0], [0.07, 0.008], [0.012, 0.02], [0.011, 0.14], [0.05, 0.2], [0.055, 0.26], [0.05, 0.262], [0.045, 0.2], [0.008, 0.15], [0, 0.15]]), glass(), [0, 0, 0]),
    ),
  },
  // ================= 展台道具 =================
  {
    id: 'cylped', name: '圆形展台', group: '展台道具', emoji: '⭕', defaultColor: '#efe9df',
    build: (c) => group(m(cyl(0.45, 0.48, 0.18, 64), std(c, { roughness: 0.6 }), [0, 0.09, 0])),
  },
  {
    id: 'exped', name: '方形展台', group: '展台道具', emoji: '🟦', defaultColor: '#e7e2d8',
    build: (c) => group(m(box(0.8, 0.14, 0.8), std(c, { roughness: 0.6 }), [0, 0.07, 0])),
  },
  {
    id: 'stairs', name: '阶梯台', group: '展台道具', emoji: '🪜', defaultColor: '#ddd6ca',
    build: (c) => group(
      m(box(0.9, 0.1, 0.3), std(c, { roughness: 0.6 }), [0, 0.05, 0.3]),
      m(box(0.9, 0.2, 0.3), std(c, { roughness: 0.6 }), [0, 0.1, 0]),
      m(box(0.9, 0.3, 0.3), std(c, { roughness: 0.6 }), [0, 0.15, -0.3]),
    ),
  },
  {
    id: 'acrylic', name: '亚克力块', group: '展台道具', emoji: '🧊', defaultColor: '#cfe3e8',
    build: () => group(m(box(0.35, 0.35, 0.35), new THREE.MeshPhysicalMaterial({ color: '#e8f2f5', roughness: 0.05, transmission: 0.92, thickness: 0.6, transparent: true, opacity: 0.85 }), [0, 0.175, 0])),
  },
  {
    id: 'sphere', name: '球体道具', group: '展台道具', emoji: '⚪', defaultColor: '#e9e4da',
    build: (c) => group(m(new THREE.SphereGeometry(0.22, 48, 32), std(c, { roughness: 0.45 }), [0, 0.22, 0])),
  },
  {
    id: 'riser', name: '透明阶梯', group: '展台道具', emoji: '🔷', defaultColor: '#cfe3e8',
    build: () => {
      const mat = new THREE.MeshPhysicalMaterial({ color: '#e8f2f5', roughness: 0.05, transmission: 0.9, thickness: 0.4, transparent: true, opacity: 0.8 })
      return group(
        m(box(0.5, 0.08, 0.3), mat, [0, 0.04, 0.15]),
        m(box(0.5, 0.16, 0.3), mat, [0, 0.08, -0.15]),
      )
    },
  },
  {
    id: 'lowtable', name: '原木矮几', group: '展台道具', emoji: '🪵', defaultColor: '#a8825c',
    build: (c) => group(
      m(cyl(0.32, 0.32, 0.04, 40), std(c, { roughness: 0.6 }), [0, 0.16, 0]),
      m(cyl(0.06, 0.08, 0.14, 24), std(c, { roughness: 0.6 }), [0, 0.07, 0]),
    ),
  },
  {
    id: 'bar', name: '长条展台', group: '展台道具', emoji: '▬', defaultColor: '#e7e2d8',
    build: (c) => group(m(box(1.4, 0.1, 0.3), std(c, { roughness: 0.6 }), [0, 0.05, 0])),
  },
  {
    id: 'wedge', name: '三角楔台', group: '展台道具', emoji: '◣', defaultColor: '#ddd6ca',
    build: (c) => {
      const shape = new THREE.Shape()
      shape.moveTo(-0.3, 0)
      shape.lineTo(0.3, 0)
      shape.lineTo(-0.3, 0.36)
      shape.closePath()
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: false })
      geo.translate(0, 0, -0.25)
      return group(m(geo, std(c, { roughness: 0.65 }), [0, 0, 0]))
    },
  },
  {
    id: 'ringstand', name: '首饰展示环', group: '展台道具', emoji: '💍', defaultColor: '#e8e2d6',
    build: (c) => group(
      m(cyl(0.16, 0.2, 0.03, 40), std(c, { roughness: 0.5 }), [0, 0.015, 0]),
      m(new THREE.TorusGeometry(0.13, 0.012, 16, 48), gold(), [0, 0.15, 0], [Math.PI / 2, 0, 0]),
      m(cyl(0.012, 0.012, 0.13), std(c, { roughness: 0.5 }), [0, 0.08, 0]),
    ),
  },
  // ================= 装饰 =================
  {
    id: 'arch', name: '拱门背景', group: '装饰', emoji: '🌉', defaultColor: '#e3d9c8',
    build: (c) => {
      const shape = new THREE.Shape()
      shape.moveTo(-0.5, 0)
      shape.lineTo(-0.5, 0.8)
      shape.absarc(0, 0.8, 0.5, Math.PI, 0, true)
      shape.lineTo(0.5, 0)
      shape.lineTo(0.34, 0)
      shape.lineTo(0.34, 0.8)
      shape.absarc(0, 0.8, 0.34, 0, Math.PI, false)
      shape.lineTo(-0.34, 0)
      shape.closePath()
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false })
      geo.translate(0, 0, -0.04)
      return group(m(geo, std(c, { roughness: 0.7 }), [0, 0, 0]))
    },
  },
  {
    id: 'plant', name: '小绿植', group: '装饰', emoji: '🪴', defaultColor: '#c96f4a',
    build: (c) => group(
      m(cyl(0.09, 0.07, 0.14, 32), std(c, { roughness: 0.7 }), [0, 0.07, 0]),
      m(new THREE.SphereGeometry(0.14, 24, 16), std('#4e7a52', { roughness: 0.85 }), [0, 0.28, 0]),
      m(new THREE.SphereGeometry(0.1, 20, 14), std('#5f8f60', { roughness: 0.85 }), [0.09, 0.36, 0.03]),
      m(new THREE.SphereGeometry(0.08, 20, 14), std('#42684a', { roughness: 0.85 }), [-0.08, 0.34, -0.04]),
    ),
  },
  {
    id: 'books', name: '书本组', group: '装饰', emoji: '📚', defaultColor: '#8d6e63',
    build: (c) => group(
      m(box(0.34, 0.045, 0.24), std(c, { roughness: 0.75 }), [0, 0.022, 0]),
      m(box(0.32, 0.04, 0.22), std('#c9b8a0', { roughness: 0.75 }), [0.01, 0.066, 0.005]),
      m(box(0.3, 0.035, 0.2), std('#6b7a8f', { roughness: 0.75 }), [-0.01, 0.102, -0.005]),
    ),
  },
  {
    id: 'curtain', name: '布纹幕帘', group: '装饰', emoji: '🪟', defaultColor: '#d8cfc0',
    build: (c) => {
      const g = new THREE.PlaneGeometry(1.2, 1.6, 24, 1)
      const pos = g.attributes.position
      for (let i = 0; i < pos.count; i++) {
        pos.setZ(i, Math.sin(pos.getX(i) * 14) * 0.045)
      }
      g.computeVertexNormals()
      return group(m(g, new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, side: THREE.DoubleSide }), [0, 0.8, 0]))
    },
  },
  {
    id: 'bust', name: '石膏头像', group: '装饰', emoji: '🗿', defaultColor: '#ece7dd',
    build: (c) => {
      const mat = std(c, { roughness: 0.85 })
      return group(
        m(box(0.18, 0.1, 0.18), mat, [0, 0.05, 0]),
        m(new THREE.SphereGeometry(0.11, 24, 20), mat, [0, 0.24, 0]),
        m(new THREE.ConeGeometry(0.075, 0.12, 20), mat, [0, 0.36, -0.01]),
        m(box(0.05, 0.04, 0.03), mat, [0, 0.2, 0.1]),
      )
    },
  },
  {
    id: 'branch', name: '干花枝', group: '装饰', emoji: '🌾', defaultColor: '#b8a888',
    build: (c) => {
      const g = new THREE.Group()
      const stemMat = std('#7a6a50', { roughness: 0.8 })
      const fluffMat = std(c, { roughness: 0.9 })
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2
        const stem = m(new THREE.CylinderGeometry(0.006, 0.008, 0.55, 8), stemMat, [Math.sin(a) * 0.05, 0.4, Math.cos(a) * 0.05])
        stem.rotation.set(Math.cos(a) * 0.22, 0, -Math.sin(a) * 0.22)
        g.add(stem)
        g.add(m(new THREE.SphereGeometry(0.05, 12, 10), fluffMat, [Math.sin(a) * 0.12, 0.66, Math.cos(a) * 0.12]))
      }
      g.add(m(cyl(0.07, 0.05, 0.22, 24), std('#c9c0b0', { roughness: 0.6 }), [0, 0.11, 0]))
      return g
    },
  },
  {
    id: 'stone', name: '石板垫', group: '装饰', emoji: '🪨', defaultColor: '#9a958c',
    build: (c) => group(m(cyl(0.3, 0.32, 0.03, 7), std(c, { roughness: 0.95 }), [0, 0.015, 0])),
  },
  {
    id: 'mirror', name: '镜面圆片', group: '装饰', emoji: '🪩', defaultColor: '#cfd4d8',
    build: (c) => group(
      m(cyl(0.25, 0.25, 0.02, 48), new THREE.MeshStandardMaterial({ color: c, roughness: 0.05, metalness: 0.95 }), [0, 0.26, 0], [0.25, 0, 0]),
      m(box(0.16, 0.26, 0.03), std('#e8e2d6', { roughness: 0.6 }), [0, 0.13, -0.03], [-0.25, 0, 0]),
    ),
  },
  {
    id: 'ribbon', name: '缎带卷', group: '装饰', emoji: '🎀', defaultColor: '#c9756b',
    build: (c) => group(
      m(new THREE.TorusGeometry(0.12, 0.05, 20, 40), std(c, { roughness: 0.35 }), [0, 0.12, 0], [Math.PI / 2, 0, 0]),
      m(box(0.14, 0.008, 0.5), std(c, { roughness: 0.35 }), [0, 0.005, 0.2]),
    ),
  },
  {
    id: 'frame', name: '空心相框', group: '装饰', emoji: '🖼️', defaultColor: '#c8b088',
    build: (c) => {
      const shape = new THREE.Shape()
      shape.moveTo(-0.3, 0)
      shape.lineTo(0.3, 0)
      shape.lineTo(0.3, 0.75)
      shape.lineTo(-0.3, 0.75)
      shape.closePath()
      const hole = new THREE.Path()
      hole.moveTo(-0.22, 0.08)
      hole.lineTo(0.22, 0.08)
      hole.lineTo(0.22, 0.67)
      hole.lineTo(-0.22, 0.67)
      hole.closePath()
      shape.holes.push(hole)
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false })
      geo.translate(0, 0, -0.015)
      return group(m(geo, std(c, { roughness: 0.45 }), [0, 0, 0]))
    },
  },
]

export const ASSET_GROUPS = ['保健品', '美妆个护', '电子', '食品饮品', '展台道具', '装饰']
export const assetById = (id: string) => ASSETS.find((a) => a.id === id)
