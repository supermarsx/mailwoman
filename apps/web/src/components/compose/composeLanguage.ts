import { createEffect, createSignal, onCleanup } from 'solid-js';
import { removeSignaturePlain } from './signatureRegion.ts';

function sampleText(text: string, quoteAnchor?: string): string {
  const lines = removeSignaturePlain(text, quoteAnchor).split('\n');
  const quote = quoteAnchor ? lines.findIndex(line => line.trim() === quoteAnchor) : -1;
  return lines.slice(0, quote < 0 ? undefined : quote)
    .filter(line => !/^\s*>/.test(line))
    .join(' ')
    .replace(/https?:\/\/\S+|\S+@\S+/gi, ' ')
    .trim()
    .slice(0, 2048);
}

/** Give the native spellchecker a stable hint from a local language model. */
export function createComposeLanguage(text: () => string, draftVersion: () => number, quoteAnchor: () => string | undefined) {
  const [language, setLanguage] = createSignal<string>();
  let version: number | undefined;
  createEffect(() => {
    const currentVersion = draftVersion();
    if (version !== currentVersion) {
      version = currentVersion;
      setLanguage(undefined);
    }
    const body = text();
    const anchor = quoteAnchor();
    if (body.length < 28) {
      setLanguage(undefined);
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      const sample = sampleText(body, anchor);
      if ((sample.match(/\p{L}/gu)?.length ?? 0) < 28) {
        setLanguage(undefined);
        return;
      }
      void import('tinyld/light').then(({ detectAll }) => {
        if (!active) return;
        const [best, next] = detectAll(sample);
        if (!best || best.accuracy < 0.6 || best.accuracy - (next?.accuracy ?? 0) < 0.22) {
          setLanguage(undefined);
          return;
        }
        setLanguage(navigator.languages.find(tag => tag.split('-')[0]?.toLowerCase() === best.lang) ?? best.lang);
      }).catch(() => { if (active) setLanguage(undefined); });
    }, 550);
    onCleanup(() => { active = false; clearTimeout(timer); });
  });
  return language;
}
