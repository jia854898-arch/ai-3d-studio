import * as THREE from 'three'
import { useMemo } from 'react'
import { Environment, Lightformer } from '@react-three/drei'
import { useStudio } from '../store'

function kelvinToColor(k: number) {
  const t = Math.min(1, Math.max(0, (k - 2500) / 5000))
  return new THREE.Color(1, 0.62 + 0.38 * t, 0.35 + 0.65 * t)
}

/** 弧形无缝天幕：地面平滑过渡到背景墙，尺寸大到任何机位都看不到边缘 */
function Cyclorama() {
  const backdrop = useStudio((s) => s.backdrop)
  const geometry = useMemo(() => {
    const shape = new THREE.Shape()
    // 轮廓在 XZ 剖面（x=深度，y=高度）：前方地面 → 圆弧 → 高墙
    shape.moveTo(9, 0)
    shape.lineTo(-2.2, 0)
    shape.absarc(-2.2, 2.2, 2.2, -Math.PI / 2, Math.PI, true)
    shape.lineTo(-4.4, 7)
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 16, bevelEnabled: false, curveSegments: 32 })
    geo.translate(0, 0, -8)
    geo.rotateY(-Math.PI / 2)
    geo.computeVertexNormals()
    return geo
  }, [])
  return (
    <mesh geometry={geometry} receiveShadow position={[0, 0, 0]}>
      <meshStandardMaterial
        color={backdrop.color}
        roughness={backdrop.floor === 'glossy' ? 0.16 : 0.95}
        metalness={backdrop.floor === 'glossy' ? 0.3 : 0.02}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

/** 无限纯色背景：不可见地面只接收影子，背景为纯净色 */
function InfiniteBackdrop() {
  const backdrop = useStudio((s) => s.backdrop)
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <shadowMaterial transparent opacity={0.22} color="#1a1712" />
      </mesh>
    </>
  )
}

export default function Studio() {
  const lights = useStudio((s) => s.lights)
  const backdrop = useStudio((s) => s.backdrop)
  const color = kelvinToColor(lights.temperature)
  const ambient = lights.ambient

  return (
    <group>
      <color attach="background" args={[backdrop.mode === 'infinite' ? backdrop.color : '#dcd8d0']} />
      {backdrop.mode === 'cyclorama' ? <Cyclorama /> : <InfiniteBackdrop />}
      <ambientLight intensity={ambient * 0.9} color={color} />
      <hemisphereLight intensity={ambient * 0.6} color={color} groundColor="#8a8378" />
      <Environment resolution={64}>
        <group rotation={[0, 0.5, 0]}>
          <Lightformer form="rect" intensity={1.4 * lights.intensity} color={color} position={[0, 4, 2]} scale={[6, 2, 1]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={0.8 * lights.intensity} color={color} position={[-4, 2, 2]} rotation-y={Math.PI / 4} scale={[3, 2, 1]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={0.8 * lights.intensity} color={color} position={[4, 2, 2]} rotation-y={-Math.PI / 4} scale={[3, 2, 1]} target={[0, 0, 0]} />
        </group>
      </Environment>
    </group>
  )
}
