# Design System Specification: Vercel × Optical Lens (v3.0)

> Standardized `DESIGN.md` specification compatible with Google Stitch and production frontend engineering. All token values below strictly match [src/core/optical-tokens.css](./src/core/optical-tokens.css).

## 1. Visual Theme & Atmosphere

Vercel × Optical Lens combines **ultra-minimalist developer-tool precision** with **physical camera-lens optics**:
- **Restrained Tonal Hierarchy**: Primary surfaces are 100% opaque solid tones separated by subtle luminance steps (`canvas` -> `surface-1` -> `surface-2` -> `surface-3`) rather than heavy borders or noisy drop shadows.
- **Selective Optical Refraction**: Chromatic prism dispersion and liquid-glass refraction are strictly reserved for **high-intent focal states** (cursor hover spotlights, active input frames, floating toasts, command palettes). Never flood static content with rainbow borders. A pure-CSS **Dual-Clock Phase-Decoupled Tri-Primary Spectral Engine** drives all prism light from independent time-driven clocks (no JS frame loop), and all four themes share full multi-chromatic Tri-Primary Continuous Spectral Gamut parity aligned with each theme's 3-beam Hero prism.
- **4D Orthogonal Control Model**: Four independent HTML attributes on `<html>` control the entire visual system without conflicting:
  1. `data-theme`: `oled` (Pure OLED Black) | `white` (Daylight Optical White) | `deep-cyan` (Abyssal Deep Cyan-Blue) | `eclipse-red` (Solar Eclipse Red)
  2. `data-prism`: `on` (Chromatic Spectrum) | `apo` (Apochromatic Monochrome — zero color dispersion, crisp monochrome hover spotlight & restrained directional monochrome arcs with zero static box perimeter)
  3. `data-ambient`: `on` (Subtle breathing flow on focused inputs / active focal cards) | `off` (Hover-only spotlight, ultra-quiet workspace)
  4. `data-font`: `geist` (Geist + Geist Mono) | `inter` (Inter + JetBrains Mono)

---

## 2. Color Palette & Roles

All text tiers and semantic status colors are calibrated for **WCAG 2.1 AA (≥ 4.5:1 normal text contrast)** against their respective surface levels.

**Tri-Primary Continuous Spectral Gamut Parity**: Every theme defines the full `--opt-prism-c1`..`--opt-prism-c6` chromatic ladder aligned with its 3-beam Hero prism, so prism optics remain multi-chromatic in all four themes:
- `oled`: Electric Cyan ↔ Ultraviolet Violet ↔ Neon Magenta (full 360° optical loop via Emerald / Ice Blue)
- `white`: Deep Lake Cyan ↔ Deep Indigo Violet ↔ Deep Crimson (high-chroma light-surface optical loop)
- `deep-cyan`: Aurora Indigo Violet ↔ Ice Cyan ↔ Deep-Sea Emerald (bounded cool aurora harmonic loop)
- `eclipse-red`: Nebula Magenta-Plum ↔ Eclipse Crimson ↔ Corona Amber-Gold (bounded warm eclipse harmonic loop)
- `data-prism="apo"` remains strictly pure monochrome (zero dispersion).

### Theme 1: OLED Pure Black (`data-theme="oled"`, Default)
- **Pure Void Canvas** (`--opt-canvas`): `#000000` — Primary page background
- **Deep Graphite Surface 1** (`--opt-surface-1`): `#0b0b0d` — Base containers, cards, tables, code blocks
- **Elevated Slate Surface 2** (`--opt-surface-2`): `#121215` — Focused inputs, active focal cards, floating drawers
- **Nested Control Surface 3** (`--opt-surface-3`): `#1a1a1f` — Switch tracks, skeleton loaders, secondary chips
- **Text Primary** (`--opt-text-primary`): `#ffffff` — Headings, primary values, active tabs
- **Text Secondary** (`--opt-text-secondary`): `#b4b4bc` — Body copy, descriptions
- **Text Muted** (`--opt-text-muted`): `#8f8f99` — Metadata, inactive controls
- **Text Subtle** (`--opt-text-subtle`): `#878791` — Section codes, table headers, placeholders (≥ 4.5:1 across Z0–Z3 & segmented controls)
- **Semantic Status**: Info `#38bdf8` · Success `#34d399` · Warning `#fbbf24` · Danger `#fb7185`

