/**
 * 首页 Hero 区 3D 实时展示
 * 复用产品模型库，自动旋转 + 摄影棚灯光，暗色背景
 */
import { Suspense, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, ContactShadows, Float } from '@react-three/drei'
import { CosmeticBottle, CreamJar, GiftBox } from '../../models/productModels'

function RotatingGroup({ children }: { children: React.ReactNode }) {
  const ref = useRef<any>(null)
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.3
  })
  return (
    <group ref={ref} position={[0, -0.2, 0]}>
      {children}
    </group>
  )
}

export default function Hero3DShowcase() {
  return (
    <div className="absolute inset-0">
      <Canvas
        camera={{ position: [0, 1.5, 7], fov: 40 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: 'transparent' }}
      >
        <ambientLight intensity={0.4} />
        <directionalLight position={[5, 8, 5]} intensity={1.5} color="#E3BDF5" />
        <directionalLight position={[-5, 3, -3]} intensity={0.8} color="#FFD176" />
        <pointLight position={[0, 4, 4]} intensity={0.6} color="#ffffff" />

        <Suspense fallback={null}>
          <RotatingGroup>
            <Float speed={2} rotationIntensity={0.2} floatIntensity={0.4}>
              <group position={[-1.8, 0, 0]} scale={0.9}>
                <CosmeticBottle />
              </group>
            </Float>
            <Float speed={1.6} rotationIntensity={0.2} floatIntensity={0.5}>
              <group position={[0, -0.3, 0.5]} scale={1.1}>
                <CreamJar />
              </group>
            </Float>
            <Float speed={2.4} rotationIntensity={0.2} floatIntensity={0.3}>
              <group position={[1.9, -0.1, -0.3]} scale={0.85}>
                <GiftBox />
              </group>
            </Float>
          </RotatingGroup>

          <ContactShadows position={[0, -1.4, 0]} opacity={0.5} scale={12} blur={2.5} far={4} color="#000000" />
          <Environment preset="city" />
        </Suspense>
      </Canvas>
    </div>
  )
}
