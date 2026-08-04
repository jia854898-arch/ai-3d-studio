/**
 * 20 个产品模型库
 * 使用 Three.js 几何体组合构建，每个模型有独特的视觉特征
 */
import { useRef, useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBox, Cylinder, Sphere, Torus } from '@react-three/drei'

// ==================== 模型元数据 ====================

export interface ProductModelMeta {
  id: string
  name: string
  category: string
  /** 产品结构类型：圆柱体/方形/瓶型/罐型/袋型 */
  structure: 'cylinder' | 'box' | 'bottle' | 'jar' | 'bag'
  /** 颜色主题 */
  colorTheme: 'glass' | 'plastic' | 'metal' | 'paper' | 'ceramic' | 'dark'
  /** 标签/描述 */
  description: string
}

export const PRODUCT_MODEL_LIST: ProductModelMeta[] = [
  { id: 'health-bottle',    name: '保健品药瓶',   category: '保健品',   structure: 'bottle',   colorTheme: 'plastic',  description: '白色HDPE药瓶，带安全盖' },
  { id: 'capsule-bottle',   name: '胶囊瓶',       category: '保健品',   structure: 'bottle',   colorTheme: 'dark',     description: '深色玻璃胶囊瓶，防紫外线' },
  { id: 'paper-box',        name: '纸盒包装',     category: '包装',     structure: 'box',      colorTheme: 'paper',    description: '牛皮纸色方形纸盒' },
  { id: 'cosmetic-bottle',  name: '化妆品瓶',     category: '化妆品',   structure: 'bottle',   colorTheme: 'glass',    description: '磨砂玻璃精华液瓶' },
  { id: 'cream-jar',        name: '面霜罐',       category: '化妆品',   structure: 'jar',      colorTheme: 'ceramic',  description: '白色陶瓷面霜罐，金属盖' },
  { id: 'drink-bottle',     name: '饮料瓶',       category: '食品饮料', structure: 'bottle',   colorTheme: 'plastic',  description: '透明PET饮料瓶' },
  { id: 'food-pouch',       name: '食品包装袋',   category: '食品饮料', structure: 'bag',      colorTheme: 'plastic',  description: '银色铝箔自立袋' },
  { id: 'glass-bottle',     name: '玻璃瓶',       category: '包装',     structure: 'bottle',   colorTheme: 'glass',    description: '透明玻璃瓶，金属旋盖' },
  { id: 'plastic-bottle',   name: '塑料瓶',       category: '包装',     structure: 'bottle',   colorTheme: 'plastic',  description: '白色HDPE塑料瓶' },
  { id: 'spray-bottle',     name: '喷雾瓶',       category: '化妆品',   structure: 'bottle',   colorTheme: 'plastic',  description: '蓝色喷雾泵头瓶' },
  { id: 'milk-powder-can',  name: '奶粉罐',       category: '食品饮料', structure: 'cylinder', colorTheme: 'metal',    description: '金属奶粉罐，拉环盖' },
  { id: 'softgel-bottle',   name: '软胶囊瓶',     category: '保健品',   structure: 'bottle',   colorTheme: 'dark',     description: '琥珀色玻璃软胶囊瓶' },
  { id: 'gift-box',         name: '方形礼盒',     category: '包装',     structure: 'box',      colorTheme: 'paper',    description: '红色礼品盒，丝带装饰' },
  { id: 'cylinder-box',     name: '圆柱包装盒',   category: '包装',     structure: 'cylinder', colorTheme: 'paper',    description: '牛皮纸圆筒包装' },
  { id: 'electronics-box',  name: '电子产品包装盒', category: '包装',   structure: 'box',      colorTheme: 'paper',    description: '白色电子产品盒' },
  { id: 'perfume-bottle',   name: '香水瓶',       category: '化妆品',   structure: 'bottle',   colorTheme: 'glass',    description: '精致方形香水瓶' },
  { id: 'reagent-bottle',   name: '试剂瓶',       category: '实验室',   structure: 'bottle',   colorTheme: 'glass',    description: '棕色试剂瓶，滴管盖' },
  { id: 'tea-canister',     name: '茶叶罐',       category: '食品饮料', structure: 'cylinder', colorTheme: 'metal',    description: '金属茶叶罐，密封盖' },
  { id: 'health-gift-box',  name: '保健品礼盒',   category: '保健品',   structure: 'box',      colorTheme: 'paper',    description: '金色保健品礼盒' },
  { id: 'medicine-box',     name: '药盒',         category: '保健品',   structure: 'box',      colorTheme: 'paper',    description: '白色药盒，翻盖设计' },
]

