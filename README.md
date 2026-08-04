# AI 3D Model Generator Studio

> 基于 AI 的 3D 模型生成与实时渲染 Web 应用（第一版 Demo）

## 项目概述

AI 3D Model Studio 是一个面向电商产品建模、包装效果预览、商业摄影替代的 Web 应用。用户上传产品参考图，AI 自动生成 3D 立体模型，支持包装标签贴图、多种灯光环境和高清渲染输出。

本仓库为**第一阶段 Demo**：完整网页 UI + 上传功能 + 3D Viewer（示例模型）+ AI 接口预留。

## 功能模块

| 模块 | 状态 | 说明 |
|------|------|------|
| 模型参考图上传 | ✅ 已完成 | 拖拽 / 点击上传，支持正面/45°/侧面多张 |
| 产品标签贴图 | ✅ 已完成 | 平面包装图上传，自动映射为纹理 |
| 3D 模型展示 | ✅ 已完成 | Three.js + React Three Fiber 实时渲染 |
| 示例模型切换 | ✅ 已完成 | 瓶子/盒子/罐子/罐 4 种产品形状 |
| 视角切换 | ✅ 已完成 | 正面/45°/侧面/顶部 4 个预设机位 |
| 灯光预设 | ✅ 已完成 | 商业摄影棚/科技蓝光/奢侈品展示/自定义 |
| 灯光参数 | ✅ 已完成 | 亮度、色温、光源位置、阴影强度 |
| 高清渲染配置 | ✅ 已完成 | 1080P / 4K · PNG/JPG · 3 种背景 |
| AI 模型生成 | ⏳ 第二阶段 | Tripo AI / Meshy AI / Stable 3D 接入 |
| 材质贴图系统 | ⏳ 第四阶段 | 标签 UV 自动贴合 |
| 图片导出 | ⏳ 第五阶段 | Canvas 渲染 + 下载 |

## 技术栈

- **前端框架**: React 18 + TypeScript + Vite
- **3D 渲染**: Three.js, @react-three/fiber, @react-three/drei
- **UI 样式**: Tailwind CSS 3 (自定义深色主题)
- **动画**: Framer Motion
- **图标**: Lucide React
- **工具**: clsx + tailwind-merge

## 快速开始

### 环境要求

- Node.js >= 18.0
- 包管理器: npm / pnpm / yarn 任意一种

### 安装与运行

```bash
# 1. 进入项目目录
cd ai-3d-studio

# 2. 安装依赖（选择你喜欢的包管理器）
npm install
# 或
pnpm install
# 或
yarn

# 3. 启动开发服务器
npm run dev
# 默认地址 http://localhost:3000

# 4. 构建生产版本
npm run build
```

## 项目结构

```
ai-3d-studio/
├── src/
│   ├── components/             # UI 组件
│   │   ├── Header.tsx          # 顶部导航
│   │   ├── UploadPanel.tsx     # 左侧：图片上传面板
│   │   ├── Viewer3D.tsx        # 中央：3D 展示区 + 控制工具栏
│   │   ├── LightingPanel.tsx   # 右侧：灯光渲染控制
│   │   ├── RenderExportPanel.tsx # 右侧：渲染输出
│   │   └── ProgressOverlay.tsx # AI 生成进度弹窗
│   ├── services/
│   │   └── aiService.ts        # ⭐ AI 服务适配层（第二阶段扩展点）
│   ├── types/
│   │   └── app.ts              # 全局类型定义 + 预设配置
│   ├── lib/
│   │   └── utils.ts            # 工具函数
│   ├── App.tsx                 # 主应用入口（状态管理）
│   ├── main.tsx                # React 挂载
│   └── index.css               # Tailwind 基础样式 + 自定义组件类
├── public/
│   └── favicon.svg
├── index.html
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
└── package.json
```

## 第二阶段接入真实 AI API 的扩展方式

`src/services/aiService.ts` 已经预留了统一的 Provider 接口：

```typescript
export interface AIServiceProvider {
  name: 'tripo' | 'meshy' | 'stable3d' | 'openai'
  apiKey?: string

  // 根据参考图片生成3D模型，返回 GLB/GLTF 地址
  generateModelFromImages(images: ReferenceImage[]): Promise<{
    modelUrl: string
    format: 'glb' | 'gltf' | 'obj'
  }>
}
```

接入 Tripo AI 示例：

```typescript
// 1. 在 services/aiService.ts 实现 TripoAIProvider.generateModelFromImages
// 2. 在 App.tsx 中调用
const service = createAIService('tripo', import.meta.env.VITE_TRIPO_API_KEY)
const result = await service.generateModelFromImages(referenceImages)
// 3. 用 useGLTF(result.modelUrl) 替换 Viewer3D 中当前的示例几何模型
```

### 推荐环境变量

```env
VITE_TRIPO_API_KEY=你的_Tripo_AI_API_KEY
VITE_MESHY_API_KEY=你的_Meshy_AI_API_KEY
```

## UI 设计风格

- 灵感来源: Apple Vision Pro · Blender · Figma
- 整体风格: **极简深色科技感** + 半透明玻璃拟态
- 配色系统:
  - 背景: `#050507` ~ `#1a1a25` 深空灰
  - 主强调: 蓝紫渐变 `#3b82f6` → `#8b5cf6`
  - 辅助: Cyan `#06b6d4` · Pink `#ec4899` · Green `#10b981`
  - 玻璃: `rgba(255,255,255,0.06)` + backdrop-blur

## 常见问题

**Q: 3D 场景空白或报错？**
A: 浏览器需支持 WebGL 2.0。建议 Chrome/Edge/Firefox 最新版。

**Q: 如何替换示例模型为真实 GLB？**
A: 在 `Viewer3D.tsx` 的 `ProductModel` 组件中，用 drei 的 `useGLTF('/your-model.glb')` 替换现有几何体即可。

**Q: 上传的图片和标签贴图如何持久化？**
A: 当前版本仅存在浏览器内存中。生产版本请上传到对象存储（S3/OSS）并保存 URL。

## 开发阶段计划

| 阶段 | 里程碑 |
|------|--------|
| 第一阶段 ✅ | 完整 UI + 上传 + 3D Viewer Demo + AI 接口预留 |
| 第二阶段 | 接入 Tripo AI / Meshy AI / Stable 3D API |
| 第三阶段 | GLB/GLTF 模型动态加载、版本管理 |
| 第四阶段 | UV 展开、标签贴图贴合、材质编辑器 |
| 第五阶段 | 高清渲染队列、多分辨率导出、电商模板批量生成 |

---

© 2025 AI 3D Model Generator Studio · Demo Version 0.1
