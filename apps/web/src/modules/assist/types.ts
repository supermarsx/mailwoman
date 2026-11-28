// V7 Assist (AI) UI types (SPEC §14, plan §2.6 / §3 e6). The UI model mirrors the
// frozen `mw_assist` surface (§2.4): capabilities, data-class scope, the
// content-free audit, and the `Disabled`-when-unconfigured contract.

import { t, isolate } from '../../i18n';
//
// TWO HARD, SAFETY-CRITICAL RULES bake into these types (R4):
//   1. NO Assist path transmits / deletes / accepts. There is NO `send` capability
//      and no service method that sends — proposed actions are ALWAYS routed back
//      to the human (Outbox / composer), never executed here.
//   2. When the gateway is `disabled`, the web hides ALL Assist UI.

/** The Assist capabilities the UI can surface (mirrors `mw_assist::AssistCapability`). */
export type AssistCapability =
  | 'summarize'
  | 'draft'
  | 'grammar'
  | 'dictation'
  | 'search-semantic'
  | 'auto-tag'
  | 'recap'
  | 'assistant';

/** Every capability, in display order. NOTE: no `send`/`delete`/`accept` exists. */
export const ASSIST_CAPABILITIES: readonly AssistCapability[] = [
  'summarize',
  'draft',
  'grammar',
  'dictation',
  'search-semantic',
  'auto-tag',
  'recap',
  'assistant',
];

/** Gateway availability. When 'disabled', the web hides ALL Assist UI (§14). */
export type AssistAvailability = 'disabled' | 'enabled';

/**
 * The gateway config the web reads at boot (`GET /api/assist/config`). When
 * `availability === 'disabled'` (gateway unconfigured or admin kill switch), the
 * capability list is empty and NO Assist UI renders.
 */
export interface AssistConfig {
  readonly availability: AssistAvailability;
  /** Which capabilities this user is actually granted (admin-scoped). */
  readonly capabilities: readonly AssistCapability[];
  /** The endpoint host content would be proxied to (for the disclosure). Null when disabled. */
  readonly endpointHost: string | null;
  /** Whether E2EE-decrypted content is permitted to leave (admin ceiling; default false). */
  readonly includeE2ee: boolean;
  /** Whether attachments are permitted to leave (admin ceiling; default false). */
  readonly includeAttachments: boolean;
}

/** The safe default config: everything off ⇒ the whole Assist UI is hidden. */
export const DISABLED_CONFIG: AssistConfig = {
  availability: 'disabled',
  capabilities: [],
  endpointHost: null,
  includeE2ee: false,
  includeAttachments: false,
};

/** The wire shape `GET /api/assist/config` returns (snake_case; e9 satisfies). */
export interface WireAssistConfig {
  availability: AssistAvailability;
  capabilities: AssistCapability[];
  endpoint_host: string | null;
  include_e2ee: boolean;
  include_attachments: boolean;
}

export function configFromWire(wire: WireAssistConfig): AssistConfig {
  return {
    availability: wire.availability,
    capabilities: [...wire.capabilities],
    endpointHost: wire.endpoint_host,
    includeE2ee: wire.include_e2ee,
    includeAttachments: wire.include_attachments,
  };
}

/** Does the user actually have `cap`, on an enabled gateway? */
export function hasCapability(config: AssistConfig, cap: AssistCapability): boolean {
  return config.availability === 'enabled' && config.capabilities.includes(cap);
}

// ── Invoke (the one path context can leave the device) ─────────────────────────

/**
 * How the mailbox context is tagged so redaction (server-side) can honour ceilings.
 * The values are the server's `ContentKind` wire names (kebab-case): an item the
 * server cannot classify is rejected, and an item tagged `plain` is never redacted
 * as end-to-end-encrypted content, so text from a decrypted message must be
 * `e2ee-decrypted`.
 */
export type ContentKind = 'plain' | 'e2ee-decrypted' | 'attachment';

/**
 * The kind for text whose source is known: decrypted text (or text that quotes it)
 * is `e2ee-decrypted`; `undefined` means the source is unknown and is treated as
 * decrypted, so unknown provenance is redacted rather than forwarded.
 */
export function textKind(containsDecrypted: boolean | undefined): ContentKind {
  return containsDecrypted === false ? 'plain' : 'e2ee-decrypted';
}

/** A piece of mailbox context handed to a capability. */
export interface ContextItem {
  readonly account: string;
  /** The owning mailbox ID (the server's folder ceiling lists IDs, not names); empty = not in a mailbox. */
  readonly folder: string;
  readonly text: string;
  readonly kind: ContentKind;
}

/**
 * The auto-tag context for an opened message: the subject and preview the server
 * already holds (never a decrypted body, so `plain` even for an encrypted message),
 * tagged with the message's first mailbox ID, since the server's folder ceiling
 * lists mailbox IDs rather than names.
 */
export function autoTagContext(
  account: string,
  mailboxIds: Readonly<Record<string, boolean>> | undefined,
  subject: string | null | undefined,
  preview: string | null | undefined,
): ContextItem {
  const folder = Object.keys(mailboxIds ?? {})[0] ?? '';
  const text = [subject ?? '', preview ?? ''].filter((s) => s.length > 0).join('\n');
  return { account, folder, text, kind: 'plain' };
}

/** A capability invocation (`POST /api/assist/invoke`). Never a send. */
export interface InvokeRequest {
  readonly capability: AssistCapability;
  readonly prompt: string;
  readonly context: readonly ContextItem[];
}

/**
 * What actually left the device on a single invocation — surfaced verbatim in the
 * per-message "what left the device" disclosure so the claim is honest, not vague.
 */
