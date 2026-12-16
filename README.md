# Vercel × Optical Lens Frontend Template (v3.0)

一套**单一真源（Single Source of Truth）**的多主题光学设计系统模板：包含框架无关的 CSS Design Tokens 与 TypeScript 运行时引擎、Tailwind CSS v4/v3 原生主题映射、React / Next.js（App Router）适配层、Vite 实时预览站，以及支持一键打包的离线单文件演示页。

---

## 目录结构

```text
├── AGENTS.md                       # AI Coding Agent 工程红线、选型与验收规范
├── DESIGN.md                       # Stitch 兼容的设计系统规范文档
├── README.md                       # 本说明文档
├── package.json                    # 包导出、脚本与依赖配置
├── index.html                      # 预览站入口导航页
├── src/
│   ├── index.ts                    # 核心包主入口导出
│   ├── core/
│   │   ├── optical-tokens.css      # 唯一真源 CSS（@layer 隔离 + 四主题 + WCAG AA）
│   │   ├── optical-engine.ts       # 框架无关 TS 引擎（SSR 安全 + rAF + 增量 Toast + 滑块 + inert）
│   │   ├── tailwind-theme.css      # Tailwind v4 @theme 与 dark 变体映射
│   │   └── tailwind-v3-preset.ts   # Tailwind v3 兼容 Preset
│   └── react/
│       ├── index.ts                # React 适配层主入口导出
│       ├── OpticalProvider.tsx     # React / Next.js 客户端 Provider
│       ├── OpticalSegmentedControl.tsx # 声明式平滑分段控件
│       ├── OpticalScrollArea.tsx   # 零偏移悬浮滚动条组件
│       ├── useOpticalConfig.ts     # 4D 光学状态响应式 Hook
│       └── usePrismSpotlight.ts    # 局部 1px 聚光灯绑定 Hook
├── preview/                        # 直接引用 src/core/* 真实源码的交互预览页
│   ├── fonts.css                   # 预览专用精简拉丁可变字体子集（离线自动内联）
│   ├── shared.css                  # Tailwind v4 + fonts.css + tailwind-theme.css + optical-tokens.css
│   ├── component-kit.html/.ts      # 10 组光学组件交互图鉴
│   └── theme-variants.html/.ts     # WebGL 棱镜体积光、四主题对比与轻量自定义配色实验室
├── docs/
│   └── tailwind-integration.md     # Tailwind v4/v3、Next.js App Router、本地字体与 QA 指南
├── tests/
│   └── optical-engine.test.ts      # Vitest 单元测试
├── scripts/
│   └── build-standalone.mjs        # 离线可双击单文件 HTML 打包脚本
└── milestone/                      # 历史版本备份（v1.0.0.zip 与 v2.4 重构前归档）
```

---

## 5 分钟快速开始

### 1. 本地开发预览（推荐）

```bash
npm install
npm run dev
```

启动后浏览器访问控制台输出的本地地址（默认 `http://localhost:5173`），即可实时体验：
- `/` — 模板中枢入口
- `/preview/component-kit.html` — 10 组光学组件图鉴
- `/preview/theme-variants.html` — WebGL 体积光、四主题与自定义配色实验室

### 2. 导出可双击的离线单文件 HTML

如果你需要把预览页直接发给同事、产品或设计师离线双击打开（无需启动 Node 服务、零 CDN 依赖）：

```bash
npm run build:standalone
```

构建完成后，在 `dist-standalone/` 目录会生成两个完全自包含的离线 HTML：
- `dist-standalone/optical-component-kit.html`
- `dist-standalone/optical-theme-variants.html`

> 它们由同一个 Vite 管线从 `src/core/*` 编译内联而成，彻底消灭“静态预览页与真实源码脱节”的问题。

### 3. 校验与全量构建

```bash
npm test            # 运行 Vitest 单元测试
npm run typecheck   # TypeScript 严格模式检查
npm run build       # 类型检查 + 编译库产物 (dist/lib) + 构建预览站 (dist/site) + 离线单文件
```

---

## 在真实业务项目中接入

### 场景 A：Next.js (App Router) + Tailwind CSS v4

1. 在全局样式 `app/globals.css` 引入：

```css
@import "tailwindcss";
@import "@optical-lens/template/tailwind-theme.css";
@import "@optical-lens/template/tokens.css";
```

2. 在 `app/layout.tsx` 注入防闪屏脚本并包裹 `OpticalProvider`：

```tsx
import { OpticalProvider, getOpticalInitScript } from '@optical-lens/template/react';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: getOpticalInitScript({ defaults: { theme: 'oled', prism: 'on' } }),
          }}
        />
      </head>
      <body>
        <OpticalProvider defaults={{ theme: 'oled', prism: 'on', ambient: 'on', font: 'geist' }}>
          <div id="optical-viewport">{children}</div>
        </OpticalProvider>
      </body>
    </html>
  );
}
```

### 场景 B：任意纯原生 / Vue / Astro 项目

```ts
import '@optical-lens/template/tokens.css';
import {
  initOpticalEngine,
  bindDelegatedPrismSpotlights,
  setOpticalConfig,
} from '@optical-lens/template';

initOpticalEngine({ defaults: { theme: 'deep-cyan', prism: 'on' } });
const cleanup = bindDelegatedPrismSpotlights();

// 动态切换 4 维属性（自动写入 localStorage 并通知订阅者）
setOpticalConfig({ theme: 'white', prism: 'apo' });
```

更多细节（Tailwind v3 配置、字体自托管/离线方案、Headless UI 结合最佳实践与 12 项上线 QA 清单），请查阅 [docs/tailwind-integration.md](./docs/tailwind-integration.md)。

---

## 生产级组件选型建议

本模板提供完整的视觉 CSS 与轻量运行时引擎，但在大型业务中，**强烈建议复杂弹层采用「Headless 无障碍底座 + Optical 视觉类」组合**：
- **命令面板 (⌘K)**：使用 `cmdk` + `.optical-liquid-glass .optical-prism .prism-hover`
- **抽屉 / 对话框**：使用 `Radix UI Dialog` / `Vaul` + `.optical-drawer .optical-prism .prism-hover`（打开时联动 `setViewportOverlayState(true)`）
- **全局通知**：使用 `sonner`（或直接使用本引擎内置的零依赖 `createToastStackController`）

---

## 浏览器兼容性基线

| 浏览器 | 最低版本 | 关键特性支持说明 |
|---|---|---|
| Chrome / Edge | **105+** | 全特性支持（含 Chromium SVG `#optical-refract` 液态玻璃折射） |
| Safari | **16.4+** | 支持 `@property`、`:has()`、`mask-composite`；液态玻璃优雅降级为 CSS `blur(22px)` |
| Firefox | **128+** | 支持 `@property`、`:has()` 与定制 `::-moz-range-thumb`；液态玻璃优雅降级为 CSS `blur(22px)` |

---

## 许可证

[MIT](./LICENSE)

