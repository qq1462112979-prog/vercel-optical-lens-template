import {
  bindDelegatedPrismSpotlights,
  createToastStackController,
  getOpticalConfig,
  initAllOpticalSegmentedControls,
  initOpticalEngine,
  initOpticalScrollArea,
  initOpticalSliders,
  resetPrismSpotlight,
  setOpticalConfig,
  setViewportOverlayState,
  subscribeOpticalConfig,
  syncOpticalSlider,
  type OpticalFontPreset,
  type OpticalTheme,
  type OpticalToastType,
} from '../src/core/optical-engine';

const refractionMode = initOpticalEngine({ injectSvgFilter: true });
bindDelegatedPrismSpotlights();
initOpticalSliders();

const kitHomeLink = document.getElementById('kit-home-link') as HTMLAnchorElement | null;
if (kitHomeLink && window.location.protocol === 'file:') {
  kitHomeLink.href = '#top';
  kitHomeLink.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

const refractBadge = document.getElementById('refract-badge');
if (refractBadge) refractBadge.textContent = refractionMode;

const toastStackEl = document.getElementById('optical-toast-stack');
const toasts = toastStackEl
  ? createToastStackController(toastStackEl, {
      closeLabel: '关闭通知',
      regionLabel: '系统通知',
    })
  : null;

/* --- 1. Global 4D Controls Sync --- */
const themeButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-theme-choice]'));
const presetButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-preset]'));
const navApoBtn = document.getElementById('nav-apo-btn') as HTMLButtonElement | null;
const navFontBtn = document.getElementById('nav-font-btn') as HTMLButtonElement | null;
const ambientSwitch = document.getElementById('ambient-switch') as HTMLButtonElement | null;
const reducedSwitch = document.getElementById('reduced-switch') as HTMLButtonElement | null;
const caSlider = document.getElementById('ca-slider') as HTMLInputElement | null;
const caValue = document.getElementById('ca-value');
const caResetBtn = document.getElementById('ca-reset-btn');
const configReadout = document.getElementById('config-readout');

let customCaIntensity: string | null = null;

function syncControls() {
  const cfg = getOpticalConfig();

  themeButtons.forEach((btn) => {
    const active = btn.dataset.themeChoice === cfg.theme;
    btn.setAttribute('aria-selected', String(active));
  });

  const activePreset =
    cfg.prism === 'apo' ? 'apo' : cfg.ambient === 'off' ? 'restrained' : 'balanced';
  presetButtons.forEach((btn) => {
    const active = btn.dataset.preset === activePreset;
    btn.setAttribute('aria-selected', String(active));
  });

  if (navApoBtn) {
    navApoBtn.setAttribute('aria-pressed', String(cfg.prism === 'apo'));
    navApoBtn.textContent = cfg.prism === 'apo' ? 'APO: ON' : 'APO: OFF';
  }
  if (navFontBtn) {
    navFontBtn.textContent = cfg.font === 'inter' ? 'Inter' : 'Geist';
  }
  if (ambientSwitch) {
    ambientSwitch.setAttribute('aria-checked', String(cfg.ambient === 'on'));
  }
  if (reducedSwitch) {
    reducedSwitch.setAttribute('aria-checked', String(cfg.reduced));
  }
  if (configReadout) {
    configReadout.textContent = `${cfg.theme} · prism:${cfg.prism} · ambient:${cfg.ambient} · ${cfg.font}${cfg.reduced ? ' · reduced' : ''}`;
  }

  // Keep slider synced with active theme default unless user explicitly overrode it
  if (caSlider && caValue && customCaIntensity === null) {
    const computed = getComputedStyle(document.documentElement)
      .getPropertyValue('--opt-ca-intensity')
      .trim();
    const numeric = Number.parseFloat(computed || '0.86');
    caSlider.value = numeric.toFixed(2);
    syncOpticalSlider(caSlider);
    caValue.textContent = numeric.toFixed(2);
  }
}

subscribeOpticalConfig(syncControls);
syncControls();

themeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const theme = btn.dataset.themeChoice as OpticalTheme;
    setOpticalConfig({ theme });
  });
});

presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = btn.dataset.preset;
    if (preset === 'balanced') setOpticalConfig({ prism: 'on', ambient: 'on' });
    if (preset === 'restrained') setOpticalConfig({ prism: 'on', ambient: 'off' });
    if (preset === 'apo') setOpticalConfig({ prism: 'apo', ambient: 'on' });
  });
});

navApoBtn?.addEventListener('click', () => {
  const { prism } = getOpticalConfig();
  setOpticalConfig({ prism: prism === 'apo' ? 'on' : 'apo' });
});

navFontBtn?.addEventListener('click', () => {
  const { font } = getOpticalConfig();
  const next: OpticalFontPreset = font === 'geist' ? 'inter' : 'geist';
  setOpticalConfig({ font: next });
});

ambientSwitch?.addEventListener('click', () => {
  const { ambient } = getOpticalConfig();
  setOpticalConfig({ ambient: ambient === 'on' ? 'off' : 'on' });
});

