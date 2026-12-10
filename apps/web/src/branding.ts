import { createSignal, onMount } from 'solid-js';
import { publicConfig, refreshSavedPublicConfig, type PublicConfig } from './api/publicConfig.ts';
import { transportBase } from './api/transport.ts';

const [branding, setBranding] = createSignal<PublicConfig>();
let pending: Promise<void> | undefined;
const iconAttributes = ['href', 'type', 'sizes'] as const;
const originalIcons = new WeakMap<HTMLLinkElement, (string | null)[]>();

/** Accept only server-owned asset paths, never an arbitrary configured URL. */
export function brandAssetUrl(value: string | null | undefined): string | undefined {
  return value && /^\/api\/assets\/[a-f0-9]{64}$/.test(value) ? `${transportBase()}${value}` : undefined;
}

export function applyBranding(value: PublicConfig): void {
  document.title = value.brandName || 'Mailwoman';
  setBranding(value);
  const icon = brandAssetUrl(value.faviconUrl);
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="icon"],link[rel="shortcut icon"],link[rel="apple-touch-icon"]')) {
    let original = originalIcons.get(link);
    if (!original) {
      original = iconAttributes.map(attribute => link.getAttribute(attribute));
      originalIcons.set(link, original);
    }
    const values = icon ? [icon, 'image/png', null] : original;
    for (const [index, attribute] of iconAttributes.entries()) {
      const current = values[index];
      if (current == null) link.removeAttribute(attribute);
      else if (current !== link.getAttribute(attribute)) link.setAttribute(attribute, current);
    }
  }
}

export function refreshBranding(fresh = false): Promise<void> {
  if (!fresh && pending) return pending;
  const request = (fresh ? refreshSavedPublicConfig() : publicConfig())
    .then(value => { if (pending === request) applyBranding(value); })
    .catch(() => undefined)
    .finally(() => { if (pending === request) pending = undefined; });
  pending = request;
  return request;
}

export function useBranding() {
  onMount(() => { void refreshBranding(); });
  return branding;
}
