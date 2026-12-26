import {createComputed, createRoot} from 'solid-js';
import {beforeEach, expect, it} from 'vitest';
import {_resetRegistry, rawT, registerResource, setActiveLocale, seedLocaleSync} from './registry.ts';

beforeEach(_resetRegistry);

it('updates missing and fallback labels without reformatting resolved rows', () => {
  createRoot(dispose => {
    try {
      const labels: string[] = [];
      createComputed(() => { labels.push(rawT('folder')); });
      registerResource('en', 'folder = Inbox');
      registerResource('en', 'unrelated = Send');
      expect(labels).toEqual(['folder', 'Inbox']);
      setActiveLocale('fr');
      expect(labels.at(-1)).toBe('Inbox');
      registerResource('fr', 'folder = Réception');
      expect(labels.at(-1)).toBe('Réception');
      const count = labels.length;
      registerResource('fr', 'folder = Duplicate');
      registerResource('en', 'another = Next');
      expect(labels).toHaveLength(count);
      seedLocaleSync('fr', ['folder = Nouveau']);
      expect(labels.at(-1)).toBe('Nouveau');
      setActiveLocale('en');
      expect(labels.at(-1)).toBe('Inbox');
    } finally { dispose(); }
  });
});

it('repairs references when another catalog supplies the missing term', () => {
  registerResource('en', 'folder = My { -name }');
  createRoot(dispose => {
    try {
      let label = '';
      createComputed(() => { label = rawT('folder'); });
      registerResource('en', '-name = Inbox');
      expect(label).toBe('My Inbox');
    } finally { dispose(); }
  });
});
