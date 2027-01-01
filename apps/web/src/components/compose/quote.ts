// The quoted original of a reply or a forward.
//
// The input is what the reader displayed: the sanitised HTML of the message
// (server-sanitised cleartext, or an encrypted message's plaintext sanitised in
// the crypto worker), or its plain text. HTML is re-run through the Rust
// policy (`normalizeHtmlSource`) and kept as native markup: tables, safe inline
// styles, fonts and spacing survive, local-file and other dangerous URL
// schemes are removed, and only images this reply owns (freshly uploaded CIDs)
// remain. Plain text is quoted as paragraphs.
//
// ProseMirror is imported on demand: this module is reached from the reader,
// which is on the entry chunk, and the schema's libraries are not.

import { blockedImageKind } from '../../viewers/imagePlaceholders.ts';
import type { Email, EmailAddress } from '../../api/jmap-types.ts';
import { rawT, stripIsolates } from '../../i18n';
import { formatDate, formatDateTime, formatTime } from '../../i18n/format.ts';
import type { ReplyMode } from './reply.ts';
import { isQuoteStyle, type QuoteStyle } from './quoteStyle.ts';

/** What the reader displayed for the message being quoted. `html` wins when
 *  both are given; neither (an encrypted message not yet decrypted) quotes
 *  nothing. */
export interface QuoteSource {
  html?: string;
  text?: string;
  /** Only images freshly uploaded for this reply may enter its quoted HTML. */
  ownedCids?:ReadonlySet<string>;
}

/** A quoted block in both forms the composer keeps. */
export interface Quote {
  html: string;
  text: string;
}

type HeaderField = { label: string; value: string };
export type MessageQuoteHeader =
  | { kind: 'reply'; attribution: string }
  | { kind: 'forward'; lines: [string, ...string[]] }
  | { kind: 'outlook'; fields: [HeaderField, ...HeaderField[]] };

function quoteAddresses(addresses: EmailAddress[] | null): string {
  return stripIsolates((addresses ?? []).map(address => address.name
    ? `${address.name} <${address.email}>`
    : address.email).join(', '));
}

function replyAttribution(style: Exclude<QuoteStyle, 'outlook'>, author: EmailAddress | undefined, sentAt: string, date: string): string {
  const shortName = stripIsolates(author?.name?.trim() ? author.name : author?.email ?? '');
  const name = author && (style === 'gmail' || style === 'apple-mail') ? quoteAddresses([author]) : shortName;
  if (!date) return rawT('mail-quote-attribution-undated', { name });
  if (style === 'classic') return rawT('mail-quote-attribution', { date, name });
  const time = formatTime(sentAt);
  if (style === 'gmail') {
    const weekdayDate = formatDate(sentAt, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
    return rawT('mail-quote-gmail-attribution', { date: weekdayDate, time, name });
  }
  if (style === 'apple-mail') return rawT('mail-quote-apple-mail-attribution', { date: formatDate(sentAt), time, name });
  return rawT('mail-quote-thunderbird-attribution', { date: formatDate(sentAt, { dateStyle: 'short' }), time, name });
}

/** Snapshot the header when opening a draft so a later image inclusion reuses
 * the same style, date and text that the composer originally received. */
export function messageQuoteHeader(
  email: Pick<Email, 'from' | 'to' | 'cc' | 'subject' | 'sentAt' | 'receivedAt'>,
  mode: ReplyMode,
  value: unknown,
): MessageQuoteHeader {
  const style = isQuoteStyle(value) ? value : 'classic';
  const sentAt = email.sentAt ?? email.receivedAt ?? '';
  const date = formatDateTime(sentAt);
  if (style !== 'outlook' && mode !== 'forward') {
    return { kind: 'reply', attribution: replyAttribution(style, email.from?.[0], sentAt, date) };
  }
  const from = quoteAddresses(email.from);
  const to = quoteAddresses(email.to);
  const cc = email.cc ?? [];
  const subject = stripIsolates(email.subject ?? '');
  if (style === 'outlook') {
    return { kind: 'outlook', fields: [
      { label: rawT('mail-quote-header-from'), value: from },
      ...(date ? [{ label: rawT('mail-quote-header-sent'), value: date }] : []),
      { label: rawT('mail-quote-header-to'), value: to },
      ...(cc.length ? [{ label: rawT('mail-quote-header-cc'), value: quoteAddresses(cc) }] : []),
      { label: rawT('mail-quote-header-subject'), value: subject },
    ] };
  }
  const fromLine = rawT('mail-forward-from', { addr: from });
  const dateLine = date ? [rawT('mail-forward-date', { date })] : [];
  const subjectLine = rawT('mail-forward-subject', { subject });
  const toLine = rawT('mail-forward-to', { addr: to });
  const ccLine = cc.length ? [rawT('mail-forward-cc', { addr: quoteAddresses(cc) })] : [];
  if (style === 'apple-mail') {
    return { kind: 'forward', lines: [rawT('mail-forward-apple-mail-heading'), fromLine, subjectLine, ...dateLine, toLine, ...ccLine] };
  }
  if (style === 'thunderbird') {
    return { kind: 'forward', lines: [rawT('mail-forward-heading'), subjectLine, ...dateLine, fromLine, toLine, ...ccLine] };
  }
  return { kind: 'forward', lines: [rawT('mail-forward-heading'), fromLine, ...dateLine, subjectLine, toLine, ...ccLine] };
}

export function quoteHeaderAnchor(header: MessageQuoteHeader): string {
  if (header.kind === 'reply') return header.attribution;
  if (header.kind === 'forward') return header.lines[0];
  return `${header.fields[0].label} ${header.fields[0].value}`;
}

export function quoteForMessage(source: QuoteSource, header: MessageQuoteHeader): Promise<Quote> {
  if (header.kind === 'reply') return quoteForReply(source, header.attribution);
  if (header.kind === 'forward') return quoteForForward(source, header.lines);
  return quoteForOutlook(source, header.fields);
}

/** Elements removed whole, with their content, before the Rust policy runs:
 *  the policy would drop the tags, but their fallback text (an `<iframe>`'s,
 *  a `<button>`'s label, a `<title>`) must not become visible quote text. */
const DROPPED = [
  'script', 'link', 'meta', 'base', 'title', 'template', 'noscript',
  'iframe', 'frame', 'frameset', 'object', 'embed', 'applet',
  'picture', 'source', 'video', 'audio', 'track', 'canvas', 'svg', 'math', 'map', 'area',
  'form', 'input', 'button', 'select', 'textarea',
].join(',');

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}


