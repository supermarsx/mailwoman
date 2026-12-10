# Brand logos

Mailwoman bundles brand marks for providers and apps, as well as sender
avatars in the reader and message list.

## Where the marks come from

- Registry marks use CC0-1.0 paths from pinned [Simple Icons](https://github.com/simple-icons/simple-icons)
  revisions or a supplied official SVG. The generator tries the configured
  slugs and pins in order. The registry can resolve a brand without a path,
  and provider labels use a monogram when no mark is bundled.
- Catalog entries live in `apps/web/scripts/brands/brands*.mjs`. They define the
  brand ID, name, icon slug, aliases, host suffixes, and category. Run
  `node scripts/brands/generate.mjs` from `apps/web` to update the generated
  registry and category chunks.
- The sender icon catalog under `apps/web/src/components/senderIcons/` also
  includes official images from brand sites. Use an authentic asset and a
  verified brand-controlled domain. Keep bundled images small and use initials
  when a suitable mark is unavailable.

## Supplying an official logo

Place the SVG at `apps/web/src/brands/custom/<id>.svg`. The ID must exist in the
registry. Add the source and licence to
`apps/web/src/brands/custom/manifest.json`.

```json
{
  "cgd": {
    "source": "URL of the official logo or brand kit",
    "licence": "Licence or permission granted by the owner"
  }
}
```

Use a `viewBox` of `0 0 24 24` and plain geometry in `svg`, `g`, `path`,
`circle`, `rect`, or `polygon` elements. The sanitizer rejects scripts,
styles, references, event handlers, transforms, fills, entities, comments,
and text. It merges valid shapes into a single path. `registry.test.tsx`
checks custom assets and their manifest entries.

## Trademarks

Names and marks are used to identify services. They belong to their respective
owners and imply no endorsement or affiliation. A licence for the artwork does
not grant trademark rights.

## Privacy and security

The browser loads marks from the Mailwoman bundle. A logo lookup never contacts
a third-party CDN, favicon service, or brand website. The registry and sender
catalog load on demand, and vector paths load by category.

## Using it

```tsx
import { BrandLogo, BrandLabel, BrandCell, HostBrandCell } from '../brands/BrandLogo.tsx';

<BrandLogo brand="gmail.com" size={24} />
<BrandLabel brand="okta" />
<BrandCell brand="github">…content…</BrandCell>
<HostBrandCell host={url}>…content…</HostBrandCell>
```

`BrandLogo` labels a standalone mark for assistive technology. `BrandLabel`
renders the name with a decorative mark. `BrandCell` provides space for the
mark alongside other content, and `HostBrandCell` does so when the host
resolves to a known brand. Supported logo sizes are 16, 20, 24 and 32. The
`mono` prop uses the current text color.

## Domain matching

`brandForHost()` takes a hostname, URL or email address and matches the
longest registered domain suffix at a label boundary. For example,
`mail.paypal.com` matches `paypal.com`. Names like `evilpaypal.com` and
`paypal.com.evil.io` fail the match, as does a trusted name in a URL query
parameter. Avoid registering user-controlled shared-hosting suffixes.

## Brand logos beside senders

`mail.brandAvatars` controls whether sender marks appear in mail.
`contacts.senderIcons` controls use of the bundled sender icon catalog.
Both settings default to enabled. Public mailbox providers such as Gmail
and Outlook do not get provider branding for individual senders.

`mail.brandAvatars.requireAuth` controls message authentication requirements.

| Value | When the logo appears |
| --- | --- |
| `never` | The sender domain matches. |
| `known-failure` (default) | The verdict has no known failure. An absent verdict is allowed. |
| `dmarc-or-dkim` | DMARC passed with alignment, or DKIM passed for the same brand without a known authentication failure. |
| `dmarc` | DMARC passed with alignment. This can be through aligned SPF or DKIM. |
| `always` | DMARC passed with alignment and DKIM passed for the same brand. |

A known failure is a DMARC failure, a DKIM failure without a DMARC pass, or
both SPF and DKIM failing in the full verdict. A message that falls short of
the configured requirement uses initials with an **Unverified sender** tooltip.
Generic government glyphs and contact-card domain hints do not require proof.
A domain match alone provides no authentication evidence.

### The message list

`Email/get` can return `mailwomanAuth`, a compact summary with DKIM result and
domain, and DMARC result and alignment. The engine reads the page's cached
verdicts in one query. It does not initiate DNS lookups to show list icons.
Upstream servers that do not support the property may omit it.

The list uses memoized sender lookups and a fixed-size avatar. It prefers a
bundled sender icon, then a registry mark, then initials.

## Size cap

The generator limits Simple Icons paths to 8,000 characters per brand to
keep category chunks small. It omits paths above the limit, so those brands
can still resolve by name or domain.

## Provider labels

Use `PROVIDER_CATEGORIES` for administrator-entered provider labels.
`brandInText()` accepts names and aliases within those categories, so a
sign-in provider named “Delta” does not inherit the airline logo. For hostname
lookups, use `brandForHost()`.
