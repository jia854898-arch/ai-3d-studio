/**
 * 生成测试用瓶子 GLB 模型
 * 使用 Three.js 创建程序化瓶子几何体并导出为 GLB 文件
 */
import * as THREE from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { writeFileSync, mkdirSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outputPath = resolve(__dirname, '..', 'public', 'models', 'test-bottle.glb')

// 创建场景
const scene = new THREE.Scene()

// 瓶身材质
const bodyMaterial = new THREE.MeshStandardMaterial({
  color: '#6366f1',
  roughness: 0.3,
  metalness: 0.1,
})

// 瓶盖材质
const capMaterial = new THREE.MeshStandardMaterial({
  color: '#f59e0b',
  roughness: 0.2,
  metalness: 0.5,
})

// 标签材质
const labelMaterial = new THREE.MeshStandardMaterial({
  color: '#ffffff',
  roughness: 0.4,
  metalness: 0.05,
})

// 瓶身：圆柱体（底部稍宽）
const bodyGeo = new THREE.CylinderGeometry(0.75, 0.85, 2.4, 48)
const body = new THREE.Mesh(bodyGeo, bodyMaterial)
body.position.y = 0
body.castShadow = true
body.receiveShadow = true
scene.add(body)

// 瓶颈：细圆柱体
const neckGeo = new THREE.CylinderGeometry(0.32, 0.48, 0.7, 48)
const neck = new THREE.Mesh(neckGeo, bodyMaterial)
neck.position.y = 1.55
neck.castShadow = true
neck.receiveShadow = true
scene.add(neck)

// 瓶盖螺纹环
const ringGeo = new THREE.TorusGeometry(0.38, 0.04, 16, 48)
const ring = new THREE.Mesh(ringGeo, capMaterial)
ring.position.y = 1.95
ring.rotation.x = Math.PI / 2
ring.castShadow = true
scene.add(ring)

// 瓶盖
const capGeo = new THREE.CylinderGeometry(0.36, 0.38, 0.45, 48)
const cap = new THREE.Mesh(capGeo, capMaterial)
cap.position.y = 2.2
cap.castShadow = true
cap.receiveShadow = true
scene.add(cap)

// 标签带
const labelGeo = new THREE.CylinderGeometry(0.77, 0.77, 0.8, 48, 1, true, 0, Math.PI * 0.85)
const label = new THREE.Mesh(labelGeo, labelMaterial)
label.position.y = 0.1
label.castShadow = true
scene.add(label)

// 导出 GLB
const exporter = new GLTFExporter()
exporter.parse(
  scene,
  (gltf) => {
    const buffer = Buffer.from(gltf)
    mkdirSync(dirname(outputPath), { recursive: true })
    writeFileSync(outputPath, buffer)
    console.log(`✅ test-bottle.glb 已生成: ${outputPath} (${(buffer.length / 1024).toFixed(1)} KB)`)
  },
  (error) => {
    console.error('❌ GLB 导出失败:', error)
    process.exit(1)
  },
  {
    binary: true,
    onlyVisible: false,
    truncateDrawRange: true,
    maxTextureSize: 2048,
  }
)