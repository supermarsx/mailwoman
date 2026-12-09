import { describe, expect, it } from 'vitest';
import { pendingCompose, requestCompose, takePendingCompose } from '../state/pendingCompose.ts';
import { nativeMailtoDraft } from './mailto.ts';

describe('native mailto', () => {
  it('uses the supplied visible addresses, subject, and plain-text body', () => {
    const draft = nativeMailtoDraft('MAILTO:one+tag@example.test,two@example.test?cc=copy%40example.test&bcc=blind%40example.test&subject=C%2B%2B+Review&body=%3Cimg%3E%0D%0ANext%20line');
    expect(draft).toMatchObject({
      mode: 'new',
      to: 'one+tag@example.test, two@example.test',
      cc: 'copy@example.test',
      bcc: 'blind@example.test',
      subject: 'C+++Review',
      bodyText: '<img>\nNext line',
      bodyHtml: '<p>&lt;img&gt;<br>Next line</p>',
      attachments: [],
    });
  });

  it('rejects injected headers and never imports identity or attachment arguments', () => {
    expect(nativeMailtoDraft('mailto:one@example.test?subject=Hi%0D%0ABcc:other@example.test')).toBeNull();
    expect(nativeMailtoDraft('mailto:one@example.test?to=other@example.test%0A')).toBeNull();
    expect(nativeMailtoDraft('mailto:one@example.test?subject=first&SUBJECT=second')).toBeNull();
    expect(nativeMailtoDraft('mailto:%GG')).toBeNull();
    expect(nativeMailtoDraft('https://example.test/')).toBeNull();
    expect(nativeMailtoDraft('mailto:?subject=Draft&from=forged@example.test&attach=%2Fprivate')).toMatchObject({
      to: '', subject: 'Draft', attachments: [],
    });
  });

  it('retains the links in arrival order when the mailbox is not mounted', () => {
    requestCompose(nativeMailtoDraft('mailto:one@example.test')!);
    requestCompose(nativeMailtoDraft('mailto:two@example.test')!);
    expect(pendingCompose()?.to).toBe('one@example.test');
    expect(takePendingCompose()?.to).toBe('one@example.test');
    expect(takePendingCompose()?.to).toBe('two@example.test');
    expect(takePendingCompose()).toBeNull();
  });
});