// ==================== 颜色主题 ====================

const COLOR_THEMES: Record<ProductModelMeta['colorTheme'], {
  body: string
  accent: string
  metalness: number
  roughness: number
  clearcoat: number
  opacity: number
}> = {
  glass:    { body: '#e8f0f8', accent: '#c0d0e0', metalness: 0.05, roughness: 0.15, clearcoat: 0.8, opacity: 0.85 },
  plastic:  { body: '#f5f5f0', accent: '#e0e0d8', metalness: 0.02, roughness: 0.35, clearcoat: 0.2, opacity: 1 },
  metal:    { body: '#d8dce0', accent: '#b0b8c0', metalness: 0.85, roughness: 0.25, clearcoat: 0.1, opacity: 1 },
  paper:    { body: '#f0ede5', accent: '#e0dcd0', metalness: 0,    roughness: 0.65, clearcoat: 0,   opacity: 1 },
  ceramic:  { body: '#fafaf8', accent: '#e8e8e0', metalness: 0.03, roughness: 0.2,  clearcoat: 0.4, opacity: 1 },
  dark:     { body: '#3a2a1a', accent: '#5a4a3a', metalness: 0.1,  roughness: 0.25, clearcoat: 0.3, opacity: 0.9 },
}

// ==================== 材质工厂 ====================

function useProductMaterial(theme: ProductModelMeta['colorTheme'], overrides?: Partial<typeof COLOR_THEMES['glass']>) {
  const base = COLOR_THEMES[theme]
  const merged = { ...base, ...overrides }
  return useMemo(() => ({
    color: merged.body,
    metalness: merged.metalness,
    roughness: merged.roughness,
    clearcoat: merged.clearcoat,
    envMapIntensity: 1.0,
    ...(merged.opacity < 1 ? { transparent: true, opacity: merged.opacity } : {}),
  }), [theme, overrides])
}

// ==================== 20 个模型组件 ====================

/** 1. 保健品药瓶 */
export function HealthBottle() {
  const mat = useProductMaterial('plastic')
  return (
    <group position={[0, -0.5, 0]}>
      {/* 瓶身 */}
      <Cylinder args={[0.55, 0.6, 2.0, 64]} castShadow receiveShadow>
        <meshPhysicalMaterial {...mat} />
      </Cylinder>
      {/* 瓶肩 */}
      <mesh position={[0, 1.05, 0]} castShadow>
        <cylinderGeometry args={[0.35, 0.55, 0.35, 64]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
      {/* 瓶口螺纹 */}
      <mesh position={[0, 1.35, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.35, 0.3, 64]} />
        <meshPhysicalMaterial {...mat} metalness={0.1} roughness={0.3} />
      </mesh>
      {/* 安全盖 */}
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.35, 64]} />
        <meshPhysicalMaterial color="#ffffff" metalness={0.05} roughness={0.3} clearcoat={0.2} />
      </mesh>
      {/* 瓶底 */}
      <mesh position={[0, -1.48, 0]} receiveShadow>
        <cylinderGeometry args={[0.6, 0.58, 0.08, 64]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
    </group>
  )
}

