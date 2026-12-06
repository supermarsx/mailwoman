import { describe, expect, it } from 'vitest';
import type { AttachmentPolicy } from '../../../api/attachmentPolicy.ts';
import type { AttachedFile } from '../../../modules/nextcloud/service.ts';
import {
  COMPOSE_TOTAL_LIMIT_BYTES, MAX_NAME_BYTES, encodedEstimate, isIdentity, limitState, move, moveBy, moveOrder, permute,
  removeAt, renameAt, replaceAt, reverse, sameRow, sortBy, sortOrder, splitExtension, tidyName, toFirst, toLast, totals,
  utf8Length, validateName, withExtension,
} from './model.ts';

const file = (name: string, size = 1, blobId = `b-${name}`, contentType: string | null = null): AttachedFile => ({ name, size, blobId, contentType });
const names = (list: readonly AttachedFile[]): string[] => list.map(item => item.name);
const abc = [file('a'), file('b'), file('c'), file('d')];
const policy = (over: Partial<AttachmentPolicy> = {}): AttachmentPolicy => ({
  previewAllowed: true, downloadAllowed: true, maxBytes: 0, allowedExtensions: [], blockedExtensions: [], warnExtensions: [],
  allowedMimeTypes: [], blockedMimeTypes: [], warnMimeTypes: [], ...over,
});

describe('moving rows', () => {
  it('moves one row to another position and leaves the input untouched', () => {
    expect(names(move(abc, 0, 2))).toEqual(['b', 'c', 'a', 'd']);
    expect(names(move(abc, 3, 1))).toEqual(['a', 'd', 'b', 'c']);
    expect(names(abc)).toEqual(['a', 'b', 'c', 'd']);
  });
  it('clamps at both ends instead of dropping or duplicating a row', () => {
    expect(names(moveBy(abc, 0, -1))).toEqual(['a', 'b', 'c', 'd']);
    expect(names(moveBy(abc, 3, 1))).toEqual(['a', 'b', 'c', 'd']);
    expect(names(moveBy(abc, 1, 99))).toEqual(['a', 'c', 'd', 'b']);
    expect(names(moveBy(abc, 2, -99))).toEqual(['c', 'a', 'b', 'd']);
    expect(names(toFirst(abc, 2))).toEqual(['c', 'a', 'b', 'd']);
    expect(names(toLast(abc, 0))).toEqual(['b', 'c', 'd', 'a']);
  });
  it('ignores a position outside the list', () => {
    for (const from of [-1, 4, 1.5, Number.NaN]) expect(names(move(abc, from, 0))).toEqual(['a', 'b', 'c', 'd']);
    expect(isIdentity(moveOrder(4, 9, 0), 4)).toBe(true);
    expect(isIdentity(moveOrder(4, 1, 2), 4)).toBe(false);
  });
  it('reverses, and permute skips indices that are not in the list', () => {
    expect(names(reverse(abc))).toEqual(['d', 'c', 'b', 'a']);
    expect(names(permute(abc, [3, 7, 0, -1]))).toEqual(['d', 'a']);
  });
  it('keeps two rows with one blob id apart, because rows are positions', () => {
    const twins = [file('one.txt', 1, 'same'), file('two.txt', 1, 'same'), file('z')];
    expect(names(removeAt(twins, 0))).toEqual(['two.txt', 'z']);
    expect(names(move(twins, 1, 0))).toEqual(['two.txt', 'one.txt', 'z']);
  });
});

describe('sorting', () => {
  it('orders names with numeric collation and without case', () => {
    const list = [file('file 10.txt'), file('File 2.txt'), file('file 1.txt'), file('Älg.txt'), file('zebra.txt')];
    expect(names(sortBy(list, 'name', 'asc', 'en'))).toEqual(['Älg.txt', 'file 1.txt', 'File 2.txt', 'file 10.txt', 'zebra.txt']);
    expect(names(sortBy(list, 'name', 'desc', 'en'))).toEqual(['zebra.txt', 'file 10.txt', 'File 2.txt', 'file 1.txt', 'Älg.txt']);
  });
  it('uses the collation of the locale it is given', () => {
    const list = [file('z'), file('ä'), file('a')];
    expect(names(sortBy(list, 'name', 'asc', 'de'))).toEqual(['a', 'ä', 'z']);
    expect(names(sortBy(list, 'name', 'asc', 'sv'))).toEqual(['a', 'z', 'ä']);
    expect(names(sortBy(list, 'name', 'asc', 'not a locale tag'))).toHaveLength(3);
  });
  it('is stable in both directions', () => {
    const list = [file('first', 5), file('second', 5), file('small', 1), file('third', 5)];
    expect(names(sortBy(list, 'size'))).toEqual(['small', 'first', 'second', 'third']);
    expect(names(sortBy(list, 'size', 'desc'))).toEqual(['first', 'second', 'third', 'small']);
  });
  it('sorts by extension, then by name, and treats an unknown size as the smallest', () => {
    const list = [file('b.pdf'), file('a.txt'), file('a.pdf'), file('README'), file('c.PDF')];
    expect(names(sortBy(list, 'type', 'asc', 'en'))).toEqual(['README', 'a.pdf', 'b.pdf', 'c.PDF', 'a.txt']);
    expect(names(sortBy([file('known', 3), file('unknown', 0), file('negative', -1)], 'size'))).toEqual(['unknown', 'negative', 'known']);
  });
  it('reports the order as old indices, so a selection can follow it', () => {
    expect(sortOrder([file('c'), file('a'), file('b')], 'name')).toEqual([1, 2, 0]);
  });
});

