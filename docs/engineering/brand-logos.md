# Brand logos

The web app shows a logo beside the name of third-party providers and apps: single sign-on providers on the sign-in page and in Admin > Single sign-on, AI assistant providers, analytics providers, webhook targets, egress destinations and the provider of a linked mailbox.

## Where the marks come from

- Path data comes from [Simple Icons](https://github.com/simple-icons/simple-icons), released under CC0-1.0 (public domain dedication). `apps/web/scripts/brands/generate.mjs` pins four points in its history (releases 11.15.0, 15.22.0 and 16.3.0, plus commit 90646e4), because Simple Icons removes marks over time (Microsoft, AWS and Slack are only in the oldest, newer ones only in the later releases). Each brand takes the first pinned version that has it.
- Catalog entries live in `apps/web/scripts/brands/brands*.mjs` (id, name, Simple Icons slug, aliases, domains, category). The generator writes `src/brands/registry.generated.ts` (names, aliases, domains) and one lazy `paths.<category>.generated.ts` chunk per category. Run `node scripts/brands/generate.mjs` from `apps/web` to refresh.
- Marks that Simple Icons does not carry, or has removed, are never redrawn or approximated. The brand stays in the registry (so names, aliases and sender domains still resolve) and draws a neutral letter tile with a hue derived from its name. No documented brand colour is recorded for these, so the hue is not brand-specific.

## Supplying an official logo

For a brand shown as a monogram below, drop an official SVG at `apps/web/src/brands/custom/<id>.svg` and add an entry to `apps/web/src/brands/custom/manifest.json`:

```json
{ "cgd": { "source": "https://... press kit or brand page the file came from", "licence": "permission granted by the owner / CC0 / ..." } }
```

`generate.mjs` refuses a file without both fields, or whose id is not a registry id. The file is sanitised, never stripped: only `svg`, `g`, `path`, `circle`, `rect` and `polygon` with plain geometry attributes are accepted, with `viewBox="0 0 24 24"`. Script, style, `href`, `use`, `image`, `foreignObject`, event handlers, transforms, fills, entities, comments and text are errors. Shapes are merged into one path. A test (`registry.test.tsx`) re-checks every supplied file, and the manifest.

## Trademarks

All names and logos are trademarks or registered trademarks of their owners. They are shown only to identify the service a setting refers to. Their presence does not imply endorsement by, or affiliation with, those companies, and the CC0 licence of the path data does not grant any trademark rights.

## Privacy and security

The app bundles SVG paths and small sender icon images. Nothing is fetched from a CDN, favicon service or the provider itself, so showing a logo never reveals which providers an operator uses. The path data is loaded lazily, one chunk per category, the first time a logo of that category is drawn. A test checks that no entry contains a URL, script or event handler.

## Using it

```tsx
import {BrandLogo, BrandLabel, BrandCell, HostBrandCell} from '../brands/BrandLogo.tsx';
<BrandLogo brand="gmail.com" size={24} />       // standalone: role="img", labelled
<BrandLabel brand="okta" />                      // logo + visible name, logo is decorative
<BrandCell brand="github">...content...</BrandCell>
<HostBrandCell host={url}>...</HostBrandCell>   // only when the host is a known brand
```

`brand` resolves by id, display name, alias or domain. `brandForHost()` matches host names, URLs and e-mail addresses by domain suffix, and `brandInText()` finds a brand inside a free-text label. Sizes are 16, 20, 24 and 32. Single-colour marks follow the text colour unless the brand colour reads on both light and dark surfaces; `mono` forces the text colour. In forced-colors mode every logo uses system colours.

## Domain matching

`brandForHost()` matches a host, URL or e-mail address by whole registrable-domain suffix: `mail.paypal.com` matches `paypal.com`; `paypal.com.evil.io`, `evilpaypal.com`, `paypal.com-secure.net` and `https://evil.io/?u=@paypal.com` do not. Only the host part is read (scheme, path, query and `user@` are removed first), and the longest matching suffix wins, so `aws.amazon.com` is AWS while `amazon.co.uk` is Amazon. Tests cover the lookalike cases. Subdomains of shared-hosting domains (`run.app`, `appspot.com`, `azurewebsites.net`, `windows.net`) are deliberately not registered.

## Brand logos beside senders

A recognised brand's logo is shown beside the sender when the From domain, or any subdomain of it at any depth (`e.amazon.com`, `mail.zalando.com`, `notifications.github.com`, `service.fnac.pt`), belongs to the brand (`brandAvatarFor`, `SenderBrandMark` in the reader, `PersonAvatar` with `messageSender` in the list and the reader). Public mailbox providers (the `mail` category: Gmail, Outlook, Yahoo...) are never a sender brand, because those addresses belong to people. Brands without a bundled mark show nothing. The setting `mail.brandAvatars` (user, domain and global scope, default on) is the master switch; `contacts.senderIcons` turns the bundled catalogue icons off entirely.

`mail.brandAvatars.requireAuth` decides what authentication changes:

- `never`: the logo is shown whenever the domain matches.
- `known-failure` (default): the logo is shown unless the message's cached verdict says it failed. Failed means DMARC `fail`, or DKIM `fail` while DMARC did not pass, or (with the full verdict) SPF and DKIM both `fail`. A message that has not been checked (no verdict) keeps its logo. On a failure the avatar shows the initials with the tooltip "Unverified sender".
- `dmarc-or-dkim`: the logo needs an aligned DMARC pass or a passing DKIM signature from a known domain of the same brand without a known authentication failure.
- `dmarc`: the logo needs an aligned DMARC pass. DMARC can pass through aligned SPF as well as DKIM.
- `always`: the former strict rule. The logo needs an aligned DMARC pass and DKIM pass for a domain of the same brand, so mail that has not been opened shows initials.

### The message list

- `Email/get` accepts the property `mailwomanAuth` (the web list asks for it with the other list properties). Its value is `{dkim: {result, domain}, dmarc: {result, aligned}}`, or `null`. The engine reads it from the verdict cache (`security_verdicts`) for the whole page in one query and never computes it for a list: the full verdict needs DNS lookups and is computed when a message is opened in the security panel. A server that does not know the property (a proxied upstream) leaves it out.
- A row's icon is one memoised decision: a bundled catalogue icon (`senderDomainIcon`), else a registry brand (`brandForHost`), else initials. Host lookups are memoised per address, so scrolling makes no extra requests. A registry mark loads from its category chunk; the avatar box has a fixed size and shows the initials until the path arrives, so nothing shifts.
- The generic public-body glyph (`government`) is not a brand and needs no proof in any mode.
- The reader's contact card for a sender (`AddressContactCard`) and the Contacts module show the catalogue icon without proof.

Domain matching is an appearance hint, not authentication evidence.


## Size cap

Path data for one brand is limited to 8,000 characters. Very detailed crests (Porsche, Ferrari, Ritz-Carlton, Peugeot, Wipro, MSI) exceed it and show the monogram tile, which bounds the size of each category chunk.

## Provider labels

Names typed by an operator (sign-in provider names, AI profile labels) only resolve to brands in provider-type categories (`PROVIDER_CATEGORIES`), so a provider called "Delta" or "Target" does not get an airline or retailer logo. Hosts and ids resolve in every category.
