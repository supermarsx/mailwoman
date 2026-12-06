import { describe, expect, it } from 'vitest';
import { compareDigest, groupDigest, normalizeExpected } from './compare.ts';

// SHA-256 of "abc".
const HEX = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
const BASE64 = 'ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=';
const groups = groupDigest(HEX);

describe('normalizeExpected', () => {
  it.each([
    ['plain lowercase', HEX],
    ['upper case (PowerShell Get-FileHash)', HEX.toUpperCase()],
    ['surrounding whitespace', `  \t${HEX}\r\n`],
    ['groups of 8 separated by spaces', groups.join(' ')],
    ['groups on two lines', `${groups.slice(0, 4).join(' ')}\n${groups.slice(4).join(' ')}`],
    ['byte pairs separated by colons', HEX.match(/../g)!.join(':')],
    ['groups separated by hyphens', groups.join('-')],
    ['tabs between groups', groups.join('\t')],
    ['prefix sha256:', `sha256:${HEX}`],
    ['prefix sha-256: with a space', `SHA-256: ${HEX}`],
    ['prefix SHA256=', `SHA256=${HEX}`],
    ['a sha256sum line', `${HEX}  ubuntu-24.04.iso`],
    ['a sha256sum line in binary mode', `${HEX} *setup.exe`],
    ['a sha256sum line with an escaped name', `\\${HEX}  odd\\nname.bin`],
    ['a sha256sum line with a hex-looking name', `${HEX}  deadbeef`],
    ['the BSD form', `SHA256 (ubuntu (final).iso) = ${HEX}`],
    ['standard base64', BASE64],
    ['base64 without padding', BASE64.slice(0, 43)],
    ['URL-safe base64', BASE64.slice(0, 43).replace(/\+/g, '-').replace(/\//g, '_')],
    ['a Subresource Integrity value', `sha256-${BASE64}`],
  ])('reads %s', (_form, text) => {
    expect(normalizeExpected(text)).toBe(HEX);
  });

  it('returns an empty string for blank input', () => {
    expect(normalizeExpected('')).toBe('');
    expect(normalizeExpected(' \n\t')).toBe('');
  });

  it('does not take 43 hex characters for base64', () => {
    expect(normalizeExpected(HEX.slice(0, 43))).toBe(HEX.slice(0, 43));
  });
});

describe('compareDigest', () => {
  it('says nothing for an empty field', () => {
    expect(compareDigest(HEX, '')).toEqual({ kind: 'empty' });
    expect(compareDigest(undefined, '   ')).toEqual({ kind: 'empty' });
  });

  it('matches the same value in any accepted form', () => {
    expect(compareDigest(HEX, HEX.toUpperCase())).toEqual({ kind: 'match', expected: HEX });
    expect(compareDigest(HEX, `${HEX}  file.iso`)).toEqual({ kind: 'match', expected: HEX });
    expect(compareDigest(HEX.toUpperCase(), BASE64)).toEqual({ kind: 'match', expected: HEX });
  });

  it.each([
    [0, `0${HEX.slice(1)}`],
    [3, `${HEX.slice(0, 31)}0${HEX.slice(32)}`],
    [7, `${HEX.slice(0, 63)}0`],
  ])('reports a mismatch and the first differing group (%i)', (group, other) => {
    expect(other).not.toBe(HEX);
    expect(compareDigest(HEX, other)).toEqual({ kind: 'mismatch', expected: other, group });
  });

  it('reports the first of several differing groups', () => {
    const other = `${HEX.slice(0, 8)}00000000${HEX.slice(16, 56)}00000000`;
    expect(compareDigest(HEX, other)).toMatchObject({ kind: 'mismatch', group: 1 });
  });

  it('gives no verdict while the value is incomplete', () => {
    expect(compareDigest(HEX, HEX.slice(0, 39))).toEqual({ kind: 'incomplete', length: 39 });
    expect(compareDigest(HEX, groups.slice(0, 3).join(' '))).toEqual({ kind: 'incomplete', length: 24 });
    expect(compareDigest(HEX, HEX.slice(0, 63))).toEqual({ kind: 'incomplete', length: 63 });
    expect(compareDigest(undefined, 'ab')).toEqual({ kind: 'incomplete', length: 2 });
  });

  it('names MD5, SHA-1 and SHA-512 values and does not compare them', () => {
    expect(compareDigest(HEX, HEX.slice(0, 32))).toEqual({ kind: 'other-algorithm', algorithm: 'MD5' });
    expect(compareDigest(HEX, HEX.slice(0, 40).toUpperCase())).toEqual({ kind: 'other-algorithm', algorithm: 'SHA-1' });
    expect(compareDigest(HEX, HEX + HEX)).toEqual({ kind: 'other-algorithm', algorithm: 'SHA-512' });
    expect(compareDigest(HEX, `${HEX.slice(0, 40)}  file.iso`)).toEqual({ kind: 'other-algorithm', algorithm: 'SHA-1' });
    expect(compareDigest(undefined, `${HEX}${HEX}  file.iso`)).toEqual({ kind: 'other-algorithm', algorithm: 'SHA-512' });
  });

  it('rejects everything else', () => {
    expect(compareDigest(HEX, 'not a checksum')).toEqual({ kind: 'invalid' });
    expect(compareDigest(HEX, `${HEX}0`)).toEqual({ kind: 'invalid' });
    expect(compareDigest(HEX, HEX.replace('b', 'g'))).toEqual({ kind: 'invalid' });
    expect(compareDigest(HEX, 'https://example.org/file.iso')).toEqual({ kind: 'invalid' });
  });

  it('waits when a complete value was pasted before the checksum exists', () => {
    expect(compareDigest(undefined, groups.join(' '))).toEqual({ kind: 'waiting', expected: HEX });
  });
});

describe('groupDigest', () => {
  it('splits into 8 groups of 8 that join back to the digest', () => {
    expect(groups).toHaveLength(8);
    expect(groups.join('')).toBe(HEX);
    expect(groupDigest('abcdef', 4)).toEqual(['abcd', 'ef']);
    expect(groupDigest('')).toEqual([]);
  });
});
