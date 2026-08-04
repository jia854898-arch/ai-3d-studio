# 专业 3D 灯光编辑系统设计文档

## 1. 目标

在「AI Product Studio」的模型预览模块中，增加一套类似 C4D 的专业 3D 灯光编辑系统。用户可以在 3D 场景中可视化地添加、移动、调整灯光，并实时看到模型光影变化。

## 2. 设计原则

- **扩展而非替换**：保留现有 `LightingConfig` 单灯预设系统作为快速模式；新增 `StudioLightSystem` 作为专业模式。
- **灯光与模型解耦**：灯光系统只作用于 Three.js 场景，不依赖具体模型来源（示例模型 / AI 生成 GLB 均可）。
- **可视化编辑**：所有灯光都带 3D Gizmo 和 TransformControls，支持鼠标拖拽。
- **Area Light 阴影模拟**：RectAreaLight 本身不投射阴影，通过绑定一个同方向的隐藏 DirectionalLight 来模拟柔光箱阴影。

## 3. 数据模型

### 3.1 新增类型（`src/types/app.ts`）

```ts
export type StudioLightType = 'directional' | 'point' | 'spot' | 'rectArea'
export type ShadowQuality = 'low' | 'medium' | 'high'

export interface StudioLight {
  id: string
  name: string
  type: StudioLightType
  color: string
  intensity: number // 0 ~ 10
  position: { x: number; y: number; z: number }
  rotation?: { x: number; y: number; z: number } // rectArea 专用
  target?: { x: number; y: number; z: number }   // directional / spot 用
  castShadow: boolean
  shadowQuality: ShadowQuality
  width?: number   // rectArea 宽度
  height?: number  // rectArea 高度
  shadowLightId?: string // 内部使用的阴影光源 id
}

export interface StudioLightSystem {
  enabled: boolean
  lights: StudioLight[]
  ambientIntensity: number
}
```

### 3.2 状态管理

- `App.tsx` 新增 `studioLightSystem: StudioLightSystem` 状态。
- 当 `studioLightSystem.enabled === true` 时，`Viewer3D` 使用 `StudioLightSystem` 渲染灯光，忽略 `LightingConfig`。
- 当 `studioLightSystem.enabled === false` 时，回退到现有 `LightingConfig`。

## 4. 组件架构

```
src/components/
├── LightingPanel.tsx          # Tab 容器：预设 / 专业灯光
├── 3d/
│   ├── LightController.tsx    # 单个灯光的 R3F 渲染 + TransformControls
│   ├── LightGizmo.tsx         # 灯光图标、方向线、辅助可视化
│   ├── LightingEditor.tsx     # 专业灯光编辑器 UI
│   └── LightingPresets.tsx    # 预设和三点布光逻辑
```

### 4.1 `LightingPanel.tsx`

- 顶部两个 Tab：「预设」「专业灯光」。
- 「预设」Tab：保留现有 4 个预设卡片 + 单灯参数调节。
- 「专业灯光」Tab：渲染 `LightingEditor`。

### 4.2 `LightingEditor.tsx`

功能：
- 开关：启用/禁用专业灯光系统。
- 灯光列表：显示所有灯光，可展开编辑参数。
- 添加灯光：选择类型（方向光 / 点光 / 聚光 / 矩形光）。
- 三点布光快捷按钮。
- 预设选择：默认摄影棚、电商白底、高级商业广告、科技蓝光、暖色产品展示。

每个灯光可编辑参数：
- 名称
- 类型（只读，添加后不可改）
- 颜色（Color Picker）
- 强度（0-10）
- 位置 X/Y/Z（数字输入）
- 阴影开关
- 阴影质量（低 / 中 / 高）
- rectArea 额外：宽度、高度、旋转

### 4.3 `LightController.tsx`

- 接收 `StudioLight` 配置。
- 根据 `type` 渲染对应 Three.js 灯光：
  - `directional` → `DirectionalLight`
  - `point` → `PointLight`
  - `spot` → `SpotLight`
  - `rectArea` → `RectAreaLight` + 隐藏的 `DirectionalLight`（仅投射阴影）
- 包裹 `TransformControls` 实现拖拽移动。
- 灯光位置变化时同步回调到父组件，更新 `StudioLightSystem`。

### 4.4 `LightGizmo.tsx`

- 在 3D 场景中显示灯光图标（Sphere + 发光材质）。
- 对方向光 / 聚光 / rectArea 绘制光源方向线。
- 对 rectArea 显示可调大小的矩形灯板（PlaneGeometry）。

## 5. 3D 场景集成

### 5.1 `Viewer3D.tsx` 改动

- 新增 props：`studioLightSystem: StudioLightSystem`。
- 在 `Canvas` 内新增 `StudioLightSystemRenderer` 组件：
  - 当 `enabled` 为 true 时，渲染所有 `LightController`。
  - 当 `enabled` 为 false 时，不渲染任何专业灯光（由现有 `SceneLighting` 接管）。
- 保持 `SceneLighting` 不变，确保现有功能不受影响。

### 5.2 阴影配置

- 每个灯光独立控制 `castShadow`。
- 阴影质量映射：
  - low → shadow-mapSize 512
  - medium → shadow-mapSize 1024
  - high → shadow-mapSize 2048
- 开启阴影的灯光，`shadowLightId` 指向一个隐藏的 DirectionalLight（对 rectArea）或直接使用灯光本身（其他类型）。

## 6. 预设配置

### 6.1 三点布光

点击「摄影棚模式」按钮后生成：

| 名称 | 类型 | 位置 | 强度 | 颜色 |
|------|------|------|------|------|
| Key Light | directional | (5, 8, 5) | 1.5 | #ffffff |
| Fill Light | directional | (-5, 4, 3) | 0.8 | #e8f0ff |
| Rim Light | directional | (0, 5, -5) | 1.2 | #fff4e0 |

### 6.2 灯光预设

- **默认摄影棚**：单方向光 (2, 4, 3)，强度 1.2，柔和阴影。
- **电商白底**：双方向光 + 补光，高亮度，弱化阴影。
- **高级商业广告**：三点布光 + 低环境光，强对比。
- **科技蓝光**：冷色调主光 + 蓝色轮廓光。
- **暖色产品展示**：暖色主光 + 柔和补光。

## 7. 与 AI 生成模型兼容

- 灯光系统不读取 `generatedModel` 内容，只监听场景中的 Mesh。
- AI 生成 GLB 加载后，模型加入场景即自动被现有 / 专业灯光照亮。
- 所有灯光默认 `castShadow = true`，模型 Mesh 在加载时会被设置 `castShadow / receiveShadow`（已有逻辑）。

## 8. 边界与异常

- 当 `studioLightSystem.enabled` 切换时，灯光平滑过渡（避免闪烁）。
- 删除灯光时，确保同步清理对应的隐藏阴影光源。
- RectAreaLight 需要 `RectAreaLightUniformsLib` 初始化，在 `Viewer3D` 首次渲染时完成。

## 9. 实现顺序

1. 扩展 `src/types/app.ts` 新增类型和预设。
2. 创建 `components/3d/` 目录及基础组件。
3. 修改 `LightingPanel.tsx` 增加 Tab。
4. 在 `App.tsx` 新增状态并传递给 `Viewer3D`。
5. 在 `Viewer3D.tsx` 集成 `StudioLightSystemRenderer`。
6. 验证现有模型加载和灯光编辑功能。
