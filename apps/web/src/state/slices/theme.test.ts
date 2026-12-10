import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createThemeSlice } from './theme.ts';
import type { SliceContext } from './context.ts';
import { LEGACY_RIBBON_MARKER } from '../legacyRibbonCollapsed.ts';

// The slice ignores its context; a minimal stub keeps the factory happy.
const ctx = { client: {}, showToast: vi.fn() } as unknown as SliceContext;

function root(): HTMLElement {
  return document.documentElement;
}

describe('theme slice', () => {
  beforeEach(() => {
    localStorage.clear();
    root().removeAttribute('data-theme');
    root().removeAttribute('data-density');
    root().removeAttribute('data-accent');
    root().style.removeProperty('--mw-ui-font');
  });

  it('applies defaults to :root on creation', () => {
    const s = createThemeSlice(ctx);
    // jsdom has no matchMedia → default theme is light, density cozy.
    expect(s.density()).toBe('cozy');
    expect(root().getAttribute('data-theme')).toBe(s.theme());
    expect(root().getAttribute('data-density')).toBe('cozy');
  });

  it('setTheme reflects onto data-theme and persists', () => {
    const s = createThemeSlice(ctx);
    s.setTheme('grove-dark');
    expect(s.theme()).toBe('grove-dark');
    expect(root().getAttribute('data-theme')).toBe('grove-dark');
    const stored = JSON.parse(localStorage.getItem('mw.theme.prefs') ?? '{}');
    expect(stored.theme).toBe('grove-dark');
  });

  it('setAccentId sets data-accent and removes it for the pack default', () => {
    const s = createThemeSlice(ctx);
    s.setAccentId('green');
    expect(root().getAttribute('data-accent')).toBe('green');
    // The shade comes from the per-theme rule, so no inline override is written.
    expect(root().style.getPropertyValue('--mw-accent')).toBe('');
    s.setAccentId('');
    expect(root().hasAttribute('data-accent')).toBe(false);
  });

  it('setUiFont sets/removes the --mw-ui-font override', () => {
    const s = createThemeSlice(ctx);
    s.setUiFont('mono');
    expect(root().style.getPropertyValue('--mw-ui-font')).toContain('JetBrains Mono');
    s.setUiFont('default');
    expect(root().style.getPropertyValue('--mw-ui-font')).toBe('');
  });

  it('uses the Light preset only while Noto Sans Light is selected', () => {
    const s = createThemeSlice(ctx);
    expect(root().style.getPropertyValue('--mw-ui-preset-font-weight')).toBe('');
    s.setUiFont('noto-sans-light');
    expect(root().style.getPropertyValue('--mw-ui-font')).toContain('Noto Sans Light');
    expect(root().style.getPropertyValue('--mw-ui-preset-font-weight')).toBe('300');
    s.setUiFont('inter');
    expect(root().style.getPropertyValue('--mw-ui-preset-font-weight')).toBe('');
  });

  it('setDensity and setLayout round-trip', () => {
    const s = createThemeSlice(ctx);
    s.setDensity('compact');
    s.setLayout('ribbon');
    expect(root().getAttribute('data-density')).toBe('compact');
    expect(s.layout()).toBe('ribbon');
  });

  it('hands a stored legacy ribbonCollapsed to the ui.bar.mailRibbon migration and drops it', () => {
    localStorage.setItem('mw.theme.prefs', JSON.stringify({ layout: 'ribbon', ribbonCollapsed: true }));
    const s = createThemeSlice(ctx);
    expect(s.layout()).toBe('ribbon');
    expect(localStorage.getItem(LEGACY_RIBBON_MARKER)).toBe('1');
    expect(JSON.parse(localStorage.getItem('mw.theme.prefs') ?? '{}')).not.toHaveProperty('ribbonCollapsed');
    expect(s.appearancePrefs()).not.toHaveProperty('ribbonCollapsed');
  });

  it('leaves no marker for ribbonCollapsed false, and notes one from a synced blob', () => {
    localStorage.setItem('mw.theme.prefs', JSON.stringify({ layout: 'ribbon', ribbonCollapsed: false }));
    const s = createThemeSlice(ctx);
    expect(localStorage.getItem(LEGACY_RIBBON_MARKER)).toBeNull();
    s.setAppearancePrefs({ ribbonCollapsed: true } as Parameters<typeof s.setAppearancePrefs>[0]);
    expect(localStorage.getItem(LEGACY_RIBBON_MARKER)).toBe('1');
    expect(s.appearancePrefs()).not.toHaveProperty('ribbonCollapsed');
  });

  it('restores persisted prefs from localStorage', () => {
    createThemeSlice(ctx).setTheme('amoled');
    // A fresh slice reads the persisted value back.
    const s2 = createThemeSlice(ctx);
    expect(s2.theme()).toBe('amoled');
    expect(root().getAttribute('data-theme')).toBe('amoled');
  });

  it('ignores a corrupt localStorage payload and falls back to defaults', () => {
    localStorage.setItem('mw.theme.prefs', '{ not json');
    const s = createThemeSlice(ctx);
    expect(s.density()).toBe('cozy');
  });
});