reducedSwitch?.addEventListener('click', () => {
  const { reduced } = getOpticalConfig();
  setOpticalConfig({ reduced: !reduced });
});

caSlider?.addEventListener('input', () => {
  const numeric = Number.parseFloat(caSlider.value);
  if (!Number.isFinite(numeric)) return;
  customCaIntensity = numeric.toFixed(4);
  document.documentElement.style.setProperty('--opt-ca-intensity', customCaIntensity);
  if (caValue) caValue.textContent = numeric.toFixed(2);
});

caResetBtn?.addEventListener('click', () => {
  customCaIntensity = null;
  document.documentElement.style.removeProperty('--opt-ca-intensity');
  syncControls();
});

/* --- 2. AI Prompt Composer (Safe DOM Creation, Zero innerHTML) --- */
const promptBox = document.getElementById('prompt-box');
const promptInput = document.getElementById('optical-prompt-input') as HTMLTextAreaElement | null;
const promptError = document.getElementById('prompt-error');
const promptStatus = document.getElementById('prompt-status');
const chipsWrap = document.getElementById('prompt-chips');
const addChipBtn = document.getElementById('add-chip-btn');
const cycleModelBtn = document.getElementById('cycle-model-btn');
const runPromptBtn = document.getElementById('run-prompt-btn');

const chipPool = ['optical-tokens.css', 'optical-engine.ts', 'tailwind-theme.css', 'DESIGN.md'];
let activeChips = ['optical-tokens.css', 'optical-engine.ts'];
const models = ['optical-v3-pro', 'optical-v3-fast', 'apo-monochrome-v3'];
let modelIdx = 0;

function renderChips() {
  if (!chipsWrap) return;
  chipsWrap.replaceChildren();
  if (activeChips.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'text-[11px] font-mono text-ink-subtle leading-6';
    empty.textContent = '未挂载上下文文件';
    chipsWrap.appendChild(empty);
    return;
  }
  activeChips.forEach((label) => {
    const pill = document.createElement('span');
    pill.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-2 text-[11px] font-mono text-ink-secondary';

    const text = document.createElement('span');
    text.textContent = label;

    const rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'text-ink-subtle hover:text-ink-primary cursor-pointer px-0.5';
    rm.setAttribute('aria-label', `移除上下文 ${label}`);
    rm.textContent = '×';
    rm.addEventListener('click', () => {
      activeChips = activeChips.filter((c) => c !== label);
      renderChips();
    });

    pill.append(text, rm);
    chipsWrap.appendChild(pill);
  });
}

renderChips();

addChipBtn?.addEventListener('click', () => {
  const next = chipPool.find((c) => !activeChips.includes(c));
  if (!next) {
    toasts?.push({ type: 'info', title: '上下文已满', description: '当前演示池中的文件已全部挂载' });
    return;
  }
  activeChips.push(next);
  renderChips();
});

cycleModelBtn?.addEventListener('click', () => {
  modelIdx = (modelIdx + 1) % models.length;
  cycleModelBtn.textContent = `Model: ${models[modelIdx]}`;
});

function submitPrompt() {
  if (!promptInput || !promptBox || !promptError) return;
  const val = promptInput.value.trim();
  if (val.length < 2) {
    promptBox.setAttribute('data-invalid', 'true');
    promptError.textContent = '请输入至少 2 个字符再提交。';
    promptError.classList.remove('opacity-0');
    promptInput.focus();
    return;
  }
  promptBox.setAttribute('data-invalid', 'false');
  promptError.textContent = '';
  promptError.classList.add('opacity-0');
  if (promptStatus) {
    promptStatus.textContent = `[${models[modelIdx]}] 已调度指令 (${activeChips.length} 个上下文): "${val.slice(0, 48)}"`;
  }
  toasts?.push({
    type: 'success',
    title: '指令已提交',
    description: `${models[modelIdx]} · ${activeChips.length} context files`,
  });
  promptInput.value = '';
}

runPromptBtn?.addEventListener('click', submitPrompt);
promptInput?.addEventListener('input', () => {
  if (promptBox?.getAttribute('data-invalid') === 'true' && promptInput.value.trim().length >= 2) {
    promptBox.setAttribute('data-invalid', 'false');
    if (promptError) {
      promptError.textContent = '';
      promptError.classList.add('opacity-0');
    }
  }
});
promptInput?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    submitPrompt();
  }
});

/* --- 3. Toast Demo Triggers --- */
const toastSamples: Record<OpticalToastType, { title: string; description: string }> = {
  info: { title: '边缘节点同步中', description: 'hkg1 -> sin1 增量配置下发' },
  success: { title: '构建校验通过', description: 'WCAG AA 与 TypeScript 严格模式 0 错误' },
  warning: { title: '色散强度较高', description: '建议在强光屏环境下切换 APO 单色模式' },
  error: { title: '鉴权令牌已过期', description: '请刷新当前会话凭证后重试' },
};

document.querySelectorAll<HTMLButtonElement>('[data-toast-demo]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const type = (btn.dataset.toastDemo as OpticalToastType) || 'info';
    toasts?.push({ type, ...toastSamples[type] });
  });
});

