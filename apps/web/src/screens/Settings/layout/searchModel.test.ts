import { expect, it } from 'vitest';
import { makeSearchFields, settingsMatchScore, tokens } from './searchModel.ts';

it('matches Latin accents, separators and abbreviations consistently', () => {
  expect(tokens('  AUTENTICAÇÃO–2FA; Straße  ')).toEqual(['autenticacao', '2fa', 'strasse']);
  expect(tokens('ＥＭＬ, １２３')).toEqual(['eml', '123']);
});

it('matches translated phrases in unspaced scripts', () => {
  expect(settingsMatchScore(tokens('表示'), makeSearchFields('メールの表示設定', ''))).toBeGreaterThan(0);
  expect(tokens('إِعْدَادَات')).toEqual(['إِعْدَادَات'.normalize('NFKD')]);
});

it('uses context to narrow a match and ranks title matches above hints', () => {
  const font = makeSearchFields('Text size', 'font', 'Enlarge content.', 'Reading appearance');
  const unrelated = makeSearchFields('Background', 'colour', 'Change the message color.', 'Reading appearance');
  const hint = makeSearchFields('Preview', '', 'Choose the text size.', 'Reading appearance');
  expect(settingsMatchScore(tokens('reading font'), font)).toBeGreaterThan(0);
  expect(settingsMatchScore(tokens('reading'), unrelated)).toBe(0);
  expect(settingsMatchScore(tokens('text size'), font)).toBeGreaterThan(settingsMatchScore(tokens('text size'), hint));
});

it('ranks a specific alternative phrase above scattered terms', () => {
  const autosave = makeSearchFields('Save automatically', 'draft autosave auto save');
  const interval = makeSearchFields('Draft save interval', 'autosave interval');
  expect(settingsMatchScore(tokens('draft autosave'), autosave)).toBeGreaterThan(settingsMatchScore(tokens('draft autosave'), interval));
  expect(settingsMatchScore(tokens('autosave interval'), interval)).toBeGreaterThan(0);
});
