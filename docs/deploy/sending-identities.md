# Sending identities and sender authority

Users choose the address they send from among their **identities** (personal settings). An identity holds a display name, an address and optional profile fields such as a signature or a reply-to address. Which addresses a user may actually send from is decided by the server, not by the identity list. This page explains that decision and the server-side rules for identities; it is meant for operators. Users manage their identities in [their account settings](../user/settings/account.md).

## Which From addresses a user may send from

When a submission transport authenticates as the mailbox, its upstream mail server decides which From addresses it accepts. Mailwoman can offer a saved profile to the upstream even when the transport cannot advertise a list of Send As permissions. Set up or revoke delegates and aliases in the upstream server. An enabled Mailwoman masked address remains scoped to its owning mailbox.

An unauthenticated relay or a transport with no verified mailbox authority uses Mailwoman's local safeguards. The mailbox address, its enabled masked addresses, and addresses explicitly listed in `MW_ALLOWED_FROMS` are eligible. `MW_ALLOWED_FROMS` is deployment-wide, so restrict its use to single-account installs or addresses deliberately shared by all accounts using these transports. Authenticated upstreams still decide what they accept.

`MW_ALLOWED_FROMS` is either a list of addresses separated by commas, spaces or new lines, or a JSON array with display names and reply-to addresses:

```sh
MW_ALLOWED_FROMS="team@example.com, noreply@example.com"
MW_ALLOWED_FROMS='[{"email":"team@example.com","name":"Example Team","replyTo":"help@example.com"}]'
```

It is part of the server's environment, so a change takes effect after a restart; there is no console setting for it. A value that cannot be parsed counts as an empty list.

In proxy mode, the upstream JMAP server advertises sending identities through `Identity/get` and enforces submission. The composer can use an advertised address as an automatic reply sender. When the upstream cannot advertise permissions, an original delivery address can select a saved profile, and the final permission decision is deferred to submission. An unconfigured temporary alias requires a positive authorization check.

## Optional Mailwoman restrictions

Open **Admin → Users → [mailbox] → Sender restrictions** to set an account policy or inspect the inherited one. The default adds no Mailwoman restriction. Rules can match an exact address, an exact domain, or a full-address Rust regular expression. Within a policy, matching any rule permits the address to proceed to the upstream. Presets cover the mailbox's own address, plus-tag variants, and the mailbox's domain. The preview uses the same matcher that runs before submission.

Native queued delivery resolves the current restriction again before transmitting. With a restriction enabled on a JMAP proxy, Mailwoman can inspect an immediate composition and its submission in the same request. Existing opaque drafts, deferred upstream sends, and upstream read receipts cannot be checked at delivery by Mailwoman and are refused under that restriction.

## When the check runs

- **Not when an identity is saved.** An identity is a profile, not a permission: users can save any address in it. An identity with an address that is not allowed simply cannot be used to send.
- **When the web app picks the sender.** `POST /api/account/sender/resolve` checks applicable restrictions and tells the composer when permission is deferred to the upstream server.
- **When a message is submitted.** The message must have one From address. A named identity must belong to the account and carry the same address. The submission transport and applicable Mailwoman restrictions can each refuse it.
- **When a queued message is finally sent.** The native engine checks the persisted From address and current policy before delivery. The upstream enforces its current Send As permissions when it receives the queued message.

Drafts retain the intended From in editor state. The saved MIME copy can use the mailbox address if the selected identity is unavailable.

## What the check does not prove

The check stops one user from sending as another address on this server. It does not prove that the domain belongs to you, sign messages (DKIM) or verify ownership of an address. The receiving side judges the message by your domain's SPF, DKIM and DMARC records.

## Default identity and variants

These rules apply to the identities a user stores in Mailwoman:

- Each account has exactly one default identity. The first identity created becomes the default; making another one the default clears the previous one. Deleting the default makes the oldest remaining base identity the default (or the oldest remaining variant when only variants are left). The default is what the composer and reply-address matching fall back to.
- A **variant** belongs to a base identity of the same account and has its own label, display name and address (which may equal the base's). Optional fields it leaves empty (reply-to, automatic Bcc, organization, OpenPGP key, signatures, Sent folder) are taken from the base. Variants are one level deep.
- Deleting a base identity that has variants is refused with `409` and the code `has_variants` unless the request says what to do with them: `?variants=delete` removes them too, `?variants=promote` keeps them as ordinary identities with the inherited fields copied in.
- A variant's address is subject to the same sending checks as any other profile.

Mail clients using JMAP see variants as ordinary identities with the inherited fields filled in.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Sending from an identity is refused | The upstream server or an applicable Mailwoman restriction refused it | Check the mailbox's Send As permissions upstream and review its effective Sender restrictions in the admin console |
| An identity is missing from an upstream JMAP list | The upstream has not advertised it for that mailbox | Check the sending identities in the upstream provider |
| A scheduled message failed with "message must have exactly one From header" | The message had no or several `From` headers | Send it again with one sender |

## Related

- [Domains](../admin/domains.md)
- [Masked email](../plugins/masked-email.md)
- [Configuration reference](../admin/configuration.md)