### Theme 2: Daylight Optical White (`data-theme="white"`)
- **Optical Paper Canvas** (`--opt-canvas`): `#f7f8fa` — Primary light viewport background
- **Cool Alabaster Surface 1** (`--opt-surface-1`): `#eef1f5` — Base containers, cards, tables
- **Crisp Pure Surface 2** (`--opt-surface-2`): `#ffffff` — Elevated focal cards, active segmented pills, drawers
- **Subtle Mist Surface 3** (`--opt-surface-3`): `#e4e8ef` — Skeletons, nested badges
- **Text Primary** (`--opt-text-primary`): `#090b10` — Headings & high-contrast ink
- **Text Secondary** (`--opt-text-secondary`): `#334155` — Body paragraphs
- **Text Muted** (`--opt-text-muted`): `#475569` — Secondary labels
- **Text Subtle** (`--opt-text-subtle`): `#576578` — Placeholders & metadata (calibrated ≥ 4.65:1 across Z0–Z3)
- **Semantic Status**: Info `#0060df` · Success `#046c4e` · Warning `#9a4406` · Danger `#be123c`

### Theme 3: Abyssal Deep Cyan-Blue (`data-theme="deep-cyan"`)
Restrained cool-obsidian base with whisper-level chroma so the cyan-blue identity is expressed primarily through optics, prism light, and scarce accents rather than color-flooded surfaces:
- **Cool Obsidian Canvas** (`--opt-canvas`): `#020305` — Near-OLED viewport with subtle cool cast
- **Slate Graphite Surface 1** (`--opt-surface-1`): `#090c0f` — Base containers
- **Quiet Steel Surface 2** (`--opt-surface-2`): `#101419` — Elevated cards & drawers
- **Muted Iron Surface 3** (`--opt-surface-3`): `#171d24` — Nested controls & tracks
- **Text Primary** (`--opt-text-primary`): `#f5f8fa` · **Secondary**: `#a3adb6` · **Muted**: `#838f99` · **Subtle**: `#7a8691` (≥ 4.5:1 on both `Z2` and `Z3`)
- **Scarce Accent**: `#22d3ee` (`rgba(34, 211, 238, 0.13)` tint) · Primary Button `#f2f7fa` / `#020305`
- **Semantic Status**: Info `#38bdf8` · Success `#34d399` · Warning `#fbbf24` · Danger `#fb7185`

### Theme 4: Solar Eclipse Red (`data-theme="eclipse-red"`)
Inspired by a total solar eclipse: pitch-dark obsidian surfaces with only a whisper of warm umbra, letting crimson/amber corona optics and prism edges define the theme:
- **Eclipse Obsidian Canvas** (`--opt-canvas`): `#030202` — Pitch-black eclipse viewport with subtle warm undertone
- **Umbra Graphite Surface 1** (`--opt-surface-1`): `#0d0a0b` — Base containers & cards
- **Charcoal Shadow Surface 2** (`--opt-surface-2`): `#141011` — Elevated cards, tracks & drawers
- **Warm Charcoal Surface 3** (`--opt-surface-3`): `#1c1618` — Nested controls & skeletons
- **Text Primary** (`--opt-text-primary`): `#faf7f7` · **Secondary**: `#ada4a5` · **Muted**: `#8e8485` · **Subtle**: `#887e7f` (≥ 4.5:1 on both `Z2` and `Z3`)
- **Scarce Accent**: `#fb7185` (`rgba(244, 63, 94, 0.13)` tint) · Primary Button `#faf6f6` / `#030202`
- **Semantic Status**: Info `#38bdf8` · Success `#34d399` · Warning `#fbbf24` · Danger `#fb7185`