/** Spacing and overflow tokens of the quote. Em values keep the margins
 *  proportional to the sender's font size in every mail client. */
const QUOTE_BLOCKQUOTE_STYLE = 'margin:0 0 0 .8em;padding:0 0 0 1em;border-left:2px solid #c8c8c8;max-width:100%';

/** Keep quoted images and tables inside the message width. Existing
 *  `max-width` declarations of the original are respected. */
export function fitQuoteHtml(safeHtml: string): string {
  const template = document.createElement('template');
  template.innerHTML = safeHtml;
  // Placeholders of removed content leave empty spans behind.
  for (const span of Array.from(template.content.querySelectorAll('span'))) if (span.attributes.length === 0 && span.childNodes.length === 0) span.remove();
  // A link whose href the policy removed is plain text.
  for (const a of Array.from(template.content.querySelectorAll('a:not([href])'))) a.replaceWith(...Array.from(a.childNodes));
  // An image whose source the policy removed (remote, or a part this reply
  // does not own) stays where it was, without any source: the visual editor
  // shows it as the reader's placeholder until the user includes the images,
  // and the send path replaces whatever is still a placeholder by its alt text
  // (`withoutImagePlaceholders`).
  // One the reader would not show at all (a tracker-sized or hidden image) is
  // dropped.
  for (const img of Array.from(template.content.querySelectorAll('img'))) {
    if ((img.getAttribute('src') ?? '').trim() !== '') continue;
    if (blockedImageKind(img).kind === 'hidden') { img.remove(); continue; }
    img.removeAttribute('src'); img.removeAttribute('srcset');
  }
  for (const el of Array.from(template.content.querySelectorAll('img,table')) as HTMLElement[]) {
    const style = el.getAttribute('style') ?? '';
    if (/max-width\s*:/i.test(style)) continue;
    el.setAttribute('style', `${style.replace(/;?\s*$/, style ? ';' : '')}max-width:100%`);
  }
  return template.innerHTML;
}

/** The source reduced to the compose schema, as HTML and as text. Empty when
 *  the source holds nothing to quote. */
