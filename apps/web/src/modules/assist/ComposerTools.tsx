import {Icon} from '../../components/Icon.tsx';
// V7 inline composer tools (SPEC §14.3, plan §3 e6): grammar / rewrite / tone /
// translate. Each transform is offered as a SUGGESTION the user chooses to apply —
// nothing is auto-applied, and (like every Assist path) nothing is ever sent.
//
// Drop this beside a compose textarea: pass the current `text` and an `onApply`
// that replaces the draft body. Capabilities the user lacks are hidden; if the
// gateway is disabled the whole strip renders nothing.

import { createSignal, For, onMount, Show, type JSX } from 'solid-js';
import { AssistService } from './service.ts';
import {
  COMPOSER_TOOLS,
  hasCapability,
  textKind,
  type AssistConfig,
  type ComposerTool,
  type ComposerToolSpec,
  type Disclosure as DisclosureInfo,
  type InvokeRequest,
} from './types.ts';
import { t, loadCatalog, formatLanguageName } from '../../i18n';
import * as css from './styles.css.ts';

/** Localized visible label for a composer tool (the button caption). */
const toolLabel = (id: ComposerTool): string => t(`assist-tool-${id}`);
/** Localized label for a tool's argument select (Tone / Language). */
const toolArgLabel = (id: ComposerTool): string => t(`assist-toolarg-${id}`);
/** Visible text for an argument option: a tone through its message, a language code as its name. */
const optionLabel = (id: ComposerTool, value: string): string =>
  id === 'translate' ? formatLanguageName(value) : t(`assist-tone-${value}`);

export interface ComposerToolsProps {
  config: AssistConfig;
  service: AssistService;
  /** The draft field that these tools edit. The subject only offers proofreading. */
  target?: 'body' | 'subject';
  /** The current value of that field. */
  text: string;
  /** The account the draft belongs to (tags the context for redaction). */
  account: string;
  /** The mailbox ID the draft is filed in (the Drafts mailbox); omitted = not in a mailbox. */
  folder?: string;
  /**
   * Whether the draft holds text from a decrypted message (a reply or forward that
   * quotes one) or is going to be encrypted. Such a draft is tagged
   * `e2ee-decrypted`, which the server withholds unless the administrator allows
   * decrypted content. Omitted = not known, which is treated as decrypted.
   */
  containsDecrypted?: boolean;
  /** Apply the transformed text to the draft (the user's explicit choice). */
  onApply: (text: string) => void;
  /** Record what left the device (fed to the per-message disclosure log). */
  onDisclosure?: (d: DisclosureInfo) => void;
}

interface Pending {
  readonly tool: ComposerTool;
  readonly text: string;
  readonly source: string;
}

