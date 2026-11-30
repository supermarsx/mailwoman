import { describe, it, expect } from 'vitest';
import type { Email } from '../api/jmap-types.ts';
import { matchesOffline, offlineSearch, type OfflineQuery } from './search.ts';
import { offlineQueryOf } from '../search/searchQuery.ts';

function email(over: Partial<Email> & Pick<Email, 'id'>): Email {
  return {
    mailboxIds: { inbox: true },
    from: [{ name: 'Alice', email: 'alice@work.example' }],
    to: [{ name: null, email: 'me@home.example' }],
    subject: 'Quarterly report',
    receivedAt: '2026-07-12T00:00:00Z',
    preview: 'Please review the attached numbers.',
    ...over,
  } as Email;
}

const corpus: Email[] = [
  email({ id: 'a' }),
  email({
    id: 'b',
    from: [{ name: 'Bob', email: 'bob@vendor.example' }],
    subject: 'Lunch?',
    preview: 'want to grab food',
    keywords: { $seen: true, $flagged: true },
    hasAttachment: false,
  }),
  email({ id: 'c', subject: 'Invoice', hasAttachment: true, keywords: { $seen: true } }),
];

describe('matchesOffline', () => {
  it('evaluates OR branches over the selected cached headers and preserves exact field values', () => {
    const excluded=email({id:'trash',subject:'Invoice',mailboxIds:{trash:true}});
    const query=offlineQueryOf('from:b*b@vendor.example|subject:invoice');
    expect(offlineSearch([...corpus,excluded],{...query,inMailboxOtherThan:['trash']}).map(row=>row.id)).toEqual(['b','c']);
    expect(offlineSearch(corpus,offlineQueryOf('"Lunch|Invoice"'))).toEqual([]);
    expect(matchesOffline(email({id:'literal',subject:'Lunch|Invoice'}),offlineQueryOf('subject:"Lunch|Invoice"'))).toBe(true);
  });
  it('keeps a bodyless DMARC report searchable without treating its null preview as text', () => {
    const report = email({ id: 'dmarc', subject: 'Report domain: example.org', preview: null, hasAttachment: true });
    expect(matchesOffline(report, { body: 'anything' })).toBe(false);
    expect(offlineSearch([report], { text: 'Report domain', hasAttachment: true })).toEqual([report]);
  });
  it('keeps excluded Trash out of cached results and honors an explicit Trash scope',()=>{
    const inbox=email({id:'inbox-hit'}),trash=email({id:'trash-hit',mailboxIds:{trash:true}});
    expect(offlineSearch([inbox,trash],{inMailboxOtherThan:['trash']})).toEqual([inbox]);
    expect(offlineSearch([inbox,trash],{})).toEqual([inbox,trash]);
    expect(offlineSearch([inbox,trash],{inMailbox:'trash'})).toEqual([trash]);
  });
  it('free text matches across from/to/subject/preview, case-insensitively', () => {
    expect(matchesOffline(corpus[0]!, { text: 'QUARTERLY' })).toBe(true);
    expect(matchesOffline(corpus[0]!, { text: 'alice@work' })).toBe(true);
    expect(matchesOffline(corpus[0]!, { text: 'nonsense' })).toBe(false);
  });

  it('field filters target the right field', () => {
    expect(matchesOffline(corpus[1]!, { from: 'bob' })).toBe(true);
    expect(matchesOffline(corpus[1]!, { from: 'alice' })).toBe(false);
    expect(matchesOffline(corpus[0]!, { subject: 'report' })).toBe(true);
    expect(matchesOffline(corpus[0]!, { to: 'home.example' })).toBe(true);
  });

  it('keyword filters honour hasKeyword / notKeyword', () => {
    expect(matchesOffline(corpus[1]!, { hasKeyword: '$flagged' })).toBe(true);
    expect(matchesOffline(corpus[0]!, { hasKeyword: '$flagged' })).toBe(false);
    expect(matchesOffline(corpus[1]!, { notKeyword: '$flagged' })).toBe(false);
    expect(matchesOffline(corpus[0]!, { notKeyword: '$flagged' })).toBe(true);
  });

  it('hasAttachment filters on the cached flag', () => {
    expect(matchesOffline(corpus[2]!, { hasAttachment: true })).toBe(true);
    expect(matchesOffline(corpus[1]!, { hasAttachment: true })).toBe(false);
    expect(matchesOffline(corpus[0]!, { hasAttachment: false })).toBe(true);
  });

  it('conjoins every present field (all must match)', () => {
    const q: OfflineQuery = { text: 'invoice', hasAttachment: true };
    expect(matchesOffline(corpus[2]!, q)).toBe(true);
    expect(matchesOffline(corpus[2]!, { text: 'invoice', hasAttachment: false })).toBe(false);
  });

  it('an empty query matches everything', () => {
    expect(matchesOffline(corpus[0]!, {})).toBe(true);
  });
});

describe('offlineSearch', () => {
  it('filters the slice preserving order', () => {
    const hits = offlineSearch(corpus, { hasKeyword: '$seen' });
    expect(hits.map((e) => e.id)).toEqual(['b', 'c']);
  });

  it('returns an empty array on no match', () => {
    expect(offlineSearch(corpus, { text: 'zzzzz' })).toEqual([]);
  });
});

it('matches sender domains exactly rather than display names or substrings',()=>{
 const matches=(address:string,name='')=>matchesOffline(email({id:'domain',from:[{email:address,name}]}),{fromDomain:'example.org'});
 expect(matches('sender@EXAMPLE.ORG')).toBe(true);
 for(const address of ['sender@evil-example.org','sender@example.org.evil','sender@sub.example.org','example.org@evil.org'])expect(matches(address,'sender@example.org')).toBe(false);
});
