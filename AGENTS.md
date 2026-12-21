# AGENTS.md — Vercel × Optical Lens Template (v3.0)

本文件面向所有在本仓库内进行 **Vibecoding 业务落地** 或 **模板维护** 的 AI Coding Agent。视觉理念与色值定义以 [DESIGN.md](./DESIGN.md) 为准，本文件定义必须遵守的**工程红线、组件选型规则与验收命令**。

---

## 1. 架构真相源（Single Source of Truth）

- **唯一视觉源**：`src/core/optical-tokens.css`（四套官方主题 Token、无描边实体色阶、光学棱镜、毛玻璃、动效与低功耗降级）。
- **唯一运行时引擎**：`src/core/optical-engine.ts`（零依赖、SSR 安全，提供光标聚焦委托、增量 Toast、分段器、无级滑块 `--opt-slider-ratio` 同步、悬浮滚动条与 `inert` 焦点锁）。
- **样式与框架适配**：
  - Tailwind v4：`src/core/tailwind-theme.css`（映射 `bg-canvas` / `bg-surface-1..3` / `text-ink-*` / `border-divider`）。
  - Tailwind v3：`src/core/tailwind-v3-preset.ts`。
  - React / Next.js：`src/react/`（`OpticalProvider`、`OpticalCollapse`、`OpticalSegmentedControl`、`OpticalSelect`、`OpticalScrollArea`、`useOpticalConfig`、`usePrismSpotlight`）。
- **严禁直接编辑编译产物或备份目录**：不要修改 `dist/`、`dist-standalone/`、`.tmp-standalone-*/`、`milestone/`；所有改动必须在 `src/` 或 `preview/` 中完成并重新构建。

---

## 2. Vibecoding 业务开发落地规范（DO / DON'T）

### 2.1 色彩、层级与无描边原则
- **强制使用语义 Token**：一律使用 `bg-canvas` / `bg-surface-1` / `bg-surface-2` / `bg-surface-3` 与 `text-ink-primary` / `text-ink-secondary` / `text-ink-muted` / `text-ink-subtle`，**禁止**硬编码 `#000`、`#fff`、`bg-zinc-*`、`text-gray-*` 或半透明白/黑叠加，确保 `oled` / `white` / `deep-cyan` / `eclipse-red` 四套主题无缝切换且满足 WCAG AA（≥ 4.5:1）。
- **去描边实体层级**：卡片、输入框容器、色块与分段器轨道依靠 `Z0 → Z3` 实色色阶区分层级，**禁止**默认套 `border border-divider` 或 3D 内阴影/斜面高光（仅允许数据表上下收口细线、分组内部分割线 `border-t border-divider` 与输入校验危险态）。
- **稀缺强调色**：`--opt-accent-fg` / `--opt-accent-bg` 仅用于关键强调与稀缺徽章；主按钮使用高反差反色 `.optical-btn-primary`，次级操作使用 `.optical-btn-tonal` / `.optical-btn-ghost`。

