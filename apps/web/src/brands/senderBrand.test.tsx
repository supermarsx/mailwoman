import {describe, expect, it, vi} from 'vitest';
import {render} from '@solidjs/testing-library';
import type {AuthVerdict} from '../api/security-types.ts';

const state = vi.hoisted(() => ({value: undefined as boolean | undefined, avatarMode: undefined as string | undefined}));
vi.mock('../api/settings.ts', async (importOriginal) => ({ ...(await importOriginal<typeof import('../api/settings.ts')>()),settings: () => ({
  ...(state.value === undefined ? {} : {'mail.brandAvatars': {value: state.value}}),
  ...(state.avatarMode === undefined ? {} : {'contacts.avatarMode': {value: state.avatarMode}}),
})}));

import {authFailed, brandAvatarDecision, brandAvatarFor, senderIconDecision} from './senderBrand.ts';
import {senderDomainIcon} from '../components/senderIcons/match.ts';
import {SenderBrandMark} from './SenderBrandMark.tsx';
import { loadBrandRegistry } from './registry.ts';
import {loadSenderIcons} from '../components/senderIcons/match.ts';
// The sender icon list and most glyphs load lazily in the app (t138); this file matches and draws them synchronously.
await Promise.all([loadSenderIcons()]);
await loadBrandRegistry();

const auth = (over: Partial<{dmarc: string; aligned: boolean; dkim: string; dkimDomain: string | null}> = {}): AuthVerdict => ({
  dkim: {result: (over.dkim ?? 'pass') as 'pass', domain: over.dkimDomain === undefined ? 'paypal.com' : over.dkimDomain, selector: 's1'},
  spf: {result: 'pass', domain: 'paypal.com'},
  dmarc: {result: (over.dmarc ?? 'pass') as 'pass', policy: 'reject', aligned: over.aligned ?? true},
  arc: {result: 'none', chainLength: 0},
});

describe('brandAvatarFor', () => {
  it('shows the brand for the domain and its subdomains when the message passed', () => {
    expect(brandAvatarFor('service@paypal.com', auth())?.id).toBe('paypal');
    expect(brandAvatarFor('service@mail.paypal.com', auth({dkimDomain: 'paypal-communication.com'}))?.id).toBe('paypal');
  });
  it('keeps the brand when there is no verdict or the checks are merely absent or unaligned (known-failure, the default)', () => {
    expect(brandAvatarFor('service@em.paypal.com', null)?.id).toBe('paypal');
    expect(brandAvatarFor('service@paypal.com', undefined)?.id).toBe('paypal');
    expect(brandAvatarFor('service@paypal.com', auth({dmarc: 'none'}))?.id).toBe('paypal');
    expect(brandAvatarFor('service@paypal.com', auth({aligned: false}))?.id).toBe('paypal');
    expect(brandAvatarFor('service@paypal.com', auth({dkimDomain: null}))?.id).toBe('paypal');
  });
  it('hides the brand only on a known failure', () => {
    expect(authFailed(auth({dmarc: 'fail'}))).toBe(true);
    expect(authFailed(auth({dkim: 'fail', dmarc: 'none'}))).toBe(true);
    expect(authFailed(auth({dkim: 'fail', dmarc: 'pass'}))).toBe(false);
    expect(authFailed({...auth({dkim: 'fail', dmarc: 'none'}), spf: {result: 'fail'}})).toBe(true);
    expect(authFailed(null)).toBe(false);
    expect(brandAvatarFor('service@paypal.com', auth({dmarc: 'fail'}))).toBeUndefined();
    expect(brandAvatarDecision('service@paypal.com', auth({dmarc: 'fail'}))).toMatchObject({brand: undefined, unverified: true});
    expect(brandAvatarDecision('someone@example.org', auth({dmarc: 'fail'}))).toMatchObject({brand: undefined, unverified: false});
  });
  it('never mode ignores authentication, always mode needs an aligned pass for the same brand', () => {
    expect(brandAvatarFor('service@paypal.com', auth({dmarc: 'fail'}), 'never')?.id).toBe('paypal');
    expect(brandAvatarFor('service@paypal.com', null, 'always')).toBeUndefined();
    expect(brandAvatarFor('service@paypal.com', auth({dmarc: 'none'}), 'always')).toBeUndefined();
    expect(brandAvatarFor('service@paypal.com', auth({aligned: false}), 'always')).toBeUndefined();
    expect(brandAvatarFor('service@paypal.com', auth({dkim: 'fail'}), 'always')).toBeUndefined();
    expect(brandAvatarFor('service@paypal.com', auth({dkimDomain: 'evil.io'}), 'always')).toBeUndefined();
    expect(brandAvatarFor('service@paypal.com', auth(), 'always')?.id).toBe('paypal');
  });
  it('offers intermediate DMARC and same-brand DKIM requirements', () => {
    const address='service@paypal.com';
    const alignedSpf=auth({dkim:'fail',dkimDomain:null});
    const ownDkim=auth({dmarc:'none',aligned:false});
    expect(brandAvatarFor(address,alignedSpf,'dmarc')?.id).toBe('paypal');
    expect(brandAvatarFor(address,ownDkim,'dmarc')).toBeUndefined();
    expect(brandAvatarFor(address,alignedSpf,'dmarc-or-dkim')?.id).toBe('paypal');
    expect(brandAvatarFor(address,ownDkim,'dmarc-or-dkim')?.id).toBe('paypal');
    expect(brandAvatarFor(address,auth({dmarc:'fail'}),'dmarc-or-dkim')).toBeUndefined();
    expect(brandAvatarFor(address,auth({dmarc:'none',dkimDomain:'evil.test'}),'dmarc-or-dkim')).toBeUndefined();
    expect(brandAvatarFor(address,auth({aligned:false}),'dmarc')).toBeUndefined();
  });
  it('never matches a lookalike, an unknown domain or a public mailbox provider', () => {
    for (const mode of ['never', 'known-failure', 'always'] as const) {
      expect(brandAvatarFor('service@paypal.com.evil.io', auth({dkimDomain: 'paypal.com.evil.io'}), mode)).toBeUndefined();
      expect(brandAvatarFor('service@evilpaypal.com', auth({dkimDomain: 'evilpaypal.com'}), mode)).toBeUndefined();
      expect(brandAvatarFor('someone@example.org', auth({dkimDomain: 'example.org'}), mode)).toBeUndefined();
      expect(brandAvatarFor('friend@gmail.com', auth({dkimDomain: 'gmail.com'}), mode)).toBeUndefined();
    }
  });
  it('shows no tile for a brand without a bundled mark', () => {
    expect(brandAvatarFor('x@cgd.pt', auth({dkimDomain: 'cgd.pt'}))).toBeUndefined();
  });
});

