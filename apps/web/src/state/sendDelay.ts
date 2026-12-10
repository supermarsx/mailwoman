// Undo-send ("recall") window and send-later helpers.
//
// The engine holds every send for the window, so the Outbox is the durable
// queue: a message waits there until its time and can be recalled until the
// engine claims it. The server clamps whatever the client asks for to the
// administrator's ceiling, so the values here only shape the controls.
//
// Settings: mail.send.recallDelaySeconds (the user's choice, 0 = send at once),
// mail.send.recallDelayMaxSeconds, mail.send.allowRecall, mail.send.maxDelayedSeconds.

import { settings } from '../api/settings.ts';
import type { EmailSubmission } from '../api/jmap-types.ts';
import { resolveSnooze, snoozePresetLabel, validSendLaterPresets, type SnoozePreset } from './snooze.ts';

export const RECALL_DELAY_KEY = 'mail.send.recallDelaySeconds';
export const RECALL_MAX_KEY = 'mail.send.recallDelayMaxSeconds';
export const ALLOW_RECALL_KEY = 'mail.send.allowRecall';
export const HORIZON_KEY = 'mail.send.maxDelayedSeconds';
export const SEND_LATER_PRESETS_KEY = 'mail.send.presets';

export function submissionDeliveryState(sub: Partial<EmailSubmission> | null | undefined): 'sending'|'uncertain'|'failed'|'sent'|undefined {
  if (sub?.mailwomanSending === true) return 'sending';
  if (sub?.mailwomanDeliveryUncertain === true) return 'uncertain';
  if (sub?.undoStatus === 'canceled' && sub.mailwomanFailed === true) return 'failed';
  if (sub?.undoStatus === 'final') return 'sent';
}

export const DEFAULT_SEND_LATER_PRESETS: SnoozePreset[] = [
  { id: 'hour', kind: 'hours', amount: 1, enabled: true },
  { id: 'today', kind: 'today', time: '17:00', enabled: true },
  { id: 'tomorrow', kind: 'tomorrow', time: '09:00', enabled: true },
  { id: 'monday', kind: 'weekday', weekday: 1, time: '09:00', enabled: true },
];

export const DEFAULT_RECALL_SECONDS = 10;
export const MAX_RECALL_SECONDS = 1800;
export const DEFAULT_HORIZON_SECONDS = 90 * 86_400;

/** The selector's choices, in seconds. Anything else is a custom value. */
export const RECALL_PRESETS: readonly number[] = [0, 5, 10, 20, 30, 60, 120, 300, 600, 1800];

function num(key: string, fallback: number): number {
  const v = settings()[key]?.value;
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

/** Whether the administrator allows recalling at all. */
export function recallAllowed(): boolean {
  const v = settings()[ALLOW_RECALL_KEY]?.value;
  return typeof v === 'boolean' ? v : true;
}

/** The longest window this user may pick. */
export function recallCapSeconds(): number {
  return Math.max(0, Math.min(MAX_RECALL_SECONDS, num(RECALL_MAX_KEY, MAX_RECALL_SECONDS)));
}

/** How far ahead a message may be scheduled; 0 means scheduling is off. */
export function horizonSeconds(): number {
  return Math.max(0, num(HORIZON_KEY, DEFAULT_HORIZON_SECONDS));
}

/** The window applied to the next send: the user's choice within the cap. */
export function effectiveRecallSeconds(): number {
  if (!recallAllowed()) return 0;
  const chosen = Math.round(num(RECALL_DELAY_KEY, DEFAULT_RECALL_SECONDS));
  return Math.max(0, Math.min(chosen, recallCapSeconds()));
}

/** Presets that fit under `cap`, plus the cap itself when it falls between presets. */
export function recallChoices(cap: number): number[] {
  const list = RECALL_PRESETS.filter((s) => s <= cap);
  if (!list.includes(cap) && cap > 0) list.push(cap);
  return list;
}

/** m:ss for a countdown. */
export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export interface SendLaterPreset {
  id: string;
  /** Omitted for the built-in Fluent labels. */
  label?: string;
  at: Date;
}

function matchesBuiltIn(rule: SnoozePreset): boolean {
  const builtIn = DEFAULT_SEND_LATER_PRESETS.find((p) => p.id === rule.id);
  return builtIn !== undefined && builtIn.kind === rule.kind && builtIn.amount === rule.amount &&
    builtIn.time === rule.time && builtIn.weekday === rule.weekday;
}

export function resolveSendLater(rule: SnoozePreset, now: Date, zone = localTimeZone()): string | null {
  const at = resolveSnooze(rule, now, zone);
  // Keep the stock 17:00 suggestion out of the menu when the evening is near.
  if (at && rule.id === 'today' && matchesBuiltIn(rule) && Date.parse(at) - now.getTime() < 7_200_000) {
    return null;
  }
  return at;
}

/** The quick choices at `now`, in the viewer's local time, within the horizon. */
export function sendLaterPresets(now: Date, horizon = horizonSeconds()): SendLaterPreset[] {
  const configured = settings()[SEND_LATER_PRESETS_KEY]?.value;
  const rules = validSendLaterPresets(configured) ? configured : DEFAULT_SEND_LATER_PRESETS;
  const zone = localTimeZone();
  const out: SendLaterPreset[] = [];
  for (const rule of rules) {
    if (!rule.enabled) continue;
    const iso = resolveSendLater(rule, now, zone);
    if (!iso) continue;
    const at = new Date(iso);
    if (checkSendAt(at, now, horizon) !== 'ok') continue;
    const stock = matchesBuiltIn(rule) && !rule.label;
    if (stock && rule.id === 'monday' && out.some((p) => p.id === 'tomorrow' && p.at.getTime() === at.getTime())) continue;
    out.push(stock ? { id: rule.id, at } : { id: rule.id, at, label: snoozePresetLabel(rule) });
  }
  return out;
}

export type SendAtCheck = 'ok' | 'invalid' | 'past' | 'horizon' | 'off';

/** Future only, and within the administrator's horizon. */
export function checkSendAt(at: Date, now: Date, horizon = horizonSeconds()): SendAtCheck {
  if (Number.isNaN(at.getTime())) return 'invalid';
  if (at.getTime() <= now.getTime()) return 'past';
  if (horizon <= 0) return 'off';
  if ((at.getTime() - now.getTime()) / 1000 > horizon) return 'horizon';
  return 'ok';
}

/** `yyyy-MM-ddTHH:mm` in local time, the value a `datetime-local` input takes. */
export function toLocalInput(d: Date): string {
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** The viewer's IANA time zone, for display next to a picked time. */
export function localTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}