document.getElementById('toast-burst-btn')?.addEventListener('click', () => {
  toasts?.push({ type: 'info', ...toastSamples.info });
  setTimeout(() => toasts?.push({ type: 'warning', ...toastSamples.warning }), 140);
  setTimeout(() => toasts?.push({ type: 'success', ...toastSamples.success }), 280);
});

/* --- 4. Overlapping DOF Cards (Mouse + Keyboard) --- */
const dofRear = document.getElementById('dof-rear');
const dofFront = document.getElementById('dof-front');

function focusDofCard(target: 'rear' | 'front') {
  const rearActive = target === 'rear';
  dofRear?.setAttribute('data-focused', String(rearActive));
  dofRear?.setAttribute('aria-pressed', String(rearActive));
  dofRear?.classList.toggle('prism-active', rearActive);

  dofFront?.setAttribute('data-focused', String(!rearActive));
  dofFront?.setAttribute('aria-pressed', String(!rearActive));
  dofFront?.classList.toggle('prism-active', !rearActive);
}

const bindDofCard = (el: HTMLElement | null, key: 'rear' | 'front') => {
  el?.addEventListener('click', () => focusDofCard(key));
  el?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      focusDofCard(key);
    }
  });
};
bindDofCard(dofRear, 'rear');
bindDofCard(dofFront, 'front');

/* --- 5. Telemetry Table + Accessible Floating Drawer --- */
interface TelemetryRow {
  node: string;
  region: string;
  latency: string;
  fps: string;
  status: 'ready' | 'building' | 'degraded';
  summary: string;
  uptime: string;
}

const rows: TelemetryRow[] = [
  { node: 'edge-prism-hnd1', region: 'Tokyo · hnd1', latency: '14.2 ms', fps: '60.0 fps', status: 'ready', summary: '亚太主边缘节点，当前光学管线与 HTTP/3 通道均处于低负载稳定状态。', uptime: '99.99%' },
  { node: 'liquid-nav-sfo1', region: 'San Francisco · sfo1', latency: '21.8 ms', fps: '60.0 fps', status: 'ready', summary: '北美西岸入口节点，液态玻璃折射与边缘缓存命中率 98.6%。', uptime: '99.98%' },
  { node: 'dof-mask-fra1', region: 'Frankfurt · fra1', latency: '28.4 ms', fps: '59.8 fps', status: 'building', summary: '欧洲中枢节点正在灰度构建增量光学包，预计 12 秒内完成切流。', uptime: '99.97%' },
  { node: 'apo-arc-iad1', region: 'Washington · iad1', latency: '18.6 ms', fps: '60.0 fps', status: 'ready', summary: '北美东岸主节点，全量启用 Brotli 压缩与 APO 单色兼容管线。', uptime: '99.99%' },
  { node: 'tilt-shift-sin1', region: 'Singapore · sin1', latency: '42.1 ms', fps: '54.2 fps', status: 'degraded', summary: '东南亚节点出现瞬时拥塞，已触发自动熔断与副本节点引流。', uptime: '99.82%' },
];

const tbody = document.getElementById('telemetry-tbody');
const tableCollapse = document.getElementById('table-collapse');
const tableScrollWrap = document.getElementById('table-scroll-wrap');
const tableFilter = document.getElementById('table-filter') as HTMLInputElement | null;
const statusBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-status-filter]'));
let statusFilter: 'all' | 'ready' | 'degraded' = 'all';
let tableHeightReady = false;

function syncTableCollapseHeight(animate = true) {
  if (!tableCollapse || !tableScrollWrap) return;
  const targetHeight = Math.ceil(tableScrollWrap.offsetHeight);
  const shouldAnimate = tableHeightReady && animate;
  tableCollapse.setAttribute('data-animate', shouldAnimate ? 'true' : 'false');
  tableCollapse.style.height = `${targetHeight}px`;

  if (!tableHeightReady) {
    tableHeightReady = true;
    window.requestAnimationFrame(() => {
      tableCollapse.setAttribute('data-animate', 'true');
    });
  }
}

const overlayBackdrop = document.getElementById('optical-backdrop');
const drawerEl = document.getElementById('optical-drawer');
const drawerTitle = document.getElementById('drawer-title');
const drawerSummary = document.getElementById('drawer-summary');
const drawerMetrics = document.getElementById('drawer-metrics');
const closeDrawerBtn = document.getElementById('close-drawer-btn');
const drawerScrollRoot = document.getElementById('drawer-scroll-root');
const drawerScrollCtrl = drawerScrollRoot ? initOpticalScrollArea(drawerScrollRoot) : null;

let lastTriggerEl: HTMLElement | null = null;
let isDrawerOpen = false;

function blurIfInside(container: HTMLElement) {
  const active = document.activeElement;
  if (active instanceof HTMLElement && container.contains(active)) {
    active.blur();
  }
}