describe('row edits', () => {
  it('renames without touching blob id, size or type', () => {
    const list = [file('a.pdf', 10, 'blob-1', 'application/pdf'), file('b')];
    const next = renameAt(list, 0, 'Résumé final.pdf');
    expect(next[0]).toEqual({ name: 'Résumé final.pdf', size: 10, blobId: 'blob-1', contentType: 'application/pdf' });
    expect(next[1]).toBe(list[1]);
    expect(list[0]!.name).toBe('a.pdf');
  });
  it('replaces one row in place', () => {
    expect(names(replaceAt(abc, 1, file('new')))).toEqual(['a', 'new', 'c', 'd']);
  });
  it('recognises the row an action was aimed at by name and size, not by blob id', () => {
    const list = [file('a.txt', 3, 'old')];
    expect(sameRow([{ ...list[0]!, blobId: 'rebound' }], 0, list[0]!)).toBe(true);
    expect(sameRow([file('a.txt', 4, 'old')], 0, list[0]!)).toBe(false);
    expect(sameRow([file('other.txt', 3, 'old')], 0, list[0]!)).toBe(false);
    expect(sameRow(list, 1, list[0]!)).toBe(false);
  });
});

describe('totals and the message limit', () => {
  it('sums known sizes and counts unknown ones', () => {
    expect(totals([file('a', 10), file('b', 0), file('c', 5), file('d', -1), file('e', Number.NaN)])).toEqual({ count: 5, bytes: 15, unknown: 3 });
    expect(totals([])).toEqual({ count: 0, bytes: 0, unknown: 0 });
  });
  it('mirrors the 32 MiB the engine enforces', () => {
    expect(COMPOSE_TOTAL_LIMIT_BYTES).toBe(33_554_432);
  });
  it('is near from 80 % and over only above the limit', () => {
    expect(limitState(79, 100)).toBe('ok');
    expect(limitState(80, 100)).toBe('near');
    expect(limitState(100, 100)).toBe('near');
    expect(limitState(101, 100)).toBe('over');
    expect(limitState(COMPOSE_TOTAL_LIMIT_BYTES)).toBe('near');
    expect(limitState(COMPOSE_TOTAL_LIMIT_BYTES + 1)).toBe('over');
    expect(limitState(5, 0)).toBe('ok');
  });
  it('estimates the base64 size with line ends', () => {
    expect(encodedEstimate(0)).toBe(0);
    expect(encodedEstimate(3)).toBe(4 + 2);
    expect(encodedEstimate(57)).toBe(76 + 2);
    expect(encodedEstimate(58)).toBe(80 + 4);
    const megabyte = encodedEstimate(1024 * 1024);
    expect(megabyte / (1024 * 1024)).toBeGreaterThan(1.36);
    expect(megabyte / (1024 * 1024)).toBeLessThan(1.38);
  });
});

