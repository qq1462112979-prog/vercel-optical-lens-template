import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, beforeEach, vi } from 'vitest';

function resetTestStorage() {
  try {
    if (window.localStorage) {
      window.localStorage.clear();
      return;
    }
  } catch {
    // Fall through to in-memory storage when jsdom's Storage is unavailable.
  }
  const store = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => store.clear(),
      key: (index: number) => Array.from(store.keys())[index] ?? null,
      get length() {
        return store.size;
      },
    },
  });
}
import {
  initOpticalEngine,
  getOpticalConfig,
  setOpticalConfig,
  subscribeOpticalConfig,
  sanitizeOpticalConfig,
  setViewportOverlayState,
  getOpticalInitScript,
  bindPrismSpotlight,
  resetPrismSpotlight,
  bindDelegatedPrismSpotlights,
  createToastStackController,
  initOpticalSegmentedControl,
  initOpticalSliders,
  syncOpticalSlider,
} from '../src/core/optical-engine';

describe('Optical Lens Runtime Engine v3.0', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-prism');
    document.documentElement.removeAttribute('data-ambient');
    document.documentElement.removeAttribute('data-font');
    document.documentElement.removeAttribute('data-optical-reduced');
    document.documentElement.classList.remove('supports-svg-refract');
    document.body.innerHTML = '';
    resetTestStorage();
  });

  it('sanitizes invalid config values from untrusted storage', () => {
    const clean = sanitizeOpticalConfig({
      theme: 'hacked',
      prism: 'apo',
      ambient: 'invalid',
      font: 'inter',
      reduced: 'yes',
    });
    expect(clean).toEqual({ prism: 'apo', font: 'inter' });
  });

  it('merges defaults and persisted storage in a single write without corruption', () => {
    window.localStorage.setItem(
      'test-key',
      JSON.stringify({ theme: 'white', prism: 'bogus', reduced: true })
    );
    initOpticalEngine({
      storageKey: 'test-key',
      defaults: { theme: 'deep-cyan', prism: 'apo', font: 'inter' },
      injectSvgFilter: false,
    });
    expect(getOpticalConfig()).toEqual({
      theme: 'white',
      prism: 'apo',
      ambient: 'on',
      font: 'inter',
      reduced: true,
    });
  });

  it('notifies subscribers on setOpticalConfig', () => {
    const listener = vi.fn();
    const unsub = subscribeOpticalConfig(listener);
    setOpticalConfig({ theme: 'deep-cyan', prism: 'apo' }, false);
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({ theme: 'deep-cyan', prism: 'apo' })
    );
    setOpticalConfig({ theme: 'eclipse-red' }, false);
    expect(document.documentElement.getAttribute('data-theme')).toBe('eclipse-red');
    expect(getOpticalInitScript()).toContain("'eclipse-red':1");
    unsub();
  });

  it('escapes HTML script breakout characters in getOpticalInitScript', () => {
    const script = getOpticalInitScript({
      storageKey: '</script><script>alert(1)</script>',
      defaults: { theme: 'white' },
    });
    expect(script).not.toContain('</script>');
    expect(script).toContain('\\u003c/script\\u003e');
  });

  it('toggles data-overlay-open, aria-hidden, and inert on root, viewport, and sibling chrome', () => {
    const nav = document.createElement('header');
    nav.className = 'optical-flat-nav';
    Object.defineProperty(nav, 'inert', { value: false, writable: true, configurable: true });

    const vp = document.createElement('div');
    vp.id = 'optical-viewport';
    Object.defineProperty(vp, 'inert', { value: false, writable: true, configurable: true });

    const toastStack = document.createElement('div');
    toastStack.className = 'optical-toast-stack';
    Object.defineProperty(toastStack, 'inert', { value: false, writable: true, configurable: true });

    document.body.append(nav, vp, toastStack);

    setViewportOverlayState(true);
    expect(document.documentElement.getAttribute('data-overlay-open')).toBe('true');
    expect(vp.getAttribute('data-overlay-open')).toBe('true');
    expect(vp.getAttribute('aria-hidden')).toBe('true');
    expect(vp.inert).toBe(true);
    expect(vp.style.getPropertyValue('--opt-vp-origin-y')).toContain('50vh');
    expect(nav.getAttribute('aria-hidden')).toBe('true');
    expect(nav.inert).toBe(true);
    // Toasts stay on the topmost layer above drawers/dialogs and remain interactive
    expect(toastStack.getAttribute('aria-hidden')).toBeNull();
    expect(toastStack.inert).toBe(false);

    setViewportOverlayState(false);
    expect(document.documentElement.getAttribute('data-overlay-open')).toBeNull();
    expect(vp.getAttribute('data-overlay-open')).toBeNull();
    expect(vp.getAttribute('aria-hidden')).toBeNull();
    expect(vp.inert).toBe(false);
    expect(nav.getAttribute('aria-hidden')).toBeNull();
    expect(nav.inert).toBe(false);
    expect(toastStack.getAttribute('aria-hidden')).toBeNull();
    expect(toastStack.inert).toBe(false);
  });

  it('executes getOpticalInitScript safely on corrupt JSON, prototype keys, and storageKey: false', () => {
    window.localStorage.setItem('broken-key', '{corrupt-json');
    const script1 = getOpticalInitScript({
      storageKey: 'broken-key',
      defaults: { theme: 'deep-cyan', prism: 'apo', font: 'inter' },
    });
    new Function(script1)();
    expect(document.documentElement.getAttribute('data-theme')).toBe('deep-cyan');
    expect(document.documentElement.getAttribute('data-prism')).toBe('apo');
    expect(document.documentElement.getAttribute('data-font')).toBe('inter');

    window.localStorage.setItem(
      'proto-key',
      JSON.stringify({ theme: 'toString', prism: 'constructor', font: 'valueOf' })
    );
    const script2 = getOpticalInitScript({
      storageKey: 'proto-key',
      defaults: { theme: 'eclipse-red', prism: 'apo', font: 'inter' },
    });
    new Function(script2)();
    expect(document.documentElement.getAttribute('data-theme')).toBe('eclipse-red');
    expect(document.documentElement.getAttribute('data-prism')).toBe('apo');
    expect(document.documentElement.getAttribute('data-font')).toBe('inter');

    window.localStorage.setItem('ignored-key', JSON.stringify({ theme: 'white' }));
    const script3 = getOpticalInitScript({
      storageKey: false,
      defaults: { theme: 'deep-cyan' },
    });
    new Function(script3)();
    expect(document.documentElement.getAttribute('data-theme')).toBe('deep-cyan');
  });

  it('stays safe in true SSR environments without window or document', () => {
    vi.stubGlobal('window', undefined);
    vi.stubGlobal('document', undefined);
    try {
      expect(initOpticalEngine()).toBe('css-fallback');
      expect(getOpticalConfig()).toEqual({
        theme: 'oled',
        prism: 'on',
        ambient: 'on',
        font: 'geist',
        reduced: false,
      });
      expect(setOpticalConfig({ theme: 'white' }).theme).toBe('white');
      expect(() => bindDelegatedPrismSpotlights()()).not.toThrow();
      expect(() => initOpticalSliders()()).not.toThrow();
      expect(syncOpticalSlider(null)).toBe(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('renders toasts with .optical-liquid-glass, semantic tokens, and incremental DOM nodes', () => {
    const stack = document.createElement('div');
    stack.className = 'optical-toast-stack';
    document.body.appendChild(stack);

    const ctrl = createToastStackController(stack, { maxVisible: 3 });
    const id1 = ctrl.push({ type: 'success', title: 'First', description: 'One' });
    const firstSlot = stack.querySelector(`[data-toast-id="${id1}"]`);
    expect(firstSlot).not.toBeNull();

    const card = firstSlot?.querySelector('.optical-toast-item');
    expect(card?.classList.contains('optical-liquid-glass')).toBe(true);
    expect(card?.classList.contains('optical-glass')).toBe(false);

    // Push second toast: firstSlot DOM node must be preserved (incremental, not destroyed)
    ctrl.push({ type: 'error', title: 'Second' });
    expect(stack.querySelector(`[data-toast-id="${id1}"]`)).toBe(firstSlot);
    expect(firstSlot?.getAttribute('data-index')).toBe('1');
    // Dynamic expanded offset must be computed from measured/fallback height + uniform gap
    expect((firstSlot as HTMLElement | null)?.style.getPropertyValue('--toast-expanded-y')).toBe('-60px');

    ctrl.destroy();
    expect(stack.children.length).toBe(0);
  });

  it('safely binds and cleans up delegated spotlights without throwing', () => {
    const cleanup = bindDelegatedPrismSpotlights();
    expect(typeof cleanup).toBe('function');
    cleanup();
  });

  it('couples prism spotlight dispersion angle to normalized pointer position and resets it', () => {
    const host = document.createElement('div');
    host.className = 'optical-prism prism-hover';
    document.body.appendChild(host);
    host.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;

    const rafQueue: FrameRequestCallback[] = [];
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafQueue.push(cb);
      return rafQueue.length;
    });

    const cleanup = bindPrismSpotlight(host);
    host.dispatchEvent(
      Object.assign(new Event('pointermove'), { clientX: 150, clientY: 50, pointerType: 'mouse' })
    );
    expect(rafQueue).toHaveLength(1);
    rafQueue[0]?.(0);
    // nx=0.75, ny=0.5 -> (0.25 * 240) + 0 = 60deg
    expect(host.style.getPropertyValue('--mx')).toBe('150.0px');
    expect(host.style.getPropertyValue('--my')).toBe('50.0px');
    expect(host.style.getPropertyValue('--prism-spatial-angle')).toBe('60.0deg');

    resetPrismSpotlight(host);
    expect(host.style.getPropertyValue('--mx')).toBe('-999px');
    expect(host.style.getPropertyValue('--my')).toBe('-999px');
    expect(host.style.getPropertyValue('--prism-spatial-angle')).toBe('');

    cleanup();
    rafSpy.mockRestore();
  });

  it('mounts gliding segmented indicator pill and cleans up cleanly', () => {
    const group = document.createElement('div');
    group.className = 'optical-seg-group';
    const b1 = document.createElement('button');
    b1.className = 'optical-seg-tab';
    b1.setAttribute('aria-selected', 'true');
    const b2 = document.createElement('button');
    b2.className = 'optical-seg-tab';
    b2.setAttribute('aria-selected', 'false');
    group.append(b1, b2);
    document.body.appendChild(group);

    const ctrl = initOpticalSegmentedControl(group);
    expect(ctrl).not.toBeNull();
    expect(group.querySelector('.optical-seg-indicator')).not.toBeNull();
    expect(group.getAttribute('data-ready')).toBe('true');

    // Repeated initialization on the same element must be idempotent
    const ctrl2 = initOpticalSegmentedControl(group);
    expect(ctrl2).toBe(ctrl);
    expect(group.querySelectorAll('.optical-seg-indicator').length).toBe(1);

    ctrl?.destroy();
    expect(group.querySelector('.optical-seg-indicator')).toBeNull();

    // After destroy, re-initialization creates a fresh controller
    const ctrl3 = initOpticalSegmentedControl(group);
    expect(ctrl3).not.toBeNull();
    expect(ctrl3).not.toBe(ctrl);
    ctrl3?.destroy();
  });

  it('defines anchored popover and zero-gap horizontal disclosure primitives safely', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/core/optical-tokens.css'), 'utf8');
    const preview = readFileSync(resolve(process.cwd(), 'preview/component-kit.html'), 'utf8');

    expect(css).toMatch(/--opt-z-palette:\s*80;\s*\n\s*--opt-z-popover:\s*85;\s*\n\s*--opt-z-toast:\s*90;/);

    const popoverRule = css.match(/\.optical-popover\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(popoverRule).toContain('position: fixed');
    expect(popoverRule).toContain('z-index: var(--opt-z-popover)');
    expect(popoverRule).toContain('background-color: var(--opt-surface-2)');
    expect(popoverRule).toContain('box-shadow: var(--opt-toast-shadow)');
    expect(popoverRule).toMatch(/transition:[\s\S]*opacity 0\.18s[\s\S]*transform 0\.18s/);
    expect(popoverRule).not.toMatch(/\b(top|left|width|all)\s*:/);
    expect(popoverRule).not.toMatch(/transition:[^;]*(top|left|width|all)\b/);

    expect(css).toMatch(/\.optical-collapse-x\s*\{[\s\S]*grid-template-columns:\s*0fr;/);
    expect(css).toMatch(/\.optical-collapse-x\[data-open="true"\]\s*\{[\s\S]*grid-template-columns:\s*1fr;/);
    expect(css).toMatch(/\.optical-collapse-x-inner\s*\{[\s\S]*min-width:\s*0;[\s\S]*overflow:\s*hidden;[\s\S]*white-space:\s*nowrap;/);
    expect(css).toMatch(
      /html\[data-optical-reduced="true"\] \.optical-collapse-x,[\s\S]*html\[data-optical-reduced="true"\] \.optical-collapse-x-inner,[\s\S]*html\[data-optical-reduced="true"\] \.optical-popover,/
    );

    expect(preview).not.toContain('transition-all');
  });

  it('exports OpticalSelect and anchors its portal menu without coordinate transitions', async () => {
    const reactExports = await import('../src/react/index');
    expect(typeof reactExports.OpticalSelect).toBe('function');

    const source = readFileSync(resolve(process.cwd(), 'src/react/OpticalSelect.tsx'), 'utf8');
    expect(source).toContain("'use client';");
    expect(source).toContain('createPortal(');
    expect(source).toContain('getBoundingClientRect()');
    expect(source).not.toMatch(/<select\b/);
    expect(source).not.toContain('transition-all');
  });

  it('mounts OpticalSelect menu as a measured portal listbox and preserves coords on close', async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const { act, createElement } = await import('react');
    const { createRoot } = await import('react-dom/client');
    const { OpticalSelect } = await import('../src/react/index');

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    const onChange = vi.fn();

    await act(async () => {
      root.render(
        createElement(OpticalSelect, {
          options: [
            { value: 'all', label: 'All' },
            { value: 'ready', label: 'Ready' },
          ],
          value: '',
          onChange,
          ariaLabel: 'Status',
          placeholder: 'Pick status',
        })
      );
    });

    const trigger = container.querySelector('[role="combobox"]') as HTMLButtonElement | null;
    expect(trigger).not.toBeNull();
    expect(trigger?.getAttribute('aria-haspopup')).toBe('listbox');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');

    await act(async () => {
      trigger?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    });
    const listbox = document.body.querySelector('[role="listbox"]') as HTMLDivElement | null;
    expect(listbox).not.toBeNull();
    expect(listbox?.classList.contains('optical-popover')).toBe(true);
    expect(listbox?.getAttribute('data-open')).toBe('true');
    expect(listbox?.inert).toBe(false);
    expect(trigger?.getAttribute('aria-expanded')).toBe('true');

    await act(async () => {
      trigger?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    });
    const secondOption = listbox?.querySelectorAll('[role="option"]')[1];
    expect(trigger?.getAttribute('aria-activedescendant')).toBe(secondOption?.id);

    await act(async () => {
      trigger?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(onChange).toHaveBeenCalledWith('ready');
    expect(listbox?.getAttribute('data-open')).toBe('false');
    expect(listbox?.inert).toBe(true);
    // Coordinates stay at the last measured anchor during fade-out (never jump to 0,0).
    expect(listbox?.style.top).not.toBe('0px');

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it('syncs stepless optical slider progress ratio idempotently and cleans up', () => {
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.className = 'optical-slider';
    slider.min = '0.2';
    slider.max = '1.2';
    slider.step = 'any';
    slider.value = '0.86';
    document.body.appendChild(slider);

    const cleanup1 = initOpticalSliders(document.body);
    expect(Number.parseFloat(slider.style.getPropertyValue('--opt-slider-ratio'))).toBeCloseTo(
      0.66,
      4
    );

    // Repeated init must not duplicate listeners
    const cleanup2 = initOpticalSliders(document.body);
    slider.value = '0.4525';
    slider.dispatchEvent(new Event('input'));
    expect(Number.parseFloat(slider.style.getPropertyValue('--opt-slider-ratio'))).toBeCloseTo(
      0.2525,
      4
    );

    // Programmatic sync helper clamps cleanly & handles degenerate edge cases
    slider.value = '1.2';
    expect(syncOpticalSlider(slider)).toBeCloseTo(1, 6);
    expect(syncOpticalSlider(null)).toBe(0);

    const flatSlider = document.createElement('input');
    flatSlider.type = 'range';
    flatSlider.min = '1';
    flatSlider.max = '1';
    flatSlider.value = '1';
    expect(syncOpticalSlider(flatSlider)).toBe(0);

    // Calling a stale cleanup1 after re-binding must not kill cleanup3's active listener
    cleanup2();
    cleanup1();
    const cleanup3 = initOpticalSliders(document.body);
    cleanup1();
    slider.value = '0.7';
    slider.dispatchEvent(new Event('input'));
    expect(Number.parseFloat(slider.style.getPropertyValue('--opt-slider-ratio'))).toBeCloseTo(
      0.5,
      4
    );
    cleanup3();
  });
});

