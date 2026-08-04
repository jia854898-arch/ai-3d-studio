import { useEffect, useMemo, useRef, useCallback } from 'react'
import * as THREE from 'three'
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js'
import type { StudioLight, LightTransformMode } from '../../types/app'
import { SHADOW_QUALITY_MAP_SIZE } from '../../types/app'
import LightGizmo from './LightGizmo'
import LightTransformControls from './LightTransformControls'
import LightHelper from './LightHelper'

interface LightControllerProps {
  light: StudioLight
  selected?: boolean
  transformMode?: LightTransformMode
  onChange: (light: StudioLight) => void
  onClick?: () => void
  onDuplicate?: (id: string) => void
}

let rectAreaLibInitialized = false

export default function LightController({
  light,
  selected = false,
  transformMode = 'translate',
  onChange,
  onClick,
  onDuplicate,
}: LightControllerProps) {
  const groupRef = useRef<THREE.Group>(null)

  // 初始化 RectAreaLight Uniforms Lib（仅一次）
  useEffect(() => {
    if (light.type === 'rectArea' && !rectAreaLibInitialized) {
      RectAreaLightUniformsLib.init()
      rectAreaLibInitialized = true
    }
  }, [light.type])

  const color = useMemo(() => new THREE.Color(light.color), [light.color])
  const shadowMapSize = SHADOW_QUALITY_MAP_SIZE[light.shadowQuality]
  const pos = light.position

  // RectArea 阴影光源：同方向隐藏 DirectionalLight
  const shadowLight = useMemo(() => {
    if (light.type !== 'rectArea' || !light.castShadow) return null
    return createRectAreaShadowLight(light)
  }, [light])

  return (
    <group ref={groupRef}>
      {/* 真实 Three.js 灯光 */}
      {light.type === 'directional' && (
        <directionalLight
          position={[pos.x, pos.y, pos.z]}
          target-position={[light.target?.x ?? 0, light.target?.y ?? 0, light.target?.z ?? 0]}
          intensity={light.intensity}
          color={color}
          castShadow={light.castShadow}
          shadow-mapSize={[shadowMapSize, shadowMapSize]}
          shadow-bias={-0.0001}
          shadow-camera-near={0.1}
          shadow-camera-far={50}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
        />
      )}

      {light.type === 'point' && (
        <pointLight
          position={[pos.x, pos.y, pos.z]}
          intensity={light.intensity}
          color={color}
          distance={20}
          decay={2}
          castShadow={light.castShadow}
          shadow-mapSize={[shadowMapSize, shadowMapSize]}
          shadow-bias={-0.0001}
        />
      )}

      {light.type === 'spot' && (
        <spotLight
          position={[pos.x, pos.y, pos.z]}
          target-position={[light.target?.x ?? 0, light.target?.y ?? 0, light.target?.z ?? 0]}
          intensity={light.intensity}
          color={color}
          angle={0.5}
          penumbra={0.5}
          distance={30}
          decay={2}
          castShadow={light.castShadow}
          shadow-mapSize={[shadowMapSize, shadowMapSize]}
          shadow-bias={-0.0001}
        />
      )}

      {light.type === 'rectArea' && (
        <RectAreaLightPair light={light} color={color} />
      )}

      {/* RectArea 隐藏阴影光 */}
      {shadowLight && (
        <primitive object={shadowLight} />
      )}

      {/* 3D 视窗交互：Gizmo + TransformControls + Helper */}
      {selected ? (
        <LightTransformControls
          light={light}
          mode={transformMode}
          onChange={onChange}
          onDragStartDuplicate={onDuplicate}
        >
          <LightGizmo light={light} selected={selected} onClick={onClick} />
        </LightTransformControls>
      ) : (
        <LightGizmo light={light} selected={selected} onClick={onClick} />
      )}

      {selected && (
        <group position={[light.position.x, light.position.y, light.position.z]}>
          <LightHelper light={light} />
        </group>
      )}
    </group>
  )
}

function RectAreaLightPair({ light, color }: { light: StudioLight; color: THREE.Color }) {
  const pos = light.position
  const rotation = light.rotation ?? { x: 0, y: 0, z: 0 }
  const width = light.width ?? 2
  const height = light.height ?? 1

  const groupRef = useRef<THREE.Group>(null)

  useEffect(() => {
    if (!groupRef.current) return
    groupRef.current.position.set(pos.x, pos.y, pos.z)
    groupRef.current.rotation.set(rotation.x, rotation.y, rotation.z)
  }, [pos, rotation])

  return (
    <group ref={groupRef}>
      <rectAreaLight
        width={width}
        height={height}
        intensity={light.intensity * 2}
        color={color}
        position={[0, 0, 0]}
        rotation={[0, 0, 0]}
      />
    </group>
  )
}

function createRectAreaShadowLight(light: StudioLight): THREE.DirectionalLight {
  const pos = light.position
  const rotation = light.rotation ?? { x: 0, y: 0, z: 0 }

  // 计算矩形光的朝向：默认平面朝 +Z，旋转后得到世界空间 forward
  const euler = new THREE.Euler(rotation.x, rotation.y, rotation.z)
  const forward = new THREE.Vector3(0, 0, 1).applyEuler(euler).normalize()

  const shadowLight = new THREE.DirectionalLight(light.color, light.intensity * 0.5)
  shadowLight.position.set(pos.x, pos.y, pos.z)
  shadowLight.target.position.set(pos.x + forward.x, pos.y + forward.y, pos.z + forward.z)
  shadowLight.castShadow = true
  const size = SHADOW_QUALITY_MAP_SIZE[light.shadowQuality]
  shadowLight.shadow.mapSize.set(size, size)
  shadowLight.shadow.bias = -0.0001
  shadowLight.shadow.camera.near = 0.1
  shadowLight.shadow.camera.far = 50
  shadowLight.shadow.camera.left = -10
  shadowLight.shadow.camera.right = 10
  shadowLight.shadow.camera.top = 10
  shadowLight.shadow.camera.bottom = -10

  // 隐藏显示：只用于投射阴影，不渲染 gizmo
  shadowLight.visible = false

  return shadowLight
}
