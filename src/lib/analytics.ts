/**
 * 埋点分析模块
 * 支持 GA4 / Umami / 自定义后端
 */

type EventType = 'page_view' | 'cta_click' | 'feature_interaction' | 'conversion'

interface EventData {
  [key: string]: string | number | boolean
}

/**
 * 发送埋点事件
 */
export function trackEvent(event: EventType, data: EventData = {}) {
  // 开发环境打印日志
  if ((import.meta as any).env?.DEV) {
    console.log('[Analytics]', event, data)
  }

  // GA4
  if (typeof window !== 'undefined' && (window as any).gtag) {
    ;(window as any).gtag('event', event, data)
  }

  // Umami（自托管）
  if (typeof window !== 'undefined' && (window as any).umami) {
    ;(window as any).umami.track(event, data)
  }

  // 自定义后端（预留）
  // fetch('/api/analytics', { method: 'POST', body: JSON.stringify({ event, data }) })
}

/**
 * 页面初始化埋点
 */
export function initAnalytics() {
  // 这里可以初始化 GA4 / Umami SDK
  // 实际部署时在 index.html 中引入 SDK 脚本
}