---

## 3. Typography Rules

- **CJK-Safe Font Stacks (Zero SimSun Fallback)**:
  - `geist`: `"Geist Variable", "Geist", "PingFang SC", "HarmonyOS Sans SC", "Source Han Sans SC", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`
  - `inter`: `"Inter Variable", "Inter", "PingFang SC", "HarmonyOS Sans SC", "Source Han Sans SC", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`
  - Monospace pairs: `Geist Mono Variable` / `Geist Mono` and `JetBrains Mono Variable` / `JetBrains Mono` with matching CJK fallbacks. Core `src/` stays zero-asset; `preview/` bundles lean Latin-only `@fontsource-variable/*` WOFF2 subsets (~138 KB total) for online and offline standalone parity.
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
| **Z2 Sticky Navigation** | `--opt-z-nav` (`50`) | Borderless `.optical-flat-nav` with `blur(18px) saturate(165%)` and soft bottom fade into canvas (zero hard bottom divider). Place as a sibling of `#optical-viewport` so opening overlays never flips `.optical-pb-top` (`40`) above the header; recedes synchronously via `html[data-overlay-open="true"]`. |
| **Z3.5 Continuous DOF Backdrop** | `--opt-z-backdrop` (`70`) | Fullscreen `.optical-backdrop` stays permanently at `opacity: 1` and smoothly interpolates `background-color` + 3-function `backdrop-filter` (`--opt-dof-viewport-filter`), blurring `#optical-viewport`, `.optical-flat-nav`, and progressive blur edges in one unified GPU pass without creating ancestor Backdrop Root snaps. Pair `.optical-backdrop-frosted` with `.optical-dialog-frosted` for lighter confirmation alerts. |
| **Z4 Floating Drawer** | `--opt-z-drawer` (`75`) | Inset 12px floating solid `surface-2` panel (`rounded-2xl`) reusing `.optical-prism.prism-hover`. |
| **Z5 Command Palette / Frosted Dialog** | `--opt-z-palette` (`80`) | Centered `.optical-dialog.optical-liquid-glass` mounted inside a sibling `.optical-dialog-layer` (never nested inside `.optical-backdrop`). Outer shell stays `opacity: 1` and continuously interpolates 3-function `--opt-glass-filter` while inner `.optical-dialog-surface` fades tint and content opacity. For high-clarity blocking confirmations, add `.optical-dialog-frosted` (0px borderless, decoupled `--opt-toast-bg` / `--opt-toast-filter` + 2px semantic vertical micro-bar, hairline list dividers, zero opaque solid inner boxes). Opening Z4 or Z5 triggers `setViewportOverlayState(true)` for synchronized recession and native `inert` across `#optical-viewport` and `.optical-flat-nav`. |
| **Z5.5 Anchored Popover / Dropdown** | `--opt-z-popover` (`85`) | Portal-mounted `.optical-popover` (`position: fixed`, solid `surface-2`, `--opt-radius-lg`, `--opt-toast-shadow`) anchored via measured trigger `getBoundingClientRect()` coordinates. Transitions only `opacity` / `transform` / delayed `visibility` (`data-open` + `data-placement="top|bottom"`), never `top` / `left` / `width` / `all`; sits above dialogs (`80`) and below toasts (`90`). |
| **Z6 Topmost Stacked Toasts** | `--opt-z-toast` (`90`) | Always floats on the topmost layer ABOVE drawers (`75`) and dialogs (`80`), remaining crisp and interactive even while an overlay is open. Borderless flat frosted glass cards (`.optical-toast-item.optical-liquid-glass`, decoupled `--opt-toast-bg` / `--opt-toast-filter` / `--opt-toast-shadow`, 0px static border, 12px radius, 2px × 18px flat semantic micro-bar). `.optical-toast-slot` stays permanently at `opacity: 1` and sizes dynamically to card content (`height: auto`); `createToastStackController()` measures real rendered heights via `ResizeObserver` to compute `--toast-expanded-y` with a uniform `8px` gap across single-line and multi-line toasts. |

