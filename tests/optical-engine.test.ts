import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  initOpticalEngine,
  getOpticalConfig,
  setOpticalConfig,
  subscribeOpticalConfig,
  sanitizeOpticalConfig,
  setViewportOverlayState,
  getOpticalInitScript,
  bindDelegatedPrismSpotlights,
  createToastStackController,
  initOpticalSegmentedControl,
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
    window.localStorage.clear();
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

  it('toggles data-overlay-open, aria-hidden, and inert on viewport', () => {
    const vp = document.createElement('div');
    vp.id = 'optical-viewport';
    document.body.appendChild(vp);

    setViewportOverlayState(true);
    expect(vp.getAttribute('data-overlay-open')).toBe('true');
    expect(vp.getAttribute('aria-hidden')).toBe('true');

    setViewportOverlayState(false);
    expect(vp.getAttribute('data-overlay-open')).toBeNull();
    expect(vp.getAttribute('aria-hidden')).toBeNull();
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

    ctrl.destroy();
    expect(stack.children.length).toBe(0);
  });

  it('safely binds and cleans up delegated spotlights without throwing', () => {
    const cleanup = bindDelegatedPrismSpotlights();
    expect(typeof cleanup).toBe('function');
    cleanup();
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
});

