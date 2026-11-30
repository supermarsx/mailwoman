import { expect, it } from 'vitest';
import { loadBrandPath, loadBrandRegistry } from '../../brands/registry.ts';
import { brandAvatarDecision, senderIconDecision } from '../../brands/senderBrand.ts';
import { senderDomainIcon } from './match.ts';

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

it('reuses the Samsung mark for its mail domain and requires the same brand for strict DKIM', async () => {
  await loadBrandRegistry();
  const auth = { dmarc: { result: 'pass', aligned: true }, dkim: { result: 'pass', domain: 'samsung.com' } };
  const canonical = brandAvatarDecision('support@samsung.com', auth, 'always').brand;
  const alias = brandAvatarDecision('contact@samsungmail.com', auth, 'always');
  expect(alias.brand?.id).toBe('samsung');
  expect(alias.brand).toBe(canonical);
  expect(await loadBrandPath('samsung')).toBeTruthy();
  expect(brandAvatarDecision('contact@samsungmail.com', { ...auth, dkim: {result: 'pass', domain: 'unrelated.test'} }, 'always').unverified).toBe(true);
  for (const host of ['notsamsungmail.com', 'samsungmail.com.example.org']) {
    expect(brandAvatarDecision('contact@' + host, auth).brand).toBeUndefined();
  }
});