---

## 5. Component Stylings

- **Prism Containers (`.optical-prism`)**:
  - `::before` renders a **1px flush cursor spotlight** with **Spatial-Chromatic Coupling (空间-色散联动)**: `--prism-spatial-angle` (computed in `optical-engine.ts` per rAF frame from normalized pointer position across the host) deflects the 4-lobe orbiting dispersive radial-gradient spotlight by pointer movement while the host still self-flows gently at rest (`--prism-hover-orbit` 14s + `--prism-s1..s5` 10s spectral loop + `--prism-breath` 4.4s), by placing radial-gradients directly in `background-image` (`background-origin/clip: border-box; background-repeat: no-repeat`) over a `border: 1px solid transparent` + 2-layer `padding-box` XOR `no-clip` mask — never a 3-layer `mask-composite` and never `padding: 1px + content-box`. Using `border: 1px` aligns with Blink's border-width snapping at fractional DPI (preventing 150% scaling from inflating straight edges to 2px while curves stay ~1px), `no-clip` ensures the outer rounded corner is anti-aliased once by `border-radius: inherit` rather than squared to `alpha^2`, and zero pigment outside the spotlight radius prevents distant corner halos. Strictly gated to `@media (hover: hover) and (pointer: fine)`.
  - `::after` renders optional ambient flow (`data-ambient="on"`) as a **dual-clock phase-decoupled conic-gradient** (`--prism-angle` 9.5s aperture orbit coprime to the `--prism-s1..s5` 6-stage spectral cycle 15s + `--prism-breath` 5.4s) so hue continuously morphs along the traveling optical arcs — chromatic arcs in standard mode, or pure monochrome directional arcs in `data-prism="apo"` with zero static box borders — while a high-priority **1px semantic danger rim** (`[data-invalid="true"]`) always overrides APO and ambient settings.
  - Reduced-motion fallback: static `--prism-s1..s5` defaults keep the multi-chromatic theme prism visible without animation under `prefers-reduced-motion` / `data-optical-reduced="true"`.
  - Dialog liquid glass surfaces (`.optical-dialog.optical-liquid-glass`) use a **155° directional 1px refraction rim** (`--opt-glass-rim`, 2-layer border mask) instead of uniform `inset` wireframe outlines; floating toasts (`.optical-toast-item`) suppress this rim to stay strictly 0px borderless in resting state.
  - **Rule**: Never put `overflow: hidden` directly on `.optical-prism` if children need outer focus outlines; keep `border-radius` consistent across parent and pseudo-elements.
- **Segmented Controls (`.optical-seg-group`) vs File Tabs (`.optical-file-tab`)**:
  - Use `.optical-seg-group` (borderless flat pill bar with `--opt-seg-track` & gliding `.optical-seg-indicator`) for 2–4 mutually exclusive mode/state switches (`OLED / White / Deep Cyan / Eclipse Red`, `BALANCED / QUIET / APO`, chart metric switches).
  - Use `.optical-file-tab` (flat rounded-lg active fill `--opt-seg-bg`, no outer pill track) for multi-file code headers and document tab bars to avoid nested pill-in-pill clutter.
- **Stepless Range Sliders (`.optical-slider`)**: 20px transparent hit zone over a 3px visual rail with continuous filled progress synced via `--opt-slider-ratio` (`initOpticalSliders()` / `syncOpticalSlider()`, `step="any"`).
- **Buttons**: Pill-shaped (`rounded-full`) borderless tonal buttons:
  - Primary (`.optical-btn-primary`): High-contrast inverted ink (`#ffffff` on OLED, `#090b10` on White).
  - Tonal (`.optical-btn-tonal`): Subtle solid fill (`--opt-btn-tonal-bg`), lifts on hover.
  - Ghost (`.optical-btn-ghost`): Transparent default, `--opt-surface-hover` fill on hover.
