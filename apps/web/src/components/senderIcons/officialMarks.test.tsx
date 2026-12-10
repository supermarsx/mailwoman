import { cleanup, render } from '@solidjs/testing-library';
import { afterEach, expect, it } from 'vitest';
import { PersonAvatar } from '../PersonAvatar.tsx';
import { senderDomainIcon } from './match.ts';
import {loadSenderIcons} from './match.ts';
// The sender icon list and most glyphs load lazily in the app (t138); this file matches and draws them synchronously.
await Promise.all([loadSenderIcons()]);

afterEach(cleanup);

it.each([
  'servicos@mj.pt', 'informacao@irn.mj.pt', 'apoio@seg-social.pt', 'receipts@riders.bolt.eu',
  'corporatepr@lastminute.com', 'sec.geral.mai@sg.mai.gov.pt', 'media@onetrust.com', 'suporte@webtuga.pt',
  'hello@zen.com', 'aderir@viactt.pt', 'ccaweb@cttexpress.com', 'asa-pa@at.gov.pt', 'aviso@portaldasfinancas.gov.pt',
  'equipaok@okseguros.pt', 'info@okteleseguros.pt',
  'notifications@stremio.com', 'support@cex.io', 'info@paack.co', 'no-reply@duolingo.com',
  'support@moonpay.com', 'hello@mail.moonpay.com', 'support@polymarket.com',
  'support@polymarket.us', 'noreply@bitmex.com', 'enterprise@envato.com',
  'dreamia@dreamia.pt', 'geral@dreammedia.pt', 'geral@dreammedia.co.mz', 'investor@ge.com',
  'info@mop.pt', 'info.pt@jcdecaux.com', 'geral@girodmedias.pt',
  'hello@landing.jobs', 'lisboa@michaelpage.pt', 'contact@experis.pt', 'contact@experis.com',
  'apoiocliente@cintramedica.pt',
  'prensa@tendam.es', 'news@pt.primor.eu', 'news@sephora-info.com', 'contact@douglas.pt',
  'orders@notino.pt', 'news@druni.es', 'orders@pt.perfumesclub.com', 'orders@perfumesecompanhia.pt',
  'orders@perfumes.pt', 'orders@eu.lookfantastic.com', 'news@kikocosmetics.com',
  'orders@ulta.com', 'news@cultbeauty.com',
  'suporte@toconline.pt', 'notificacoes@conta.toconline.pt', 'info@phcsoftware.com', 'info@phc.pt', 'dataprivacy@cegid.com',
])(
  'renders the bundled sender image for an authenticated message from %s', address => {
    const domain = address.split('@')[1]!;
    const auth = { dkim: { result: 'pass' as const, domain }, dmarc: { result: 'pass' as const, aligned: true } };
    const expected = senderDomainIcon(address)!;
    const { container } = render(() => <PersonAvatar address={address} messageSender auth={auth}/>);
    const image = container.querySelector<HTMLImageElement>('[data-sender-icon="' + expected.id + '"] img');
    expect(image).not.toBeNull();
    expect(image!.getAttribute('src')).toBe(expected.asset);
    expect(image!.getAttribute('src')).not.toMatch(/^(?:https?:)?\/\//i);
  },
);

it.each([
  ['suporte@toconline.pt', 'toconline'],
  ['info@phcsoftware.com', 'phc'],
  ['info@phc.pt', 'phc'],
  ['dataprivacy@cegid.com', 'cegid'],
])('maps %s to the corresponding brand', (address, id) => {
  expect(senderDomainIcon(address)?.id).toBe(id);
});

it.each(['notice@toconline.pt.example', 'info@fakephc.pt', 'info@cegid.com.example'])('does not match the lookalike sender %s', address => {
  expect(senderDomainIcon(address)).toBeUndefined();
});
