import * as THREE from 'three'
import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useStudio } from '../store'
import Studio from './Studio'
import { ObjectNode, TransformGizmo } from './ObjectNode'
import { ASPECT_RATIO } from '../ui/aspect'

function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const fov = useStudio((s) => s.camera.fov)
  const orbitEnabled = useStudio((s) => s.orbitEnabled)
  const jump = useStudio((s) => s.cameraJump)
  const controls = useRef<any>(null)

  useEffect(() => {
    camera.fov = fov
    camera.updateProjectionMatrix()
  }, [camera, fov])

  useEffect(() => {
    if (!jump) return
    camera.position.set(...jump.pos)
    controls.current?.target.set(0, 0.45, 0)
    controls.current?.update()
  }, [jump, camera])

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enabled={orbitEnabled}
      enableDamping
      dampingFactor={0.08}
      minDistance={1.2}
      maxDistance={9}
      maxPolarAngle={Math.PI / 2 - 0.02}
      target={[0, 0.45, 0]}
    />
  )
}

function CaptureController() {
  const capture = useStudio((s) => s.capture)
  const clearCapture = useStudio((s) => s.clearCapture)
  const notify = useStudio((s) => s.notify)
  const { gl, scene, camera } = useThree()

  useEffect(() => {
    if (!capture) return
    const cam = camera as THREE.PerspectiveCamera
    const base = capture.resolution === '4k' ? 3840 : 1920
    const aspect = ASPECT_RATIO[useStudio.getState().camera.aspect] ?? gl.domElement.width / gl.domElement.height
    const w = aspect >= 1 ? base : Math.round(base * aspect)
    const h = aspect >= 1 ? Math.round(base / aspect) : base

    const prev = new THREE.Vector2()
    gl.getSize(prev)
    const prevAspect = cam.aspect
    const prevTone = gl.toneMappingExposure
    try {
      gl.toneMappingExposure = prevTone
      gl.setSize(w, h, false)
      cam.aspect = w / h
      cam.updateProjectionMatrix()
      gl.render(scene, cam)
      const url = gl.domElement.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = url
      a.download = `studiolite-${capture.resolution === '4k' ? '4K' : '1080P'}-${Date.now()}.png`
      a.click()
      notify(`已导出 ${w}×${h} 照片`)
    } catch (e) {
      notify('拍照失败：' + (e as Error).message)
    } finally {
      gl.setSize(prev.x, prev.y, false)
      cam.aspect = prevAspect
      cam.updateProjectionMatrix()
      clearCapture()
    }
  }, [capture, gl, scene, camera, clearCapture, notify])

  return null
}

export default function Viewport() {
  const objects = useStudio((s) => s.objects)
  const select = useStudio((s) => s.select)
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 1.6, 4.5], fov: 35 }}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      onPointerMissed={() => select(null)}
      className="!absolute inset-0"
    >
      <color attach="background" args={['#dcd8d0']} />
      <Suspense fallback={null}>
        <Studio />
        {objects.map((o) => (
          <ObjectNode key={o.id} obj={o} />
        ))}
        <TransformGizmo />
      </Suspense>
      <CameraRig />
      <CaptureController />
    </Canvas>
  )
}