- **Data Tables (`.optical-table`) & Telemetry Focus Lists (`.optical-luma-list`)**:
  - Tables prefer borderless flush canvas layout bounded by hairline `border-t border-b border-divider`; never blur non-hovered rows (prevents gray smearing) — instead dim non-hovered cell opacity to `0.36` on fine-pointer hover.
  - Dense selectable lists/queues mirror the exact same flush hairline telemetry focus via `.optical-luma-list` + `.optical-luma-item[data-selected="true/false"]`: resting selected row receives hover focus (`--opt-surface-hover` + `opacity: 1`) while unselected rows dim to `opacity: 0.36`; hovering any unselected row keeps **both** the selected row and hovered row focused simultaneously (`--opt-surface-hover` + `opacity: 1`) while all remaining rows stay at `opacity: 0.36` (zero left bar, zero blur).
  - **Single Focus Mechanism Rule**: Never stack multiple focus mechanisms inside the same view/list container (choose ONE of Prism spotlight `.optical-prism`, Telemetry luminance dimming `.optical-table`/`.optical-luma-list`, or DOF blur `.optical-dof-card` — never combine prism glow with luminance dimming on the same cards).
- **Anchored Popovers & Selects (`.optical-popover`, `OpticalSelect`)**: Fixed-position portal menus use `.optical-popover` (`optical-popover optical-prism prism-hover p-1.5`, `z-index: var(--opt-z-popover)`), fading and lifting via `opacity` + `transform` only (`0.18s var(--opt-ease)`) while `top` / `left` / `width` apply instantly from the measured trigger rect. `OpticalSelect` wraps this primitive as an accessible combobox/listbox with viewport clamping, `top`/`bottom` flip, `align="left|right"`, `variant="field|pill"` (`pill` omits `.optical-prism`), `size="xs|sm|md"`, and `inert` on the hidden menu; coordinates persist through the close fade-out so the menu never jumps to `(0, 0)`.
- **Zero-Gap Horizontal Disclosure (`.optical-collapse-x` + `.optical-collapse-x-inner`)**: Inline-grid `grid-template-columns: 0fr → 1fr` transition (`0.3s var(--opt-ease)`, matching `.optical-seg-indicator`) with inner `min-width: 0; overflow: hidden; white-space: nowrap` and a `translate3d(-4px,0,0) → 0` lift. Spacing belongs inside the inner element (`pl-*`) rather than as parent `gap-*`; pair with `data-open`, `data-animate="false"` for reduced-motion/no-transition, and `inert` on closed content so adjacent right-aligned segmented controls glide instead of jumping.
- **Overlay Scrollbars (`.optical-scroll-root`)**: Zero-layout-shift floating 4px thumb that wakes on scroll/hover and pairs with same-color `.optical-melt-surface-1/2` bottom gradients.

---

## 6. Do's & Don'ts (Including Zero-CLS Layout Stability)

