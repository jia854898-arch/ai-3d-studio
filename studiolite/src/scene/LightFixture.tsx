import * as THREE from 'three'
import { useMemo } from 'react'
import { useStudio } from '../store'
import { HEAD_HEIGHT, type StudioObject } from '../types'

function kelvinToColor(k: number) {
  const t = Math.min(1, Math.max(0, (k - 2500) / 5000))
  return new THREE.Color(1, 0.62 + 0.38 * t, 0.35 + 0.65 * t)
}

const metal = (c = '#26262a') => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.6 })

function Tripod({ height }: { height: number }) {
  const legs = useMemo(() => {
    const arr: THREE.Object3D[] = []
    for (let i = 0; i < 3; i++) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 10), metal('#3a3a40'))
      const a = (i / 3) * Math.PI * 2
      leg.position.set(Math.sin(a) * 0.17, 0.26, Math.cos(a) * 0.17)
      leg.rotation.set(Math.cos(a) * 0.55, 0, -Math.sin(a) * 0.55)
      leg.castShadow = true
      arr.push(leg)
    }
    return arr
  }, [])
  return (
    <group>
      {legs.map((l, i) => (
        <primitive key={i} object={l} />
      ))}
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.03, height, 12]} />
        <primitive object={metal()} attach="material" />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 0.09, 16]} />
        <primitive object={metal('#4a4a52')} attach="material" />
      </mesh>
    </group>
  )
}

function SoftboxHead({ intensity, color }: { intensity: number; color: THREE.Color }) {
  return (
    <group>
      <mesh castShadow>
        <boxGeometry args={[0.82, 0.82, 0.22]} />
        <primitive object={metal('#1e1e22')} attach="material" />
      </mesh>
      {/* 柔光面板：亮度随强度发光（编辑态可见） */}
      <mesh position={[0, 0, 0.115]} rotation-x={0}>
        <planeGeometry args={[0.74, 0.74]} />
        <meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.55 + Math.min(0.45, intensity * 0.3)} />
      </mesh>
      <mesh position={[0, 0, -0.13]}>
        <boxGeometry args={[0.3, 0.3, 0.06]} />
        <primitive object={metal('#33333a')} attach="material" />
      </mesh>
    </group>
  )
}

function BarrelHead({ intensity, color }: { intensity: number; color: THREE.Color }) {
  return (
    <group>
      <mesh rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.1, 0.12, 0.5, 24]} />
        <primitive object={metal('#22222a')} attach="material" />
      </mesh>
      <mesh position={[0, 0, 0.3]} rotation-x={-Math.PI / 2}>
        <coneGeometry args={[0.13, 0.16, 24, 1, true]} />
        <meshStandardMaterial color="#17171c" roughness={0.5} metalness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0, 0.38]}>
        <circleGeometry args={[0.085, 24]} />
        <meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.6 + Math.min(0.4, intensity * 0.3)} />
      </mesh>
    </group>
  )
}

export default function LightFixture({ obj }: { obj: StudioObject }) {
  const lp = obj.light
  const capturing = useStudio((s) => !!s.capture)
  const target = useMemo(() => new THREE.Object3D(), [])
  if (!lp) return null
  const headY = HEAD_HEIGHT[lp.fixture]
  const color = kelvinToColor(lp.temperature)
  // 物理单位（坎德拉）：距离 3~4m 处需要较大强度
  const candela = lp.intensity * (lp.fixture === 'softbox' ? 55 : 75)

  return (
    <group>
      {/* 光源本体：spotLight 从灯头沿 +Z（灯头朝向）射出，成片时保留 */}
      <group position={[0, headY, 0]} rotation={[lp.pitch, 0, 0]}>
        <spotLight
          position={[0, 0, 0.2]}
          angle={lp.fixture === 'softbox' ? 0.7 : 0.42}
          penumbra={lp.fixture === 'softbox' ? 0.95 : 0.5}
          intensity={candela}
          distance={22}
          decay={1.6}
          color={color}
          castShadow={lp.castShadow}
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0006}
          target={target}
        />
        <primitive object={target} position={[0, 0, 9]} />
      </group>
      {/* 灯具实物：拍照导出时隐藏 */}
      <group visible={!capturing}>
        <Tripod height={headY} />
        <group position={[0, headY, 0]} rotation={[lp.pitch, 0, 0]}>
          {lp.fixture === 'softbox' ? <SoftboxHead intensity={lp.intensity} color={color} /> : <BarrelHead intensity={lp.intensity} color={color} />}
        </group>
      </group>
    </group>
  )
}
