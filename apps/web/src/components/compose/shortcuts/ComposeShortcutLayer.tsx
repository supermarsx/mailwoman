// The small UI an editor mounts for the shortcut layer (t127; hunks H-N1 and
// H-R1 put it in each editor's own wrapper): the find and replace bar, the
// polite status line, and the shortcuts help dialog. The bar and the dialog are
// loaded on first use. `register` hands the editor the object its command
// implementation needs (`EditorShortcutUi`).

import { createSignal, lazy, onMount, Show, Suspense, type JSX } from 'solid-js';
import { formatDateTime } from '../../../i18n/format.ts';
import type { FindEngine } from './FindReplaceBar.tsx';
import * as css from './shortcuts.css.ts';
import type { BindingOverrides, EditorShortcutUi } from './types.ts';

const FindReplaceBar = lazy(() => import('./FindReplaceBar.tsx'));
const ComposeShortcutsHelp = lazy(() => import('./ComposeShortcutsHelp.tsx'));

export interface ShortcutLayerApi {
  ui: EditorShortcutUi;
  openShortcutsHelp(): void;
  closeFindReplace(): void;
}

export interface ComposeShortcutLayerProps {
  engine: FindEngine;
  /** Give focus back to the body (after the find bar or the help dialog closes). */
  focusBody: () => void;
  /** Open the link dialog (the composer's, through the editor's `onLinkClick` path). */
  requestLink: EditorShortcutUi['requestLink'];
  openFontDialog: () => void;
  register: (api: ShortcutLayerApi) => void;
  /** A tick that changes when the document changes, so the match count follows. */
  version?: () => number;
  featureOn?: (featureId: string) => boolean;
  overrides?: BindingOverrides;
  onOpenSettings?: () => void;
  apple?: boolean;
}

export function ComposeShortcutLayer(props: ComposeShortcutLayerProps): JSX.Element {
  const [finding, setFinding] = createSignal(false);
  const [helping, setHelping] = createSignal(false);
  const [message, setMessage] = createSignal('');
  const closeFind = (): void => {
    if (!finding()) return;
    setFinding(false);
    props.focusBody();
  };
  onMount(() => {
    props.register({
      ui: {
        requestLink: (request) => props.requestLink(request),
        openFontDialog: () => props.openFontDialog(),
        openFindReplace: () => setFinding(true),
        report: setMessage,
        dateTimeText: () => formatDateTime(new Date(), { dateStyle: 'long', timeStyle: 'short' }),
      },
      openShortcutsHelp: () => setHelping(true),
      closeFindReplace: closeFind,
    });
  });
  return (
    <>
      <Show when={finding()}>
        <Suspense>
          <FindReplaceBar engine={props.engine} onClose={closeFind} {...(props.version ? { version: props.version } : {})} {...(props.apple === undefined ? {} : { apple: props.apple })} />
        </Suspense>
      </Show>
      <span class={css.status} role="status" aria-live="polite" data-testid="compose-shortcut-status">{message()}</span>
      <Show when={helping()}>
        <Suspense>
          <ComposeShortcutsHelp
            onClose={() => { setHelping(false); props.focusBody(); }}
            {...(props.featureOn ? { featureOn: props.featureOn } : {})}
            {...(props.overrides ? { overrides: props.overrides } : {})}
            {...(props.onOpenSettings ? { onOpenSettings: props.onOpenSettings } : {})}
            {...(props.apple === undefined ? {} : { apple: props.apple })}
          />
        </Suspense>
      </Show>
    </>
  );
}
