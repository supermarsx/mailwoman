import { isMailbox, parseRecipients } from '../api/jmapCompose.ts';
import type { ComposeInitial } from '../components/compose/reply.ts';

// Deliberately match decoded control characters, allowing body line breaks and tabs.
/* eslint-disable no-control-regex */
const controls = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;
const bodyControls = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u;
/* eslint-enable no-control-regex */
const maxUrlLength = 64 * 1024;
const maxRecipients = 100;

/** Turn an OS-delivered mailto link into editable compose fields. */
export function nativeMailtoDraft(uri: string): ComposeInitial | null {
  if (!/^mailto:/i.test(uri) || uri.length > maxUrlLength || controls.test(uri)) return null;
  const uriBody = uri.slice('mailto:'.length);
  if (uriBody.startsWith('//') || uriBody.includes('#')) return null;
  const queryAt = uriBody.indexOf('?');
  const path = queryAt < 0 ? uriBody : uriBody.slice(0, queryAt);
  const query = queryAt < 0 ? '' : uriBody.slice(queryAt + 1);
  const recipients = { to: new Set<string>(), cc: new Set<string>(), bcc: new Set<string>() };
  const fields: Partial<Record<'subject' | 'body', string>> = {};
  function addRecipients(field: keyof typeof recipients, value: string): boolean {
    if (controls.test(value)) return false;
    for (const recipient of parseRecipients(value)) {
      if (recipient.name !== null || !isMailbox(recipient.email)) return false;
      recipients[field].add(recipient.email);
      if (recipients.to.size + recipients.cc.size + recipients.bcc.size > maxRecipients) return false;
    }
    return true;
  }
  try {
    if (!addRecipients('to', decodeURIComponent(path))) return null;
    for (const entry of query.split('&')) {
      const equals = entry.indexOf('=');
      if (equals < 0) continue;
      const key = decodeURIComponent(entry.slice(0, equals)).toLowerCase();
      if (key === 'to' || key === 'cc' || key === 'bcc') {
        if (!addRecipients(key, decodeURIComponent(entry.slice(equals + 1)))) return null;
      } else if (key === 'subject' || key === 'body') {
        const value = decodeURIComponent(entry.slice(equals + 1));
        if (fields[key] !== undefined || (key === 'subject' ? controls : bodyControls).test(value)) return null;
        fields[key] = value;
      }
    }
  } catch {
    return null;
  }

  const bodyText = fields.body?.replace(/\r\n?/g, '\n') ?? '';
  const escaped = bodyText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return {
    mode: 'new',
    to: [...recipients.to].join(', '),
    cc: [...recipients.cc].join(', '),
    ...(recipients.bcc.size > 0 ? { bcc: [...recipients.bcc].join(', ') } : {}),
    subject: fields.subject ?? '',
    bodyText,
    bodyHtml: bodyText ? `<p>${escaped.replace(/\n/g, '<br>')}</p>` : '',
    inReplyTo: [],
    references: [],
    attachments: [],
    quotesDecrypted: false,
  };
}
