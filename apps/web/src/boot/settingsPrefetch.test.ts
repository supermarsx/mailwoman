// t120 §2.8.3: the Settings pane as a warm surface. The registry runs against
// t126's recording host; the loader is a spy, so "the chunk was asked for" is
// observed from outside the module under test.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { clearWarm, configureWarm, surfaceState, warmHandlers } from './warm/registry.ts';
import { fakeWarmHost, type FakeWarmHost } from './warm/testHost.ts';
import { prefetchSettingsPane, registerSettingsPane, SETTINGS_PANE_CATALOGS, SETTINGS_SURFACE } from './settingsPrefetch.ts';

describe('Settings pane prefetch', () => {
  let host: FakeWarmHost;
  let restore: () => void;
  let load: ReturnType<typeof vi.fn<() => Promise<unknown>>>;
  beforeEach(() => {
    host = fakeWarmHost();
    restore = configureWarm(host);
    load = vi.fn(async () => undefined);
    registerSettingsPane(load);
  });
  afterEach(() => { clearWarm(); restore(); });

  it.each(['hover', 'focus'] as const)('%s loads the chunk once and every catalog the pane mounts with', async (trigger) => {
    await prefetchSettingsPane(trigger);
    expect(load).toHaveBeenCalledTimes(1);
    expect(host.catalogs.flat().sort()).toEqual([...SETTINGS_PANE_CATALOGS].sort());
    expect(host.files).toEqual([]);
    expect(surfaceState(SETTINGS_SURFACE)).toBe('warm');
    await prefetchSettingsPane(trigger);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['the performance policy has not arrived on this page load', (h: FakeWarmHost) => { h.env.policyReady = false; }],
    ['web.prefetch.enabled is off', (h: FakeWarmHost) => { h.env.prefetchEnabled = false; }],
    ['the connection asks to save data', (h: FakeWarmHost) => { h.env.constrained = true; }],
    ['the browser is offline', (h: FakeWarmHost) => { h.env.online = false; }],
  ] as const)('does nothing on hover when %s', async (_name, change) => {
    change(host);
    await prefetchSettingsPane('hover');
    expect(load).not.toHaveBeenCalled();
    expect(host.catalogs).toEqual([]);
  });

  it('needs no confirmed settings (it reads no account data) and makes no data request', async () => {
    host.env.settingsConfirmed = false;
    await prefetchSettingsPane('hover');
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('the handlers for an opening control warm on pointer-down at once and on hover after the dwell', async () => {
    const handlers = warmHandlers(SETTINGS_SURFACE);
    handlers.onPointerEnter();
    expect(load).not.toHaveBeenCalled();
    handlers.onPointerLeave();
    host.advance(1000);
    expect(load).not.toHaveBeenCalled();
    handlers.onPointerDown({ button: 0 });
    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(1));
  });

  it('idle warming stays with boot/idlePrefetch.ts until t126 converts it', async () => {
    await prefetchSettingsPane('idle');
    host.runIdle();
    expect(load).not.toHaveBeenCalled();
  });

  it('is the list the pane itself loads on mount, and the pane names no catalog of its own', () => {
    const source = readFileSync('src/screens/Settings.tsx', 'utf8');
    expect(source).toContain('for (const name of SETTINGS_PANE_CATALOGS) void loadCatalog(name);');
    expect(source.match(/loadCatalog\('/g)).toBeNull();
  });

  it('names catalogs that exist', () => {
    const files = Object.keys(import.meta.glob('../../locales/en/*.ftl'));
    for (const name of SETTINGS_PANE_CATALOGS) expect(files).toContain(`../../locales/en/${name}.ftl`);
    expect(new Set(SETTINGS_PANE_CATALOGS).size).toBe(SETTINGS_PANE_CATALOGS.length);
  });
});
