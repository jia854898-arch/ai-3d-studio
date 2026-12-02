import { useEffect, useRef, useMemo } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type {
  PhotographyCameraPreset,
  PhotographyFocalLength,
  PhotographyModelSize,
} from '../../types/app'
import { PHOTOGRAPHY_CAMERA_PRESETS } from '../../types/app'

interface CameraPresetsProps {
  /** 是否启用摄影模式相机控制 */
  enabled: boolean
  /** 当前机位预设 */
  preset: PhotographyCameraPreset
  /** 当前焦距 */
  focalLength: PhotographyFocalLength
  /** 模型尺寸（缩放后的世界空间尺寸） */
  modelSize: PhotographyModelSize
  /** 模型中心高度，用于相机 LookAt */
  modelCenterY?: number
}

/**
 * 全画幅传感器高度（mm），用于把焦距转换为 FOV。
 * 传感器高度 24mm 时，50mm 焦距 ≈ 27° 垂直 FOV。
 */
const FULL_FRAME_SENSOR_HEIGHT = 24

function focalLengthToFov(fl: number): number {
  return 2 * Math.atan(FULL_FRAME_SENSOR_HEIGHT / (2 * fl)) * (180 / Math.PI)
}

/**
 * 根据机位预设和模型尺寸计算目标相机位置。
 * 所有位置都基于模型中心 (0, modelCenterY, 0) 进行构图。
 */
function computeCameraPosition(
  preset: PhotographyCameraPreset,
  size: PhotographyModelSize,
  centerY: number
): THREE.Vector3 {
  const w = Math.max(0.1, size.width)
  const h = Math.max(0.1, size.height)
  const d = Math.max(0.1, size.depth)
  const maxGround = Math.max(w, d)

  switch (preset) {
    case 'front':
      return new THREE.Vector3(0, centerY + h * 0.2, maxGround * 2.2)
    case 'angle':
      return new THREE.Vector3(maxGround * 1.6, centerY + h * 0.25, maxGround * 1.6)
    case 'top':
      return new THREE.Vector3(0, h * 2.2, 0)
    case 'low':
      return new THREE.Vector3(maxGround * 1.2, centerY - h * 0.15, maxGround * 2.4)
    default:
      return new THREE.Vector3(0, centerY + h * 0.2, maxGround * 2.2)
  }
}

/**
 * 摄影模式自动相机系统。
 *
 * 根据模型尺寸和所选机位预设，自动计算并平滑过渡相机位置与 FOV。
 * 切换焦距时也会平滑更新透视投影。
 */
export default function CameraPresets({
  enabled,
  preset,
  focalLength,
  modelSize,
  modelCenterY = 0.6,
}: CameraPresetsProps) {
  const { camera } = useThree()
  const targetPosRef = useRef(new THREE.Vector3())
  const targetFovRef = useRef(focalLengthToFov(focalLength))

  const targetPos = useMemo(() => {
    return computeCameraPosition(preset, modelSize, modelCenterY)
  }, [preset, modelSize, modelCenterY])

  const targetFov = useMemo(() => focalLengthToFov(focalLength), [focalLength])

  // 当预设/焦距变化时更新目标值
  useEffect(() => {
    if (!enabled) return
    targetPosRef.current.copy(targetPos)
    targetFovRef.current = targetFov
  }, [enabled, targetPos, targetFov])

  useFrame(() => {
    if (!enabled) return

    camera.position.lerp(targetPosRef.current, 0.08)
    camera.lookAt(0, modelCenterY, 0)

    // 平滑过渡 FOV（仅透视相机支持）
    if (camera instanceof THREE.PerspectiveCamera) {
      const currentFov = camera.fov
      const diff = targetFovRef.current - currentFov
      if (Math.abs(diff) > 0.05) {
        camera.fov = currentFov + diff * 0.08
        camera.updateProjectionMatrix()
      }
    }
  })

  return null
}

export { PHOTOGRAPHY_CAMERA_PRESETS, focalLengthToFov, computeCameraPosition }