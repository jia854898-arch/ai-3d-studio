# 第二阶段：接入真实 AI 生成 3D 模型（Phase 2 Complete Guide）

> 目标：从「只能看示例模型」升级到「上传产品图 → 真的调 Tripo/Meshy AI → 拿到 GLB → 在 Viewer 里展示真实模型」
> 耗时：30-60 分钟（含注册/充值 API Key）

---

## 🚀 第一步：跑通 Phase 1（必做）

先确保第一版 Demo 能启动。如果现在还跑不通，先把这步搞定。

```powershell
# 0. 安装 Node.js （如还没装）
#    打开 PowerShell 执行：
winget install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements

# 关闭当前 PowerShell，重新打开一个新窗口（使 PATH 生效）

# 1. 进入项目
cd d:\工作文件\设计\网站\ai-3d-studio

# 2. 安装依赖（二选一，推荐 pnpm）
npm install
# 或者更快
npm install -g pnpm
pnpm install

# 3. 启动开发服务器
npm run dev
# 打开 http://localhost:3000 确认：
#   ✅ 页面深色布局出现
#   ✅ 左侧能上传图片
#   ✅ 中央能看到瓶子/盒子示例模型
#   ✅ 右下角可以暂停旋转
```

---

## 🔑 第二步：申请一个 AI 平台 API Key（二选一即可）

### 方案 A：Tripo AI（推荐新手上路）

- **定价**：新用户通常有免费额度；付费约 $0.1 / 次 image_to_model（高质量模型）
- **优点**：支持最多 3 张参考图（正面/45°/侧面）→ 生成更准
- **官网**：https://www.tripo3d.ai/
- **Key 申请**：https://platform.tripo3d.ai/settings/apikeys → 点 Create API Key

### 方案 B：Meshy AI（质量更高，PBR 材质好）

- **定价**：有免费试用；付费约 $0.25 / 次 image_to_3d
- **优点**：模型拓扑、材质细腻，适合商业展示
- **官网**：https://www.meshy.ai/
- **Key 申请**：https://www.meshy.ai/dashboard/api-key-management

---

## ⚙️ 第三步：配置环境变量

1. 在 `ai-3d-studio/` 目录下，复制 `.env.example` 并命名为 **`.env.local`**

   ```powershell
   cd d:\工作文件\设计\网站\ai-3d-studio
   copy .env.example .env.local
   ```

2. 用记事本 / VSCode 打开 `.env.local`，把刚才申请到的 Key 填进去（只填一个即可）：

   ```dotenv
   # .env.local（这个文件不会被 git 提交，放心填真实 Key）
   VITE_TRIPO_API_KEY=tpsk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   # VITE_MESHY_API_KEY=msy_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

   # 两个都填的话，优先用 Tripo
   ```

3. **重启 dev server**（环境变量只在启动时读取）

   ```
   # Ctrl + C 停掉之前的 vite，然后再
   npm run dev
   ```

4. 打开页面 → 看底部状态栏，会从
   > `AI 后端：未配置（Demo 模式）`
   变成
   > `AI 后端：Tripo AI` ✅

---

## 🧪 第四步：跑一次真实生成（验证全链路）

1. 左侧上传至少 **1 张产品参考图**（推荐：纯色背景、清晰的正面产品照）
2. （可选）上传第 2 张 45° 角图 —— 对 Tripo 生成质量提升非常大
3. 点击中间底部 **「生成 3D 模型」** 按钮
4. 观察：
   - 弹出进度弹窗：`AI 分析图片结构 → 生成3D网格模型 → 生成材质与贴图 → 完成`
   - 顶部芯片：`示例模型` → `AI 生成中` → `Tripo AI 生成`（绿色小条）
   - 左上角出现「Task ID + GLB 格式」信息卡片
5. 拖动鼠标旋转模型 —— 看到的就是 Tripo/Meshy 真实生成的模型 🎉

---

## 🔍 第五步：常见问题排查（Phase 2 90% 的问题都在这）

### ❌ 问题 1：还是 Demo 模式（没走真实 API）

- 检查 `.env.local` 文件名有没有拼错（必须是 `.env.local`，不是 `.env.example.local` 或其他）
- 有没有 **重启 vite dev server**？必须重启
- 打开浏览器 DevTools → Console，看有没有一行：
  `[App] 使用 TRIPO 生成模型...`
  如果看到的是 `未配置 AI API Key` → Key 没被读进去

### ❌ 问题 2：创建任务失败（401 Unauthorized / 403 Forbidden）

- Key 错了：去 Tripo/Meshy 后台重新 Copy 一次，不要多复制空格
- 额度用尽：登录官网看余额 / 免费额度是否用完

### ❌ 问题 3：CORS 跨域错误（Console 里 red text）

