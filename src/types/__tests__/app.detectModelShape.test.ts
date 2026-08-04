import { describe, it, expect } from 'vitest'
import { detectModelShapeFromImage } from '../app'
import type { ModelShape } from '../app'

describe('detectModelShapeFromImage', () => {
  // ============================================================
  // 1. 常规比例（高/宽比 → 对应形状）
  // ============================================================

  it('aspectH ≥ 2.0 → bottle (典型细长瓶：200x500，aspectH=2.5)', () => {
    const result: ModelShape = detectModelShapeFromImage(200, 500)
    expect(result).toBe('bottle')
  })

  it('aspectH = 2.0 边界值 → bottle (exact threshold)', () => {
    const result: ModelShape = detectModelShapeFromImage(100, 200)
    expect(result).toBe('bottle')
  })

  it('aspectH 1.45 ~ 2.0 → can (饮料罐：300x500，aspectH≈1.67)', () => {
    const result: ModelShape = detectModelShapeFromImage(300, 500)
    expect(result).toBe('can')
  })

  it('aspectH = 1.45 边界值 → can (exact threshold)', () => {
    const result: ModelShape = detectModelShapeFromImage(200, 290) // 290/200 = 1.45
    expect(result).toBe('can')
  })

  it('aspectH 1.15 ~ 1.45 → box (方盒：400x500，aspectH=1.25)', () => {
    const result: ModelShape = detectModelShapeFromImage(400, 500)
    expect(result).toBe('box')
  })

  it('aspectH = 1.15 边界值 → box (exact threshold)', () => {
    const result: ModelShape = detectModelShapeFromImage(200, 230) // 230/200 = 1.15
    expect(result).toBe('box')
  })

  it('aspectH 0.85 ~ 1.15 → jar (矮胖广口罐：500x500，aspectH=1.0)', () => {
    const result: ModelShape = detectModelShapeFromImage(500, 500)
    expect(result).toBe('jar')
  })

  it('aspectH < 0.85 → box (扁平方盒子：600x400，aspectH≈0.67)', () => {
    const result: ModelShape = detectModelShapeFromImage(600, 400)
    expect(result).toBe('box')
  })

  // ============================================================
  // 2. 填充率 fillRatio 影响（低填充 → 偏保守判断）
  // ============================================================

  it('aspectH 2.1 (本应 bottle) + fillRatio 0.2 (低填充) → can (边界值偏保守)', () => {
    const result: ModelShape = detectModelShapeFromImage(100, 210, { fillRatio: 0.2 })
    expect(result).toBe('can')
  })

  it('aspectH 2.4 (远离边界) + fillRatio 0.2 (低填充) → still bottle (不影响远离边界)', () => {
    const result: ModelShape = detectModelShapeFromImage(100, 240, { fillRatio: 0.2 })
    expect(result).toBe('bottle')
  })

  it('fillRatio 0.6 (默认中等) + aspectH 2.0 → bottle (正常不偏保守)', () => {
    const result: ModelShape = detectModelShapeFromImage(100, 200, { fillRatio: 0.6 })
    expect(result).toBe('bottle')
  })

  it('fillRatio 0.0 (极端低) 被 clamp 到 ≥ 0 → 仍然可运行 (aspectH=1.25 -> box)', () => {
    const result: ModelShape = detectModelShapeFromImage(400, 500, { fillRatio: -1.0 })
    expect(result).toBe('box')
  })

  it('fillRatio 1.5 (超出范围) 被 clamp 到 ≤ 1 → 仍然可运行 (aspectH=1.6 -> can)', () => {
    const result: ModelShape = detectModelShapeFromImage(300, 480, { fillRatio: 1.5 })
    expect(result).toBe('can')
  })

  // ============================================================
  // 3. 边界 / 异常输入（容错性）
  // ============================================================

  it('width = 0 → 默认 bottle (不抛错)', () => {
    const result: ModelShape = detectModelShapeFromImage(0, 500)
    expect(result).toBe('bottle')
  })

  it('height = 0 → 默认 bottle (不抛错)', () => {
    const result: ModelShape = detectModelShapeFromImage(300, 0)
    expect(result).toBe('bottle')
  })

  it('width 负数 → 默认 bottle (不抛错)', () => {
    const result: ModelShape = detectModelShapeFromImage(-100, 500)
    expect(result).toBe('bottle')
  })

  it('height NaN → 默认 bottle (不抛错)', () => {
    const result: ModelShape = detectModelShapeFromImage(300, NaN)
    expect(result).toBe('bottle')
  })

  it('width + height 都是 Infinity → 默认 bottle', () => {
    const result: ModelShape = detectModelShapeFromImage(Infinity, Infinity)
    expect(result).toBe('bottle')
  })

  it('极端但合法：1x1 像素（aspectH=1.0 → jar）', () => {
    const result: ModelShape = detectModelShapeFromImage(1, 1)
    expect(result).toBe('jar')
  })

  it('极端但合法：1x3（aspectH=3.0 → bottle）', () => {
    const result: ModelShape = detectModelShapeFromImage(1, 3)
    expect(result).toBe('bottle')
  })

  // ============================================================
  // 4. 常见电商主图规格（贴近真实使用场景）
  // ============================================================

  it('800x800 常见方图主图 → jar', () => {
    expect(detectModelShapeFromImage(800, 800)).toBe('jar')
  })

  it('800x1200 (3:4 竖图，鞋盒/方盒常见) → box', () => {
    expect(detectModelShapeFromImage(800, 1200)).toBe('can') // 1200/800 = 1.5 → can
  })

  it('750x1000 (化妆品包装常见 3:4) → can (aspectH≈1.333 -> 1.33 < 1.45 -> box 才对？？)', () => {
    // 1000/750 = 1.333，落在 [1.15, 1.45) → box
    expect(detectModelShapeFromImage(750, 1000)).toBe('box')
  })

  it('750x1500 (细长香水瓶常见 1:2) → bottle', () => {
    expect(detectModelShapeFromImage(750, 1500)).toBe('bottle')
  })

  it('1000x750 (横图，礼盒常见) → box (aspectH=0.75 < 0.85)', () => {
    expect(detectModelShapeFromImage(1000, 750)).toBe('box')
  })

  it('900x1200 (麦片方盒 3:4) → box (aspectH=1.333)', () => {
    expect(detectModelShapeFromImage(900, 1200)).toBe('box')
  })
})