### 2.2 组件选型与反模式红线
| 场景 | 正确用法 | 严禁写法 |
| :--- | :--- | :--- |
| 2–4 项互斥模式切换（主题/指标/预设） | `.optical-seg-group` + `.optical-seg-tab`（纯平无框滑动指示器） | 手写带外框/3D 投影的胶囊组 |
| 多文件代码块 / 文档标签栏 | `.optical-file-tab`（扁平标签，无外层胶囊轨道） | 胶囊套胶囊（Pill-in-Pill） |
| Hero 顶部版本或状态提示 | 简洁纯文字等宽眉标（Eyebrow），或融入遥测数据列 | 带底色的大胶囊里再套小胶囊公告条 |
| 动态高度展开 / 标签与视图切换（卡片、表格、代码块、页面模式） | React 统一使用 `OpticalCollapse`（支持 `open` 展开收起、`contentKey` 动态高度过渡及 `slide` 视图切入）；**间距必须写在折叠子元素内部 `pt-*`**，外层父容器禁止对折叠块施加 `space-y`/`gap` | 直接条件硬切换导致页面突变、外层 `space-y`/`gap` 导致折叠末帧残余空行跳变、或在 JSX 硬写 `data-animate="false"` 导致重渲染打断动画 |
| 悬浮通知 | `createToastStackController()`（`.optical-toast-item.optical-liquid-glass`，0px 外框 + 2px 语义微条，固定置于最顶层 `--opt-z-toast: 90` 之上且由 `ResizeObserver` 按真实卡片高度动态等距排列） | 将通知层级压在抽屉/弹窗之下、写死槽位固定 `64px` 高度导致单行通知间距过大、或自写圆点外扩光晕 |
| 居中确认弹窗 | 阻断式高危确认采用 `.optical-dialog.optical-liquid-glass.optical-dialog-frosted` + `.optical-backdrop-frosted`（0px 无框通透毛玻璃 + 左侧 2px 语义竖条 + 细分割线列表） | 在毛玻璃弹窗内嵌套不透明 `bg-surface-2` 实色盒子或过度压黑遮罩导致丧失毛玻璃通透感 |
| 精密数据表 / 密集列表队列 | 齐平无框细分割线（`border-t border-b border-divider`）：数据表悬停行亮底、非悬停行 `opacity: 0.36`；可勾选/选中的密集列表使用 `.optical-luma-list` / `.optical-luma-item`（常态选中行套用悬停亮底聚焦、未选中行 `opacity: 0.36`；悬停非选中行时选中行与悬停行**同时聚焦**、其余行 `0.36`） | 给非焦点列表行加 `filter: blur()`、给选中行叠多层透明阶梯/左侧竖条，或**在同一视图容器内把流光棱镜与亮度梯度聚焦重复叠加**（三选一，严禁混用） |
| 抽屉 / 模态框打开 | 同步调用 `setViewportOverlayState(true)` 对 `#optical-viewport` 与 `.optical-flat-nav` 施加景深与原生 `inert`（通知栈保持顶层可交互） | 只盖半透明遮罩而不锁底层键盘焦点，或把通知栈一起设为 `inert` 导致抽屉内报错不可见 |
| 胶囊按钮交互（`.optical-btn-*`） | 仅靠实色悬停明度变化与按压缩放表达层级反馈 | 给小尺寸 `rounded-full` 按钮叠加 `.optical-prism`（聚光灯直径过大导致 360° 全亮、半圆端显细） |
| 折叠卡片内嵌详情区与持久操作按钮（如应用/撤回） | 内嵌摘要/日志/Diff 灰框（`bg-surface-2`）仅承载内容；卡片级底部操作栏留在外层卡片原生底色（`bg-surface-1`）上；持久操作按钮优先保持原位锚定，若展开后需移至卡片右下角，须用单一 DOM 节点配合 `.optical-spatial-dock` 与 `OpticalCollapse` 同步 `0.34s var(--opt-ease)` 连续位移 | 把卡片底部操作按钮塞进内嵌 `bg-surface-2` 灰框内部，或在展开/收起时卸载顶部按钮并在底部瞬移重挂 |
| 文本输入框聚焦（`input` / `textarea`） | 靠实色色阶抬升（`focus:bg-surface-2` / `focus-within:bg-surface-3`）+ `.optical-prism.prism-focus-within` 1px 流光表达聚焦 | 给文本输入框或其容器加 `focus-visible:outline` / `outline-offset-2`（文本输入框点击即触发 `:focus-visible`，会套出双层亮白外框） |
| 下拉选择 / 组合框 / 锚定浮层 | React 使用 `OpticalSelect`（`createPortal` 到 `document.body` + `.optical-popover`，基于 `getBoundingClientRect()` 测量锚定位置，打开态由测量完成后的 `data-open` 门控，关闭时保留坐标淡出）；或无障碍原语配合 `.optical-popover`（`--opt-z-popover: 85`，仅过渡 `opacity` / `transform`） | 原生裸 `<select>` 控件；在动态定位的 `fixed` / `absolute` 浮层上使用 `transition-all` 或过渡 `top` / `left` / `width` 导致菜单从 `(0,0)` 或旧坐标飞入 |
| 工具栏横向条件显隐控件 | `.optical-collapse-x` + `.optical-collapse-x-inner`（`grid-template-columns: 0fr → 1fr` 零间隙横向展开，`0.3s var(--opt-ease)` 与 `.optical-seg-indicator` 同步；间距写在内部 `pl-*`，收起态 `pointer-events: none` 且对内部控件施加 `inert`） | 条件硬挂载/卸载把相邻右对齐 `.optical-seg-group` 挤开瞬移；对横向折叠外层施加 `gap-*` 或使用 `transition-all` |
| 桌面端主容器宽度 | 默认 `max-w-7xl mx-auto px-4 sm:px-8`（移动端自适应） | 过窄的 `max-w-4xl` / `max-w-5xl` 浪费宽屏空间 |

### 2.3 零布局抖动（Zero-CLS）要求
- **根视口滚动条预留槽位**：文档级滚动由 `optical-tokens.css` 统一在 `html` 上声明 `scrollbar-gutter: stable;`（仅作用于 `html`，禁止同时加在 `body` 上引发双倍留白），彻底杜绝展开卡片/折叠面板跨越 `100vh` 时滚动条突然出现导致的横向宽度骤变；固定高度的局部滚动容器优先使用 `OpticalScrollArea`（`.optical-scroll-root` 悬浮 4px 滚动条，0px 占位）。
- 会动态切换文案的按钮（如 `APO: ON/OFF`、`Geist/Inter`、`开启/关闭`）必须锁定固定最小宽度（`min-w-[...]` + `whitespace-nowrap`）。
- 动态出现的校验报错、状态提示、骨架屏，或左右切换标签/视图模式导致的内容高度变化（Dynamic Height Transition），必须使用 `OpticalCollapse`（`.optical-collapse` + `ResizeObserver` 测高过渡 + `0.55 → 1` 轻交叉淡入或 `slide` 视图切入）平滑形变；展开/收起期间内层必须保持全宽稳定排版（`w-full`），且**外层容器禁止对 `<OpticalCollapse>` 施加 `space-y-*` / `gap-*`**（间距必须写在内部 `pt-*` 中随高度归零），严禁出现展开无动画、过冲回跳或折叠末尾残余空行跳变。
- **0 意外跳变 + 空间连续性 + 动效预算（Spatial Continuity & Motion Budget）**：所有空间/几何变化（展开收起、位置转移、视图/标签切换、抽屉弹窗）必须连续可中断过渡（`180ms–340ms var(--opt-ease)`），持久按钮遵循「静态锚点优先 → `.optical-spatial-dock` 共享位移次之 → 严禁瞬移」；同时对高频微交互（输入、悬停、即时开关、高频列表点击）保持极速跟手（`≤120ms` 或瞬时），不为“全动画”牺牲响应速度，且全量遵守 `prefers-reduced-motion`。
- `bindDelegatedPrismSpotlights()` 全局委托一次即可；分段器 `initOpticalSegmentedControl()` 已具备 `WeakMap` 幂等保护，禁止在普通点击回调里反复全量重初始化。