/** 2. 胶囊瓶（深色玻璃） */
export function CapsuleBottle() {
  const mat = useProductMaterial('dark')
  return (
    <group position={[0, -0.6, 0]}>
      <Cylinder args={[0.5, 0.52, 2.2, 64]} castShadow receiveShadow>
        <meshPhysicalMaterial {...mat} />
      </Cylinder>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.5, 0.4, 64]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
      <Cylinder args={[0.22, 0.3, 0.25, 64]} position={[0, 1.55, 0]} castShadow>
        <meshPhysicalMaterial {...mat} />
      </Cylinder>
      {/* 黑色盖 */}
      <mesh position={[0, 1.75, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.28, 0.3, 64]} />
        <meshPhysicalMaterial color="#1a1a1a" metalness={0.3} roughness={0.4} />
      </mesh>
    </group>
  )
}

/** 3. 纸盒包装 */
export function PaperBox() {
  const mat = useProductMaterial('paper')
  return (
    <group position={[0, -0.2, 0]}>
      <RoundedBox args={[1.5, 2.2, 0.9]} radius={0.06} castShadow receiveShadow>
        <meshPhysicalMaterial {...mat} />
      </RoundedBox>
      {/* 盒盖 */}
      <mesh position={[0, 1.16, 0]} castShadow>
        <boxGeometry args={[1.52, 0.06, 0.92]} />
        <meshPhysicalMaterial {...mat} roughness={0.5} />
      </mesh>
      {/* 盒盖边缘 */}
      <mesh position={[0, 1.20, 0]} castShadow>
        <boxGeometry args={[1.48, 0.04, 0.88]} />
        <meshPhysicalMaterial color="#d4c8b0" metalness={0} roughness={0.6} />
      </mesh>
    </group>
  )
}

/** 4. 化妆品瓶（磨砂玻璃） */
export function CosmeticBottle() {
  const mat = useProductMaterial('glass')
  return (
    <group position={[0, -0.7, 0]}>
      {/* 方形瓶身 */}
      <RoundedBox args={[0.9, 2.0, 0.7]} radius={0.12} castShadow receiveShadow>
        <meshPhysicalMaterial {...mat} />
      </RoundedBox>
      {/* 瓶肩 */}
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.5, 0.35, 32]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
      {/* 泵头 */}
      <mesh position={[0, 1.4, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.3, 0.3, 32]} />
        <meshPhysicalMaterial color="#d4d8dc" metalness={0.7} roughness={0.2} />
      </mesh>
      {/* 按压头 */}
      <mesh position={[0, 1.65, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.2, 32]} />
        <meshPhysicalMaterial color="#e8e8ec" metalness={0.5} roughness={0.3} />
      </mesh>
    </group>
  )
}

/** 5. 面霜罐 */
export function CreamJar() {
  const mat = useProductMaterial('ceramic')
  return (
    <group position={[0, -0.5, 0]}>
      {/* 罐身 */}
      <Cylinder args={[0.75, 0.8, 1.6, 64]} castShadow receiveShadow>
        <meshPhysicalMaterial {...mat} />
      </Cylinder>
      {/* 罐盖 */}
      <Cylinder args={[0.78, 0.78, 0.3, 64]} position={[0, 0.95, 0]} castShadow>
        <meshPhysicalMaterial color="#c0c4c8" metalness={0.8} roughness={0.2} clearcoat={0.3} />
      </Cylinder>
      {/* 盖顶装饰 */}
      <Cylinder args={[0.7, 0.78, 0.08, 64]} position={[0, 1.14, 0]} castShadow>
        <meshPhysicalMaterial color="#d0d4d8" metalness={0.7} roughness={0.25} />
      </Cylinder>
      <mesh position={[0, -0.82, 0]} receiveShadow>
        <cylinderGeometry args={[0.8, 0.78, 0.06, 64]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
    </group>
  )
}

/** 6. 饮料瓶（透明PET） */
export function DrinkBottle() {
  const mat = useProductMaterial('plastic', { opacity: 0.7, roughness: 0.2 })
  return (
    <group position={[0, -0.5, 0]}>
      {/* 瓶身 */}
      <Cylinder args={[0.55, 0.6, 2.2, 64]} castShadow receiveShadow>
        <meshPhysicalMaterial {...mat} />
      </Cylinder>
      {/* 瓶颈 */}
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.55, 0.5, 64]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
      {/* 瓶口 */}
      <mesh position={[0, 1.55, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.25, 64]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
      {/* 瓶盖 */}
      <mesh position={[0, 1.75, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.24, 0.25, 64]} />
        <meshPhysicalMaterial color="#e63946" metalness={0.1} roughness={0.3} />
      </mesh>
    </group>
  )
}

/** 7. 食品包装袋（铝箔自立袋） */
export function FoodPouch() {
  return (
    <group position={[0, -0.3, 0]}>
      {/* 袋身 - 使用扁平圆柱 */}
      <mesh castShadow receiveShadow rotation={[0, 0, 0]}>
        <cylinderGeometry args={[0.7, 0.5, 2.6, 32, 1, false, 0, Math.PI * 2]} />
        <meshPhysicalMaterial
          color="#d0d4d8"
          metalness={0.6}
          roughness={0.3}
          clearcoat={0.1}
          envMapIntensity={0.8}
        />
      </mesh>
      {/* 袋底封口 */}
      <mesh position={[0, -1.32, 0]} receiveShadow>
        <boxGeometry args={[1.2, 0.06, 0.8]} />
        <meshPhysicalMaterial color="#b0b4b8" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* 袋顶撕口 */}
      <mesh position={[0, 1.25, 0]} castShadow>
        <boxGeometry args={[0.8, 0.06, 0.5]} />
        <meshPhysicalMaterial color="#c0c4c8" metalness={0.4} roughness={0.35} />
      </mesh>
      {/* 中部折痕 */}
      <mesh position={[0, 0, 0.6]} castShadow>
        <boxGeometry args={[0.02, 2.4, 0.04]} />
        <meshPhysicalMaterial color="#a0a4a8" metalness={0.3} roughness={0.5} />
      </mesh>
    </group>
  )
}

