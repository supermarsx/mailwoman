import { describe, expect, it } from 'vitest';
import { EXTRA_ICON_NAMES, ICON_NAMES } from './Icon.tsx';
import { EXTRA_PATHS } from './iconsExtra.tsx';

describe('iconsExtra (t138)', () => {
  it('draws exactly the names Icon.tsx lists as extra', () => {
    expect(Object.keys(EXTRA_PATHS).sort()).toEqual([...EXTRA_ICON_NAMES].sort());
  });
  it('lists every icon name once', () => {
    expect(new Set(ICON_NAMES).size).toBe(ICON_NAMES.length);
    for (const name of EXTRA_ICON_NAMES) expect(ICON_NAMES).toContain(name);
  });
});
