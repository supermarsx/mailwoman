import { createSignal } from 'solid-js';
import type { ShareTargetPayload } from './index.ts';

const [pending, setPending] = createSignal<ShareTargetPayload[]>([]);
export const pendingNativeShares = pending;

export function queueNativeShare(share: ShareTargetPayload): void {
  setPending(shares => [...shares.slice(-7), share]);
}

export function takeNativeShares(): ShareTargetPayload[] {
  const shares = pending();
  setPending([]);
  return shares;
}

const MAIL_DOCUMENT_TYPES: Readonly<Record<string, string>> = {
  eml: 'message/rfc822',
  ics: 'text/calendar',
  vcf: 'text/vcard',
  msg: 'application/vnd.ms-outlook',
};

export function filesFromNativeShare(share: ShareTargetPayload): File[] {
  return (share.files ?? []).map(({name, mime, bytes}) => {
    const safeName = Array.from(name, character =>
      character === '/' || character === '\\' || character.charCodeAt(0) < 32 ? '_' : character,
    ).join('') || 'attachment';
    const extension = /\.([a-z]+)$/i.exec(safeName)?.[1]?.toLowerCase();
    const type = (share.kind === 'open' && extension ? MAIL_DOCUMENT_TYPES[extension] : undefined) || mime;
    return new File([bytes], safeName, {type});
  });
}
