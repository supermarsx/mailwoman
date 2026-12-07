import {beforeEach,describe,expect,it} from 'vitest';
import {
  declinedDuplicateSet,
  duplicateSetKey,
  findDuplicateDrafts,
  rememberDeclinedDuplicateSet,
  type DuplicateCandidate,
  type DuplicateContent,
} from './draftDuplicates.ts';

const NEW_A = 'd-11111111-1111-4111-8111-111111111111';
const NEW_B = 'd-22222222-2222-4222-8222-222222222222';

const BASE: DuplicateContent = {to: '', subject: 'Notes', bodyFormat: 'html', bodyHtml: '<p>same</p>', bodyText: 'same'};

function row(id: string, over: Partial<DuplicateCandidate> = {}): DuplicateCandidate {
  return {
    id, savedAt: 1000, tied: false,
    content: BASE,
    ...over,
  };
}

beforeEach(() => localStorage.clear());

describe('findDuplicateDrafts', () => {
  it('collapses identical legacy drafts that have no recipients, keeping the newest', () => {
    const groups = findDuplicateDrafts([
      row('d-aaa-1', {savedAt: 100}), row('d-aaa-2', {savedAt: 300}), row('d-aaa-3', {savedAt: 200}),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.keep).toBe('d-aaa-2');
    expect([...groups[0]!.move].sort()).toEqual(['d-aaa-1', 'd-aaa-3']);
  });

  it('keeps the copy tied to a saved draft over a newer one', () => {
    const [group] = findDuplicateDrafts([
      row('d-aaa-1', {savedAt: 100, tied: true}), row('d-aaa-2', {savedAt: 900}),
    ]);
    expect(group!.keep).toBe('d-aaa-1');
    expect(group!.move).toEqual(['d-aaa-2']);
  });

  it('never collapses a draft that has any recipient', () => {
    for (const field of ['to', 'cc', 'bcc'] as const) {
      const withRecipient = {...BASE, [field]: 'a@example.test'};
      expect(findDuplicateDrafts([
        row('d-aaa-1', {content: withRecipient}), row('d-aaa-2', {content: withRecipient}),
      ])).toEqual([]);
    }
    // One of the pair has a recipient: the other is not touched either.
    expect(findDuplicateDrafts([
      row('d-aaa-1'), row('d-aaa-2', {content: {...BASE, cc: 'a@example.test'}}),
    ])).toEqual([]);
  });

  it('treats whitespace-only recipient fields as no recipients', () => {
    expect(findDuplicateDrafts([
      row('d-aaa-1', {content: {...BASE, to: '  ', cc: ' '}}), row('d-aaa-2'),
    ])).toHaveLength(1);
  });

  it('never collapses drafts that differ in any content field', () => {
    const base = BASE;
    const variants = [
      {subject: 'Other'}, {bodyText: 'same!'}, {bodyHtml: '<p>same</p><p>x</p>'}, {bodyFormat: 'plain' as const},
      {attachments: [{name: 'a.pdf', blobId: 'b1', size: 3, contentType: 'application/pdf'}]},
      {inReplyTo: ['<m@x>']}, {replyTo: 'r@example.test'}, {identityId: 'other'},
    ];
    for (const v of variants) {
      expect(findDuplicateDrafts([row('d-aaa-1'), row('d-aaa-2', {content: {...base, ...v}})])).toEqual([]);
    }
  });

  it('never collapses drafts that have a tracking id, such as two saved copies', () => {
    expect(findDuplicateDrafts([row(NEW_A), row(NEW_B)])).toEqual([]);
    expect(findDuplicateDrafts([row(NEW_A), row('d-aaa-2')])).toEqual([]);
  });

  it('skips a row whose content is unknown', () => {
    const {content: _content, ...unknown} = row('d-aaa-2');
    expect(findDuplicateDrafts([row('d-aaa-1'), unknown as DuplicateCandidate])).toEqual([]);
  });

  it('keeps separate groups apart and ignores single drafts', () => {
    const other = {...BASE, subject: 'Different'};
    const groups = findDuplicateDrafts([
      row('d-aaa-1'), row('d-aaa-2'), row('d-bbb-1', {content: other}), row('d-bbb-2', {content: other}), row('d-ccc-1', {content: {...other, subject: 'Alone'}}),
    ]);
    expect(groups).toHaveLength(2);
  });

  it('breaks a tie on time by the smallest id so the choice is stable', () => {
    const [group] = findDuplicateDrafts([row('d-aaa-2'), row('d-aaa-1')]);
    expect(group!.keep).toBe('d-aaa-1');
  });
});

describe('declined duplicate sets', () => {
  it('is not asked again for the same set, but is asked when the set changes', () => {
    const groups = findDuplicateDrafts([row('d-aaa-1', {savedAt: 1}), row('d-aaa-2', {savedAt: 2})]);
    const key = duplicateSetKey(groups);
    expect(declinedDuplicateSet('acct',key)).toBe(false);
    rememberDeclinedDuplicateSet('acct',key);
    expect(declinedDuplicateSet('acct',key)).toBe(true);
    const grown = duplicateSetKey(findDuplicateDrafts([row('d-aaa-1', {savedAt: 1}), row('d-aaa-2', {savedAt: 2}), row('d-aaa-3', {savedAt: 0})]));
    expect(grown).not.toBe(key);
    expect(declinedDuplicateSet('acct',grown)).toBe(false);
    expect(declinedDuplicateSet('other',key)).toBe(false); // another account is asked on its own
  });

  it('gives one key regardless of row order', () => {
    const a = duplicateSetKey(findDuplicateDrafts([row('d-aaa-1', {savedAt: 1}), row('d-aaa-2', {savedAt: 2})]));
    const b = duplicateSetKey(findDuplicateDrafts([row('d-aaa-2', {savedAt: 2}), row('d-aaa-1', {savedAt: 1})]));
    expect(a).toBe(b);
  });
});