function openDrawer(row: TelemetryRow, trigger?: HTMLElement) {
  if (!drawerEl) return;
  const wasSwitchingOverlay = isCmdOpen;
  if (isCmdOpen) closeCmd({ keepBackdrop: true });
  if (!wasSwitchingOverlay) {
    lastTriggerEl = trigger ?? (document.activeElement as HTMLElement | null);
  }
  isDrawerOpen = true;

  if (drawerTitle) drawerTitle.textContent = row.node;
  if (drawerSummary) drawerSummary.textContent = row.summary;
  if (drawerMetrics) {
    drawerMetrics.replaceChildren();
    [
      ['Region', row.region],
      ['P99 Latency', row.latency],
      ['Frame Rate', row.fps],
      ['30d Uptime', row.uptime],
    ].forEach(([label, val]) => {
      const box = document.createElement('div');
      box.className = 'rounded-xl bg-surface-1 p-3';
      const k = document.createElement('div');
      k.className = 'text-[11px] font-mono text-ink-subtle';
      k.textContent = label ?? '';
      const v = document.createElement('div');
      v.className = 'text-sm font-mono optical-tabular text-ink-primary mt-1';
      v.textContent = val ?? '';
      box.append(k, v);
      drawerMetrics.appendChild(box);
    });
  }

  overlayBackdrop?.setAttribute('data-open', 'true');
  drawerEl.inert = false;
  drawerEl.setAttribute('data-open', 'true');
  drawerEl.setAttribute('aria-hidden', 'false');
  setViewportOverlayState(true);
  drawerScrollCtrl?.update();
  closeDrawerBtn?.focus();
}

function closeDrawer(opts?: { keepBackdrop?: boolean }) {
  if (!isDrawerOpen || !drawerEl) return;
  isDrawerOpen = false;
  drawerEl.setAttribute('data-open', 'false');
  resetPrismSpotlight(drawerEl);
  if (!opts?.keepBackdrop) {
    overlayBackdrop?.setAttribute('data-open', 'false');
    setViewportOverlayState(false);
    lastTriggerEl?.focus();
    lastTriggerEl = null;
  }
  blurIfInside(drawerEl);
  drawerEl.setAttribute('aria-hidden', 'true');
  drawerEl.inert = true;
}

closeDrawerBtn?.addEventListener('click', () => closeDrawer());
overlayBackdrop?.addEventListener('click', () => {
  if (isFrostedOpen) closeFrostedConfirm();
  else if (isCmdOpen) closeCmd();
  else if (isDrawerOpen) closeDrawer();
});
document.getElementById('open-drawer-btn')?.addEventListener('click', (e) => {
  const first = rows[0];
  if (first) openDrawer(first, e.currentTarget as HTMLElement);
});

const statusDisplay: Record<TelemetryRow['status'], { label: string; color: string }> = {
  ready: { label: 'Ready', color: 'var(--opt-status-success)' },
  building: { label: 'Building', color: 'var(--opt-status-info)' },
  degraded: { label: 'Degraded', color: 'var(--opt-status-warning)' },
};

function renderTable(animate = true) {
  if (!tbody) return;
  const q = (tableFilter?.value || '').trim().toLowerCase();
  const filtered = rows.filter((r) => {
    if (statusFilter === 'ready' && r.status !== 'ready') return false;
    if (statusFilter === 'degraded' && r.status !== 'degraded') return false;
    if (q && !r.node.toLowerCase().includes(q) && !r.region.toLowerCase().includes(q)) return false;
    return true;
  });

  tbody.replaceChildren();
  if (filtered.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 5;
    td.className = 'py-10 text-center text-ink-muted';
    td.textContent = '未找到匹配的遥测节点';
    tr.appendChild(td);
    tbody.appendChild(tr);
    syncTableCollapseHeight(animate);
    return;
  }

  filtered.forEach((row) => {
    const tr = document.createElement('tr');
    tr.className = 'cursor-pointer';
    tr.tabIndex = 0;
    tr.setAttribute('role', 'button');
    tr.setAttribute('aria-label', `查看节点 ${row.node} 详情`);

    const tdNode = document.createElement('td');
    tdNode.className = 'py-3.5 px-3 font-mono font-medium text-ink-primary truncate';
    tdNode.textContent = row.node;

    const tdStatus = document.createElement('td');
    tdStatus.className = 'py-3.5 px-3';
    const badge = document.createElement('span');
    badge.className = 'inline-flex items-center gap-2 text-xs text-ink-secondary';
    const dot = document.createElement('span');
    dot.className = 'w-1.5 h-1.5 rounded-full shrink-0';
    dot.style.backgroundColor = statusDisplay[row.status].color;
    const label = document.createElement('span');
    label.textContent = statusDisplay[row.status].label;
    badge.append(dot, label);
    tdStatus.appendChild(badge);

    const tdRegion = document.createElement('td');
    tdRegion.className = 'py-3.5 px-3 text-ink-muted truncate';
    tdRegion.textContent = row.region;

    const tdLatency = document.createElement('td');
    tdLatency.className = 'py-3.5 px-3 font-mono optical-tabular text-right text-ink-primary';
    tdLatency.textContent = row.latency;

    const tdFps = document.createElement('td');
    tdFps.className = 'py-3.5 px-3 font-mono optical-tabular text-right text-ink-muted';
    tdFps.textContent = row.fps;

    tr.append(tdNode, tdStatus, tdRegion, tdLatency, tdFps);
    tr.addEventListener('click', () => openDrawer(row, tr));
    tr.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openDrawer(row, tr);
      }
    });
    tbody.appendChild(tr);
  });

  syncTableCollapseHeight(animate);
}

statusBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    statusFilter = (btn.dataset.statusFilter as 'all' | 'ready' | 'degraded') || 'all';
    statusBtns.forEach((b) => {
      const active = b === btn;
      b.setAttribute('aria-selected', String(active));
    });
    renderTable(true);
  });
});
tableFilter?.addEventListener('input', () => renderTable(true));
renderTable(false);

let lastTableFont = getOpticalConfig().font;
subscribeOpticalConfig((next) => {
  if (next.font !== lastTableFont) {
    lastTableFont = next.font;
    syncTableCollapseHeight(false);
  }
});
window.addEventListener('resize', () => syncTableCollapseHeight(false));

/* --- 6. Same-Color Melt Code Block + Honest Clipboard API --- */
const codeSnippets: Record<string, string> = {
  tailwind: `/* app/globals.css — Tailwind CSS v4 */
@import "tailwindcss";
@import "@optical-lens/template/tailwind-theme.css";
@import "@optical-lens/template/tokens.css";

/* Utilities cleanly override @layer components */
.hero-card {
  @apply optical-prism prism-hover rounded-2xl bg-surface-1 p-6;
}`,
  react: `// app/layout.tsx — Next.js App Router (Zero FOUC)
import { OpticalProvider, getOpticalInitScript } from '@optical-lens/template/react';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: getOpticalInitScript() }} />
      </head>
      <body>
        <OpticalProvider defaults={{ theme: 'oled', prism: 'on' }}>
          <div id="optical-viewport">{children}</div>
        </OpticalProvider>
      </body>
    </html>
  );
}`,
  vanilla: `// main.ts — Framework-Agnostic ESM Runtime
import '@optical-lens/template/tokens.css';
import {
  initOpticalEngine,
  bindDelegatedPrismSpotlights,
  setOpticalConfig,
} from '@optical-lens/template';

initOpticalEngine({ defaults: { theme: 'deep-cyan', prism: 'on' } });
const unbind = bindDelegatedPrismSpotlights();
setOpticalConfig({ prism: 'apo' });`,
};

const codeTabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-code-tab]'));
const codeContent = document.getElementById('code-content');
const codeViewport = document.getElementById('code-viewport');
const codePre = document.getElementById('code-pre');
const codeMeltVeil = document.getElementById('code-melt-veil');
const codeExpandBtn = document.getElementById('code-expand-btn');
const copyCodeBtn = document.getElementById('copy-code-btn');
let activeCodeKey = 'tailwind';
let isCodeExpanded = false;
const COLLAPSED_CODE_HEIGHT = 176;
let codeHeightReady = false;

function syncCodeViewportHeight(animate = true) {
  if (!codeViewport || !codePre) return;
  const targetHeight = isCodeExpanded
    ? Math.max(COLLAPSED_CODE_HEIGHT, Math.ceil(codePre.offsetHeight))
    : COLLAPSED_CODE_HEIGHT;

  const shouldAnimate = codeHeightReady && animate;
  codeViewport.setAttribute('data-animate', shouldAnimate ? 'true' : 'false');
  codeViewport.style.height = `${targetHeight}px`;

  if (!codeHeightReady) {
    codeHeightReady = true;
    window.requestAnimationFrame(() => {
      codeViewport.setAttribute('data-animate', 'true');
    });
  }
}

function renderCodeTab(animate = true) {
  if (codeContent) codeContent.textContent = codeSnippets[activeCodeKey] ?? '';
  codeTabs.forEach((tab) => {
    const active = tab.dataset.codeTab === activeCodeKey;
    tab.setAttribute('aria-selected', String(active));
  });
  if (animate && codeContent && !getOpticalConfig().reduced) {
    codeContent.style.opacity = '0.55';
    window.requestAnimationFrame(() => {
      codeContent.style.opacity = '1';
    });
  }
  syncCodeViewportHeight(animate);
}

codeTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const nextKey = tab.dataset.codeTab || 'tailwind';
    if (nextKey === activeCodeKey) return;
    activeCodeKey = nextKey;
    renderCodeTab(true);
  });
});
renderCodeTab(false);

let lastCodeFont = getOpticalConfig().font;
subscribeOpticalConfig((next) => {
  if (next.font !== lastCodeFont) {
    lastCodeFont = next.font;
    if (isCodeExpanded) syncCodeViewportHeight(false);
  }
});
window.addEventListener('resize', () => {
  if (isCodeExpanded) syncCodeViewportHeight(false);
});

