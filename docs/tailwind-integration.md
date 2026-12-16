# Tailwind CSS v4 / v3、Next.js 与生产工程集成指南

本文档完整替代旧版残缺的集成说明，所有类名、Token 变量、TS API 均与 [src/core/optical-tokens.css](../src/core/optical-tokens.css) 和 [src/core/optical-engine.ts](../src/core/optical-engine.ts) 保持 100% 同步。

---

## 1. Tailwind CSS v4 接入（推荐）

`optical-tokens.css` 已将全部基础样式包裹在 `@layer base`，将全部光学组件类包裹在 `@layer components`。在 CSS 级联层规范中，Tailwind v4 的 `@layer utilities` 优先级天然高于前两者，因此你可以在任何 `.optical-*` 元素上自由叠加 `w-*`、`p-*`、`bg-*`、`text-*` 工具类而不会发生权重冲突。

### `app/globals.css`（或 `src/index.css`）

```css
@import "tailwindcss";
@import "@optical-lens/template/tailwind-theme.css";
@import "@optical-lens/template/tokens.css";
```

引入后即可直接使用以下语义工具类（自动随四套主题实时切换）：

| 类别 | 可用 Tailwind 工具类 | 底层 CSS Token |
|---|---|---|
| 画布与表面 | `bg-canvas`, `bg-surface-1`, `bg-surface-2`, `bg-surface-3`, `bg-surface-hover` | `--opt-canvas`, `--opt-surface-1..3`, `--opt-surface-hover` |
| 四级文本 | `text-ink-primary`, `text-ink-secondary`, `text-ink-muted`, `text-ink-subtle` | `--opt-text-primary`, `--opt-text-secondary`, `--opt-text-muted`, `--opt-text-subtle` |
| 分割线与强调 | `border-divider`, `bg-accent-bg`, `text-accent-fg` | `--opt-divider`, `--opt-accent-bg`, `--opt-accent-fg` |
| 语义状态色 | `text-status-info`, `text-status-success`, `text-status-warning`, `text-status-danger`（同支持 `bg-status-*`） | `--opt-status-info / success / warning / danger` |
| 暗色变体 | `dark:...` | 自动匹配 `oled` / `deep-cyan` / `eclipse-red` 及默认未设属性状态 |
| 字体与动效 | `font-sans`, `font-mono`, `ease-optical` | `--opt-font-sans`, `--opt-font-mono`, `--opt-ease` |

---

## 2. Tailwind CSS v3 接入

如果你的老项目仍停留在 Tailwind v3，可以直接引入内置 Preset：

```ts
// tailwind.config.ts
import type { Config } from 'tailwindcss';
import { opticalTailwindV3Preset } from '@optical-lens/template/tailwind-v3-preset';

export default {
  presets: [opticalTailwindV3Preset],
  content: ['./src/**/*.{ts,tsx,vue,html}'],
} satisfies Config;
```

然后在全局入口 CSS 中引入 `@optical-lens/template/tokens.css` 即可。

---

## 3. React / Next.js（App Router）无闪烁完整示例

### 3.1 根布局防 FOUC（`app/layout.tsx`）

```tsx
import type { ReactNode } from 'react';
import { OpticalProvider, getOpticalInitScript } from '@optical-lens/template/react';
import './globals.css';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: getOpticalInitScript({
              defaults: { theme: 'oled', prism: 'on', ambient: 'on', font: 'geist' },
            }),
          }}
        />
      </head>
      <body className="bg-canvas text-ink-primary">
        <OpticalProvider defaults={{ theme: 'oled', prism: 'on', ambient: 'on', font: 'geist' }}>
          <div id="optical-viewport">{children}</div>
        </OpticalProvider>
      </body>
    </html>
  );
}
```

### 3.2 在业务组件中读写 4D 状态

```tsx
'use client';

import { useOpticalConfig, OpticalScrollArea } from '@optical-lens/template/react';

export function ThemeToolbar() {
  const { config, updateConfig } = useOpticalConfig();

  return (
    <div className="optical-prism prism-hover rounded-2xl bg-surface-1 p-4 flex items-center gap-2">
      <button
        type="button"
        className="optical-btn-tonal px-3 py-1.5 rounded-full text-xs"
        onClick={() => updateConfig({ theme: config.theme === 'white' ? 'oled' : 'white' })}
      >
        当前主题: {config.theme}
      </button>

      <button
        type="button"
        className="optical-btn-tonal px-3 py-1.5 rounded-full text-xs"
        onClick={() => updateConfig({ prism: config.prism === 'apo' ? 'on' : 'apo' })}
      >
        APO: {config.prism === 'apo' ? 'ON' : 'OFF'}
      </button>
    </div>
  );
}
```

