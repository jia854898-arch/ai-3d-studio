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
  // ---------- 美妆个护 ----------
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
      m(cyl(0.16, 0.16, 0.015), dark('#efe9df', 0.6), [0, 0.225, 0]),
    ),
  },
  {
    id: 'tube', name: '洁面软管', group: '美妆个护', emoji: '🪄', defaultColor: '#c7d3c9',
    build: (c) => group(
      m(lathe([[0, 0], [0.11, 0], [0.12, 0.03], [0.12, 0.3], [0.09, 0.36], [0.03, 0.38], [0, 0.38]]), std(c, { roughness: 0.5 }), [0, 0.04, 0]),
      m(cyl(0.035, 0.035, 0.05), dark('#f5f2ec', 0.5), [0, 0.42, 0]),
      m(box(0.24, 0.012, 0.001), dark('#b8b3aa', 0.6), [0, 0.22, 0.121]),
    ),
  },
  {
    id: 'soap', name: '精油皂', group: '美妆个护', emoji: '🧼', defaultColor: '#e6d3b3',
    build: (c) => group(
      m(box(0.34, 0.12, 0.22), std(c, { roughness: 0.65 }), [0, 0.06, 0]),
      m(box(0.34, 0.02, 0.22), std('#ffffff', { roughness: 0.7, transparent: true, opacity: 0.35 }), [0, 0.13, 0]),
    ),
  },
  // ---------- 电子 ----------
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
      m(box(0.34, 0.006, 0.24), dark('#c9c5bc', 0.4), [0, 0.135, 0]),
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
      m(cyl(0.112, 0.112, 0.2, 40), new THREE.MeshStandardMaterial({ color: '#2b2b33', roughness: 0.95, wireframe: false }), [0, 0.13, 0]),
      m(cyl(0.115, 0.115, 0.02, 40), gold(), [0, 0.255, 0]),
      m(cyl(0.115, 0.115, 0.02, 40), gold(), [0, 0.005, 0]),
    ),
  },
  // ---------- 食品饮品 ----------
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
      m(lathe([[0, 0], [0.09, 0], [0.1, 0.04], [0.1, 0.26], [0.07, 0.34], [0.035, 0.4], [0.032, 0.46], [0.045, 0.48], [0.045, 0.51], [0, 0.51]]), std(c, { roughness: 0.15, metalness: 0.05, transparent: true, opacity: 0.85 })),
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
  // ---------- 展台道具 ----------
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
]

export const ASSET_GROUPS = ['美妆个护', '电子', '食品饮品', '展台道具', '装饰']
export const assetById = (id: string) => ASSETS.find((a) => a.id === id)
