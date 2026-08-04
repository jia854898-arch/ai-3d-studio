import { useCallback, useRef, useEffect } from 'react'
import * as THREE from 'three'
import type { StudioLightSystem, StudioLight } from '../../types/app'
import { duplicateStudioLight } from '../../types/app'
import LightController from './LightController'

interface LightPickerProps {
  system: StudioLightSystem
  onChange: (system: StudioLightSystem) => void
}

export default function LightPicker({ system, onChange }: LightPickerProps) {
  const shiftRef = useRef(false)

  // 全局 Shift 监听（用于 Shift+点击复制）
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

  const updateLight = useCallback((updated: StudioLight) => {
    onChange({
      ...system,
      lights: system.lights.map(l => (l.id === updated.id ? updated : l)),
    })
  }, [system, onChange])

  const selectLight = useCallback((id: string | null) => {
    onChange({ ...system, selectedLightId: id })
  }, [system, onChange])

  const removeLight = useCallback((id: string) => {
    onChange({
      ...system,
      lights: system.lights.filter(l => l.id !== id),
      selectedLightId: system.selectedLightId === id ? null : system.selectedLightId,
    })
  }, [system, onChange])

  const duplicateLight = useCallback((id: string) => {
    const light = system.lights.find(l => l.id === id)
    if (!light) return
    const copy = duplicateStudioLight(light)
    onChange({
      ...system,
      lights: [...system.lights, copy],
      selectedLightId: copy.id,
    })
  }, [system, onChange])

  // Delete 删除选中灯光 / G/R/S 切换变换模式
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (system.selectedLightId) {
          e.preventDefault()
          removeLight(system.selectedLightId)
        }
        return
      }

      if (!system.selectedLightId) return
      switch (e.key.toLowerCase()) {
        case 'g':
          e.preventDefault()
          onChange({ ...system, transformMode: 'translate' })
          break
        case 'r':
          e.preventDefault()
          onChange({ ...system, transformMode: 'rotate' })
          break
        case 's':
          e.preventDefault()
          onChange({ ...system, transformMode: 'scale' })
          break
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [system, removeLight, onChange])

  const handleLightClick = useCallback((id: string) => {
    if (shiftRef.current) {
      duplicateLight(id)
      return
    }
    selectLight(id)
  }, [duplicateLight, selectLight])

  const handleEmptyClick = useCallback(() => {
    selectLight(null)
  }, [selectLight])

  return (
    <group onPointerMissed={handleEmptyClick}>
      {system.lights.map(light => (
        <LightController
          key={light.id}
          light={light}
          selected={light.id === system.selectedLightId}
          transformMode={system.transformMode}
          onChange={updateLight}
          onClick={() => handleLightClick(light.id)}
          onDuplicate={duplicateLight}
        />
      ))}
    </group>
  )
}
