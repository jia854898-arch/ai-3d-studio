import * as THREE from 'three'
import { useEffect, useMemo, useRef, useState } from 'react'
import { TransformControls, useGLTF } from '@react-three/drei'
import { useStudio } from '../store'
import { assetById } from '../catalog'
import LightFixture from './LightFixture'
import type { StudioObject } from '../types'

const registry = new Map<string, THREE.Group>()

function AssetContent({ obj }: { obj: StudioObject }) {
  const def = assetById(obj.assetId || '')
  const built = useMemo(() => (def ? def.build(obj.color || def.defaultColor) : null), [def, obj.color])
  useEffect(() => () => {
    built?.traverse((c) => {
      const mesh = c as THREE.Mesh
      if (mesh.isMesh) {
        mesh.geometry?.dispose()
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        mats.forEach((mm) => mm?.dispose())
      }
    })
  }, [built])
  if (!built) return null
  return <primitive object={built} />
}

function ModelContent({ obj }: { obj: StudioObject }) {
  const url = `/api/model?url=${encodeURIComponent(obj.modelUrl || '')}`
  const { scene } = useGLTF(url)
  const prepared = useMemo(() => {
    const clone = scene.clone(true)
    const box = new THREE.Box3().setFromObject(clone)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const target = 0.42
    const k = size.y > 0 ? target / size.y : 1
    clone.scale.setScalar(k)
    clone.position.set(-center.x * k, -box.min.y * k, -center.z * k)
    clone.traverse((c) => {
      const mesh = c as THREE.Mesh
      if (mesh.isMesh) {
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    })
    return clone
  }, [scene])
  return <primitive object={prepared} />
}

function CardContent({ obj }: { obj: StudioObject }) {
  const texture = useMemo(() => {
    if (!obj.image) return null
    const tex = new THREE.TextureLoader().load(obj.image)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [obj.image])
  useEffect(() => () => texture?.dispose(), [texture])
  return (
    <group>
      <mesh position={[0, 0.36, 0]} castShadow>
        <boxGeometry args={[0.52, 0.68, 0.02]} />
        {texture ? <meshStandardMaterial map={texture} roughness={0.5} /> : <meshStandardMaterial color="#d8d4cc" roughness={0.5} />}
      </mesh>
      <mesh position={[0, 0.02, 0]} castShadow>
        <boxGeometry args={[0.3, 0.04, 0.24]} />
        <meshStandardMaterial color="#3a3833" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.06, -0.06]} rotation-x={-0.18}>
        <boxGeometry args={[0.03, 0.36, 0.03]} />
        <meshStandardMaterial color="#3a3833" roughness={0.5} />
      </mesh>
    </group>
  )
}

export function ObjectNode({ obj }: { obj: StudioObject }) {
  const ref = useRef<THREE.Group>(null)
  const select = useStudio((s) => s.select)
  const selected = useStudio((s) => s.selectedId === obj.id)

  useEffect(() => {
    if (ref.current) registry.set(obj.id, ref.current)
    return () => { registry.delete(obj.id) }
  }, [obj.id])

  return (
    <group
      ref={ref}
      position={obj.position}
      rotation-y={obj.rotationY}
      scale={obj.scale}
      onClick={(e) => {
        e.stopPropagation()
        select(obj.id)
      }}
    >
      {obj.kind === 'asset' && <AssetContent obj={obj} />}
      {obj.kind === 'model' && <ModelContent obj={obj} />}
      {obj.kind === 'card' && <CardContent obj={obj} />}
      {obj.kind === 'light' && <LightFixture obj={obj} />}
      {selected && (
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, 0]}>
          <ringGeometry args={[obj.kind === 'light' ? 0.42 : 0.5, obj.kind === 'light' ? 0.47 : 0.56, 48]} />
          <meshBasicMaterial color={obj.kind === 'light' ? '#d99a2b' : '#b8552e'} transparent opacity={0.9} />
        </mesh>
      )}
    </group>
  )
}

export function TransformGizmo() {
  const selectedId = useStudio((s) => s.selectedId)
  const mode = useStudio((s) => s.mode)
  const snap = useStudio((s) => s.snap)
  const objects = useStudio((s) => s.objects)
  const updateObject = useStudio((s) => s.updateObject)
  const setOrbitEnabled = useStudio((s) => s.setOrbitEnabled)
  const [target, setTarget] = useState<THREE.Group | null>(null)

  useEffect(() => {
    setTarget(selectedId ? registry.get(selectedId) ?? null : null)
  }, [selectedId, objects])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        const el = document.activeElement
        if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return
        useStudio.getState().removeObject(selectedId)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId])

  if (!target) return null
  const snapXZ = (v: number) => (snap ? Math.round(v / 0.25) * 0.25 : v)
  const snapY = (v: number) => (snap ? Math.round(v / 0.1) * 0.1 : v)
  const sync = () => {
    const p = target.position
    updateObject(selectedId || '', {
      position: [snapXZ(p.x), Math.max(0, Math.min(3, snapY(p.y))), snapXZ(p.z)],
      rotationY: target.rotation.y,
      scale: Math.max(0.1, Math.min(5, target.scale.x)),
    })
  }
  return (
    <TransformControls
      object={target}
      mode={mode}
      showX={mode !== 'rotate'}
      showY={mode === 'translate'}
      showZ={mode !== 'rotate' && mode !== 'scale'}
      onMouseDown={() => setOrbitEnabled(false)}
      onMouseUp={() => {
        setOrbitEnabled(true)
        sync()
      }}
      onObjectChange={sync}
    />
  )
}
