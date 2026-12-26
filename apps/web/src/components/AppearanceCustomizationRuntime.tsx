import { observePreferenceAccount, preferenceAccount } from '../api/accountPreferenceLifecycle.ts';
import { createEffect, createSignal, onCleanup, type Accessor } from 'solid-js';
import { loadCustomization, type AppearanceOwner } from '../api/appearanceCustomization.ts';
import type { AppearanceUpdate } from '../theme/appearanceSandbox.ts';
import { isThemeName } from '../theme/registry.ts';
import { pushStreamUp } from '../realtime/context.ts';

export const CUSTOMIZATION_CHANGED = 'mw-appearance-customization-changed';
export function AppearanceCustomizationRuntime(props: {owner: Accessor<AppearanceOwner | null>}): null {
  const [currentAccount, setCurrentAccount] = createSignal(preferenceAccount());
  onCleanup(observePreferenceAccount(setCurrentAccount));
  createEffect(() => {
    const owner = props.owner();
    if (owner?.kind === 'mailbox' && (!currentAccount()?.storageAuthority || currentAccount()?.id !== owner.accountId)) return;
    if (!owner || new URLSearchParams(location.search).get('appearanceSafe') === '1') return;
    const lifetime = new AbortController();
    let execution = new AbortController();
    let removeCss = () => {};
    let removeScript = () => {};
    let lastTag = '';
    /** The last answer, revalidated by the next read (t135). */
    let last: Awaited<ReturnType<typeof loadCustomization>> | undefined;
    let loading = false;
    let pendingChange = false;
    const clear = () => { execution.abort(); removeCss(); removeScript(); removeCss = removeScript = () => {}; };
    const refresh = async () => {
      if (loading || lifetime.signal.aborted) return;
      loading = true;
      const request = new AbortController();
      const cancel = () => request.abort();
      lifetime.signal.addEventListener('abort', cancel, {once: true});
      const deadline = setTimeout(cancel, 5000);
      try {
        const snapshot = await loadCustomization(owner, request.signal, last);
        last = snapshot;
        const fingerprint = JSON.stringify([snapshot.etag, snapshot.value.cssEnabled, snapshot.value.scriptEnabled, snapshot.value.cssAllowed, snapshot.value.lockedFields, document.documentElement.dataset.theme]);
        if (lifetime.signal.aborted || fingerprint === lastTag) return;
        clear(); lastTag = fingerprint;
        execution = new AbortController();
        const value = snapshot.value;
        if (!(value.cssEnabled && value.cssAllowed) && !(value.scriptEnabled && value.document.script.trim())) return;
        const [{mountAppearanceCss, runAppearanceScript}, {appearanceScriptProperties}] = await Promise.all([
          import('../theme/appearanceSandbox.ts'), import('../theme/appearanceScriptPolicy.ts'),
        ]);
        if (lifetime.signal.aborted || fingerprint !== lastTag) return;
        if (value.cssEnabled && value.cssAllowed) removeCss = mountAppearanceCss(value.compiledCss);
        if (value.scriptEnabled && value.document.script.trim()) {
          let combined: AppearanceUpdate = {};
          runAppearanceScript({code: value.document.script, signal: execution.signal,
            context: {dark: document.documentElement.dataset.appearance === 'dark', reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches},
            onError: () => { removeScript(); removeScript = () => {}; },
            onUpdate: update => {
              try {
                combined = {...combined, ...update};
                const selected = document.documentElement.dataset.theme;
                const entries = appearanceScriptProperties(combined, value.lockedFields, isThemeName(selected) ? selected : 'dark');
                removeScript();
                removeScript = mountAppearanceCss(`.${value.scopeClass}{${entries.map(([name, item]) => `${name}:${item}`).join(';')}}`);
              } catch { execution.abort(); removeScript(); removeScript = () => {}; }
            },
          });
        }
      } catch { if (!lifetime.signal.aborted) {clear(); lastTag = ''; last = undefined;} }
      finally {
        clearTimeout(deadline);
        lifetime.signal.removeEventListener('abort', cancel);
        loading = false;
        if (pendingChange) { pendingChange = false; lastTag = ''; void refresh(); }
      }
    };
    void refresh();
    const changed = () => {
      lastTag = '';
      if (loading) pendingChange = true;
      else void refresh();
    };
    const visible = () => { if (!document.hidden) void refresh(); };
    // A mailbox's customization changes are pushed (a `Settings` signal runs preferenceSync, which
    // dispatches CUSTOMIZATION_CHANGED), so its timer only covers a stream that is not up. The
    // admin console's own document has no push signal and keeps the timer.
    const timer = setInterval(() => { if (!document.hidden && !(owner.kind === 'mailbox' && pushStreamUp())) void refresh(); }, 30_000);
    window.addEventListener(CUSTOMIZATION_CHANGED, changed);
    document.addEventListener('visibilitychange', visible);
    onCleanup(() => {lifetime.abort(); clear(); clearInterval(timer); window.removeEventListener(CUSTOMIZATION_CHANGED, changed); document.removeEventListener('visibilitychange', visible);});
  });
  return null;
}