export function ComposerTools(props: ComposerToolsProps): JSX.Element {
  onMount(() => void loadCatalog('assist'));
  const [busy, setBusy] = createSignal<ComposerTool | null>(null);
  const [pending, setPending] = createSignal<Pending | null>(null);
  const [error, setError] = createSignal<string | null>(null);
  const [arg, setArg] = createSignal<Record<string, string>>({});
  const subject = (): boolean => props.target === 'subject';
  const label = (id: ComposerTool): string => subject() ? t('assist-proofread-subject') : toolLabel(id);
  const suggestion = (): Pending | null => {
    const edit = pending();
    return subject() && edit?.source !== props.text ? null : edit;
  };

  const visibleTools = (): ComposerToolSpec[] =>
    COMPOSER_TOOLS.filter((tool) => (!subject() || tool.id === 'grammar') && hasCapability(props.config, tool.capability));

  function promptFor(spec: ComposerToolSpec): string {
    const a = spec.arg ? (arg()[spec.id] ?? spec.arg.options[0] ?? '') : '';
    switch (spec.id) {
      case 'grammar':
        if (subject()) return 'Proofread this email subject for spelling and grammar. Return only the corrected subject on one line.';
        return 'Correct spelling and grammar. Return only the corrected text.';
      case 'rewrite':
        return 'Rewrite this message to be clearer. Return only the rewritten text.';
      case 'tone':
        return `Rewrite this message in a ${a} tone. Return only the rewritten text.`;
      case 'translate':
        // The prompt is English, so the language is named in English.
        return `Translate this message into ${formatLanguageName(a, 'en')}. Return only the translation.`;
    }
  }

  async function run(spec: ComposerToolSpec): Promise<void> {
    setError(null);
    setPending(null);
    const source = props.text;
    if (source.trim().length === 0) {
      setError(t('assist-composer-empty-error'));
      return;
    }
    const kind = textKind(props.containsDecrypted);
    // Decrypted text is withheld by the server unless the administrator allows it;
    // say so instead of sending a request that would run without the draft.
    if (kind === 'e2ee-decrypted' && !props.config.includeE2ee) {
      setError(t('assist-composer-decrypted-withheld'));
      return;
    }
    setBusy(spec.id);
    try {
      const req: InvokeRequest = {
        capability: spec.capability,
        prompt: promptFor(spec),
        context: [{ account: props.account, folder: props.folder ?? '', text: source, kind }],
      };
      const result = await props.service.invoke(req);
      props.onDisclosure?.(result.disclosure);
      if (subject()) {
        const text = result.text.replace(/[\r\n\u0085\u2028\u2029]+/gu, ' ').trim();
        if (text !== '' && props.text === source) setPending({ tool: spec.id, text, source });
      } else {
        setPending({ tool: spec.id, text: result.text, source });
      }
    } catch {
      setError(t('assist-composer-error'));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Show when={visibleTools().length > 0}>
      <div class={css.field} data-module="assist-composer" aria-label={subject() ? label('grammar') : t('assist-composer-label')}>
        <div class={css.toolbar} role="group" aria-label={subject() ? label('grammar') : t('assist-composer-toolbar')}>
          <For each={visibleTools()}>
            {(spec) => (
              <div class={css.row}>
                <button
                  type="button"
                  class={css.ghost}
                  disabled={busy() !== null}
                  data-tooltip={label(spec.id)}
                  onClick={() => void run(spec)}
                >
                  <Icon name="assistant"/>{busy() === spec.id
                    ? t('assist-busy', { label: label(spec.id) })
                    : label(spec.id)}
                </button>
                <Show when={spec.arg !== undefined}>
                  <label class={css.check}>
                    <span class="sr-only">{toolArgLabel(spec.id)}</span>
                    <select
                      class={css.input}
                      aria-label={toolArgLabel(spec.id)}
                      value={arg()[spec.id] ?? spec.arg?.options[0] ?? ''}
                      onChange={(e) => setArg((prev) => ({ ...prev, [spec.id]: e.currentTarget.value }))}
                    >
                      <For each={spec.arg?.options ?? []}>
                        {(o) => <option value={o}>{optionLabel(spec.id, o)}</option>}
                      </For>
                    </select>
                  </label>
                </Show>
              </div>
            )}
          </For>
        </div>

        <Show when={error() !== null}>
          <p class={css.error} role="alert">
            {error()}
          </p>
        </Show>

        <Show when={suggestion()}>
          {(p) => (
            <div class={css.field}>
              <span class={css.subHeading}>{t('assist-suggested-edit')}</span>
              {/* Model output — `dir="auto"` isolates its bidi run. */}
              <div class={css.suggestion} data-testid="composer-suggestion" dir="auto">
                {p().text}
              </div>
              <div class={css.row}>
                <button
                  type="button"
                  class={css.button}
                  onClick={() => {
                    if (!subject() || p().source === props.text) props.onApply(p().text);
                    setPending(null);
                  }}
                >
                  <Icon name="check"/>{t(subject() ? 'assist-apply-subject' : 'assist-apply-draft')}
                </button>
                <button type="button" class={css.ghost} onClick={() => setPending(null)}>
                  <Icon name="delete"/>{t('assist-discard')}
                </button>
              </div>
            </div>
          )}
        </Show>
      </div>
    </Show>
  );
}