describe('names', () => {
  it('splits the extension', () => {
    expect(splitExtension('report.final.pdf')).toEqual({ stem: 'report.final', extension: '.pdf' });
    expect(splitExtension('.gitignore')).toEqual({ stem: '.gitignore', extension: '' });
    expect(splitExtension('README')).toEqual({ stem: 'README', extension: '' });
    expect(splitExtension('trailing.')).toEqual({ stem: 'trailing.', extension: '' });
    expect(withExtension('new name.docx', '.pdf')).toBe('new name.pdf');
    expect(withExtension('new name', '.pdf')).toBe('new name.pdf');
  });
  it('trims white space and trailing dots', () => {
    expect(tidyName('  report.pdf . ')).toBe('report.pdf');
    const check = validateName('  report.pdf.. ', { current: 'report.pdf' });
    expect(check).toMatchObject({ ok: true, name: 'report.pdf', unchanged: true, extension: null });
  });
  it.each([
    ['', 'empty'], ['   ', 'empty'], [' . . ', 'empty'],
    ['a\u0000b.txt', 'control'], ['line\nbreak.txt', 'control'], ['tab\tname', 'control'], ['del\u007f.txt', 'control'], ['c1\u0085.txt', 'control'], ['end.txt\n', 'control'],
    ['dir/file.txt', 'separator'], ['dir\\file.txt', 'separator'],
    ['what?.txt', 'reserved'], ['a:b', 'reserved'], ['star*.txt', 'reserved'], ['"q".txt', 'reserved'], ['<a>.txt', 'reserved'], ['pipe|.txt', 'reserved'],
    ['invoice‮fdp.exe', 'bidi'], ['a‪b', 'bidi'], ['a⁦b', 'bidi'], ['a⁩b', 'bidi'],
  ])('refuses %j as %s', (input, reason) => {
    expect(validateName(input, { current: 'old.txt' })).toEqual({ ok: false, reason });
  });
  it('counts the 255-byte bound in UTF-8 bytes, not characters', () => {
    const ascii = `${'a'.repeat(MAX_NAME_BYTES - 4)}.txt`;
    expect(utf8Length(ascii)).toBe(255);
    expect(validateName(ascii, { current: ascii })).toMatchObject({ ok: true });
    expect(validateName(`a${ascii}`, { current: ascii })).toEqual({ ok: false, reason: 'long' });
    // "é" is two bytes: 127 of them are 254 bytes, 128 are 256.
    expect(validateName('é'.repeat(127), { current: 'x' })).toMatchObject({ ok: true });
    expect(validateName('é'.repeat(128), { current: 'x' })).toEqual({ ok: false, reason: 'long' });
    // 85 three-byte characters are 255 bytes; one more character is over.
    expect(validateName('日'.repeat(85), { current: 'x' })).toMatchObject({ ok: true });
    expect(validateName('日'.repeat(86), { current: 'x' })).toEqual({ ok: false, reason: 'long' });
  });
  it('refuses a name the attachment policy blocks and notes one it flags', () => {
    const rules = policy({ blockedExtensions: ['exe'], warnExtensions: ['js'] });
    expect(validateName('setup.exe', { current: 'setup.bin', policy: rules })).toEqual({ ok: false, reason: 'blocked' });
    expect(validateName('setup.EXE. ', { current: 'setup.bin', policy: rules })).toEqual({ ok: false, reason: 'blocked' });
    expect(validateName('script.js', { current: 'script.txt', policy: rules })).toMatchObject({ ok: true, flagged: true });
    expect(validateName('notes.txt', { current: 'notes.md', policy: rules })).toMatchObject({ ok: true, flagged: false });
    expect(validateName('setup.exe', { current: 'setup.bin' })).toMatchObject({ ok: true, flagged: false });
    expect(validateName('big.txt', { current: 'b.txt', policy: policy({ maxBytes: 10 }), size: 11 })).toEqual({ ok: false, reason: 'blocked' });
    expect(validateName('a.txt', { current: 'b.txt', policy: policy({ blockedMimeTypes: ['text/*'] }), contentType: 'text/plain' })).toEqual({ ok: false, reason: 'blocked' });
  });
  it('reports a changed or removed extension, ignoring case', () => {
    expect(validateName('photo.png', { current: 'photo.jpg' })).toMatchObject({ ok: true, extension: { from: '.jpg', to: '.png' } });
    expect(validateName('photo', { current: 'photo.jpg' })).toMatchObject({ ok: true, extension: { from: '.jpg', to: '' } });
    expect(validateName('photo.JPG', { current: 'photo.jpg' })).toMatchObject({ ok: true, extension: null, unchanged: false });
    expect(validateName('other.jpg', { current: 'photo.jpg' })).toMatchObject({ ok: true, extension: null });
  });
  it('allows a duplicate of another row and says so', () => {
    expect(validateName('Report.PDF', { current: 'x.pdf', others: ['report.pdf', 'b.txt'] })).toMatchObject({ ok: true, duplicate: true });
    expect(validateName('unique.pdf', { current: 'x.pdf', others: ['report.pdf'] })).toMatchObject({ ok: true, duplicate: false });
  });
});