export interface Disclosure {
  /** The endpoint host the proxied request reached (never the browser directly). */
  readonly endpointHost: string;
  /** Human-readable summary of the content classes that were forwarded. */
  readonly sent: readonly string[];
  /** Content classes that were withheld (E2EE / attachments by default). */
  readonly withheld: readonly string[];
}

/**
 * A tool action the assistant PROPOSES. The gateway never executes it.
 * The host validates its arguments and requests human confirmation. Drafts use the composer and Outbox for the
 * in-app human confirmation the whole product guarantees (§14, §20.3).
 */
export interface ProposedAction {
  readonly id: string;
  readonly tool: string;
  /** Human summary of what the tool would do. */
  readonly summary: string;
  /** True when confirming this proposal would eventually enqueue a send (Outbox-gated). */
  readonly wouldSend: boolean;
  readonly arguments?: Readonly<Record<string,unknown>>;
}

/**
 * The result of an invocation: the model text + the honest disclosure, plus any
 * tool actions the assistant PROPOSED (assistant capability only). Proposed
 * actions are shown for human review — the UI never executes them.
 *
 * `POST /api/assist/invoke` answers as Server-Sent Events, and `AssistService.invoke`
 * assembles this from them: a leading `disclosure` frame ⇒ {@link Disclosure}, the
 * default `{delta}` frames ⇒ `text` (also surfaced live via its `onDelta` callback),
 * and the terminal `done` frame ⇒ `actions`.
 */
export interface InvokeResult {
  readonly text: string;
  readonly disclosure: Disclosure;
  readonly actions: readonly ProposedAction[];
}

// ── Chat (assistant capability — same tool surface as MCP) ─────────────────────

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  readonly id: string;
  readonly contextCount?:number;
  readonly disclosure?:Disclosure;
  readonly role: ChatRole;
  readonly text: string;
  readonly actions?: readonly ProposedAction[];
}

// ── Composer tools (grammar / rewrite / tone / translate) ──────────────────────

/** The inline composer transforms (§14.3). Each maps to a capability. */
export type ComposerTool = 'grammar' | 'rewrite' | 'tone' | 'translate';

// The visible texts are message ids: the button is `assist-tool-<id>`, the
// argument select's label `assist-toolarg-<id>`. Option values are not shown as
// they are: a tone value is shown through `assist-tone-<value>`, a language value
// is a BCP-47 code shown as the language's name in the app locale.
export interface ComposerToolSpec {
  readonly id: ComposerTool;
  readonly capability: AssistCapability;
  /** Whether the tool needs an argument (tone target / target language). */
  readonly arg?: { readonly options: readonly string[] };
}

export const COMPOSER_TOOLS: readonly ComposerToolSpec[] = [
  { id: 'grammar', capability: 'grammar' },
  { id: 'rewrite', capability: 'draft' },
  {
    id: 'tone',
    capability: 'draft',
    arg: { options: ['neutral', 'friendly', 'formal', 'concise', 'assertive'] },
  },
  {
    id: 'translate',
    capability: 'draft',
    arg: { options: ['en', 'de', 'fr', 'es', 'pt', 'nl'] },
  },
];

// ── Auto-tag (suggest-mode by default; auto-mode is opt-in) ────────────────────

export type AutoTagMode = 'suggest' | 'auto';

/** A single tag the model proposes for a message. */
export interface TagSuggestion {
  readonly keyword: string;
  readonly label: string;
  /** Model confidence 0..1 (display only). */
  readonly confidence: number;
}

/** An entry in the auto-tag audit trail (suggested → applied/reverted, by whom). */
export interface TagAuditEntry {
  readonly id: string;
  readonly messageId: string;
  readonly keyword: string;
  readonly action: 'suggested' | 'applied' | 'reverted';
  /** 'assist' for auto-mode, 'user' when a person clicked apply. */
  readonly actor: 'assist' | 'user';
  readonly ts: string;
}

// ── The honest "what left the device" disclosure (SPEC §14, plan §1.5 / R4) ─────

/**
 * The static, always-visible summary of what Assist can and cannot send. Shown
 * per-message so the user always knows what, if anything, left the device.
 * E2EE-decrypted content and attachments are EXCLUDED by default.
 */
export const WHAT_LEFT_THE_DEVICE: readonly string[] = [
  'the selected message text (subject + body) for the chosen capability',
  'the endpoint host it was sent to',
  'never: end-to-end-encrypted content (excluded by default)',
  'never: attachments (excluded by default)',
  'never: your credentials or other accounts',
];

/**
 * Build the honest disclosure sentence for a given config, spelling out the
 * endpoint host and the ceilings actually in force. Localized via `assist.ftl`
 * (assist-disclosure-*); the English wording is unchanged and the endpoint host is
 * bidi-isolated so a spoofed host name cannot reorder the surrounding sentence.
 */
export function disclosureSentence(config: AssistConfig): string {
  if (config.availability !== 'enabled' || config.endpointHost === null) {
    return t('assist-disclosure-off');
  }
  const parts: string[] = [];
  if (!config.includeE2ee) parts.push(t('assist-excluded-e2ee'));
  if (!config.includeAttachments) parts.push(t('assist-excluded-attachments'));
  let excl: string;
  if (parts.length === 0) excl = t('assist-disclosure-admin-allowed');
  else if (parts.length === 1) excl = t('assist-disclosure-excl-one', { a: parts[0] ?? '' });
  else excl = t('assist-disclosure-excl-two', { a: parts[0] ?? '', b: parts[1] ?? '' });
  const sentence = t('assist-disclosure-sentence', { host: isolate(config.endpointHost), excl });
  // Auto-tag sends without a selection: the reader asks for labels on every open.
  if (!hasCapability(config, 'auto-tag')) return sentence;
  return `${sentence} ${t('assist-disclosure-autotag', { host: isolate(config.endpointHost) })}`;
}