- **DO** use Tailwind v4 semantic utilities (`bg-canvas`, `bg-surface-1`, `text-ink-primary`, `text-ink-muted`, `border-divider`) mapped in `src/core/tailwind-theme.css`.
- **DO** inject `getOpticalInitScript()` synchronously in `<head>` for SSR frameworks to prevent initial theme flicker.
- **DO** pair Optical visual classes with headless accessible primitives (Radix UI, `cmdk`, `sonner`) for complex production dialogs, comboboxes, and toasts.
- **DO** enforce **Zero-CLS (Zero Unintended Layout Shift)** on all stateful controls and data views:
  - Keep `html { scrollbar-gutter: stable; }` (already built into `src/core/optical-tokens.css`, never duplicated on `body`) so classic OS scrollbars never squeeze horizontal page width when expanding disclosures or lists across `100vh`; use `OpticalScrollArea` (`.optical-scroll-root`) for internal fixed-height scroll panes.
  - Lock dynamic status buttons (`APO: ON/OFF`, `Copy/Copied`, `Model` cyclers, skeleton toggles) with explicit `min-w` + `whitespace-nowrap`.
  - Apply `.optical-tabular` (`font-variant-numeric: tabular-nums`) to all live counters, metrics, and chart readouts.
  - Reserve fixed slots (`min-h`) for inline validation errors, empty chip bars, and skeleton-to-content swaps so state toggles never push surrounding sections.
  - For variable-height disclosures, tab/filter view switches, and page/mode transitions, wrap the changing region in `OpticalCollapse` (`.optical-collapse` + `ResizeObserver` measured pixel `height` over `0.34s var(--opt-ease)` + `0.55 → 1` cross-fade or `slide` vertical optical entrance, keeping inner layout at full width `w-full` with zero mid-animation reflow). **Zero-Gap Rule**: never put external `space-y-*` / `gap-*` / top margin on a parent above an `<OpticalCollapse>` sibling—always put collapsible spacing inside the child's `pt-*` so spacing collapses smoothly to `0px` with zero trailing blank-line jump.
  - **Spatial Continuity & Zero Teleport Rule (Anchor First → FLIP/Glide Second → Never Teleport)**: Never unmount a persistent action control (e.g., `Apply` / `Undo` / `Stop`) in a collapsed card header and teleport it to an expanded footer without continuous motion. Either keep the control anchored in place for muscle memory, OR keep a single persistent DOM button wrapped in `.optical-spatial-dock` (`0.34s var(--opt-ease)` GPU `transform`, synced with `OpticalCollapse`) that glides smoothly from header-right to the outer card footer bottom-right (and cleanly reverses on mid-flight collapse). Keep nested detail viewports (`bg-surface-2`) purely for content/tabs/diffs, and keep card-level footer actions on the native outer `bg-surface-1` card surface.
  - **Choreography Motion Budget (Zero Unintended Jump ≠ Sluggish Everything)**: Every spatial/geometric change (collapse/expand, drawer/dialog entry, view switch, control relocation) MUST transition continuously and interruptibly (`180ms–340ms var(--opt-ease)`), with zero unintended layout snaps; conversely, high-frequency micro-feedback (typing, hover highlight, immediate toggles, copy feedback) MUST stay snappy (`≤120ms` or instant) so interactions never feel sluggish, and all spatial transitions MUST honor `prefers-reduced-motion` / `data-optical-reduced="true"`.
  - **Anchored Floating Controls & Horizontal Toolbar Disclosure**: Render dropdowns/comboboxes with `OpticalSelect` or a `document.body` portal using `.optical-popover`, measuring the trigger rect before setting `data-open="true"` and preserving coordinates during close fade-out (never animate `top` / `left` / `width` / `all`, and never use raw `<select>`). Reveal conditional toolbar controls with `.optical-collapse-x` + `.optical-collapse-x-inner` (spacing inside via `pl-*`, closed content `inert`) so adjacent right-aligned segmented controls transition smoothly instead of popping in and shoving neighbors.
- **DON'T** apply `transition-all` (or `top` / `left` / `width` transitions) to dynamically positioned `fixed` / `absolute` popovers, or conditionally mount/unmount toolbar siblings next to a right-aligned `.optical-seg-group`.
- **DON'T** apply `overflow-x: hidden` on `html`/`body` (use `overflow-x: clip` to preserve `position: sticky`).
- **DON'T** leave `will-change: transform, filter` permanently on `#optical-viewport` (it consumes VRAM and breaks inner `position: fixed` elements).
- **DON'T** load Tailwind Play CDN (`cdn.tailwindcss.com`) or blocking third-party font CDNs in production builds.

