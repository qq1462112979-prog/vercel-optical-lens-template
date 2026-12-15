# Design System Specification: Vercel × Optical Lens (v3.0)

> Standardized `DESIGN.md` specification compatible with Google Stitch and production frontend engineering. All token values below strictly match [src/core/optical-tokens.css](./src/core/optical-tokens.css).

## 1. Visual Theme & Atmosphere

Vercel × Optical Lens combines **ultra-minimalist developer-tool precision** with **physical camera-lens optics**:
- **Restrained Tonal Hierarchy**: Primary surfaces are 100% opaque solid tones separated by subtle luminance steps (`canvas` -> `surface-1` -> `surface-2` -> `surface-3`) rather than heavy borders or noisy drop shadows.
- **Selective Optical Refraction**: Chromatic prism dispersion and liquid-glass refraction are strictly reserved for **high-intent focal states** (cursor hover spotlights, active input frames, floating toasts, command palettes). Never flood static content with rainbow borders.
- **4D Orthogonal Control Model**: Four independent HTML attributes on `<html>` control the entire visual system without conflicting:
  1. `data-theme`: `oled` (Pure OLED Black) | `white` (Daylight Optical White) | `deep-cyan` (Abyssal Deep Cyan-Blue)
  2. `data-prism`: `on` (Chromatic Spectrum) | `apo` (Apochromatic Monochrome — zero color dispersion, crisp monochrome hover spotlight & subtle uniform perimeter)
  3. `data-ambient`: `on` (Subtle breathing flow on focused inputs / active focal cards) | `off` (Hover-only spotlight, ultra-quiet workspace)
  4. `data-font`: `geist` (Geist + Geist Mono) | `inter` (Inter + JetBrains Mono)

---

## 2. Color Palette & Roles

All text tiers and semantic status colors are calibrated for **WCAG 2.1 AA (≥ 4.5:1 normal text contrast)** against their respective surface levels.

### Theme 1: OLED Pure Black (`data-theme="oled"`, Default)
- **Pure Void Canvas** (`--opt-canvas`): `#000000` — Primary page background
- **Deep Graphite Surface 1** (`--opt-surface-1`): `#0b0b0d` — Base containers, cards, tables, code blocks
- **Elevated Slate Surface 2** (`--opt-surface-2`): `#121215` — Focused inputs, active focal cards, floating drawers
- **Nested Control Surface 3** (`--opt-surface-3`): `#1a1a1f` — Switch tracks, skeleton loaders, secondary chips
- **Text Primary** (`--opt-text-primary`): `#ffffff` — Headings, primary values, active tabs
- **Text Secondary** (`--opt-text-secondary`): `#b4b4bc` — Body copy, descriptions
- **Text Muted** (`--opt-text-muted`): `#8f8f99` — Metadata, inactive controls
- **Text Subtle** (`--opt-text-subtle`): `#7d7d87` — Section codes, table headers, placeholders
- **Semantic Status**: Info `#38bdf8` · Success `#34d399` · Warning `#fbbf24` · Danger `#fb7185`

### Theme 2: Daylight Optical White (`data-theme="white"`)
- **Optical Paper Canvas** (`--opt-canvas`): `#f7f8fa` — Primary light viewport background
- **Cool Alabaster Surface 1** (`--opt-surface-1`): `#eef1f5` — Base containers, cards, tables
- **Crisp Pure Surface 2** (`--opt-surface-2`): `#ffffff` — Elevated focal cards, active segmented pills, drawers
- **Subtle Mist Surface 3** (`--opt-surface-3`): `#e4e8ef` — Skeletons, nested badges
- **Text Primary** (`--opt-text-primary`): `#090b10` — Headings & high-contrast ink
- **Text Secondary** (`--opt-text-secondary`): `#334155` — Body paragraphs
- **Text Muted** (`--opt-text-muted`): `#475569` — Secondary labels
- **Text Subtle** (`--opt-text-subtle`): `#5c6b7f` — Placeholders & metadata (calibrated ≥ 4.7:1 on `#eef1f5`)
- **Semantic Status**: Info `#0060df` · Success `#047857` · Warning `#b45309` · Danger `#be123c`

### Theme 3: Abyssal Deep Cyan-Blue (`data-theme="deep-cyan"`)
- **Abyssal Ink Canvas** (`--opt-canvas`): `#020a0f` — Primary deep-water viewport
- **Marine Slate Surface 1** (`--opt-surface-1`): `#06151e` — Base containers
- **Deep Teal Surface 2** (`--opt-surface-2`): `#0a202d` — Elevated cards & drawers
- **Trench Steel Surface 3** (`--opt-surface-3`): `#102c3d` — Nested controls & tracks
- **Text Primary** (`--opt-text-primary`): `#f0faff` — Ice-white focal text
- **Text Secondary** (`--opt-text-secondary`): `#b3d0e0` — Readable body copy
- **Text Muted** (`--opt-text-muted`): `#82a8bf` — Secondary labels
- **Text Subtle** (`--opt-text-subtle`): `#6e94ab` — Technical eyebrows & placeholders
- **Semantic Status**: Info `#38bdf8` · Success `#34d399` · Warning `#fbbf24` · Danger `#fb7185`

---

## 3. Typography Rules

- **CJK-Safe Font Stacks (Zero SimSun Fallback)**:
  - `geist`: `"Geist", "PingFang SC", "Noto Sans SC", "HarmonyOS Sans SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`
  - `inter`: `"Inter", "PingFang SC", "Noto Sans SC", "HarmonyOS Sans SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`
  - Monospace pairs: `Geist Mono` / `JetBrains Mono` with matching CJK fallbacks.