codeExpandBtn?.addEventListener('click', () => {
  isCodeExpanded = !isCodeExpanded;
  syncCodeViewportHeight(true);
  if (codeMeltVeil) {
    codeMeltVeil.classList.toggle('opacity-0', isCodeExpanded);
    codeMeltVeil.classList.toggle('opacity-100', !isCodeExpanded);
  }
  codeExpandBtn.textContent = isCodeExpanded ? '收起代码 ↑' : '展开全部代码 ↓';
});

copyCodeBtn?.addEventListener('click', async () => {
  const text = codeSnippets[activeCodeKey] ?? '';
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      throw new Error('Clipboard API unavailable');
    }
    toasts?.push({ type: 'success', title: '代码已复制', description: `${activeCodeKey} 片段已写入剪贴板` });
  } catch {
    toasts?.push({ type: 'warning', title: '无法自动复制', description: '当前环境受浏览器剪贴板权限限制，请手动选中复制' });
  }
});

/* --- 7. Monochrome SVG Area Chart --- */
const chartSeries: Record<'frame' | 'edge', number[]> = {
  frame: [7.2, 6.8, 6.5, 7.9, 6.4, 5.9, 6.1, 6.3, 5.8, 6.4],
  edge: [14.2, 13.5, 16.0, 12.4, 11.8, 12.1, 10.9, 11.4, 10.6, 11.2],
};
let activeSeries: 'frame' | 'edge' = 'frame';
const chartSvg = document.getElementById('optical-chart');
const chartLine = document.getElementById('chart-line');
const chartArea = document.getElementById('chart-area');
const chartCrosshair = document.getElementById('chart-crosshair');
const chartDot = document.getElementById('chart-dot');
const chartReadout = document.getElementById('chart-readout');
const chartSampleLabel = document.getElementById('chart-sample-label');
const chartBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-chart-series]'));

function getChartPoints(values: number[]) {
  const max = Math.max(...values) * 1.15;
  const min = Math.min(...values) * 0.8;
  return values.map((val, i) => {
    const x = (i / Math.max(values.length - 1, 1)) * 360;
    const y = 104 - ((val - min) / Math.max(max - min, 0.1)) * 84;
    return { x, y, val };
  });
}

function renderChart() {
  const pts = getChartPoints(chartSeries[activeSeries]);
  const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L 360 120 L 0 120 Z`;
  chartLine?.setAttribute('d', lineD);
  chartArea?.setAttribute('d', areaD);
  const last = pts[pts.length - 1];
  if (last && chartReadout) chartReadout.textContent = `${last.val.toFixed(1)} ms`;
  chartBtns.forEach((b) => {
    const active = b.dataset.chartSeries === activeSeries;
    b.setAttribute('aria-selected', String(active));
  });
}

chartBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeSeries = (btn.dataset.chartSeries as 'frame' | 'edge') || 'frame';
    renderChart();
  });
});

chartSvg?.addEventListener('pointermove', (e) => {
  const rect = chartSvg.getBoundingClientRect();
  if (rect.width <= 0) return;
  const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  const pts = getChartPoints(chartSeries[activeSeries]);
  const idx = Math.round(ratio * (pts.length - 1));
  const pt = pts[idx];
  if (!pt) return;
  chartCrosshair?.setAttribute('x1', pt.x.toFixed(1));
  chartCrosshair?.setAttribute('x2', pt.x.toFixed(1));
  chartCrosshair?.setAttribute('opacity', '1');
  chartDot?.setAttribute('cx', pt.x.toFixed(1));
  chartDot?.setAttribute('cy', pt.y.toFixed(1));
  chartDot?.setAttribute('opacity', '1');
  if (chartReadout) chartReadout.textContent = `${pt.val.toFixed(1)} ms`;
  if (chartSampleLabel) chartSampleLabel.textContent = `Sample #${idx + 1} · ${activeSeries.toUpperCase()}`;
});

chartSvg?.addEventListener('pointerleave', () => {
  chartCrosshair?.setAttribute('opacity', '0');
  chartDot?.setAttribute('opacity', '0');
  if (chartSampleLabel) chartSampleLabel.textContent = 'Hover chart to inspect';
});
renderChart();
initAllOpticalSegmentedControls();

/* --- 8. Shimmer Skeleton Toggle --- */
const toggleSkeletonBtn = document.getElementById('toggle-skeleton-btn');
const skeletonPanel = document.getElementById('skeleton-panel');
const loadedPanel = document.getElementById('loaded-panel');
let skeletonLoaded = false;

toggleSkeletonBtn?.addEventListener('click', () => {
  skeletonLoaded = !skeletonLoaded;
  skeletonPanel?.classList.toggle('hidden', skeletonLoaded);
  loadedPanel?.classList.toggle('hidden', !skeletonLoaded);
  toggleSkeletonBtn.textContent = skeletonLoaded ? '重置为骨架屏' : '模拟加载完成';
});

/* --- 9. ⌘K Command Palette (Zero mouseenter DOM rebuild + scrollIntoView) --- */
interface CmdItem {
  id: string;
  label: string;
  group: string;
  run: () => void;
}

