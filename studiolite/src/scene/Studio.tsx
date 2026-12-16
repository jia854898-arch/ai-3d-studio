import * as THREE from 'three'
import { useMemo } from 'react'
import { Environment, Lightformer } from '@react-three/drei'
import { useStudio } from '../store'
import { LIGHT_PRESETS } from '../types'

function kelvinToColor(k: number) {
  // 近似色温映射（2000K 暖橙 → 8000K 冷蓝）
  const t = Math.min(1, Math.max(0, (k - 2500) / 5000))
  const r = 1
  const g = 0.62 + 0.38 * t
  const b = 0.35 + 0.65 * t
  return new THREE.Color(r, g, b)
}

function Cyclorama() {
  const backdrop = useStudio((s) => s.backdrop)
  const geometry = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(2.8, 0)
    shape.lineTo(-1.4, 0)
    shape.absarc(-1.4, 1.2, 1.2, -Math.PI / 2, Math.PI, true)
    shape.lineTo(-2.6, 3.4)
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 7, bevelEnabled: false, curveSegments: 24 })
    geo.translate(0, 0, -3.5)
    geo.rotateY(-Math.PI / 2)
    geo.computeVertexNormals()
    return geo
  }, [])
  return (
    <mesh geometry={geometry} receiveShadow position={[0, 0, -1.6]}>
      <meshStandardMaterial color={backdrop.color} roughness={backdrop.floor === 'glossy' ? 0.18 : 0.92} metalness={backdrop.floor === 'glossy' ? 0.25 : 0.02} />
    </mesh>
  )
}

export default function Studio() {
  const lights = useStudio((s) => s.lights)
  const preset = LIGHT_PRESETS[lights.preset] || LIGHT_PRESETS.classic
  const color = kelvinToColor(lights.temperature)
  const intensity = lights.intensity
  const ambient = lights.ambient ?? preset.ambient

  return (
    <group>
      <Cyclorama />
      <ambientLight intensity={ambient * 0.6} color={color} />
      <hemisphereLight intensity={ambient * 0.5} color={color} groundColor="#8a8378" />
      {/* 主光（柔光箱模拟：方向光 + 大面积阴影） */}
      <directionalLight
        position={preset.key}
        intensity={2.6 * intensity}
        color={color}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-radius={8}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-2}
        shadow-camera-near={0.5}
        shadow-camera-far={20}
      />
      {/* 辅光 */}
      <directionalLight position={preset.fill} intensity={1.1 * intensity} color={color} />
      {/* 轮廓光 */}
      <spotLight position={[preset.rim > 0 ? -2.5 : 2.5, 4, -3]} angle={0.5} penumbra={0.8} intensity={preset.rim * intensity * 30} color={lights.preset === 'neon' ? '#7fd4ff' : color} />
      {lights.preset === 'neon' && <pointLight position={[3, 1.2, -1.5]} intensity={18} color="#ff5fa2" />}
      <Environment resolution={64}>
        <group rotation={[0, 0.5, 0]}>
          <Lightformer form="rect" intensity={2.2 * intensity} color={color} position={[0, 4, 2]} scale={[6, 2, 1]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={1.2 * intensity} color={color} position={[-4, 2, 2]} rotation-y={Math.PI / 4} scale={[3, 2, 1]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={1.6 * intensity} color={color} position={[4, 2, 2]} rotation-y={-Math.PI / 4} scale={[3, 2, 1]} target={[0, 0, 0]} />
          <Lightformer form="ring" intensity={0.8} color="#ffffff" position={[0, 3, -4]} scale={2} target={[0, 0, 0]} />
        </group>
      </Environment>
    </group>
  )
}
