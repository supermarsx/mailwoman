import { render } from '@solidjs/testing-library';
import { expect, it } from 'vitest';
import { SenderBrandMark } from '../../brands/SenderBrandMark.tsx';
import { senderIconDecision } from '../../brands/senderBrand.ts';
import { PersonAvatar } from '../PersonAvatar.tsx';
import { senderDomainIcon } from './match.ts';
import {loadSenderIcons} from './match.ts';
// The sender icon list and most glyphs load lazily in the app (t138); this file matches and draws them synchronously.
await Promise.all([loadSenderIcons()]);

it.each([
  ['hello@boo.world', 'boo', 'boo.world'],
  ['hello@boo.community', 'boo', 'boo.world'],
  ['press@gotinder.com', 'tinder', 'tinder.com'],
  ['account@tinder.com', 'tinder', 'gotinder.com'],
])('shows the official local artwork for %s in the message list and reader', (from, id, dkimDomain) => {
  const auth = { dmarc: {result:'pass',aligned:true}, dkim: {result:'pass',domain:dkimDomain} };
  const icon = senderDomainIcon(from);
  expect(senderIconDecision(from, icon, auth, senderDomainIcon, 'always')).toBe('show');
  const view = render(() => <><PersonAvatar address={from} messageSender auth={auth}/><SenderBrandMark address={from} auth={auth}/></>);
  const images = view.container.querySelectorAll<HTMLImageElement>(`[data-sender-icon="${id}"] img`);
  expect(images.length).toBe(2);
  for (const img of images) {
    expect(img.getAttribute('src')).toContain(id + '-site.png');
    expect(img.src.startsWith(location.origin + '/')).toBe(true);
  }
});

it('rejects unrelated community domains and suffix lookalikes', () => {
  for (const domain of ['notboo.community', 'boo.community.example.org', 'notboo.world', 'boo.world.example.org', 'nottinder.com', 'gotinder.com.example.org']) {
    expect(senderDomainIcon('user@' + domain)).toBeUndefined();
  }
});
