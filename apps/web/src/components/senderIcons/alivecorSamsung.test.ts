import { expect, it } from 'vitest';
import { loadBrandPath, loadBrandRegistry } from '../../brands/registry.ts';
import { brandAvatarDecision, senderIconDecision } from '../../brands/senderBrand.ts';
import { senderDomainIcon } from './match.ts';
import {loadSenderIcons} from './match.ts';
// The sender icon list and most glyphs load lazily in the app (t138); this file matches and draws them synchronously.
await Promise.all([loadSenderIcons()]);

it('uses the bundled AliveCor mark for the exact published domain and applies authentication policy', () => {
  const from = 'support@alivecor.com', mark = senderDomainIcon(from);
  expect(mark).toMatchObject({ id: 'alivecor', name: 'AliveCor' });
  expect(mark?.asset).toContain('alivecor-site.ico');
  for (const host of ['sub.alivecor.com', 'notalivecor.com', 'alivecor.com.example.org']) {
    expect(senderDomainIcon('support@' + host)).toBeUndefined();
  }
  const auth = { dmarc: { result: 'pass', aligned: true }, dkim: { result: 'pass', domain: 'alivecor.com' } };
  expect(senderIconDecision(from, mark, auth, senderDomainIcon, 'always')).toBe('show');
  expect(senderIconDecision(from, mark, { ...auth, dkim: { result: 'pass', domain: 'unrelated.test' } }, senderDomainIcon, 'always')).toBe('unverified');
});

it.each(['samsungmail.com', 'samsung-mail.com'])('reuses the Samsung mark for %s and requires the same brand for strict DKIM', async domain => {
  await loadBrandRegistry();
  const auth = { dmarc: { result: 'pass', aligned: true }, dkim: { result: 'pass', domain: 'samsung.com' } };
  const canonical = brandAvatarDecision('support@samsung.com', auth, 'always').brand;
  const sender = 'contact@' + domain;
  const alias = brandAvatarDecision(sender, auth, 'always');
  expect(alias.brand?.id).toBe('samsung');
  expect(alias.brand).toBe(canonical);
  expect(await loadBrandPath('samsung')).toBeTruthy();
  expect(brandAvatarDecision(sender, { ...auth, dkim: {result: 'pass', domain: 'unrelated.test'} }, 'always').unverified).toBe(true);
  for (const host of ['not' + domain, domain + '.example.org']) {
    expect(brandAvatarDecision('contact@' + host, auth).brand).toBeUndefined();
  }
});