- 现象：`fetch to https://api.tripo3d.ai has been blocked by CORS policy`
- 原因：Tripo / Meshy 的 OpenAPI 本来是给后端调用的，浏览器直接调会触发 CORS 预检
- **解决 3 选 1**：
  1. **（推荐）** Chrome 装个临时关闭 CORS 的插件如「Allow CORS」打开就能调
  2. 用 vite 的 `server.proxy` 转发 —— 已预留，在 `vite.config.ts` 里加：
     ```ts
     server: {
       port: 3000,
       proxy: {
         '/tripo': {
           target: 'https://api.tripo3d.ai',
           changeOrigin: true,
           rewrite: (p) => p.replace(/^\/tripo/, '')
         }
       }
     }
     ```
     然后把 `aiService.ts` 里的 `https://api.tripo3d.ai/v2/openapi` 换成 `/tripo/v2/openapi`
  3. 上正式环境前务必自建一个 Node 服务做转发（/api/tripo-proxy），这才是安全最佳实践

### ❌ 问题 4：生成完了但 Viewer3D 还是显示示例模型？

- 条件：`generatedModel.provider !== 'demo' && generatedModel.modelUrl 非空` 时才会切 GLB
- 打开 DevTools → Network，搜一下 `.glb` 请求，看是不是 404 / 超时
- Tripo 返回的 model_url 是带临时签名的 S3 链接，通常有效期 1-24 小时
- 如果 `modelUrl` 是空字符串 → API 其实失败了，看看 Console 里是不是有红色 `[TripoAI] 调用失败`，会自动回退 Demo 模式

### ❌ 问题 5：模型加载进来很小 / 很大 / 飘在空中

- 已在 `RealGLBModel` 组件里写了**自动包围盒归一化**（缩放到直径≈3，地面接触，居中）
- 如果你的模型是特别极端的尺寸（比如 1km 的大楼、0.01mm 的珠宝），打开 DevTools 手动调一下：
  - 搜索 `const s = targetSize / maxDim` 改 `targetSize` 即可

### ❌ 问题 6：用 Meshy 时图片传不过去？

- Meshy v2 image-to-3d 只接受 1 张主图（`image` 字段），其他多角度图走 `reference_images[]` 数组，需要时在 `MeshyAIProvider.generateModelFromImages` 的 formData 里扩展

---

## 🧱 Phase 2 代码改动点清单（方便你理解，以后自己改）

| 位置 | 作用 |
|------|------|
| [src/types/app.ts](file:///d:/工作文件/设计/网站/ai-3d-studio/src/types/app.ts) | 新增 `GeneratedModel`、`AIServiceProvider` 接口、`progressToStep` 进度映射 |
| [src/services/aiService.ts](file:///d:/工作文件/设计/网站/ai-3d-studio/src/services/aiService.ts) | ✨ 真实 Tripo AI + Meshy AI Provider（任务创建 → 2.5s 轮询 → 进度回调 → 返回 GLB URL），失败自动回退 Demo |
| [src/App.tsx](file:///d:/工作文件/设计/网站/ai-3d-studio/src/App.tsx) | 增加 `generatedModel` state；从 `createAIServiceFromEnv()` 读取 Key；handleGenerate3D 先试真实再 fallback 模拟；底部状态栏显示当前 Provider |
| [src/components/Viewer3D.tsx](file:///d:/工作文件/设计/网站/ai-3d-studio/src/components/Viewer3D.tsx) | 新增 `generatedModel` prop → 存在就 `useGLTF(url)` 加载真实模型，否则用本地示例；自动 Box3 缩放居中；顶部加了「Tripo AI 生成」信息卡 |
| [.env.example](file:///d:/工作文件/设计/网站/ai-3d-studio/.env.example) | VITE_TRIPO_API_KEY / VITE_MESHY_API_KEY / VITE_FORCE_DEMO_MODE |

---

## 🗺️ Phase 3~5 路线图（下一步建议）

| 阶段 | 做什么 | 预计工作量 |
|------|--------|-----------|
| **Phase 3** | 模型历史列表、重新加载上次生成结果、下载 GLB 文件到本地 | 0.5 天 |
| **Phase 4** | 标签贴图 UV 贴合（把包装图投到包装盒六个面，而不是直接覆盖整模型） | 2-3 天（需要 3D 算法知识或找 unwrap 库） |
| **Phase 5** | 高清渲染导出（用 `gl.renderTarget` 离屏渲染到 4K，支持纯白 / 透明背景，一键下载 PNG） | 1-2 天 |
| **Prod 必做** | 加一层 Node 代理（不要前端直传 Key）；用户系统；生成记录存数据库 | 3-5 天 |

---

## 💡 提交你跑通后的验证清单（Copy 出来用）

- [ ] 底部显示 `AI 后端：Tripo AI` 或 `Meshy AI`
- [ ] 上传 1 张图片 + 点「生成 3D 模型」
- [ ] 进度条能跑、4 个阶段依次出现
- [ ] 进度到 100% 后，左上角出现 Task ID 卡片
- [ ] 模型能拖动旋转 / 滚轮缩放 / 视角切换都正常
- [ ] ContactShadows 阴影正常贴地
- [ ] 关了 Key（把 .env.local 清空）仍能回退到 Demo 模式（容错）

---

如果跑不通或遇到 CORS，把 Console 的红色报错和 Network 面板里 `task` 请求的 Response 发给我，我来帮你定位。