const commands: CmdItem[] = [
  { id: 'theme-oled', label: '切换主题：OLED 纯黑', group: 'Theme', run: () => setOpticalConfig({ theme: 'oled' }) },
  { id: 'theme-white', label: '切换主题：光学极白', group: 'Theme', run: () => setOpticalConfig({ theme: 'white' }) },
  { id: 'theme-cyan', label: '切换主题：深邃青蓝', group: 'Theme', run: () => setOpticalConfig({ theme: 'deep-cyan' }) },
  { id: 'theme-eclipse', label: '切换主题：日蚀绯红', group: 'Theme', run: () => setOpticalConfig({ theme: 'eclipse-red' }) },
  { id: 'toggle-apo', label: '切换 APO 单色光学模式', group: 'Optics', run: () => setOpticalConfig({ prism: getOpticalConfig().prism === 'apo' ? 'on' : 'apo' }) },
  { id: 'toggle-ambient', label: '切换常驻棱镜流光', group: 'Optics', run: () => setOpticalConfig({ ambient: getOpticalConfig().ambient === 'on' ? 'off' : 'on' }) },
  { id: 'toggle-font', label: '切换字体栈 (Geist / Inter)', group: 'Typography', run: () => setOpticalConfig({ font: getOpticalConfig().font === 'geist' ? 'inter' : 'geist' }) },
  { id: 'push-toast', label: '触发成功测试通知', group: 'Actions', run: () => toasts?.push({ type: 'success', ...toastSamples.success }) },
  { id: 'open-drawer', label: '打开节点遥测抽屉', group: 'Actions', run: () => { const first = rows[0]; if (first) openDrawer(first); } },
];

const cmdLayer = document.getElementById('cmd-layer');
const cmdDialog = document.getElementById('cmd-dialog');
const cmdInput = document.getElementById('cmd-input') as HTMLInputElement | null;
const cmdList = document.getElementById('cmd-list');
const closeCmdBtn = document.getElementById('close-cmd-btn');
const cmdScrollRoot = document.getElementById('cmd-scroll-root');
const cmdScrollCtrl = cmdScrollRoot ? initOpticalScrollArea(cmdScrollRoot) : null;

let isCmdOpen = false;
let cmdFiltered: CmdItem[] = [...commands];
let cmdActiveIdx = 0;

function syncCmdHighlight() {
  if (!cmdList) return;
  const items = Array.from(cmdList.querySelectorAll<HTMLButtonElement>('[data-cmd-idx]'));
  items.forEach((btn, idx) => {
    const active = idx === cmdActiveIdx;
    btn.setAttribute('aria-selected', String(active));
    btn.style.backgroundColor = active ? 'var(--opt-surface-hover)' : 'transparent';
    btn.style.color = active ? 'var(--opt-text-primary)' : 'var(--opt-text-secondary)';
  });
  items[cmdActiveIdx]?.scrollIntoView({ block: 'nearest' });
}

function renderCmdList() {
  if (!cmdList) return;
  const q = (cmdInput?.value || '').trim().toLowerCase();
  cmdFiltered = commands.filter(
    (c) => !q || c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q)
  );
  cmdActiveIdx = Math.min(cmdActiveIdx, Math.max(0, cmdFiltered.length - 1));
  cmdList.replaceChildren();

  if (cmdFiltered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'py-8 text-center text-xs text-ink-muted';
    empty.textContent = '未找到匹配命令';
    cmdList.appendChild(empty);
    cmdScrollCtrl?.update();
    return;
  }

  cmdFiltered.forEach((cmd, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('role', 'option');
    btn.dataset.cmdIdx = String(idx);
    btn.className = 'w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-left text-xs cursor-pointer transition-colors';

    const left = document.createElement('span');
    left.textContent = cmd.label;

    const right = document.createElement('span');
    right.className = 'text-[10px] font-mono text-ink-subtle';
    right.textContent = cmd.group;

    btn.append(left, right);
    // Update highlight state WITHOUT destroying DOM on hover
    btn.addEventListener('pointerenter', () => {
      cmdActiveIdx = idx;
      syncCmdHighlight();
    });
    btn.addEventListener('click', () => {
      closeCmd();
      cmd.run();
    });
    cmdList.appendChild(btn);
  });

  syncCmdHighlight();
  cmdScrollCtrl?.update();
}

function openCmd(trigger?: HTMLElement) {
  if (!cmdLayer || !cmdDialog || !cmdInput) return;
  const wasSwitchingOverlay = isDrawerOpen;
  if (isDrawerOpen) closeDrawer({ keepBackdrop: true });
  if (!wasSwitchingOverlay) {
    lastTriggerEl = trigger ?? (document.activeElement as HTMLElement | null);
  }
  isCmdOpen = true;
  cmdInput.value = '';
  cmdActiveIdx = 0;
  overlayBackdrop?.setAttribute('data-open', 'true');
  cmdLayer.inert = false;
  cmdDialog.inert = false;
  cmdLayer.setAttribute('data-open', 'true');
  cmdDialog.setAttribute('data-open', 'true');
  cmdDialog.setAttribute('aria-hidden', 'false');
  setViewportOverlayState(true);
  renderCmdList();
  cmdInput.focus();
  requestAnimationFrame(() => {
    if (isCmdOpen && document.activeElement !== cmdInput) cmdInput.focus();
  });
}

