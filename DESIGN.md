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
| **Z2 Sticky Navigation** | `--opt-z-nav` (`50`) | Borderless `.optical-flat-nav` with `blur(12px)` and soft bottom fade into canvas (zero hard bottom divider). |
| **Z3 Stacked Toasts** | `--opt-z-toast` (`60`) | Borderless flat frosted glass cards (`.optical-toast-item.optical-liquid-glass`, decoupled `--opt-toast-bg` / `--opt-toast-filter` `blur(22px) saturate(210%) brightness(...)` / `--opt-toast-shadow`, 0px static border, 12px radius, 2px × 18px flat semantic micro-bar, zero radial glow). `.optical-toast-slot` stays permanently at `opacity: 1` (never creating a transient Backdrop Root during entry/exit), while `.optical-toast-item` smoothly interpolates `backdrop-filter` (`blur(0px) -> blur(22px)`), `background-color`, and `box-shadow` alongside inner-content `opacity` for zero-snap optical frost transitions. |
| **Z4 Floating Drawer** | `--opt-z-drawer` (`75`) | Inset 12px floating solid `surface-2` panel (`rounded-2xl`) reusing `.optical-prism.prism-hover`. |
| **Z5 Command Palette (⌘K)** | `--opt-z-palette` (`80`) | Centered `.optical-liquid-glass` modal. Opening Z4 or Z5 applies shallow DOF blur AND native `inert` to `#optical-viewport`. |

---

## 5. Component Stylings

- **Prism Containers (`.optical-prism`)**:
  - `::before` renders a **1px flush cursor spotlight** by placing radial-gradients directly in `background` (with only a simple 2-layer `content-box` XOR `no-clip` border mask — never a 3-layer `mask-composite`, and using `mask-clip: content-box, no-clip` with `border-box` fallback so the outer rounded corner is anti-aliased once by `border-radius: inherit` rather than squared to `alpha^2` by double outer clipping), ensuring strictly `rgba(0, 0, 0, 0)` outside the cursor radius so Chromium/Skia can never bleed faint halos onto distant rounded corners or pinch curved corners thinner than straight edges. Strictly gated to `@media (hover: hover) and (pointer: fine)`.
  - `::after` renders optional ambient breathing flow (`data-ambient="on"` — chromatic conic arcs in standard mode, or pure monochrome directional arcs in `data-prism="apo"` with zero static box borders), or a high-priority **1px semantic danger rim** (`[data-invalid="true"]`) that always overrides APO and ambient settings.
  - Dialog liquid glass surfaces (`.optical-dialog.optical-liquid-glass`) use a **155° directional 1px refraction rim** (`--opt-glass-rim`, 2-layer border mask) instead of uniform `inset` wireframe outlines; floating toasts (`.optical-toast-item`) suppress this rim to stay strictly 0px borderless in resting state.
  - **Rule**: Never put `overflow: hidden` directly on `.optical-prism` if children need outer focus outlines; keep `border-radius` consistent across parent and pseudo-elements.
- **Segmented Controls (`.optical-seg-group`) vs File Tabs (`.optical-file-tab`)**:
  - Use `.optical-seg-group` (borderless flat pill bar with `--opt-seg-track` & gliding `.optical-seg-indicator`) for 2–3 mutually exclusive mode/state switches (`OLED / White / Deep Cyan`, `BALANCED / QUIET / APO`, chart metric switches).
  - Use `.optical-file-tab` (flat rounded-lg active fill `--opt-seg-bg`, no outer pill track) for multi-file code headers and document tab bars to avoid nested pill-in-pill clutter.
- **Buttons**: Pill-shaped (`rounded-full`) borderless tonal buttons:
  - Primary (`.optical-btn-primary`): High-contrast inverted ink (`#ffffff` on OLED, `#090b10` on White).
  - Tonal (`.optical-btn-tonal`): Subtle solid fill (`--opt-btn-tonal-bg`), lifts on hover.
  - Ghost (`.optical-btn-ghost`): Transparent default, `--opt-surface-hover` fill on hover.
- **Data Tables (`.optical-table`)**: Prefer borderless flush canvas layout bounded by hairline `border-t border-b border-divider`; never blur non-hovered rows (prevents gray smearing) — instead dim non-hovered cell opacity to `0.36` on fine-pointer hover.
- **Overlay Scrollbars (`.optical-scroll-root`)**: Zero-layout-shift floating 4px thumb that wakes on scroll/hover and pairs with same-color `.optical-melt-surface-1/2` bottom gradients.

---

## 6. Do's & Don'ts (Including Zero-CLS Layout Stability)

- **DO** use Tailwind v4 semantic utilities (`bg-canvas`, `bg-surface-1`, `text-ink-primary`, `text-ink-muted`, `border-divider`) mapped in `src/core/tailwind-theme.css`.
- **DO** inject `getOpticalInitScript()` synchronously in `<head>` for SSR frameworks to prevent initial theme flicker.
- **DO** pair Optical visual classes with headless accessible primitives (Radix UI, `cmdk`, `sonner`) for complex production dialogs, comboboxes, and toasts.
- **DO** enforce **Zero-CLS (Zero Unintended Layout Shift)** on all stateful controls and data views:
  - Lock dynamic status buttons (`APO: ON/OFF`, `Copy/Copied`, `Model` cyclers, skeleton toggles) with explicit `min-w` + `whitespace-nowrap`.
  - Apply `.optical-tabular` (`font-variant-numeric: tabular-nums`) to all live counters, metrics, and chart readouts.
  - Reserve fixed slots (`min-h`) for inline validation errors, empty chip bars, and skeleton-to-content swaps so state toggles never push surrounding sections.
  - For variable-height disclosures and borderless filterable tables (`table-fixed`), animate measured pixel `height` cleanly via `.optical-collapse` (`--opt-ease`, with an inner `overflow-x-auto` wrapper when horizontal scroll is needed) instead of leaving awkward empty gaps with oversized `min-h` or `max-height` hacks.
- **DON'T** apply `overflow-x: hidden` on `html`/`body` (use `overflow-x: clip` to preserve `position: sticky`).
- **DON'T** leave `will-change: transform, filter` permanently on `#optical-viewport` (it consumes VRAM and breaks inner `position: fixed` elements).
- **DON'T** load Tailwind Play CDN (`cdn.tailwindcss.com`) or blocking third-party font CDNs in production builds.