---

## 3. 浏览器渲染与 CSS 引擎硬红线（修改核心样式前必读）

1. **禁止触发毛玻璃 Backdrop Root 陷阱（CSS Filter Effects L2）**
   - 任何包含 `backdrop-filter` 子元素的祖先节点（如 `.optical-toast-slot`）**全生命周期严禁设置 `opacity < 1`、`will-change: opacity` 或 `filter !== none`**（包括入场/离场动画期间）。否则浏览器会创建临时 Backdrop Root，导致毛玻璃在过渡期间失效、结束瞬间硬切跳变。
   - 通知入场/离场必须保持槽位与卡片恒定 `opacity: 1`，在 `.optical-toast-item` 自身连续插值 `backdrop-filter`、`background-color`、`box-shadow`，并确保四套主题 `--opt-toast-filter` 与零态维持完全一致的 3 函数签名（`blur(...) saturate(...) brightness(...)`）。
2. **保护 1px 圆角棱镜遮罩（防圆角晕影、防非整数 DPI 直边翻倍 & 防 `alpha²` 变细）**
   - 光标聚光灯 `radial-gradient` 必须写在 `background-image` 中，严禁改成 3 层 `mask-composite: intersect, exclude`（Chromium Skia 会在远处圆角溢出微弱晕影）。
   - `::before` / `::after` 1px 描边遮罩必须使用 `box-sizing: border-box` + `border: 1px solid transparent` + `mask-clip: padding-box, no-clip`（`-webkit-mask-clip` 写在标准属性之前），配合 `background-origin: border-box; background-clip: border-box; background-repeat: no-repeat` 且状态覆盖仅改 `background-image` / `background-color`——严禁退回 `padding: 1px + content-box`（150% DPI 下直边会被取整拉成 2px、圆角仅 ~1px），同时确保外圆角只抗锯齿一次且渐变不在 1px 边框处回绕。
   - `data-prism="apo"` 模式必须保持纯单色方向弧光，严禁退回 360° 静态死框线。
3. **LightningCSS / Tailwind v4 编译顺序**
   - `-webkit-backdrop-filter`、`-webkit-mask`、`-webkit-mask-clip` 必须始终写在对应无前缀标准属性之前。
   - 涉及 `data-optical-reduced="true"` 或 `prefers-reduced-motion: reduce` 的降级规则，须核对选择器权重能否覆盖高权重组件类（如 `.optical-toast-item.optical-liquid-glass`）。
4. **禁止对浮层过渡定位坐标（坐标飞行陷阱）**
   - 动态锚定的 `fixed` / `absolute` 浮层（下拉菜单、组合框、气泡卡片）严禁对 `top`、`left`、`width` 或 `all` 声明过渡（含 `transition-all`）：浏览器会从 `(0,0)` 或上次残留坐标逐帧插值，产生菜单飞出 / 错位。
   - 统一使用 `.optical-popover` + `data-open`：仅在测得锚定矩形（`useLayoutEffect` + `getBoundingClientRect()`）后才置 `data-open="true"`，过渡仅限 `opacity` 与 `transform`；关闭淡出期间必须保留上次坐标（不可清零回 `(0,0)`），并对隐藏态设置 `inert`。

---

## 4. 改动后的必跑验证清单

任何涉及 `src/` 或 `preview/` 的改动，交付前必须执行：

```bash
npm test      # Vitest 单元测试（SSR 安全、4D 状态、Toast 增量 DOM、分段器幂等）
npm run build # tsc --noEmit + build:lib + build:site + build:standalone（生成离线 HTML）
```

- 修改 `src/core/optical-tokens.css` 的遮罩、毛玻璃或过渡动画后，须核验 `dist-standalone/*.html` 编译后的 CSS 未被 LightningCSS 误删关键前缀或滤镜函数，并在真实 Chromium 中抽查四套主题（`oled` / `white` / `deep-cyan` / `eclipse-red`）的视觉渲染。
- 修改核心设计行为或新增公共 Token / 原子类后，同步更新 `DESIGN.md`。