- **Display Tracking**:
  - Latin Display (`.optical-display`): `letter-spacing: -0.045em; line-height: 1.06; font-weight: 500;`
  - CJK Display (`.optical-display-cjk`): `letter-spacing: -0.02em; line-height: 1.22; font-weight: 500;`
- **Telemetry & Metrics**: Always apply `.optical-tabular` (`font-variant-numeric: tabular-nums`) on latencies, percentages, counters, and slider readouts so numbers never jitter horizontally.

---

## 4. Elevation, Z-Axis & Optical Depth Rules

| Layer | Z-Index Token | Role & Material |
|---|---|---|
| **Z0 Canvas** | `0` | Solid canvas (`--opt-canvas`). Hosts WebGL hero shaders or base grids. |
| **Z1 Solid Surfaces** | `10` / `25` | 100% opaque tonal cards (`surface-1`, `surface-2`). Defocused cards apply `--opt-dof-card-filter` (brightness dim in dark themes; saturation/contrast soften in white theme so light cards never turn muddy gray). |
| **Z1-Edge Progressive Blur** | `--opt-z-progressive-blur` (`40`) | Fixed 3-layer top / 1-layer bottom gradient blur scrims that gently dissolve scrolled content; collapses automatically on `<768px` mobile and disables under `prefers-reduced-motion`. |
| **Z2 Sticky Navigation** | `--opt-z-nav` (`50`) | `.optical-flat-nav` with `blur(12px)` and hairline `--opt-divider` bottom border. |
| **Z3 Stacked Toasts** | `--opt-z-toast` (`60`) | High-translucency `.optical-liquid-glass` floating cards (`50%–72%` glass veil, `blur(22px) saturate(185%)`, dual-layer specular bevel highlight, and localized left-edge semantic diffuse glow) with contiguous 76px hover hitboxes and depth-of-field scaling on background stack items. |
| **Z4 Floating Drawer** | `--opt-z-drawer` (`75`) | Inset 12px floating solid `surface-2` panel (`rounded-2xl`) reusing `.optical-prism.prism-hover`. |
| **Z5 Command Palette (⌘K)** | `--opt-z-palette` (`80`) | Centered `.optical-liquid-glass` modal. Opening Z4 or Z5 applies shallow DOF blur AND native `inert` to `#optical-viewport`. |

---

## 5. Component Stylings

- **Prism Containers (`.optical-prism`)**:
  - `::before` renders a **1px flush cursor spotlight** by placing radial-gradients directly in `background` (with only a simple 2-layer `content-box` XOR `border-box` border mask — never a 3-layer `mask-composite`), ensuring strictly `rgba(0, 0, 0, 0)` outside the cursor radius so Chromium/Skia can never bleed faint halos onto distant rounded corners. Strictly gated to `@media (hover: hover) and (pointer: fine)`.
  - `::after` renders optional ambient breathing flow (`data-ambient="on"`), a clean uniform 1px monochrome perimeter in APO mode (`data-prism="apo"`), or a high-priority **1px semantic danger rim** (`[data-invalid="true"]`) that always overrides APO and ambient settings.
  - **Rule**: Never put `overflow: hidden` directly on `.optical-prism` if children need outer focus outlines; keep `border-radius` consistent across parent and pseudo-elements.
- **Segmented Controls (`.optical-seg-group`)**:
  - Pill-shaped radio/tab bars with a hardware-accelerated gliding `.optical-seg-indicator` pill (`translate3d` + `width` transition using `--opt-ease`), zero initial mount jump, and ARIA `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard navigation.
- **Buttons**: Pill-shaped (`rounded-full`) borderless tonal buttons:
  - Primary (`.optical-btn-primary`): High-contrast inverted ink (`#ffffff` on OLED, `#090b10` on White).
  - Tonal (`.optical-btn-tonal`): Subtle solid fill (`--opt-btn-tonal-bg`), lifts on hover.
  - Ghost (`.optical-btn-ghost`): Transparent default, `--opt-surface-hover` fill on hover.
- **Data Tables (`.optical-table`)**: Never blur non-hovered rows (prevents gray smearing); instead dim non-hovered cell opacity to `0.38` on fine-pointer hover.
- **Overlay Scrollbars (`.optical-scroll-root`)**: Zero-layout-shift floating 4px thumb that wakes on scroll/hover and pairs with same-color `.optical-melt-surface-1/2` bottom gradients.

---

## 6. Do's & Don'ts

- **DO** use Tailwind v4 semantic utilities (`bg-canvas`, `bg-surface-1`, `text-ink-primary`, `text-ink-muted`, `border-divider`) mapped in `src/core/tailwind-theme.css`.
- **DO** inject `getOpticalInitScript()` synchronously in `<head>` for SSR frameworks to prevent initial theme flicker.
- **DO** pair Optical visual classes with headless accessible primitives (Radix UI, `cmdk`, `sonner`) for complex production dialogs, comboboxes, and toasts.
- **DON'T** apply `overflow-x: hidden` on `html`/`body` (use `overflow-x: clip` to preserve `position: sticky`).
- **DON'T** leave `will-change: transform, filter` permanently on `#optical-viewport` (it consumes VRAM and breaks inner `position: fixed` elements).
- **DON'T** load Tailwind Play CDN (`cdn.tailwindcss.com`) or blocking third-party font CDNs in production builds.

