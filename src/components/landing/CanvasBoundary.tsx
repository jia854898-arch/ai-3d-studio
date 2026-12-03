/**
 * 3D Canvas 错误边界：WebGL 不可用时降级为静态视觉，避免整页崩溃
 */
import { Component, type ReactNode } from 'react'

interface State { hasError: boolean }

export default class CanvasBoundary extends Component<{ children: ReactNode; fallback?: ReactNode }, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error) {
    console.warn('[CanvasBoundary] 3D 展示降级:', error.message)
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? (
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 60% 40% at 50% 45%, rgba(144,97,160,0.25) 0%, rgba(236,193,108,0.10) 50%, transparent 75%)' }}
        />
      )
    }
    return this.props.children
  }
}