it('recognises a verified signer from the same curated brand even when registry coverage differs',()=>{
  const address='billing@meoempresas.pt';
  const icon=senderDomainIcon(address);
  expect(senderIconDecision(address,icon,auth({dkimDomain:'telecom.pt'}),senderDomainIcon,'always')).toBe('show');
  expect(senderIconDecision(address,icon,auth({dkimDomain:'telecom.pt.evil.test'}),senderDomainIcon,'always')).toBe('unverified');
});

describe('SenderBrandMark', () => {
  it('renders when authenticated and the setting is on or unset, nothing when off or unauthenticated', () => {
    state.value = undefined;
    expect(render(() => <SenderBrandMark address="a@paypal.com" auth={auth()} />).container.querySelector('svg')).not.toBeNull();
    expect(render(() => <SenderBrandMark address="a@em.paypal.com" auth={null} />).container.querySelector('svg')).not.toBeNull();
    expect(render(() => <SenderBrandMark address="a@paypal.com" auth={auth({dmarc: 'fail'})} />).container.querySelector('svg')).toBeNull();
    state.value = false;
    expect(render(() => <SenderBrandMark address="a@paypal.com" auth={auth()} />).container.querySelector('svg')).toBeNull();
    state.value = true;
    expect(render(() => <SenderBrandMark address="a@paypal.com" auth={auth()} />).container.querySelector('svg')).not.toBeNull();
  });
});

it('uses bundled tenant/enterprise marks in the reader while preserving authentication policy',()=>{
 state.value=true;
 for(const [address,id,domain] of [['a@tenant.onmicrosoft.com','microsoft','tenant.onmicrosoft.com'],['a@billing.meoempresas.pt','meo','meoempresas.pt']] as const){
  expect(brandAvatarFor(address,undefined)?.id).toBe(id);
  expect(brandAvatarFor(address,auth({dmarc:'fail'}))).toBeUndefined();
  expect(brandAvatarFor(address,undefined,'always')).toBeUndefined();
  expect(brandAvatarFor(address,auth({dkimDomain:domain}),'always')?.id).toBe(id);
  expect(brandAvatarFor(address,auth({dkimDomain:'evil.io'}),'always')).toBeUndefined();
  const selector=id==='meo'?'[data-sender-icon="meo"] img':'svg[data-brand="microsoft"]';
  expect(render(()=><SenderBrandMark address={address} auth={null}/>).container.querySelector(selector)).not.toBeNull();
  expect(render(()=><SenderBrandMark address={address} auth={auth({dmarc:'fail'})}/>).container.querySelector(selector)).toBeNull();
 }
});

it.each([['wise','wise.com'],['revolut','revolut.com'],['monzo','monzo.com'],['n26','n26.com'],['bunq','bunq.com'],['starling','starlingbank.com'],['cashapp','cash.app'],['venmo','venmo.com']])('shows %s fintech sender icons while preserving authentication safeguards',(id,host)=>{
 expect(brandAvatarFor(`hello@mail.${host}`,null)?.id).toBe(id);
 expect(brandAvatarFor(`hello@${host}`,auth({dkimDomain:host}),'always')?.id).toBe(id);
 expect(brandAvatarFor(`hello@${host}`,auth({dmarc:'fail'}))).toBeUndefined();
});

it('the reader renders newly bundled sender marks and keeps authentication and visibility rules',()=>{
 state.value=undefined;
 const shown=render(()=><SenderBrandMark address="mail@viacard.pt" auth={null}/>);
 expect(shown.container.querySelector('[data-sender-icon="viacard"] img')).not.toBeNull();
 expect(render(()=><SenderBrandMark address="mail@viacard.pt" auth={auth({dmarc:'fail'})}/>).container.querySelector('img')).toBeNull();
 state.value=false;
 expect(render(()=><SenderBrandMark address="mail@viacard.pt" auth={null}/>).container.querySelector('img')).toBeNull();
 state.value=undefined;
});

it.each([
  ['porkbun.com','porkbun','porkbun-site.png'],
  ['credibom.pt','credibom','data:image/svg+xml'],
  ['itjobs.pt','itjobs','itjobs-site.png'],
])('uses the bundled reader icon for %s', (host,id,file) => {
  state.value=undefined;
  state.avatarMode='off';
  try {
    const shown=render(()=><SenderBrandMark address={`notice@${host}`} auth={null}/>);
    expect(shown.container.querySelector(`[data-sender-icon="${id}"] img`)).toHaveAttribute('src',expect.stringContaining(file));
    const refused=render(()=><SenderBrandMark address={`notice@${host}`} auth={auth({dmarc:'fail'})}/>);
    expect(refused.container.querySelector('img')).toBeNull();
  } finally {
    state.avatarMode=undefined;
  }
});
