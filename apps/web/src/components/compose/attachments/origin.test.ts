import { describe, expect, it } from 'vitest';
import { addedOrder, allHaveAddedAt, isOrigin, makeOrigin, originLabel, replacedOrigin, sanitizeOrigins, stripOrigins, type ComposeAttachment } from './origin.ts';

const file = (name: string, origin?: unknown): ComposeAttachment => ({ name, size: 1, blobId: `b-${name}`, contentType: null, ...(origin === undefined ? {} : { origin }) } as ComposeAttachment);

describe('isOrigin', () => {
  it.each([
    [{ kind: 'upload' }],
    [{ kind: 'drop', addedAt: 0 }],
    [{ kind: 'paste', addedAt: 1_796_000_000 }],
    [{ kind: 'forward', emailId: 'M123', addedAt: 5 }],
    [{ kind: 'message', emailId: 'x'.repeat(512) }],
    [{ kind: 'cloud' }], [{ kind: 'replace' }], [{ kind: 'import' }],
  ])('accepts %j', (value) => {
    expect(isOrigin(value)).toBe(true);
  });
  it.each([
    [null], [undefined], ['upload'], [[]], [{}],
    [{ kind: 'scan' }], [{ kind: 1 }],
    [{ kind: 'upload', extra: true }],
    [{ kind: 'upload', emailId: 'M1' }],
    [{ kind: 'forward', emailId: '' }],
    [{ kind: 'forward', emailId: 7 }],
    [{ kind: 'forward', emailId: 'a\nb' }],
    [{ kind: 'forward', emailId: 'x'.repeat(513) }],
    [{ kind: 'forward', emailId: 'é'.repeat(257) }],
    [{ kind: 'upload', addedAt: -1 }], [{ kind: 'upload', addedAt: 1.5 }], [{ kind: 'upload', addedAt: '5' }], [{ kind: 'upload', addedAt: Number.NaN }],
  ])('refuses %j', (value) => {
    expect(isOrigin(value)).toBe(false);
  });
});

describe('records', () => {
  it('stamps the time in whole seconds and keeps a message id only where it belongs', () => {
    expect(makeOrigin('upload', { now: 1_796_000_000_999 })).toEqual({ kind: 'upload', addedAt: 1_796_000_000 });
    expect(makeOrigin('forward', { emailId: 'M9', now: 2000 })).toEqual({ kind: 'forward', emailId: 'M9', addedAt: 2 });
    expect(makeOrigin('drop', { emailId: 'M9', now: 2000 })).toEqual({ kind: 'drop', addedAt: 2 });
    expect(makeOrigin('message', { emailId: 'bad\u0000id', now: 2000 })).toEqual({ kind: 'message' });
  });
  it('keeps the first time of a replaced file', () => {
    expect(replacedOrigin({ kind: 'drop', addedAt: 7 }, 99_000)).toEqual({ kind: 'replace', addedAt: 7 });
    expect(replacedOrigin(undefined, 99_000)).toEqual({ kind: 'replace', addedAt: 99 });
  });
});

describe('what leaves the composer', () => {
  it('strips every origin and nothing else', () => {
    const files = [file('a', { kind: 'upload', addedAt: 1 }), file('b')];
    const stripped = stripOrigins(files);
    expect(stripped).toEqual([{ name: 'a', size: 1, blobId: 'b-a', contentType: null }, { name: 'b', size: 1, blobId: 'b-b', contentType: null }]);
    expect(stripped.every(item => !('origin' in item))).toBe(true);
    expect(files[0]!.origin).toEqual({ kind: 'upload', addedAt: 1 });
  });
  it('drops a malformed origin and keeps the file', () => {
    const cleaned = sanitizeOrigins([file('a', { kind: 'nope' }), file('b', { kind: 'cloud', addedAt: 3 }), file('c', 'text')]);
    expect(cleaned).toEqual([
      { name: 'a', size: 1, blobId: 'b-a', contentType: null },
      { name: 'b', size: 1, blobId: 'b-b', contentType: null, origin: { kind: 'cloud', addedAt: 3 } },
      { name: 'c', size: 1, blobId: 'b-c', contentType: null },
    ]);
  });
});

describe('what Properties shows', () => {
  it('describes a record', () => {
    expect(originLabel({ kind: 'forward', emailId: 'M1', addedAt: 10 })).toEqual({ kind: 'forward', emailId: 'M1', addedAtMs: 10_000 });
    expect(originLabel({ kind: 'paste' })).toEqual({ kind: 'paste' });
  });
  it('reads "not recorded" for a missing or malformed record', () => {
    expect(originLabel(undefined)).toEqual({ kind: 'none' });
    expect(originLabel({ kind: 'forward', emailId: '' })).toEqual({ kind: 'none' });
  });
});

describe('order added', () => {
  it('is offered only when every row has a time', () => {
    expect(allHaveAddedAt([file('a', { kind: 'upload', addedAt: 1 }), file('b', { kind: 'drop', addedAt: 2 })])).toBe(true);
    expect(allHaveAddedAt([file('a', { kind: 'upload', addedAt: 1 }), file('b')])).toBe(false);
    expect(allHaveAddedAt([file('a', { kind: 'upload' })])).toBe(false);
    expect(allHaveAddedAt([])).toBe(false);
  });
  it('sorts by time, stable, with rows without a time last', () => {
    const files = [file('late', { kind: 'upload', addedAt: 9 }), file('none'), file('early', { kind: 'upload', addedAt: 1 }), file('tie', { kind: 'drop', addedAt: 9 })];
    expect(addedOrder(files).map(index => files[index]!.name)).toEqual(['early', 'late', 'tie', 'none']);
  });
});