/** 8. 玻璃瓶 */
export function GlassBottle() {
  const mat = useProductMaterial('glass', { opacity: 0.75 })
  return (
    <group position={[0, -0.5, 0]}>
      <Cylinder args={[0.5, 0.55, 1.8, 64]} castShadow receiveShadow>
        <meshPhysicalMaterial {...mat} />
      </Cylinder>
      <mesh position={[0, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.5, 0.4, 64]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
      <mesh position={[0, 1.3, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.25, 0.3, 64]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
      {/* 金属旋盖 */}
      <Cylinder args={[0.28, 0.28, 0.35, 64]} position={[0, 1.55, 0]} castShadow>
        <meshPhysicalMaterial color="#888c90" metalness={0.9} roughness={0.15} clearcoat={0.2} />
      </Cylinder>
    </group>
  )
}

/** 9. 塑料瓶（白色HDPE） */
export function PlasticBottle() {
  const mat = useProductMaterial('plastic')
  return (
    <group position={[0, -0.6, 0]}>
      <Cylinder args={[0.6, 0.65, 2.0, 64]} castShadow receiveShadow>
        <meshPhysicalMaterial {...mat} />
      </Cylinder>
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.35, 0.6, 0.4, 64]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
      <mesh position={[0, 1.4, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.35, 0.35, 64]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
      {/* 翻盖 */}
      <mesh position={[0, 1.7, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.4, 64]} />
        <meshPhysicalMaterial color="#ffffff" metalness={0.05} roughness={0.3} />
      </mesh>
    </group>
  )
}

/** 10. 喷雾瓶 */
export function SprayBottle() {
  const mat = useProductMaterial('plastic', { body: '#e8f0f8', accent: '#c8d8e8' })
  return (
    <group position={[0, -0.7, 0]}>
      <Cylinder args={[0.5, 0.55, 1.8, 64]} castShadow receiveShadow>
        <meshPhysicalMaterial {...mat} />
      </Cylinder>
      <mesh position={[0, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.5, 0.35, 64]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
      {/* 喷雾泵头 */}
      <mesh position={[0, 1.25, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.3, 0.4, 64]} />
        <meshPhysicalMaterial color="#e0e4e8" metalness={0.6} roughness={0.25} />
      </mesh>
      {/* 喷嘴 */}
      <mesh position={[0.35, 1.35, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 0.5, 16]} />
        <meshPhysicalMaterial color="#f0f4f8" metalness={0.5} roughness={0.3} />
      </mesh>
      {/* 按压头 */}
      <mesh position={[0, 1.5, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.25, 0.15, 32]} />
        <meshPhysicalMaterial color="#d0d8e0" metalness={0.5} roughness={0.3} />
      </mesh>
    </group>
  )
}

/** 11. 奶粉罐 */
export function MilkPowderCan() {
  const mat = useProductMaterial('metal')
  return (
    <group position={[0, -0.5, 0]}>
      <Cylinder args={[0.7, 0.7, 2.0, 64]} castShadow receiveShadow>
        <meshPhysicalMaterial {...mat} />
      </Cylinder>
      {/* 罐底边 */}
      <mesh position={[0, -1.02, 0]} castShadow>
        <cylinderGeometry args={[0.7, 0.68, 0.06, 64]} />
        <meshPhysicalMaterial {...mat} metalness={0.9} />
      </mesh>
      {/* 罐顶边 */}
      <mesh position={[0, 1.02, 0]} castShadow>
        <cylinderGeometry args={[0.7, 0.68, 0.06, 64]} />
        <meshPhysicalMaterial {...mat} metalness={0.9} />
      </mesh>
      {/* 拉环盖 */}
      <mesh position={[0, 1.08, 0]} castShadow>
        <cylinderGeometry args={[0.68, 0.68, 0.08, 64]} />
        <meshPhysicalMaterial color="#e8e8ec" metalness={0.7} roughness={0.25} />
      </mesh>
      {/* 拉环 */}
      <Torus args={[0.2, 0.03, 12, 24]} rotation={[0, 0, 0]} position={[0, 1.16, 0]}>
        <meshPhysicalMaterial color="#c0c4c8" metalness={0.9} roughness={0.2} />
      </Torus>
    </group>
  )
}

/** 12. 软胶囊瓶 */
export function SoftgelBottle() {
  const mat = useProductMaterial('dark', { body: '#5a3a1a', roughness: 0.2 })
  return (
    <group position={[0, -0.6, 0]}>
      <Cylinder args={[0.45, 0.48, 2.2, 64]} castShadow receiveShadow>
        <meshPhysicalMaterial {...mat} />
      </Cylinder>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.45, 0.35, 64]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
      <mesh position={[0, 1.45, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.28, 0.3, 64]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
      <Cylinder args={[0.26, 0.26, 0.35, 64]} position={[0, 1.7, 0]} castShadow>
        <meshPhysicalMaterial color="#f5f5f0" metalness={0.05} roughness={0.3} />
      </Cylinder>
    </group>
  )
}

/** 13. 方形礼盒 */
export function GiftBox() {
  return (
    <group position={[0, -0.3, 0]}>
      <RoundedBox args={[1.6, 1.6, 1.6]} radius={0.08} castShadow receiveShadow>
        <meshPhysicalMaterial color="#cc2936" metalness={0.05} roughness={0.35} clearcoat={0.3} envMapIntensity={0.8} />
      </RoundedBox>
      {/* 盒盖 */}
      <mesh position={[0, 0.84, 0]} castShadow>
        <boxGeometry args={[1.62, 0.06, 1.62]} />
        <meshPhysicalMaterial color="#dd3a47" metalness={0.05} roughness={0.3} />
      </mesh>
      {/* 丝带横 */}
      <mesh position={[0, 0, 0.82]} castShadow>
        <boxGeometry args={[0.12, 1.6, 0.04]} />
        <meshPhysicalMaterial color="#d4a843" metalness={0.4} roughness={0.3} />
      </mesh>
      {/* 丝带纵 */}
      <mesh position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
        <boxGeometry args={[0.12, 1.6, 0.04]} />
        <meshPhysicalMaterial color="#d4a843" metalness={0.4} roughness={0.3} />
      </mesh>
    </group>
  )
}

/** 14. 圆柱包装盒 */
export function CylinderBox() {
  const mat = useProductMaterial('paper')
  return (
    <group position={[0, -0.3, 0]}>
      <Cylinder args={[0.65, 0.65, 2.2, 64]} castShadow receiveShadow>
        <meshPhysicalMaterial {...mat} />
      </Cylinder>
      {/* 盒盖 */}
      <Cylinder args={[0.67, 0.67, 0.08, 64]} position={[0, 1.14, 0]} castShadow>
        <meshPhysicalMaterial {...mat} roughness={0.5} />
      </Cylinder>
      {/* 底边 */}
      <mesh position={[0, -1.12, 0]} castShadow>
        <cylinderGeometry args={[0.65, 0.63, 0.06, 64]} />
        <meshPhysicalMaterial {...mat} roughness={0.5} />
      </mesh>
    </group>
  )
}

/** 15. 电子产品包装盒 */
export function ElectronicsBox() {
  return (
    <group position={[0, -0.1, 0]}>
      <RoundedBox args={[1.8, 1.0, 2.0]} radius={0.04} castShadow receiveShadow>
        <meshPhysicalMaterial color="#f8f8f4" metalness={0.02} roughness={0.4} clearcoat={0.15} envMapIntensity={0.9} />
      </RoundedBox>
      {/* 盒盖分界线 */}
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[1.82, 0.02, 2.02]} />
        <meshPhysicalMaterial color="#e0e0d8" metalness={0} roughness={0.5} />
      </mesh>
    </group>
  )
}

/** 16. 香水瓶 */
export function PerfumeBottle() {
  const mat = useProductMaterial('glass', { opacity: 0.8, roughness: 0.1 })
  return (
    <group position={[0, -0.5, 0]}>
      {/* 方形瓶身 */}
      <RoundedBox args={[0.8, 1.8, 0.5]} radius={0.1} castShadow receiveShadow>
        <meshPhysicalMaterial {...mat} />
      </RoundedBox>
      {/* 瓶颈 */}
      <mesh position={[0, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.25, 0.4, 32]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
      {/* 瓶盖 */}
      <Cylinder args={[0.2, 0.18, 0.5, 32]} position={[0, 1.35, 0]} castShadow>
        <meshPhysicalMaterial color="#1a1a20" metalness={0.6} roughness={0.2} clearcoat={0.5} />
      </Cylinder>
      {/* 盖顶球 */}
      <Sphere args={[0.1, 16, 16]} position={[0, 1.65, 0]} castShadow>
        <meshPhysicalMaterial color="#2a2a30" metalness={0.5} roughness={0.3} />
      </Sphere>
    </group>
  )
}

/** 17. 试剂瓶 */
export function ReagentBottle() {
  const mat = useProductMaterial('dark', { body: '#5a3a1a', roughness: 0.15 })
  return (
    <group position={[0, -0.5, 0]}>
      <Cylinder args={[0.4, 0.45, 1.8, 64]} castShadow receiveShadow>
        <meshPhysicalMaterial {...mat} />
      </Cylinder>
      <mesh position={[0, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.4, 0.3, 64]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
      {/* 瓶口 */}
      <mesh position={[0, 1.22, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.18, 0.2, 64]} />
        <meshPhysicalMaterial {...mat} />
      </mesh>
      {/* 滴管胶头 */}
      <Cylinder args={[0.18, 0.18, 0.45, 32]} position={[0, 1.5, 0]} castShadow>
        <meshPhysicalMaterial color="#1a1a1a" metalness={0.1} roughness={0.5} />
      </Cylinder>
      {/* 滴管顶端球 */}
      <Sphere args={[0.12, 16, 8]} position={[0, 1.8, 0]} castShadow>
        <meshPhysicalMaterial color="#2a2a2a" metalness={0.1} roughness={0.45} />
      </Sphere>
    </group>
  )
}

/** 18. 茶叶罐 */
export function TeaCanister() {
  const mat = useProductMaterial('metal', { body: '#c8b898' })
  return (
    <group position={[0, -0.5, 0]}>
      <Cylinder args={[0.55, 0.55, 2.0, 64]} castShadow receiveShadow>
        <meshPhysicalMaterial {...mat} />
      </Cylinder>
      {/* 装饰环 */}
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.56, 0.56, 0.04, 64]} />
        <meshPhysicalMaterial color="#b8a878" metalness={0.9} roughness={0.15} />
      </mesh>
      <mesh position={[0, -0.5, 0]} castShadow>
        <cylinderGeometry args={[0.56, 0.56, 0.04, 64]} />
        <meshPhysicalMaterial color="#b8a878" metalness={0.9} roughness={0.15} />
      </mesh>
      {/* 密封盖 */}
      <Cylinder args={[0.56, 0.56, 0.3, 64]} position={[0, 1.1, 0]} castShadow>
        <meshPhysicalMaterial color="#d8c8a8" metalness={0.85} roughness={0.2} />
      </Cylinder>
      {/* 盖顶钮 */}
      <mesh position={[0, 1.3, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.2, 0.15, 32]} />
        <meshPhysicalMaterial color="#c8b898" metalness={0.8} roughness={0.25} />
      </mesh>
    </group>
  )
}

/** 19. 保健品礼盒 */
export function HealthGiftBox() {
  return (
    <group position={[0, -0.2, 0]}>
      <RoundedBox args={[1.7, 1.9, 1.2]} radius={0.06} castShadow receiveShadow>
        <meshPhysicalMaterial color="#d4a843" metalness={0.15} roughness={0.3} clearcoat={0.4} envMapIntensity={0.9} />
      </RoundedBox>
      {/* 盒盖 */}
      <mesh position={[0, 0.99, 0]} castShadow>
        <boxGeometry args={[1.72, 0.06, 1.22]} />
        <meshPhysicalMaterial color="#e4b853" metalness={0.2} roughness={0.25} />
      </mesh>
      {/* 装饰条 */}
      <mesh position={[0, 0, 0.62]} castShadow>
        <boxGeometry args={[0.08, 1.8, 0.04]} />
        <meshPhysicalMaterial color="#c49833" metalness={0.3} roughness={0.3} />
      </mesh>
    </group>
  )
}

/** 20. 药盒 */
export function MedicineBox() {
  return (
    <group position={[0, -0.1, 0]}>
      <RoundedBox args={[1.2, 1.0, 1.6]} radius={0.06} castShadow receiveShadow>
        <meshPhysicalMaterial color="#f8f8f4" metalness={0.02} roughness={0.35} clearcoat={0.1} envMapIntensity={0.8} />
      </RoundedBox>
      {/* 翻盖线 */}
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[1.22, 0.02, 1.62]} />
        <meshPhysicalMaterial color="#e0e0d8" metalness={0} roughness={0.5} />
      </mesh>
      {/* 标签区域 */}
      <mesh position={[0, -0.2, 0.82]} castShadow>
        <boxGeometry args={[0.8, 0.5, 0.02]} />
        <meshPhysicalMaterial color="#e8f0f8" metalness={0.05} roughness={0.3} />
      </mesh>
    </group>
  )
}

// ==================== 模型组件映射表 ====================

export const MODEL_COMPONENT_MAP: Record<string, React.FC> = {
  'health-bottle':   HealthBottle,
  'capsule-bottle':  CapsuleBottle,
  'paper-box':       PaperBox,
  'cosmetic-bottle': CosmeticBottle,
  'cream-jar':       CreamJar,
  'drink-bottle':    DrinkBottle,
  'food-pouch':      FoodPouch,
  'glass-bottle':    GlassBottle,
  'plastic-bottle':  PlasticBottle,
  'spray-bottle':    SprayBottle,
  'milk-powder-can': MilkPowderCan,
  'softgel-bottle':  SoftgelBottle,
  'gift-box':        GiftBox,
  'cylinder-box':    CylinderBox,
  'electronics-box': ElectronicsBox,
  'perfume-bottle':  PerfumeBottle,
  'reagent-bottle':  ReagentBottle,
  'tea-canister':    TeaCanister,
  'health-gift-box': HealthGiftBox,
  'medicine-box':    MedicineBox,
}