async function reduce(source: QuoteSource): Promise<Quote> {
  const rt = await import('./richtext.ts');
  if (source.html !== undefined) {
    // The original stays native HTML: the Rust policy allowlists it (tables,
    // safe inline styles, fonts, spacing, classes scoped to the quote), and
    // only images this reply owns survive. No schema reduction, so a
    // newsletter or Outlook layout reaches the editor and the sent MIME intact.
    const owned = source.ownedCids ?? new Set<string>();
    const {normalizeHtmlSource,scopeQuoteHtml}=await import('./htmlSource.ts');
    // A parsed-but-inert document: its head stylesheets and body attributes
    // reach the policy together with the body.
    const cleaned=new DOMParser().parseFromString(source.html,'text/html');
    for (const el of Array.from(cleaned.querySelectorAll(DROPPED))) el.remove();
    const original=await normalizeHtmlSource(cleaned.documentElement.outerHTML,owned);
    const html=fitQuoteHtml(scopeQuoteHtml(original.html));
    if(original.text.trim()!=='')return {html,text:original.text};
    // Only a textless quote with owned parts needs another full DOM walk.
    if(owned.size>0){
      const {referencedCids}=await import('./inlineImages.ts');
      if(referencedCids(html).some(cid=>owned.has(cid)))return {html,text:original.text};
    }
    // An image-only message still needs a quote the composer can replace
    // after copying its images. The reader's image references become inert
    // placeholders here, and hidden images alone do not create a quote.
    const hasImageReference=Array.from(cleaned.images).some(image=>
      /^(?:cid:|mw-rc:\d+$|data:image\/(?:png|jpeg|gif|webp);base64,)/i.test(image.getAttribute('src')?.trim()??'')&&
      blockedImageKind(image).kind!=='hidden',
    );
    return hasImageReference&&rt.inertBody(html).querySelector('img')?{html,text:original.text}:{html:'',text:''};
  }
  const text = source.text ?? '';
  if (text.trim() === '') return { html: '', text: '' };
  return { html: rt.htmlFromDoc(rt.docFromText(text)), text };
}

/** Empty paragraphs the answer is written in, above the quote. Real
 * paragraphs, not CSS spacing, so Enter makes ordinary ones; the caret opens
 * in the first. */
export const REPLY_SPACER_PARAGRAPHS = 2;
export const REPLY_SPACER_HTML = '<p><br></p>'.repeat(REPLY_SPACER_PARAGRAPHS);

/**
 * The body a reply opens with: empty paragraphs for the answer, the
 * attribution line, and the original inside a blockquote. Returns an empty
 * quote when there is nothing to quote.
 */
export async function quoteForReply(source: QuoteSource, attribution: string): Promise<Quote> {
  const original = await reduce(source);
  if (original.html === '') return original;
  // The same markers the editors write when the reply's body becomes text.
  const { quotePlainLines } = await import('./richtext.ts');
  return {
    html: `${REPLY_SPACER_HTML}<p>${escapeHtml(attribution)}</p><blockquote style="${QUOTE_BLOCKQUOTE_STYLE}">${original.html}</blockquote>`,
    text: `\n\n${attribution}\n${quotePlainLines(original.text)}`,
  };
}

/**
 * The body a forward opens with: an empty first paragraph, the header lines
 * of the original (`headerLines`: a title line, then From / Date / Subject /
 * To as the caller worded them), and the original below them, unquoted.
 */
export async function quoteForForward(source: QuoteSource, headerLines: string[]): Promise<Quote> {
  const original = await reduce(source);
  const header = headerLines.map(escapeHtml).join('<br>');
  return {
    html: `${REPLY_SPACER_HTML}<p>${header}</p>${forwardedBody(original.html)}`,
    text: `\n\n${headerLines.join('\n')}\n\n${original.text}`,
  };
}

/** Outlook-style metadata header; originals still pass through the inert quote schema. */
export async function quoteForOutlook(source: QuoteSource, fields: { label: string; value: string }[]): Promise<Quote> {
  const original = await reduce(source);
  const header = fields.map(field => `<strong>${escapeHtml(field.label)}</strong> ${escapeHtml(field.value)}`).join('<br>');
  return {
    html: `${REPLY_SPACER_HTML}<hr><p>${header}</p>${forwardedBody(original.html)}`,
    text: `\n\n________________________________\n${fields.map(field => `${field.label} ${field.value}`).join('\n')}\n\n${original.text}`,
  };
}

function forwardedBody(html: string): string {
  if (!html || /class="[^"]*\bmw-quote-body\b/.test(html)) return html;
  return `<div class="mw-quote-body">${html}</div>`;
}