### 3.3 表单校验报错态（兼容 APO & Ambient Off）

```tsx
<div
  className="optical-prism prism-hover prism-focus-within rounded-2xl bg-surface-1 p-4"
  data-invalid={hasError ? 'true' : 'false'}
>
  <label htmlFor="prompt" className="sr-only">指令输入</label>
  <textarea
    id="prompt"
    className="w-full bg-transparent text-sm text-ink-primary placeholder:text-ink-subtle focus:outline-none"
    placeholder="输入指令..."
  />
  {hasError && <p className="optical-field-error mt-1" role="alert">请输入有效内容</p>}
</div>
```

---

## 4. 字体自托管方案（消除国内/离线环境阻塞）

本模板核心 CSS **不会**发起外部 Google Fonts 请求，默认字体栈已内置中文字体安全回退（`PingFang SC` / `HarmonyOS Sans SC` / `Microsoft YaHei`）。如需在生产环境加载 Geist / Inter / JetBrains Mono，请选用以下零外网阻塞方案之一：

1. **Next.js 推荐（`next/font` 构建期本地化）**：
   ```tsx
   import { Geist, Geist_Mono } from 'next/font/google';
   const geist = Geist({ subsets: ['latin'], variable: '--font-geist-local' });
   const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono-local' });
   ```
   构建时 Next.js 会自动把 `.woff2` 打包到你自己的域名下，彻底脱离 Google CDN。
2. **Vite / 离线内网推荐（`@fontsource` 本地包）**：
   ```bash
   npm install @fontsource-variable/geist @fontsource-variable/inter @fontsource-variable/jetbrains-mono
   ```
   在 `main.ts` 引入对应 CSS 即可随构建产物一起部署。

---

## 5. 上线前 12 项 QA 核查清单

1. **零 CDN 生产依赖**：确认打包产物中不包含 `cdn.tailwindcss.com` 或未代理的 `fonts.googleapis.com`。
2. **单一真源验证**：确认所有页面仅引用同一份 `optical-tokens.css` 与 `optical-engine.ts`，无复制粘贴的魔改副本。
3. **Tailwind v4 层叠校验**：验证业务工具类（如 `bg-surface-2`、`w-96`、`p-8`）能正常覆盖 `.optical-*` 组件类。
4. **SSR 首帧零闪烁**：在隐私窗口切至 `white` 主题并刷新，确认首帧无黑屏闪白（FOUC）。
5. **Sticky 吸顶正常**：滚动长页面确认 `.optical-flat-nav` 与内部 `position: sticky` 元素正常吸附（依赖 `overflow-x: clip`）。
6. **固定定位未错位**：未打开弹层时，确认 `#optical-viewport` 内部 `position: fixed` 元素相对浏览器窗口定位（`will-change` 仅在打开弹层时激活）。
7. **APO + 报错态优先级**：同时开启 `data-prism="apo"` 与 `data-ambient="off"`，触发表单 `data-invalid="true"`，确认 1px 语义危险红框正常显示。
8. **键盘隔离与焦点归还**：打开抽屉或 ⌘K 后连续按 `Tab`，确认焦点不会穿透到底层模糊页面（`inert` 生效），按 `Escape` 后焦点回到触发按钮。
9. **减弱动态与低功耗降级**：开启系统 `prefers-reduced-motion: reduce` 或 `data-optical-reduced="true"`，确认渐进模糊隐藏、液态玻璃降级为实色、`scroll-behavior` 恢复 `auto`、WebGL 停止空转。
10. **四主题 WCAG AA 对比度**：分别切换 `oled`、`white`、`deep-cyan`、`eclipse-red`，检查辅助文字、占位符与四种状态色清晰易读。
11. **移动端与触屏体验**：在 375px 窄屏与触屏模拟下检查导航栏不裁切、无粘滞 hover、单条 Toast 点击不永久暂停。
12. **跨浏览器回归**：在 Chrome/Edge（验证 SVG 折射）、Safari 与 Firefox（验证 CSS 降级与 `::-moz-range-thumb` 滑块）各走查一遍。

