import { isTauri, type Platform, type Unsubscribe } from './index.ts';
import { queueNativeShare } from './incomingShares.ts';
import { nativeMailtoDraft } from './mailto.ts';
import { requestCompose } from '../state/pendingCompose.ts';

export function listenForMailLaunch(platform: Platform): Unsubscribe {
  const stopShares = isTauri() ? platform.onShareTarget(queueNativeShare) : undefined;
  const stopUrls = platform.onOpenUrl(url => {
    const draft = nativeMailtoDraft(url);
    if (draft) requestCompose(draft);
    else if (/^mailwoman:/i.test(url)) window.dispatchEvent(new CustomEvent('mw:open-url', {detail:url}));
  });
  return () => { stopShares?.(); stopUrls(); };
}
