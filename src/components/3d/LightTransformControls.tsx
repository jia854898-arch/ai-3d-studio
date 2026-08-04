import { useEffect, useRef, useCallback, type ReactNode } from 'react'
import { TransformControls } from '@react-three/drei'
import * as THREE from 'three'
import type { StudioLight, LightTransformMode } from '../../types/app'

interface LightTransformControlsProps {
  light: StudioLight
  mode: LightTransformMode
  onChange: (light: StudioLight) => void
  onDragStartDuplicate?: (id: string) => void
  children?: ReactNode
}

export default function LightTransformControls({
  light,
  mode,
  onChange,
  onDragStartDuplicate,
  children,
}: LightTransformControlsProps) {
  const groupRef = useRef<THREE.Group>(null)
  const transformRef = useRef<any>(null)
  const lastStateRef = useRef({
    position: light.position,
    rotation: light.rotation ?? { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  })
  const shiftRef = useRef(false)

  // 同步外部状态到 group
  useEffect(() => {
    if (!groupRef.current) return
    groupRef.current.position.set(light.position.x, light.position.y, light.position.z)

    let rot = light.rotation ?? { x: 0, y: 0, z: 0 }

    // directional / spot：从 target 反推初始旋转，确保切换模式时朝向正确
    if ((light.type === 'directional' || light.type === 'spot') && light.target) {
      const dir = new THREE.Vector3(
        light.target.x - light.position.x,
        light.target.y - light.position.y,
        light.target.z - light.position.z
      ).normalize()
      if (dir.lengthSq() > 0) {
        const dummy = new THREE.Object3D()
        dummy.position.set(0, 0, 0)
        dummy.lookAt(dir)
        rot = { x: dummy.rotation.x, y: dummy.rotation.y, z: dummy.rotation.z }
      }
    }

    groupRef.current.rotation.set(rot.x, rot.y, rot.z)

    // 缩放：rectArea 根据 width/height 反推；其它保持 1
    if (light.type === 'rectArea') {
      const sx = (light.width ?? 2) / 2
      const sy = (light.height ?? 1) / 1
      groupRef.current.scale.set(sx, sy, 1)
    } else {
      groupRef.current.scale.set(1, 1, 1)
    }

    lastStateRef.current = {
      position: light.position,
      rotation: rot,
      scale: { x: groupRef.current.scale.x, y: groupRef.current.scale.y, z: groupRef.current.scale.z },
    }
  }, [light])

  // 监听 Shift 键
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') shiftRef.current = true
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') shiftRef.current = false
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  // TransformControls 底层 mouseDown 事件：Shift+拖动起始复制灯光
  useEffect(() => {
    const controls = transformRef.current
    if (!controls || !onDragStartDuplicate) return

    const onMouseDown = () => {
      if (shiftRef.current) {
        onDragStartDuplicate(light.id)
      }
    }

    controls.addEventListener('mouseDown', onMouseDown)
    return () => {
      controls.removeEventListener('mouseDown', onMouseDown)
    }
  }, [light.id, onDragStartDuplicate])

  const handleChange = useCallback(() => {
    if (!groupRef.current) return

    const g = groupRef.current
    const newPos = {
      x: Number(g.position.x.toFixed(3)),
      y: Number(g.position.y.toFixed(3)),
      z: Number(g.position.z.toFixed(3)),
    }
    const newRot = {
      x: Number(g.rotation.x.toFixed(3)),
      y: Number(g.rotation.y.toFixed(3)),
      z: Number(g.rotation.z.toFixed(3)),
    }
    const newScale = {
      x: Number(g.scale.x.toFixed(3)),
      y: Number(g.scale.y.toFixed(3)),
      z: Number(g.scale.z.toFixed(3)),
    }

    const last = lastStateRef.current

    // 平移模式：更新 position
    if (mode === 'translate') {
      if (
        newPos.x === last.position.x &&
        newPos.y === last.position.y &&
        newPos.z === last.position.z
      ) {
        return
      }
      lastStateRef.current.position = newPos
      onChange({ ...light, position: newPos })
      return
    }

    // 旋转模式：更新 rotation / target
    if (mode === 'rotate') {
      if (
        newRot.x === last.rotation.x &&
        newRot.y === last.rotation.y &&
        newRot.z === last.rotation.z
      ) {
        return
      }
      lastStateRef.current.rotation = newRot

      const update: Partial<StudioLight> = { rotation: newRot }

      // directional / spot：根据旋转更新 target（照射方向）
      if (light.type === 'directional' || light.type === 'spot') {
        const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(newRot.x, newRot.y, newRot.z))
        update.target = {
          x: Number((light.position.x + forward.x).toFixed(3)),
          y: Number((light.position.y + forward.y).toFixed(3)),
          z: Number((light.position.z + forward.z).toFixed(3)),
        }
      }

      onChange({ ...light, ...update })
      return
    }

    // 缩放模式：rectArea 调整 width/height；其它灯光调整 intensity
    if (mode === 'scale') {
      if (
        newScale.x === last.scale.x &&
        newScale.y === last.scale.y &&
        newScale.z === last.scale.z
      ) {
        return
      }
      lastStateRef.current.scale = newScale

      if (light.type === 'rectArea') {
        onChange({
          ...light,
          width: Math.max(0.1, Number((newScale.x * 2).toFixed(3))),
          height: Math.max(0.1, Number((newScale.y * 1).toFixed(3))),
        })
      } else {
        const avgScale = (newScale.x + newScale.y + newScale.z) / 3
        onChange({
          ...light,
          intensity: Math.max(0, Number((light.intensity * avgScale).toFixed(3))),
        })
      }
    }
  }, [light, mode, onChange])

  return (
    <TransformControls
      ref={transformRef}
      mode={mode}
      onChange={handleChange}
      showX
      showY
      showZ
    >
      <group ref={groupRef} position={[light.position.x, light.position.y, light.position.z]}>
        {/* 透明占位，让 TransformControls 有可操作对象 */}
        <mesh visible={false}>
          <boxGeometry args={[0.1, 0.1, 0.1]} />
        </mesh>
        {children}
      </group>
    </TransformControls>
  )
}