function closeCmd(opts?: { keepBackdrop?: boolean }) {
  if (!isCmdOpen || !cmdLayer || !cmdDialog) return;
  isCmdOpen = false;
  resetPrismSpotlight(cmdDialog);
  cmdDialog.setAttribute('data-open', 'false');
  cmdLayer.setAttribute('data-open', 'false');
  if (!opts?.keepBackdrop) {
    overlayBackdrop?.setAttribute('data-open', 'false');
    setViewportOverlayState(false);
    lastTriggerEl?.focus();
    lastTriggerEl = null;
  }
  blurIfInside(cmdLayer);
  cmdDialog.setAttribute('aria-hidden', 'true');
  cmdDialog.inert = true;
  cmdLayer.inert = true;
}

const frostedLayer = document.getElementById('frosted-layer') as (HTMLElement & { inert?: boolean }) | null;
const frostedDialog = document.getElementById('frosted-dialog') as (HTMLElement & { inert?: boolean }) | null;
const frostedCancelBtn = document.getElementById('frosted-cancel-btn') as HTMLButtonElement | null;
const frostedConfirmBtn = document.getElementById('frosted-confirm-btn') as HTMLButtonElement | null;
let isFrostedOpen = false;

function openFrostedConfirm(trigger?: HTMLElement) {
  if (!frostedLayer || !frostedDialog) return;
  const wasSwitchingOverlay = isDrawerOpen || isCmdOpen;
  if (isDrawerOpen) closeDrawer({ keepBackdrop: true });
  if (isCmdOpen) closeCmd({ keepBackdrop: true });
  if (!wasSwitchingOverlay) {
    lastTriggerEl = trigger ?? (document.activeElement as HTMLElement | null);
  }
  isFrostedOpen = true;
  overlayBackdrop?.classList.add('optical-backdrop-frosted');
  overlayBackdrop?.setAttribute('data-open', 'true');
  frostedLayer.inert = false;
  frostedDialog.inert = false;
  frostedLayer.setAttribute('data-open', 'true');
  frostedDialog.setAttribute('data-open', 'true');
  frostedDialog.setAttribute('aria-hidden', 'false');
  setViewportOverlayState(true);
  frostedCancelBtn?.focus();
}

function closeFrostedConfirm(opts?: { keepBackdrop?: boolean }) {
  if (!isFrostedOpen || !frostedLayer || !frostedDialog) return;
  isFrostedOpen = false;
  resetPrismSpotlight(frostedDialog);
  frostedDialog.setAttribute('data-open', 'false');
  frostedLayer.setAttribute('data-open', 'false');
  if (!opts?.keepBackdrop) {
    overlayBackdrop?.setAttribute('data-open', 'false');
    overlayBackdrop?.classList.remove('optical-backdrop-frosted');
    setViewportOverlayState(false);
    lastTriggerEl?.focus();
    lastTriggerEl = null;
  }
  blurIfInside(frostedLayer);
  frostedDialog.setAttribute('aria-hidden', 'true');
  frostedDialog.inert = true;
  frostedLayer.inert = true;
}

document.getElementById('open-frosted-btn')?.addEventListener('click', (e) => {
  openFrostedConfirm(e.currentTarget as HTMLElement);
});
frostedCancelBtn?.addEventListener('click', () => closeFrostedConfirm());
frostedConfirmBtn?.addEventListener('click', () => {
  closeFrostedConfirm();
  toasts?.push({
    type: 'warning',
    title: '已执行强制覆盖',
    description: '通知始终悬浮于最顶层（z-index: 90），不被弹层遮挡。',
  });
});

document.getElementById('open-cmd-btn')?.addEventListener('click', (e) => openCmd(e.currentTarget as HTMLElement));
document.getElementById('open-cmd-btn-2')?.addEventListener('click', (e) => openCmd(e.currentTarget as HTMLElement));
closeCmdBtn?.addEventListener('click', () => closeCmd());
cmdInput?.addEventListener('input', () => {
  cmdActiveIdx = 0;
  renderCmdList();
});

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (isCmdOpen) closeCmd();
    else openCmd();
    return;
  }
  if (e.key === 'Escape') {
    if (isFrostedOpen) closeFrostedConfirm();
    else if (isCmdOpen) closeCmd();
    else if (isDrawerOpen) closeDrawer();
    return;
  }
  if (isCmdOpen && cmdFiltered.length > 0) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      cmdActiveIdx = (cmdActiveIdx + 1) % cmdFiltered.length;
      syncCmdHighlight();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      cmdActiveIdx = (cmdActiveIdx - 1 + cmdFiltered.length) % cmdFiltered.length;
      syncCmdHighlight();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selected = cmdFiltered[cmdActiveIdx];
      if (selected) {
        closeCmd();
        selected.run();
      }
    }
  }
});

