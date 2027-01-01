# Settings

The **Settings** section of the admin console (`#/settings`) holds the values of the
settings model: one value for the whole server, optional values per domain and per
user, and whether users may choose their own. Every setting is a key such as
`ui.undoHistorySize`; the server's registry lists each key with its type, bounds,
default and scopes.

This page has two parts. The sections below explain what each setting does. The
[Key reference](#key-reference) at the end lists every key in the registry with its
type, default, scopes, environment variable and whether the saved value changes
anything. A few keys are accepted and stored but not used by the server or the web app;
they are marked **Saving this setting currently has no effect** here and in the table.
Where a section and the table disagree, trust the table: it is taken from the registry and the
code that reads each key.

## Prepared mail metadata cache

<a id="performance.preparedMail"></a>
`performance.preparedMail` is a global-only object, disabled by default. The
Cache maintenance screen and setting detail expose its actual controls:
`enabled` (boolean), `budgetMiB` (16..16384, default 64), `maxEntries`
(1..100000, default 256), `maxAccounts` (1..10000, default 128), and
`idleSeconds` (1..3600, default 30). Unknown or missing fields are rejected.

The endpoint must apply an already-published global configuration before preparation
and binds it to its final policy/source proof. Saving does not wait for a page
build or imply that every process has applied it; inspect the process's status
after the next eligible request. Disabling invalidates retained candidates.
Held and evicted results remain charged when shrinking the budget. Parser, SQL
and process RSS memory are separate; defaults are not sized for 10,000 users.
The read-only `/admin/maintenance/prepared-mail` status requires unscoped
`maintenance.read`, returns aggregate counters only and uses `no-store`.

## Search index RAM cache

The server can build a RAM copy of an account's search-index files for repeated
indexed searches. The total limit applies per server process. The three
per-account controls can be set by an administrator globally, by domain or
for one account.

| Key | Behaviour | Default |
| --- | --- | --- |
| <a id="search.ramCache.totalMiB"></a>`search.ramCache.totalMiB` | Total budget in MiB, from 0 to 4096. Set to 0 to disable the cache. Global only. | 256 |
| <a id="search.ramCache.accountMiB"></a>`search.ramCache.accountMiB` | Limit per account in MiB, from 0 to 1024. Set to 0 to disable the cache for the account. | 0 |
| <a id="search.ramCache.idleSeconds"></a>`search.ramCache.idleSeconds` | Idle time before eviction, from 15 to 3600 seconds. | 300 |
| <a id="search.ramCache.minQueries"></a>`search.ramCache.minQueries` | Number of indexed searches required before building a RAM copy, from 2 to 32. | 2 |

## Linked mailbox accounts

<a id="accounts.linkingEnabled"></a>
`accounts.linkingEnabled` is an administrative boolean, disabled by default.
Global `false` is a hard ceiling. When globally enabled, domain and per-user
administrative restrictions still apply to both the primary and child account.

<a id="accounts.useLinked"></a>
`accounts.useLinked` defaults to `true` and lets a user opt out of linked mailbox
access. It never overrides administrative disablement. Disabling access does not
delete a linked mailbox, its messages, identities, signatures or preferences.

<a id="accounts.storeLinkedCredentials"></a>
`accounts.storeLinkedCredentials` (default `true`; global, domain and per-user
administrative scopes) keeps the linked mailbox's password, as the link or renew
form collected it, sealed on the server (XChaCha20-Poly1305 under the server key,
bound to the owner, the link, the mailbox and its storage authority). When the
linked mailbox's private session ends (idle or absolute clock, restart, prune),
the server signs it in again from that copy without asking. If the mailbox's
server refuses it, the copy is erased and the owner is offered **Renew access**
in the mailbox picker and in Settings; the link itself is kept. Nothing is kept,
and access is renewed by signing in again, when: this setting is `false`; the
owner or the linked mailbox is in zero-access mode; the linked mailbox has a
second factor enrolled or required (a factor is never stored or replayed); or
the mailbox is EWS. Turning this or `accounts.linkingEnabled` off globally
deletes every stored copy at once; a domain or user value erases it at the
link's next use. Unlinking, an admin session revoke of either account, and
retiring either identity delete it too. Store, refusal, renewal and deletion are
recorded in the audit log without the secret.

<a id="accounts.maxLinked"></a>
`accounts.maxLinked` is the global maximum number of verified child mailboxes per
primary identity: default `5`, permitted range `1`–`16`.

Linked mailboxes support native IMAP, POP3 and EWS accounts. Proxy JMAP,
SSO-only and header-only contexts are refused: the existing proxy second-factor
storage still needs verified-realm isolation before it can safely support links.
Adding an account requires a fresh primary proof and the child's actual password
and any enrolled second factor. A forced first-factor enrollment or password
change must be completed through a separate sign-in before linking. Existing
metadata-only legacy links are not adopted. When the child's own session ends it
is renewed from the stored credential (see `accounts.storeLinkedCredentials`), or
the owner renews access in place; unlinking is never needed for that. Switching never
changes the primary identity used for identity-provider consent or account
management. Linked mailboxes support explicit mail and personal-settings
routes; linked realtime, external integrations and security-factor management
are unavailable, rather than silently executed as the primary account.

## How a value is chosen

From broad to narrow: the whole server, the domain, a feature profile, a group, an
administrator's value for one user, and the user's own choice (only where users may
change it). The narrowest value that is set applies. A **lock** at any scope wins
over every narrower one: a locked server value applies to everyone, a locked domain
value to every user of the domain. With nothing set, the built-in default applies.

Some keys are tied to an environment variable:

- **pin** — when the variable is set, its value applies and the console cannot change
  the stored value (`409 pinnedByEnv`); the stored value applies once it is unset;
- **fallback** — the stored value applies; the variable stands in for the default
  when nothing is stored.

Changes apply within 30 seconds on every server process. Every change is recorded in
the audit log with the target `setting:<key>`; the History link of a setting opens
those entries.

Locking a setting that has narrower values first shows how many are ignored by the
lock. They are kept, and apply again after unlocking.

The `signin.*` keys are changed in **Sign-in policy** (and the LDAP check in
**Integrations**), which check the effect of a change before it is saved; the
Settings section shows them read-only.

## Settings

<a id="packages.allowed"></a>
### Package tracking allowed (`packages.allowed`)

Restricts package tracking globally, by domain or for an individual account. Default `true` only permits availability: the separately configured provider and explicit personal opt-in both remain off by default. A false effective value stops provider calls; local removal and opting out remain available. See [Package tracking](package-tracking.md).

<a id="ui.language"></a>
### Language (`ui.language`)

The language of the mail client for users who have not chosen one. "Same as the browser" follows each browser's languages.

<a id="ui.notifyNewVersion"></a>
### New version notice (`ui.notifyNewVersion`)

`true` (default) shows signed-in users a toast with **Reload now** and **Later** when a newer version of the web app has been deployed since their page loaded. The client compares the build id from the authenticated `GET /api/version` when the window regains focus, when the connection returns and about every ten minutes. **Later** snoozes the notice for an hour. `false` never shows it; users then get the new code at their next reload. Users change it under **Settings → Interface** unless the value is locked.

<a id="ui.undoHistorySize"></a>
### Undo and redo history size (`ui.undoHistorySize`)

An integer from 0 to 200, default 50. The number of recent mail actions the **Undo** and **Redo** buttons in the mailbox toolbar remember: archive, delete, move, mark as spam, mark read or unread, flag, label, pin, snooze, follow-up and the whole-folder "mark all read" and "move all" jobs. Each user gesture is one entry, however many messages it covered. The same history answers Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z and Ctrl+Y outside text fields. `0` removes the buttons and the shortcuts. Recording a new action empties the Redo list. An action that cannot be reversed any more (for example the message was moved or deleted elsewhere) is reported in a toast and dropped. The history is kept in the browser tab only, is never stored, and is cleared on sign-out and account switch. Global/domain/user policy: users choose their own size in Settings unless an administrator locks it, and a user's size is lowered to `ui.undoHistoryMax`. Enforced in the web client only.

<a id="ui.undoHistoryMax"></a>
### Undo and redo history maximum (`ui.undoHistoryMax`)

An integer from 0 to 200, default 200. The most actions any user may keep in the Undo and Redo history, whatever `ui.undoHistorySize` says for them. `0` turns the history off for everyone. Global only; enforced in the web client only.

<a id="receipts.scheduleAllowed"></a>
### Scheduled read receipts

Administrators can enable scheduled read receipts for native mailboxes with `receipts.scheduleAllowed`. A sender schedule applies to eligible messages opened in a full reader before the chosen time. Clearing a sender schedule stops enrolling new messages. Cancel individual queued receipts from the message.

<a id="folders.colour"></a>
### Folder colour (`folders.colour`)

Set a default hex colour for folder icons and names. An empty value follows the theme. Lock this setting to apply it to all folders, or allow users to choose their own defaults and per-folder colours.

<a id="reader.actions.attachments"></a>
### View attachments as a table

The action opens a searchable, sortable list of files in the current message. It defaults to More actions. Choose Toolbar or Hidden to change its placement. Attachment policy still applies.

<a id="reader.actions.create-task"></a>
### Create task from message

Choose the toolbar, More menu, or Hidden for the reader action. The action
uses the current mailbox's task lists and keeps a link to the source message.

<a id="mail.unifiedInbox"></a>
### Unified mail

Enable a shared view of the primary and ready linked mailboxes. Users can browse across equivalent folder roles, search across accounts, and open each result in its original mailbox.

<a id="mail.crossAccountTransfer"></a>
### Cross-account transfers

Use **Settings** in the admin console to set **Copy or move to another account** at server, domain or user scope. The default is off. Lock it off to remove the web app's transfer action and prevent users from turning it on.

The action uses native EML export on the source account and durable EML import on the destination. Both permissions still apply, along with the destination folder's add permission. A move puts the original in Trash after import succeeds and requires source removal and Trash add permission. To restrict EML transfers outside the linked-mailbox action, restrict export or import at the corresponding account. Message flags and application-local metadata are outside the EML file.

<a id="folders.hideEmpty"></a>
### Hide empty folders (`folders.hideEmpty`)

`false` (default) keeps empty folders visible. `true` hides empty folders in the sidebar without deleting mail or folders. Global/domain/user policy: users choose in **Settings > Folders and sidebar** unless an administrator locks the value. Per-folder `folderProps.hideWhenEmpty` overrides this default when `hideWhenEmpty` is listed in `properties.folder.overrides.allowed`; an administrator lock takes precedence. Omitting the override restores inheritance. Inbox, folders whose counts are unknown, and search folders remain visible. An ancestor needed to reach a retained descendant also stays visible.

<a id="folders.reorder.enabled"></a>
### Folder drag and drop (`folders.reorder.enabled`)

`true` (default) lets people rearrange folders by dragging them in the sidebar and in **Settings > Folders and sidebar**, with Alt+arrow keys, and with **Move...** in the folder menu. `false` removes the drag handles and the commands. Global/domain/user policy: a user can turn it off for themselves unless an administrator locks it. Enforced in the web client only.

<a id="folders.reorder.allowNesting"></a>
### Folder nesting (`folders.reorder.allowNesting`)

`true` (default) lets a folder be dropped onto another folder (nest) or back to the top level (un-nest). `false` keeps every folder under its current parent; only the order among siblings changes. Global/domain policy.

<a id="folders.reorder.allowServerMove"></a>
### Move folders on the server (`folders.reorder.allowServerMove`)

`true` (default) lets a nest or un-nest change the folder real parent: JMAP `Mailbox/set parentId`, or an IMAP RENAME to the new path with its subfolders and subscriptions. The user chooses per move, or once with "remember", between this and "only arrange in this app". `false` keeps every nest as a view-only arrangement stored in the user UI preferences. Reordering among siblings never changes the server. Global/domain policy.

<a id="folders.reorder.allowSystemFolders"></a>
### Move system folders (`folders.reorder.allowSystemFolders`)

`false` (default) keeps Inbox, Drafts, Sent, Junk, Trash and Archive fixed. `true` lets users drag them to reorder, in this app only; they are never renamed or moved on the server, and cannot be nested. Global/domain policy.

<a id="folders.reorder.maxDepth"></a>
### Folder nesting depth (`folders.reorder.maxDepth`)

An integer from 1 to 16, default 8. A drag that would put a folder, or the deepest of its subfolders, below this level is refused. Folders already deeper stay as they are. Global/domain policy.

<a id="folders.order.locked"></a>
### Fix the folder order (`folders.order.locked`)

`false` (default). `true` turns off dragging, the Move commands and Alt+arrow moves for everyone in the scope; users see a lock icon and a tooltip. Force-pinned folders and the default order still apply. Global/domain policy.

<a id="folders.pinned.admin"></a>
### Force-pinned folders (`folders.pinned.admin`)

A list, default empty, up to 50 entries. Each entry is `role:<role>` (`role:inbox`, `role:sent`, ...) or a folder path such as `Shared/Support`. Matching folders appear in a Pinned group at the top of every user sidebar and cannot be unpinned or moved by users. An entry with no matching folder is skipped. Global/domain policy.

<a id="folders.pinned.hideFromTree"></a>
### Hide pinned folders from the tree (`folders.pinned.hideFromTree`)

`false` (default). Pinned folders (the administrator's and the user's own) are listed in a Pinned group above the folder tree and also keep their place in the tree. `true` hides a pinned folder from the tree when it has no subfolders, so it shows in the Pinned group only; a pinned folder that has subfolders stays in the tree so its children keep a parent. Global/domain policy.

<a id="folders.order.default"></a>
### Default folder order (`folders.order.default`)

A list, default empty, up to 100 entries, each `role:<role>` or a folder path, first to last. Users with no order of their own start from it; folders not listed follow in the server order. "Reset order to default" in the user settings returns to it. Global/domain policy.

<a id="folders.newFolderPlacement"></a>
### New folder placement (`folders.newFolderPlacement`)

`end` (default) places a folder that appears on the server after its siblings; `alphabetical` sorts it among them. Global/domain/user policy: users choose in **Settings > Folders and sidebar** unless an administrator locks it.

<a id="ui.bar.mailTopBar"></a>
### Mail toolbar (`ui.bar.mailTopBar`)

`pinned` (default) keeps the mail toolbar, with the folder, list and reader layout controls, always shown. `auto` hides it behind a slim handle; it slides out when the user points at, taps or tabs to the handle. Users change it under **Settings → Toolbars** unless the value is locked.

<a id="ui.bar.workspaceTabs"></a>
### Workspace tabs (`ui.bar.workspaceTabs`)

<a id="ui.workspace.compactTabs"></a>
`ui.workspace.compactTabs` reduces tab height on mouse and trackpad devices. The boolean defaults to `false` and accepts global, domain, and user values.

<a id="ui.workspace.hideListBarsOnScroll"></a>
`ui.workspace.hideListBarsOnScroll` hides the search and quick actions while scrolling down a message list and restores them on upward scroll. The boolean defaults to `true` and accepts global, domain, and user values.

`pinned` (default) keeps the workspace tab strip always shown. `auto` shows only a slim handle with the active tab's name until the user points at, taps or tabs to it.

<a id="ui.bar.mailRibbon"></a>
### Mail ribbon (`ui.bar.mailRibbon`)

Applies to the ribbon layout. `pinned` (default) keeps the ribbon open. `auto` shows only its tab names; a ribbon tab opens over the message list when the user points at, taps or tabs to it.

<a id="ui.bar.composerRibbon"></a>
### Editor ribbon (`ui.bar.composerRibbon`)

Applies to every composer, embedded or in its own window. `pinned` (default) keeps the editor ribbon open. `auto` shows only its tab names; opening a tab pushes the message body down instead of covering it.

All four bar keys take `pinned` or `auto` and have global and domain defaults, administrator locks and user values. A locked bar shows its pin button disabled with "Set by your administrator".

<a id="appearance.theme"></a>
### Theme (`appearance.theme`)

The colour theme users see until they pick their own. Locking it holds every user to this theme.

<a id="appearance.accent"></a>
### Accent colour (`appearance.accent`)

The accent colour of the theme. Empty means the theme's own accent.

<a id="appearance.badgeColor"></a>
### Unread badge colour (`appearance.badgeColor`)

The colour of the unread-count badges on folders, inbox tabs and the mailbox picker. `default` keeps the theme's signal colour; `accent` follows the account's accent colour; `accent-lighter` and `accent-darker` use that accent with its OKLCH lightness raised or lowered by 0.2 (20% of the range, clamped), recomputed in the browser when the accent or theme changes, with black or white count text, whichever contrasts more (at least 4.5:1); the ten named colours (`red`, `orange`, `yellow`, `green`, `teal`, `blue`, `indigo`, `violet`, `magenta`, `graphite`) use the same per-theme shades as the named accents, so the count text keeps at least 4.5:1 contrast in every theme. Sets the colour for accounts without a saved choice; a lock overrides the account choice and disables the badge colour buttons in user Appearance settings.

<a id="appearance.density"></a>
### Density (`appearance.density`)

How much space lists and controls take: compact, cozy or relaxed.

<a id="appearance.font"></a>
### Interface font (`appearance.font`)

Sets the font for accounts without a saved choice. A lock overrides the account choice and disables the font buttons in user Appearance settings. Available values are `default` (theme font), `system`, `serif` (Newsreader), `mono` (JetBrains Mono), `inter`, `roboto`, `open-sans`, and `jost`. Font assets are bundled and served locally; the app does not contact Google Fonts. Account font choices synchronize through the account appearance endpoint.

<a id="appearance.leetspeak"></a>
### Leetspeak presentation (`appearance.leetspeak`)

An optional boolean, disabled by default, that changes the presentation of interface text and message reading. Stored messages, editable values, addresses, URLs, exported content and submitted data remain unchanged. Administrators can set a global, domain or per-user default and lock it; users can override an unlocked value. The admin console's own **My Preferences** stores its separate optional `leetspeak` boolean per administrator.

<a id="appearance.brandName"></a>
### Product name (`appearance.brandName`)

The name shown on the sign-in page and in the browser tab.

<a id="login.notice"></a>
### Sign-in notice (`login.notice`)

A short text shown on the sign-in page, for example a support contact. Leave empty for none.

<a id="receipts.dsnAllowed"></a>
### Delivery status requests (`receipts.dsnAllowed`)

Allow SMTP delivery-status requests, globally, by domain, or by address. The
default is true. This administrator-only permission is checked before queueing
and at transmission; it does not request or establish that a person read mail.

<a id="mail.readReceipts"></a>
### Read receipts (`mail.readReceipts`)

What happens when a displayed message requests a read receipt: ask, never, automatic when safe, contacts only, organisation only, or automatic inside the organisation and ask elsewhere. Administrator-held modes override personal sender exceptions.

<a id="notifications.enabled"></a>
### New-mail notifications (`notifications.enabled`)

Whether users get notifications for new mail. It does not change their notification rules.

<a id="mail.conversations.enabled"></a>
### Conversation threading (`mail.conversations.enabled`)

Off by default. Users can enable **Group messages into conversations** in Settings > Appearance or the message list's Order by menu. This folds related replies into expandable rows independently of the Group by category setting. Only messages loaded in the current folder or search are included. Global/domain/user scope: administrators can set the default or lock the preference. `mail.conversations.allowed` is a separate global/domain availability switch, on by default; turning it off overrides the user preference without changing category grouping.

<a id="mail.cache.keepIndefinitely"></a>
### Indefinite browser mail cache (`mail.cache.keepIndefinitely`)

Off by default. Users can opt in under Settings > Message display > Cached mail. Global/domain/user scope: administrators can set or lock the preference. Opened messages and cached folder lists are encrypted in IndexedDB and partitioned by the authenticated account and server-issued storage authority. They survive tab closure and reloads without age expiry. Online reads continue to refresh normally; saved copies provide a fallback on network failure. Attachment downloads are not stored by this feature.

The existing `mail.cache.maxEntries` and `mail.cache.maxBytes` capacity limits still apply, with least recently used copies removed when space is needed. Turning the preference off in an active browser or using Clear cached mail removes its saved copies. Clearing one folder also removes its saved messages from earlier sessions. Successfully destroyed messages are removed from the local cache. Browser data clearing or storage pressure can remove browser data; the separate `offline.persistentStorageAllowed` policy controls permission requests for browser eviction protection and does not itself enable this cache.

<a id="offline.retentionDays"></a>
### Offline cache age (`offline.retentionDays`)

How many days a device keeps messages for offline use. 0 means no age limit.

<a id="offline.budgetMb"></a>
### Offline cache size (`offline.budgetMb`)

How many megabytes a device may use for offline mail. 0 means no offline cache.

<a id="assistant.enabled"></a>
### AI assistant (`assistant.enabled`)

**Saving this setting does not change behaviour.** It only decides whether the generated privacy policy and the compliance listing mention the AI assistant. The assistant itself does not check it.

Whether users see the AI assistant. The deployment switch in AI assistant still applies above this.

<a id="assistant.showSettingsWhenDisabled"></a>
### Show Assistant settings when it is off (`assistant.showSettingsWhenDisabled`)

Enable this policy to keep the Assistant section available in user Settings while the Assistant is off or unavailable. The default hides the section and its search results. The policy is available at the global, domain, and administrator-managed user scopes. The deployment switch and account permissions control access to the Assistant itself.

<a id="assist.profile"></a>
### AI provider profile (`assist.profile`)

The id of the provider profile that serves these users (AI assistant > Provider profiles). Empty uses the deployment endpoint. A profile id that does not exist turns the AI assistant off for these users.

<a id="upstream.default"></a>
### Default mail server (`upstream.default`)

The mail server an address signs in to when no domain names one. The domain table wins over this.

<a id="upstream.proxyTimeoutSecs"></a>
### Mail server timeout (`upstream.proxyTimeoutSecs`)

Applied by the server to each request to the upstream mail server.

How long one request to the mail server may take, in seconds.

<a id="signin.newUsers"></a>
### New users (`signin.newUsers`)

Who may create an account at first sign-in. Changed in Sign-in policy. The rule governs NEW accounts only; an identity that already has an account is never refused, so tightening it cannot lock anyone out.

* `open` (default): any identity that authenticates against its mail server or identity provider is created.
* `preprovisioned`: an administrator must have added the address in advance as a pending user (Sign-in policy, Pre-added users, or Users, Add). The entry is used up by the first sign-in and can expire. With `signin.preprovision.domainWide` on, a capped `*@domain` entry also admits.
* `provisioned`: as `preprovisioned`, and a pending entry of any origin also admits, including imported and directory-synced users.
* `closed`: no new accounts; only existing accounts sign in.

The per-type keys below override this for one kind of sign-in. Precedence, first value that is not `inherit` wins: type for the domain, type global, then (linked mailboxes only) the provider kind before the type, then New users for the domain, New users global, then `open`. A refusal is the same 401 as a wrong password when `signin.refusalDetail` is `uniform`, otherwise 403 `signinNotProvisioned`; each is written to the security log as `signin-new-user-refused`. A stored `known` reads as `preprovisioned`.

<a id="signin.newUsers.mail"></a>
### Password sign-in: new users (`signin.newUsers.mail`)

Rule for a new mailbox user signing in with a password (IMAP, POP3, Exchange). `inherit` uses `signin.newUsers`. Changed in Sign-in policy.

<a id="signin.newUsers.sso"></a>
### Single sign-on: new users (`signin.newUsers.sso`)

Rule for a new user signing in through OIDC, OAuth, SAML or a trusted header. `inherit` uses `signin.newUsers`. Changed in Sign-in policy.

<a id="signin.newUsers.linked"></a>
### Linked mailboxes: new users (`signin.newUsers.linked`)

Rule for linking a mailbox that has no account here yet, judged by the linked mailbox's own domain. `inherit` uses `signin.newUsers`. Changed in Sign-in policy.

<a id="signin.newUsers.linked.imap"></a>
### Linked IMAP mailboxes: new users (`signin.newUsers.linked.imap`)

Rule for linked IMAP mailboxes only. `inherit` uses `signin.newUsers.linked`. Changed in Sign-in policy.

<a id="signin.newUsers.linked.pop3"></a>
### Linked POP3 mailboxes: new users (`signin.newUsers.linked.pop3`)

Rule for linked POP3 mailboxes only. `inherit` uses `signin.newUsers.linked`. Changed in Sign-in policy.

<a id="signin.newUsers.linked.ews"></a>
### Linked Exchange mailboxes: new users (`signin.newUsers.linked.ews`)

Rule for linked Exchange (EWS) mailboxes only. `inherit` uses `signin.newUsers.linked`. Changed in Sign-in policy.

<a id="signin.preprovision.ttlDays"></a>
### Pre-added user lifetime (days) (`signin.preprovision.ttlDays`)

Default lifetime of a pending pre-provisioned user, in days. Changed in Sign-in policy.

<a id="signin.preprovision.maxTtlDays"></a>
### Longest pre-added user lifetime (days) (`signin.preprovision.maxTtlDays`)

Longest lifetime an administrator may give a pending pre-provisioned user, in days. Changed in Sign-in policy.

<a id="signin.preprovision.domainWide"></a>
### Allow domain-wide pre-added entries (`signin.preprovision.domainWide`)

Allow capped `*@domain` pending entries that admit any address of a domain until their use cap is reached. Off by default. Changed in Sign-in policy.

<a id="signin.preprovision.retentionDays"></a>
### Keep expired pending users (days) (`signin.preprovision.retentionDays`)

Days an expired pending entry is kept before bounded cleanup removes it. Changed in Sign-in policy.

<a id="signin.domainMode"></a>
### Sign-in domains (`signin.domainMode`)

Whether any domain may sign in or only listed domains. Changed in Sign-in policy.

<a id="signin.refusalDetail"></a>
### Refusal messages (`signin.refusalDetail`)

Whether a refused sign-in says why (disabled account, address not allowed) or gives the same answer as a wrong password. Changed in Sign-in policy.

<a id="signin.ldapBindPrecheck"></a>
### LDAP check before sign-in (`signin.ldapBindPrecheck`)

Applied by the server. `MW_LDAP_BIND_AUTH`, when set, wins.

Check the password against the directory before the mail server. Changed in Integrations, after a test bind.

<a id="twofa.pendingTtlSecs"></a>
### Second-factor time limit (`twofa.pendingTtlSecs`)

How long a user has to enter the second factor after the password, in seconds.

<a id="twofa.maxAttempts"></a>
### Second-factor attempts (`twofa.maxAttempts`)

How many wrong second-factor codes are allowed before the sign-in starts over.

<a id="admin.session.idleSecs"></a>
### Console idle timeout (`admin.session.idleSecs`)

How long an admin console session lasts without a request, in seconds.

<a id="admin.session.absoluteSecs"></a>
### Console session limit (`admin.session.absoluteSecs`)

The longest an admin console session lasts, in seconds, active or not.

<a id="admin.session.rotateSecs"></a>
### Console session id rotation (`admin.session.rotateSecs`)

How often, in seconds, the admin console replaces the session id while it is in use (default 900, 0 turns interval rotation off; values under 60 act as 60). The id is also replaced right after a successful step-up confirmation. Sign-in already issues a new id every time. Rotation keeps the creation time, idle deadline and absolute deadline of the old session, so it never extends a session. The new cookie keeps the sign-in cookie's flags (`HttpOnly`, `SameSite=Strict`, the console path, `Secure` under the global rule) and the CSRF cookie is reissued. The old id is retired: presenting it again after `security.theft.rotationGraceSecs` (when theft detection is on) ends the whole admin session chain, writes a `session-security-alert` audit event for the administrator and adds an entry to the recent session alerts.

<a id="passwd.policy.minLength"></a>
### Minimum password length (`passwd.policy.minLength`)

Applied when a password is changed, in the web app and by `mailwoman password`.

The fewest characters a new password may have.

<a id="passwd.policy.requireUpper"></a>
### Require an upper-case letter (`passwd.policy.requireUpper`)

Applied when a password is changed, in the web app and by `mailwoman password`.

A new password must contain an upper-case letter.

<a id="passwd.policy.requireLower"></a>
### Require a lower-case letter (`passwd.policy.requireLower`)

Applied when a password is changed, in the web app and by `mailwoman password`.

A new password must contain a lower-case letter.

<a id="passwd.policy.requireDigit"></a>
### Require a digit (`passwd.policy.requireDigit`)

Applied when a password is changed, in the web app and by `mailwoman password`.

A new password must contain a digit.

<a id="passwd.policy.requireSymbol"></a>
### Require a symbol (`passwd.policy.requireSymbol`)

Applied when a password is changed, in the web app and by `mailwoman password`.

A new password must contain a character that is not a letter or a digit.

<a id="limit.storage_bytes"></a>
### Storage limit (`limit.storage_bytes`)

In engine mode, the most bytes one user may hold on this server: cached messages plus uploads. An upload that would go over it is refused. In proxy mode it does not apply; the mail server's own quota does. 0 means no limit.

<a id="limit.send_per_day"></a>
### Messages sent per day (`limit.send_per_day`)

Applied by the server: message submissions per UTC day; one over the limit is answered with 429.

<a id="limit.ai_calls_per_day"></a>
### AI assistant calls per day (`limit.ai_calls_per_day`)

Applied by the server: assistant requests per UTC day.

<a id="quota.warnThresholds"></a>
### Usage warning levels (`quota.warnThresholds`)

The percentages of a limit at which users are warned, lowest first.

<a id="quota.warnEnabled"></a>
### Usage warnings (`quota.warnEnabled`)

Whether users are warned when they near a limit.

<a id="usage.retentionDays"></a>
### Usage history (`usage.retentionDays`)

**Saving this setting does not change behaviour.** The value appears in the retention overview; nothing deletes usage counters when they pass it.

How many days of daily usage counts are kept.

<a id="assistant.rateLimitPerMin"></a>
### AI assistant rate limit (`assistant.rateLimitPerMin`)

Applied by the server, read at start; 0 means no limit. `MW_ASSIST_RATE_LIMIT_PER_MIN`, when set, wins.

The most Assist requests per minute for one account. The environment variable is the only control that is read.

<a id="plugins.kv.maxKeyBytes"></a>
### Plugin key size (`plugins.kv.maxKeyBytes`)

Applied by the server. The environment variable, when set, wins.

The longest key a plugin may store, in bytes.

<a id="plugins.kv.maxValueBytes"></a>
### Plugin value size (`plugins.kv.maxValueBytes`)

Applied by the server. The environment variable, when set, wins.

The largest value a plugin may store under one key, in bytes.

<a id="plugins.kv.maxTotalBytes"></a>
### Plugin storage (`plugins.kv.maxTotalBytes`)

Applied by the server. The environment variable, when set, wins.

The most bytes one plugin may store in total.

<a id="plugins.kv.maxKeys"></a>
### Plugin keys (`plugins.kv.maxKeys`)

Applied by the server. The environment variable, when set, wins.

The most keys one plugin may store.

<a id="import.maxMessages"></a>
### Import message count (`import.maxMessages`)

Applied by the server to imports.

The most messages one import may bring in.

<a id="import.maxMessageBytes"></a>
### Import message size (`import.maxMessageBytes`)

Applied by the server to imports, at most 64 MiB (the request size limit).

The largest message an import accepts, in bytes.

<a id="webhooks.maxAttempts"></a>
### Webhook attempts (`webhooks.maxAttempts`)

Applied by the server when a webhook is delivered.

How many times a webhook delivery is tried before it is given up.

<a id="webhooks.timeoutSecs"></a>
### Webhook timeout (`webhooks.timeoutSecs`)

Applied by the server when a webhook is delivered.

How long one webhook delivery may take, in seconds.

<a id="outbox.maxAttempts"></a>
### Sending attempts (`outbox.maxAttempts`)

Applied by the server: a submission fails after this many attempts.

How many times a message is handed to the mail server before it is reported as not sent.

<a id="realtime.recheckSecs"></a>
### Live update re-check (`realtime.recheckSecs`)

**Saving this setting currently has no effect.** Only `MW_REALTIME_RECHECK_SECS` is read; with it unset the live-update connection re-checks every 30 seconds.

How often an open live-update connection checks that its session is still valid, in seconds.

<a id="privacy.openTracking.retentionDays"></a>
### Open tracking history (`privacy.openTracking.retentionDays`)

How many days read-tracking records are kept (1–400; default 365). Changes apply to token creation, history reads and image recording without a restart. Expired records and their event rows are deleted; expiry cannot be extended by loading an old pixel.

<a id="privacy.openTracking.unboundTtlHours"></a>
### Unsent tracking tokens (`privacy.openTracking.unboundTtlHours`)

How many hours a tracking token waits for its message to be sent before it is deleted (1–168; default 24). This limit applies independently of the overall history retention.

<a id="cap.compose.open_tracking"></a>
### Permit outgoing open tracking (`cap.compose.open_tracking`)

Controls whether a sender may create or bind tracking pixels and whether existing pixels may record more events. Enabled by default as an available capability; messages do not use it unless the sender opts in. Configure it globally, by domain, by admin user value, or through an assigned feature profile/group. A locked denial wins over narrower choices. The `compose.open_tracking` feature includes this capability and the default below.

<a id="mail.openTracking"></a>
### Default outgoing open tracking (`mail.openTracking`)

Off by default. Users can opt in under Compose settings, inherit the administrator default, or choose per message. Administrators can supply or lock the default globally, for domains, or for individual users and profiles. A locked false default also prevents token creation and further recording on the server. Plain text, encrypted and signed messages do not receive a tracking pixel.

The sender sees load counts and first/last timestamps, not recipient IPs or user agents. Image blocking and automatic preloading make this an estimate, not proof of reading. `MW_PUBLIC_URL` is still required. Revoking a capability or locking tracking off stops new events while existing permitted history remains readable until retention expires. Tokens created before verified sender-policy metadata was stored retain their history but stop collecting events, because their sender scope cannot safely be inferred.

<a id="privacy.trackerOverrideAllowed"></a>
### Per-message tracker consent (`privacy.trackerOverrideAllowed`)

Available by default; this shows an action in the message privacy bar, not automatic consent. Users can hide the option, and administrators can set or lock it globally, by domain, by user, or through a profile. A locked `privacy.trackers=true` always forbids the exception. Explicit consent applies only to that account's selected message and is independently revocable; it does not enable images for other messages. The proxy rechecks the grant and current policy before using cached or newly fetched images. The original HTML reader follows the same rules.

<a id="privacy.fetchQueueTimeoutMs"></a>
### Remote-image queue budget (`privacy.fetchQueueTimeoutMs`)

Global, hot, 1,000–180,000 ms; default 60,000 ms. Queue admission has a separate allowance from `privacy.fetchTotalTimeoutMs`, so waiting for other images does not consume the entire network budget. Overall work remains bounded by the queue, network and `privacy.imageDecodeTimeoutMs` budgets together (100 seconds by default). The default waiting ceiling is 2,048 requests (`privacy.maxQueuedRequests`), with independent active network, pipeline, account/message and decoder ceilings. Queue exhaustion remains a retryable, uncached 503; no limit bypass or direct-network fallback is used.

<a id="mail.reader.allowOriginalHtml"></a>
### Original HTML reader option (`mail.reader.allowOriginalHtml`)

Off by default. Enables an explicit per-message original-formatting override; it never changes the default sanitized reader. Administrators can supply or lock this preference and can deny the `reading.original_html` feature with `cap.reading.original_html`. The isolated reader still forbids scripts, forms and embedded frames, and remote content remains subject to privacy controls. This is a client presentation control: users who own a message can already download its source.

A locked `mail.reader.unsafeHtmlMode=strict` policy takes precedence and hides the original HTML option.

<a id="maskedEmail.domain"></a>
### Masked address domain (`maskedEmail.domain`)

Applied by the server. `MW_MASKED_EMAIL_DOMAIN`, when set, wins.

The domain masked addresses are created under. Leave empty to turn masked addresses off.

<a id="abuse.reportAddress"></a>
### Abuse report address (`abuse.reportAddress`)

Applied by the server. `MW_ABUSE_ADDRESS`, when set, wins.

Where spam and abuse reports are sent.

<a id="dlp.adminAddress"></a>
### Data loss notices (`dlp.adminAddress`)

Applied by the server. `MW_DLP_ADMIN`, when set, wins.

Where data loss prevention notices are sent.

<a id="push.vapidContact"></a>
### Push contact (`push.vapidContact`)

**Saving this setting currently has no effect.** Only `MW_VAPID_CONTACT` is read.

The contact (mailto: or https:) given to push services with each notification.

<a id="push.quietHours"></a>
### Push quiet hours (`push.quietHours`)

Hours (UTC) in which no push notification is sent. Leave empty for none.

<a id="about.securityContact"></a>
### Security contact (`about.securityContact`)

Applied by the server: served in `/.well-known/security.txt`, which answers 404 while no contact is set.

The contact in security.txt (mailto: or https:).

<a id="about.securityPolicyUrl"></a>
### Security policy (`about.securityPolicyUrl`)

Applied by the server: served in `/.well-known/security.txt`.

The address of your security policy, listed in security.txt.

<a id="health.diskFreeMinPercent"></a>
### Free disk space floor (`health.diskFreeMinPercent`)

Applied by the server: `/readyz` answers 503 when a data directory has less free space.

The readiness check fails when free disk space falls below this percentage.

<a id="metrics.rollupDays"></a>
### Metrics history (`metrics.rollupDays`)

How many days of hourly metric summaries are kept.

<a id="metrics.persist.enabled"></a>
### Keep statistics across restarts (`metrics.persist.enabled`)

Save the performance statistics (image proxy speed, browser load times, rate-limit and request-protection counts) to the database every flush interval and when the server stops, so the charts keep their history after a restart. Nothing identifies a person, address or message. Turn off to keep them in memory only. See [Statistics that survive a restart](metrics-persistence.md).

<a id="metrics.persist.flushSeconds"></a>
### Statistics save interval (seconds) (`metrics.persist.flushSeconds`)

How often the performance statistics are written to the database (5 to 3600 seconds). A server that is killed without warning loses at most this much.

<a id="metrics.dimensions.enabled"></a>
### Split statistics by client kind and device class (`metrics.dimensions.enabled`)

Store the saved statistics split by client kind (web) and device class (desktop, mobile). Turn off to store one combined row per metric and minute.

<a id="retention.metrics.minuteBucketsHours"></a>
### Minute statistics kept (hours) (`retention.metrics.minuteBucketsHours`)

Hours of one-minute performance statistics kept before they are merged into hourly rows (at least 1). Default 48.

<a id="retention.metrics.hourBucketsDays"></a>
### Hourly statistics kept (days) (`retention.metrics.hourBucketsDays`)

Days of hourly performance statistics kept before they are merged into daily rows (at least 1). Default 60.

<a id="retention.metrics.dayBucketsDays"></a>
### Daily statistics kept (days) (`retention.metrics.dayBucketsDays`)

Days of daily performance statistics kept before they are deleted. 0 keeps them without limit, which lets the table grow slowly for as long as the server runs. Default 1095.

<a id="observability.clientTiming.enabled"></a>
### Browser load times (`observability.clientTiming.enabled`)

Collect page load timings from signed-in browsers as anonymous aggregate histograms. Nothing identifies a person, session or page. Turn off to stop collection. See [Client load times](observability.md#client-load-times).

<a id="observability.clientTiming.sampleRatePercent"></a>
### Browser load time sample rate (`observability.clientTiming.sampleRatePercent`)

Percentage of browser sessions that report load timings (1 to 100).

<a id="observability.clientTiming.minSamples"></a>
### Load time minimum samples (`observability.clientTiming.minSamples`)

Median and 95th percentile load times stay hidden until a period has at least this many samples.

<a id="observability.clientTiming.folderLoads"></a>
### Folder load times (`observability.clientTiming.folderLoads`)

Measure how long a folder takes to show its message list, split by whether it came from the browser cache or the network. On by default. Global, domain and user scope: set the default here or lock it; users can switch it off for themselves in Settings > Privacy unless it is locked. Needs browser load times to be on. See [Client load times](observability.md#client-load-times).

<a id="observability.clientTiming.messageLoads"></a>
### Message load times (`observability.clientTiming.messageLoads`)

Measure when message data is available, when the readable body appears, and when image loads finish. Each measurement distinguishes cached or prefetched messages from messages fetched over the network. On by default with the same scopes and controls as folder load times.

<a id="observability.client.enabled"></a>
### Browser error reports (`observability.client.enabled`)

Collect error reports from the web app (error boundaries, uncaught errors, failed chunks, worker errors, CSP violations) with scrubbed stack traces, shown under Observability > Client errors. On by default. Reports hold no message content, addresses, tokens, attachment names or URL queries. Turn off to stop collection; existing reports expire with their retention.

<a id="observability.client.sampleRate"></a>
### Error report sample rate (`observability.client.sampleRate`)

Fraction of error reports a browser sends, from 0 to 1. Default 1 (all). Each page load still stops at the per-session limit.

<a id="observability.client.maxPerSession"></a>
### Error reports per page load (`observability.client.maxPerSession`)

Most error reports one page load may send (1 to 1000). Repeats of the same error within 60 seconds count once. Default 20.

<a id="observability.client.includeAccountHash"></a>
### Add account hash to error reports (`observability.client.includeAccountHash`)

Add a keyed one-way hash of the account to reports sent from a signed-in session, so reports from one account can be told apart without naming it. Off by default. The hash changes when the privacy key rotates.

<a id="observability.client.captureConsole"></a>
### Report console errors (`observability.client.captureConsole`)

Also report console.error calls, at most five a minute per page. Off by default because libraries log expected conditions.

<a id="observability.client.captureCsp"></a>
### Report CSP violations (`observability.client.captureCsp`)

Report Content-Security-Policy violations the browser detects, with the blocked directive and origin only. On by default.

<a id="observability.client.sourceMaps"></a>
### Resolve stack traces with source maps (`observability.client.sourceMaps`)

Resolve bundle positions in stack traces to source files when the build includes hidden source maps (built with MW_SOURCEMAP=hidden). Maps are read only by the server and never served to browsers. On by default; without maps the raw frames are shown.

<a id="observability.client.forward"></a>
### Forward error reports (`observability.client.forward`)

Also send each scrubbed report to the error sink configured with MW_ERROR_FORWARD_URL. Off by default. Without a sink configured nothing is sent.

<a id="retention.clientErrors.eventDays"></a>
### Error occurrences kept (days) (`retention.clientErrors.eventDays`)

Days an individual browser error occurrence (its stack trace and browser class) is kept. Default 30. A group is kept longer, see the next setting.

<a id="retention.clientErrors.groupDays"></a>
### Error groups kept (days) (`retention.clientErrors.groupDays`)

Days a browser error group (name, message, counts) is kept after it was last seen. Default 180. Never shorter than the occurrence retention.

<a id="privacy.errorReports"></a>
### Send error reports (`privacy.errorReports`)

Whether a browser sends an error report when part of the app fails. On by default. Global, domain and user scope: set the default here or lock it; people can switch it off for themselves in Settings > Privacy unless it is locked.

<a id="diagnostics.retentionDays"></a>
### Diagnostics history (`diagnostics.retentionDays`)

How many days of diagnostic runs are kept.

<a id="dataExport.linkHours"></a>
### Data export download window (`dataExport.linkHours`)

How many hours a data export can be downloaded before it is deleted.

<a id="dsr.enabled"></a>
### Data requests (`dsr.enabled`)

Whether people can file data requests (access, download, correction, erasure, restriction, objection) from Settings.

<a id="dsr.type.access"></a>
### Accept access requests (`dsr.type.access`)

Whether the access request type is offered to users.

<a id="dsr.type.portability"></a>
### Accept download (portable copy) requests (`dsr.type.portability`)

Whether the download (portable copy) request type is offered to users.

<a id="dsr.type.rectification"></a>
### Accept correction requests (`dsr.type.rectification`)

Whether the correction request type is offered to users.

<a id="dsr.type.erasure"></a>
### Accept erasure requests (`dsr.type.erasure`)

Whether the erasure request type is offered to users.

<a id="dsr.type.restriction"></a>
### Accept restriction requests (`dsr.type.restriction`)

Whether the restriction request type is offered to users.

<a id="dsr.type.objection"></a>
### Accept objection requests (`dsr.type.objection`)

Whether the objection request type is offered to users.

<a id="dsr.type.other"></a>
### Accept other requests (`dsr.type.other`)

Whether the generic request type is offered to users.

<a id="dsr.approval.export"></a>
### Approval of access and download requests (`dsr.approval.export`)

auto starts the export once the request is confirmed. admin waits for an administrator to approve it.

<a id="dsr.approval.erasure"></a>
### Approval of erasure requests (`dsr.approval.erasure`)

auto schedules the erasure once the request is confirmed. admin waits for an administrator to approve it.

<a id="dsr.approval.other"></a>
### Handling of other requests (`dsr.approval.other`)

auto marks the request as in progress once confirmed. admin waits for an administrator to approve it.

<a id="dsr.reauth.required"></a>
### Re-authentication for requests (`dsr.reauth.required`)

Require a fresh password or second factor to file an export or erasure request and to create a download link.

<a id="dsr.confirmation.required"></a>
### Confirmation message (`dsr.confirmation.required`)

Send a confirmation message with a code to the requester's inbox; the request does not proceed until the code is entered.

<a id="dsr.identityVerification.required"></a>
### Identity verification step (`dsr.identityVerification.required`)

An administrator must record that the requester's identity was verified before the request is approved.

<a id="dsr.admin.stepUp"></a>
### Confirm again before approving (`dsr.admin.stepUp`)

`true` (default). An administrator who approves a data request, runs an erasure or approves in bulk must first confirm it is them again with the step-up proof (password and second factor, or a passkey); the proof lasts five minutes. `false` removes the extra check; the approval and erasure are still recorded in the request's trail. Global/domain policy.

<a id="dsr.erasure.graceDays"></a>
### Erasure grace period (`dsr.erasure.graceDays`)

Days between approval and the erasure. The requester can cancel during this time. 0 runs the erasure at the next worker pass.

<a id="dsr.sla.days"></a>
### Days to answer a request (`dsr.sla.days`)

The number of days from filing to the due date shown to users and administrators.

<a id="dsr.sla.maxExtensionDays"></a>
### Longest extension (`dsr.sla.maxExtensionDays`)

The most days an administrator can add to a request's due date, with a recorded reason.

<a id="dsr.sla.reminderDays"></a>
### Due date flags (`dsr.sla.reminderDays`)

Days before the due date at which a request is flagged as due soon in the queue.

<a id="dsr.export.mailAllowed"></a>
### Mail in exports (`dsr.export.mailAllowed`)

Allow a requester to include messages in an export. Only messages held in this server's own cache are included; mail that stays on the upstream mail server is not.

<a id="dsr.export.mailFormat"></a>
### Mail format in exports (`dsr.export.mailFormat`)

mbox writes one file per folder; eml writes one file per message.

<a id="dsr.export.include.settings"></a>
### Export: settings (`dsr.export.include.settings`)

Include settings in an export.

<a id="dsr.export.include.identities"></a>
### Export: identities (`dsr.export.include.identities`)

Include identities in an export.

<a id="dsr.export.include.contacts"></a>
### Export: contacts (`dsr.export.include.contacts`)

Include contacts in an export.

<a id="dsr.export.include.calendars"></a>
### Export: calendars (`dsr.export.include.calendars`)

Include calendars in an export.

<a id="dsr.export.include.notes"></a>
### Export: notes (`dsr.export.include.notes`)

Include notes in an export.

<a id="dsr.export.include.rules"></a>
### Export: filters and rules (`dsr.export.include.rules`)

Include filters and rules in an export.

<a id="dsr.export.include.sessions"></a>
### Export: sessions, devices and sign-in history (`dsr.export.include.sessions`)

Include sessions, devices and sign-in history in an export.

<a id="dsr.export.include.consent"></a>
### Export: consent records (`dsr.export.include.consent`)

Include consent records in an export.

<a id="dsr.export.include.audit"></a>
### Export: audit entries about the person (`dsr.export.include.audit`)

Include audit entries about the person in an export.

<a id="dsr.export.include.mailstate"></a>
### Export: tags, saved searches and sending records (`dsr.export.include.mailstate`)

Include tags, saved searches and sending records in an export.

<a id="dsr.export.include.tasks"></a>
### Export: tasks (`dsr.export.include.tasks`)

Include tasks in an export.

<a id="dsr.export.include.security"></a>
### Export: security records (`dsr.export.include.security`)

Include security records in an export.

<a id="dsr.export.include.integrations"></a>
### Export: connected accounts and webhooks (`dsr.export.include.integrations`)

Include connected accounts and webhooks in an export.

<a id="dsr.export.include.delegation"></a>
### Export: delegations and shared mailboxes (`dsr.export.include.delegation`)

Include delegations and shared mailboxes in an export.

<a id="dsr.export.include.usage"></a>
### Export: usage and quota records (`dsr.export.include.usage`)

Include usage and quota records in an export.

<a id="dsr.export.include.records"></a>
### Export: restrictions, retention rules and other records (`dsr.export.include.records`)

Include restrictions, retention rules and other records in an export.

<a id="dsr.export.maxMegabytes"></a>
### Export size cap (`dsr.export.maxMegabytes`)

Largest export in megabytes. Sections that would exceed it are left out and listed in the manifest.

<a id="dsr.export.format"></a>
### Export formats (`dsr.export.format`)

json writes JSON files. jsonCsv also writes CSV files for list data.

<a id="dsr.export.encrypt"></a>
### Seal exports at rest (`dsr.export.encrypt`)

Store built exports encrypted with the server key until they are downloaded or expire.

<a id="dsr.download.linkMinutes"></a>
### Download link lifetime (`dsr.download.linkMinutes`)

Minutes a download link works after it is created. The export itself is kept for the data export download window.

<a id="dsr.download.singleUse"></a>
### Single-use download link (`dsr.download.singleUse`)

A download link stops working after it has been used once.

<a id="dsr.retention.completedDays"></a>
### Finished request retention (`dsr.retention.completedDays`)

Days a finished request and its trail are kept before they are deleted. Default 1825.

<a id="dsr.notify.admins"></a>
### Record new requests for admins (`dsr.notify.admins`)

Record each new request as a security event in the audit log, where admins and alert sinks see it.

<a id="dsr.notify.requester"></a>
### Progress messages to the requester (`dsr.notify.requester`)

Put a message in the requester's inbox when a request changes state.

<a id="dsr.contact.name"></a>
### Data protection contact name (`dsr.contact.name`)

Name shown to users on the data requests page.

<a id="dsr.contact.email"></a>
### Data protection contact address (`dsr.contact.email`)

E-mail address shown to users on the data requests page.

<a id="dsr.contact.url"></a>
### Data protection contact page (`dsr.contact.url`)

Link shown to users on the data requests page.

<a id="policy.publicPages"></a>
### Public policy pages (`policy.publicPages`)

Serve the generated privacy policy at /privacy and cookie policy at /cookies-policy without sign-in.

<a id="policy.autoVersion"></a>
### Automatic policy versions (`policy.autoVersion`)

Record a new policy version when a setting the policy describes changes. Off: changes wait for Publish.

<a id="policy.reconsentOnChange"></a>
### Ask for cookie consent again on a new policy version (`policy.reconsentOnChange`)

Raise the cookie policy version when a new policy version is recorded, so visitors are asked again (needs cookies.repromptOnVersion).

<a id="policy.controller.name"></a>
### Controller name (`policy.controller.name`)

Name of the organisation that decides why and how data is processed, shown in the privacy policy.

<a id="policy.controller.address"></a>
### Controller address (`policy.controller.address`)

Postal address of the controller, shown in the privacy policy.

<a id="policy.legalBases"></a>
### Legal bases (`policy.legalBases`)

The legal bases you rely on, in your own words, shown in the privacy policy.

<a id="policy.hosting.provider"></a>
### Hosting provider (`policy.hosting.provider`)

Who hosts the data and where, shown in the privacy policy.

<a id="policy.hosting.transfers"></a>
### Transfers outside the hosting country (`policy.hosting.transfers`)

Any transfers of data to other countries and the safeguards you use, shown in the privacy policy.

<a id="policy.supervisoryAuthority"></a>
### Supervisory authority (`policy.supervisoryAuthority`)

The authority users may complain to, shown in the privacy policy.

<a id="dpia.suggest"></a>
### Suggest impact assessments (`dpia.suggest`)

List a suggested impact assessment when the assistant, open tracking or analytics is enabled and none exists.

<a id="dpia.reviewMonths"></a>
### Impact assessment review interval (`dpia.reviewMonths`)

Months until the review date set when an assessment is approved.

<a id="dpia.reminderDays"></a>
### Impact assessment reminder window (`dpia.reminderDays`)

Days before the review date that an assessment is listed as due.

<a id="dsr.onBehalf.allowed"></a>
### Requests on behalf of a user (`dsr.onBehalf.allowed`)

Allow an administrator to file a request for a user, for example one received by post.

<a id="dsr.rateLimit.perDay"></a>
### Requests per person per day (`dsr.rateLimit.perDay`)

The most requests one person can file in 24 hours.

<a id="dsr.legalHold.subjects"></a>
### Legal holds (`dsr.legalHold.subjects`)

Addresses, or @domain entries, whose erasure is blocked. An erasure request for them is kept in the queue as blocked until the entry is removed.

<a id="scrub.enabled"></a>
### Person scrub (`scrub.enabled`)

Allows the Scrub person action and the scrub that can follow an erasure. Switched off, neither runs.

<a id="scrub.pseudonymAlgorithm"></a>
### Pseudonym length (`scrub.pseudonymAlgorithm`)

How the keyed pseudonym that replaces an identifier is made: HMAC-SHA256 under the current key generation, cut to 16 or 32 hex characters. The same person always gets the same pseudonym under one generation, so history can still be correlated; the address cannot be recovered without the key.

<a id="scrub.includeLogs"></a>
### Scrub log files (`scrub.includeLogs`)

A scrub also rewrites the identifier in `mailwoman.log` and its rotations, compressed ones included.

<a id="scrub.autoRunOnErasure"></a>
### Scrub after erasure (`scrub.autoRunOnErasure`)

A completed erasure also replaces the person's identifiers in audit history and logs with the pseudonym. Off by default: without it, audit entries are kept as written for the audit retention period.

<a id="scrub.keyRetentionDays"></a>
### Pseudonym key retention (`scrub.keyRetentionDays`)

Days a pseudonym key is kept after it is rotated out. 0 keeps it. Once a key is deleted, pseudonyms made with it can no longer be recomputed, and erasure tombstones made with it can no longer be replayed after a restore.

<a id="backup.propagateErasure"></a>
### Replay erasures on restore (`backup.propagateErasure`)

A restore replays the erasure tombstones that are newer than the backup, so people erased since the backup was taken are removed again.

<a id="backup.tombstoneRetentionDays"></a>
### Erasure tombstone retention (`backup.tombstoneRetentionDays`)

Days an erasure tombstone is kept. 0 keeps them forever. A backup older than this retention may contain people whose tombstone has been removed.

<a id="dsr.text.intro"></a>
### Data requests introduction (`dsr.text.intro`)

Text shown above the request form. One value per language.

<a id="dsr.text.confirmation"></a>
### Confirmation message text (`dsr.text.confirmation`)

Text added to the confirmation message. One value per language.

<a id="dsr.text.completion"></a>
### Completion message text (`dsr.text.completion`)

Text added to the message sent when a request is completed. One value per language.

<a id="breach.enabled"></a>
### Breach register (`breach.enabled`)

Switches the register and the notice clock on.

<a id="breach.noticeHours"></a>
### Hours to notify the authority (`breach.noticeHours`)

Hours from becoming aware to the authority notice. The usual window is 72.

<a id="breach.reminders.hours"></a>
### Reminder times (`breach.reminders.hours`)

Hours before the deadline that raise a reminder, for example 6, 24 and 48.

<a id="breach.reminders.overdueRepeatHours"></a>
### Overdue repeat (`breach.reminders.overdueRepeatHours`)

Hours between reminders once the deadline has passed. 0 reminds once.

<a id="breach.authority.name"></a>
### Supervisory authority (`breach.authority.name`)

Name printed on the authority notice.

<a id="breach.authority.url"></a>
### Authority notification page (`breach.authority.url`)

Address of the authority's notification page.

<a id="breach.authority.contact"></a>
### Authority contact (`breach.authority.contact`)

Contact details of the authority.

<a id="breach.dpo.name"></a>
### Data protection contact name (`breach.dpo.name`)

Name given as the contact point in notices.

<a id="breach.dpo.email"></a>
### Data protection contact email (`breach.dpo.email`)

Address given as the contact point in notices.

<a id="breach.dpo.phone"></a>
### Data protection contact phone (`breach.dpo.phone`)

Phone number given in notices.

<a id="breach.template.subject"></a>
### Message subject (`breach.template.subject`)

Subject of the message to people affected, per language.

<a id="breach.template.body"></a>
### Message text (`breach.template.body`)

Text of the message to people affected, per language.

<a id="breach.notify.audit"></a>
### Record notices in the audit log (`breach.notify.audit`)

Reminders and detections become security events.

<a id="breach.notify.webhookUrls"></a>
### Webhook addresses (`breach.notify.webhookUrls`)

Addresses told about reminders and messages. Treat them as secrets; each call is signed.

<a id="breach.notify.operatorAddresses"></a>
### Operator mailboxes (`breach.notify.operatorAddresses`)

Local mailbox addresses that receive reminders in their own inbox.

<a id="breach.subjects.inApp"></a>
### Notice in the person's account (`breach.subjects.inApp`)

Show the message inside the person's account.

<a id="breach.subjects.inbox"></a>
### Message to the person's mailbox (`breach.subjects.inbox`)

Deliver the message to the person's own mailbox.

<a id="breach.subjects.webhook"></a>
### Also send to webhooks (`breach.subjects.webhook`)

Send the message text to the webhook addresses too.

<a id="breach.retention.years"></a>
### Register retention in years (`breach.retention.years`)

Years a closed incident stays in the register.

<a id="breach.auto.enabled"></a>
### Automations (`breach.auto.enabled`)

Open draft incidents from detections.

<a id="breach.auto.startClock"></a>
### Draft clock (`breach.auto.startClock`)

Start the clock when the draft opens, or only when it is confirmed.

<a id="breach.auto.assignee"></a>
### Assign drafts to (`breach.auto.assignee`)

Who a draft is assigned to.

<a id="breach.auto.escalateAfterHours"></a>
### Escalate after hours (`breach.auto.escalateAfterHours`)

Hours a draft waits before it is escalated. 0 never escalates.

<a id="breach.auto.escalateTo"></a>
### Escalate to (`breach.auto.escalateTo`)

Who an escalated draft is assigned to.

<a id="breach.auto.windowMinutes"></a>
### Counting window in minutes (`breach.auto.windowMinutes`)

Minutes over which a rule counts events.

<a id="breach.auto.theft.threshold"></a>
### Session theft alerts (`breach.auto.theft.threshold`)

Alerts in the window that open a draft. 0 is off.

<a id="breach.auto.credentialStuffing.threshold"></a>
### Sign-in spray or spike (`breach.auto.credentialStuffing.threshold`)

Events in the window that open a draft. 0 is off.

<a id="breach.auto.massForward.threshold"></a>
### Forwarding rules in bulk (`breach.auto.massForward.threshold`)

Events in the window that open a draft. 0 is off.

<a id="breach.auto.roleEscalation.threshold"></a>
### Administrator role changes (`breach.auto.roleEscalation.threshold`)

Changes in the window that open a draft. 0 is off.

<a id="breach.auto.exportVolume.threshold"></a>
### Unusual exports (`breach.auto.exportVolume.threshold`)

Exports in the window that open a draft. 0 is off.

<a id="breach.auto.auditChain.threshold"></a>
### Audit chain failures (`breach.auto.auditChain.threshold`)

Failures that open a draft. 0 is off.

<a id="breach.auto.backupAnomaly.threshold"></a>
### Backup or restore failures (`breach.auto.backupAnomaly.threshold`)

Failures in the window that open a draft. 0 is off.

<a id="breach.auto.dsrExport.threshold"></a>
### Many data request exports (`breach.auto.dsrExport.threshold`)

Exports in the window that open a draft. 0 is off.

<a id="compose.feature"></a><a id="compose.feature.*"></a>
### Composer features (`compose.feature.*`)

Switches one composer control on or off, per feature id (for example `layout.columns`). Default on. An administrator can set it for everyone, per domain or per user, and lock it so users cannot change it. Users switch features off in Settings > Compose > Composer features.

<a id="compose.insert.maxInlineImageMB"></a>
### Largest inline picture (`compose.insert.maxInlineImageMB`)

Pictures larger than this many MB (1 to 50, default 10) are not placed in the message body by the composer's Picture from file dialog; they can still be attached. Administrators can set or lock it globally, by domain or per user.

<a id="compose.insert.imageResizeDefault"></a>
### Picture size preset (`compose.insert.imageResizeDefault`)

The size the Picture from file dialog starts with: `original`, `large` (1600 px) or `medium` (1024 px). Default `large`. Users can still pick another size per insert unless an administrator locks the default.

<a id="compose.layout.defaultFont"></a>
### New message font (`compose.layout.defaultFont`)

The starting family, size, colour, and style for new rich-text or HTML messages. An empty value follows Mailwoman's automatic font defaults. Existing saved family, size, and colour choices still apply.

<a id="compose.layout.replyFont"></a>
### Reply and forward font (`compose.layout.replyFont`)

The starting font for the text the user adds to a reply or forward. An empty value inherits the new message font. Clear **Use the new-message font** and leave all four fields automatic to use Mailwoman's automatic defaults for replies.

<a id="compose.layout.plainTextFont"></a>
### Plain-text font (`compose.layout.plainTextFont`)

The font Mailwoman uses to compose and read plain text. The message carries the original plain text, so recipients use their own reader's font.

Administrators can set or lock each profile independently at server or domain scope. The console edits each profile with font controls. The API accepts `family|size px|colour|style`, with optional fields and a font size from 8 to 128 CSS pixels. The controls show size in points.

<a id="compose.replyTo.show"></a>
### Reply-To row (`compose.replyTo.show`)

Whether the composer shows the Reply-To row: only when an identity or the original message has one, always, or never.

<a id="compose.replyTo.allowOverride"></a>
### Allow changing Reply-To (`compose.replyTo.allowOverride`)

When off, the Reply-To of the identity is used as it is and users cannot edit or remove it. The server enforces it: a message whose Reply-To is not one of the addresses the sending identity already carries is refused with `replyToNotAllowed` (HTTP 403).

<a id="compose.sentFolder.mode"></a>
### Sent copy: folder rule (`compose.sentFolder.mode`)

Where the copy of a sent message goes: the normal Sent folder, one fixed folder, by recipient domain, by identity, or by subject rules.

<a id="compose.sentFolder.fixedId"></a>
### Sent copy: fixed folder (`compose.sentFolder.fixedId`)

Folder role or id used when the rule is "fixed folder".

<a id="compose.sentFolder.perIdentity"></a>
### Sent copy: folder per identity (`compose.sentFolder.perIdentity`)

One identity=folder pair per line. Used when the rule is "by identity".

<a id="compose.sentFolder.rules"></a>
### Sent copy: rules (`compose.sentFolder.rules`)

One rule per line, domain:example.com=folder or subject:text=folder. The first match wins.

<a id="compose.sentFolder.skipCopy"></a>
### Sent copy: do not save (`compose.sentFolder.skipCopy`)

Never keep a copy of a sent message. An administrator can force this on or off. When the effective value is on, the server replaces the sent-copy instructions of every submission with "destroy after sending", whatever the client asked for.

<a id="compose.headers.allowAutoSubmitted"></a>
### Allow Auto-Submitted (`compose.headers.allowAutoSubmitted`)

Lets users set Auto-Submitted (RFC 3834) on a message. Off by default: it tells other systems not to reply.

<a id="compose.headers.allowThreadingEdit"></a>
### Allow editing threading headers (`compose.headers.allowThreadingEdit`)

Lets users edit In-Reply-To and References, or start a new thread from a reply. The server enforces it: an `In-Reply-To`, `References` or `Message-ID` set as a custom header is refused with `headerNotAllowed` unless this is on; the threading of an ordinary reply is not affected.

<a id="compose.headers.allowCustom"></a>
### Allow custom headers (`compose.headers.allowCustom`)

Lets users add their own headers (up to 20, names checked, protected headers refused).

<a id="compose.headers.allowReturnReceiptTo"></a>
### Allow Return-Receipt-To (`compose.headers.allowReturnReceiptTo`)

Lets users request receipts with the legacy Return-Receipt-To header. Off by default.

<a id="compose.headers.forced"></a>
### Forced headers (`compose.headers.forced`)

One Name=value pair per line, added to every message sent from the domain and replacing the user's value. Protected headers are refused.

<a id="mail.expiry.hideExpired"></a>
### Expired messages (`mail.expiry.hideExpired`)

What to do with a message whose Expires date has passed: nothing (`off`), show it dimmed (`dim`), suggest archiving it in the reader (`archive-suggestion`), or leave it out of message lists (`hide`). `dim`, `archive-suggestion` and `hide` also dim (or, for `hide`, drop) the expired rows in the message list; the list asks for the Expires headers only while the setting is on, so `off` costs nothing. The reader still opens a hidden message from a link or search result, and the folder's message count includes it.
<a id="mail.badge.headers"></a>
### Header badges (`mail.badge.headers`)

Show a badge in the reader for the Expires, Reply-By, Sensitivity and Supersedes headers of a message.
<a id="compose.styles.maxCustom"></a>
### Custom styles limit (`compose.styles.maxCustom`)

Most custom styles a user can keep in the composer's Styles gallery (0 to 100, default 20). 0 turns "Create style from selection" off. Overriding a built-in style does not count.

<a id="compose.styles.defaultSet"></a>
### Style set (`compose.styles.defaultSet`)

The look of the Styles gallery: `default`, `modern`, `classic` or `compact`. Users can switch set in the gallery unless an administrator locks it.

<a id="compose.styles.custom"></a>
### Custom styles (`compose.styles.custom`)

A user's own styles as JSON, written by the Styles gallery. It is a user value and has no administrator form.

<a id="serverText"></a><a id="serverText.*"></a>
### Server text (`serverText.*`)

Applied to account notices: `serverText.alert-<kind>-subject`, `-description` and `-guidance` override the bundled text for their domain. Other ids are not looked up.

Text the server writes into mail and notifications, per language and domain.

<a id="sieve.maxScriptBytes"></a>
### Maximum filter script size (`sieve.maxScriptBytes`)

Maximum bytes per Sieve script; default 65,536, range 1–1,048,576.

<a id="sieve.maxScripts"></a>
### Maximum saved filter scripts (`sieve.maxScripts`)

Maximum scripts per account; default 5, range 1–100.

<a id="sieve.maxRedirects"></a>
### Maximum redirects (`sieve.maxRedirects`)

Maximum redirect commands per script; default 4, range 0–100.

<a id="sieve.vacationAllowed"></a>
### Vacation actions (`sieve.vacationAllowed`)

Allow vacation commands when the backend supports them. Disabled by default.

<a id="sieve.allowedExtensions"></a>
### Allowed filter extensions (`sieve.allowedExtensions`)

Optional list of lowercase extension names, at most 128 names of 64 bytes each.
Unset adds no policy restriction; backend support and all other limits still apply.

<a id="cap.sieve.raw_edit"></a>
### Raw filter editing (`cap.sieve.raw_edit`)

Allow editing Sieve source. Disabled by default.

<a id="cap.sieve.forward_external"></a>
### External forwarding (`cap.sieve.forward_external`)

Allow scripts to forward outside the account's domain. Disabled by default;
saving with this permission also requires recent verification. These seven
settings support global, domain and administrator-set account values. Mailbox
users cannot override them.

## Session and factor policy

<a id="session.maxConcurrent"></a>
`session.maxConcurrent` limits sessions per account to 1–100 (default 10).
Oldest sessions are revoked when a successful sign-in exceeds the cap.
<a id="session.idleSecs"></a>
`session.idleSecs` is 60–604800 seconds (default 604800: seven days). Opening or
using mail renews this inactivity window. Background polling does not.
<a id="session.absoluteSecs"></a>
`session.absoluteSecs` is an integer from 0 to 1296000 seconds (up to 15
days), default 0; 0 means no fixed cutoff. The default is a rolling session; administrators can enforce
an absolute limit regardless of use. Deployment timeout limits also apply;
the shorter nonzero absolute limit wins. Persisted timestamps survive restarts,
and renewal preserves the original authentication time. Browser cookies persist
for the remaining permitted window and are refreshed on foreground activity.
Explicit stored policy values are preserved when upgrading.
<a id="session.persistAcrossRestarts"></a>
`session.persistAcrossRestarts` defaults to true. Off ends every stored mailbox,
app and console session when the server starts. See [Sessions and server
restarts](sessions.md).
<a id="session.lastActivityFlushSeconds"></a>
`session.lastActivityFlushSeconds` is 0–300 seconds (default 15): the most often a
session's last-seen time is written. It does not change the idle or absolute limits.
<a id="server.shutdownGraceSeconds"></a>
`server.shutdownGraceSeconds` is 1–120 seconds (default 30): how long a stopping
server lets in-flight requests finish. `MW_HTTP_SHUTDOWN_TIMEOUT_MS` overrides it.
<a id="server.http.maxConnections"></a>
`server.http.maxConnections` is 16–65536 or Auto (default): open HTTP connections
one server process accepts, WebSockets included. Auto is derived at start from the
open-file limit and memory (see [Connection limits](../deploy/connection-limits.md)).
A change applies to new connections. A value above the open-file safety bound of the
machine is held to it. `MW_HTTP_MAX_CONNECTIONS` wins when set.
<a id="server.http.maxRequests"></a>
`server.http.maxRequests` is 1–16384 or Auto (default): requests in progress at once.
Raising applies at once, lowering as requests finish. A value above the memory safety
bound is held to it. `MW_HTTP_MAX_REQUESTS` wins when set.
<a id="server.http.http2MaxStreams"></a>
`server.http.http2MaxStreams` is 1–128 or Auto (default, an eighth of the request
limit, 32 to 100): HTTP/2 streams per connection, for new connections.
`MW_HTTP2_MAX_STREAMS` wins when set.
<a id="server.http.requestQueueMs"></a>
`server.http.requestQueueMs` is 0–2000 milliseconds (default 200): how long a request
waits for a slot at the request limit before `503`. 0 refuses at once.
`MW_HTTP_REQUEST_QUEUE_MS` wins when set.
<a id="server.http.requestQueueMax"></a>
`server.http.requestQueueMax` is 1–65536 or Auto (default, the request limit):
requests that may wait at once. `MW_HTTP_REQUEST_QUEUE_MAX` wins when set.
<a id="server.http.adaptiveConcurrency"></a>
`server.http.adaptiveConcurrency` (default false): lower the request limit while
requests slow down, never above the request limit. `MW_HTTP_ADAPTIVE_CONCURRENCY` wins
when set.
<a id="server.http.adaptiveFloor"></a>
`server.http.adaptiveFloor` is 1–16384 or Auto (default, 256 or 16 per CPU): the
lowest limit the adaptive mode sets.
<a id="server.http.raiseOpenFileLimit"></a>
`server.http.raiseOpenFileLimit` (default true): at start, raise the soft open-file
limit to the hard limit when the connection limit is Auto. Restart required.
`MW_HTTP_RAISE_OPEN_FILES` wins when set.
<a id="twofa.rememberDays"></a>
`twofa.rememberDays` is 0–90 days (default 0, disabled).
<a id="twofa.passkeysEnabled"></a>
`twofa.passkeysEnabled` defaults to true.
<a id="twofa.required"></a>
`twofa.required` defaults to false.
<a id="twofa.passkeyAttachment"></a>
`twofa.passkeyAttachment`: `any` (default), `platform` or `cross-platform`.
Which authenticators can hold a mailbox passkey. The browser reports it; it is
not signed by the authenticator.
<a id="twofa.passkeyUserVerification"></a>
`twofa.passkeyUserVerification`: `required`, `preferred` (default) or
`discouraged`. With `required` a registration or sign-in without the signed UV
flag is refused.
<a id="twofa.passkeyResidentKey"></a>
`twofa.passkeyResidentKey`: `required`, `preferred` or `discouraged` (default).
In engine mode passkeys are always discoverable and user-verified, because they
also sign in without a password.
<a id="twofa.passkeyLegacy"></a>
`twofa.passkeyLegacy`: `allow` (default) keeps passkeys added before a stricter
policy working and asks the user to replace them; `refuse` refuses them with a
message.
<a id="twofa.lastFactorRemoval"></a>
`twofa.lastFactorRemoval`: `allow` (default) or `block`, for a removal that
would leave an account with no passkey and no authenticator app. With `block`
the user cannot remove the last one and is asked to add another sign-in method
first; recovery codes do not count. Where two-factor authentication is
required, the last factor is kept whatever this says. The earlier value
`requireRecoveryCodes` is read and accepted as `block` (migration 0074
rewrites stored rows). See
[Removing the last factor](security-center.md#two-factor-sign-in-requirements).

These eleven settings support global, domain, group, profile and
administrator-set account policy, without user overrides.

## Reader privacy

<a id="privacy.remoteContent"></a>
`privacy.remoteContent`: `block`, `ask` (default), `proxy`, or `direct`.
<a id="privacy.trackers"></a>
`privacy.trackers` defaults to true.
<a id="privacy.cleanLinks"></a>
`privacy.cleanLinks` defaults to true. These three support global, domain and user settings.
<a id="links.trustedDomains"></a>
`links.trustedDomains`: up to 100 exact link domains (default empty). A message
link whose host is on the list opens straight from Review links, without the
destination step. Entries are lowercase ASCII (A-label) names of at least two
labels, with no scheme, path, port, wildcard or IP address; the web app
normalizes case and international names before it saves. Plain-HTTP links and
links to an IP address are always reviewed. An unlocked user list replaces the
inherited list ("Trust <host>" in Review links copies the inherited entries
first).
<a id="links.trustedSubdomains"></a>
`links.trustedSubdomains` defaults to false: only the exact domain is trusted.
When true, a name ending in `.<entry>` is trusted as well; matching is always on
a label boundary, so `example.com` never trusts `evilexample.com` or
`example.com.evil.test`. Both keys support global, domain and user settings;
lock them to keep users from changing the list or the switch.
<a id="privacy.maxBytes"></a>
`privacy.maxBytes`: 65536–8388608 bytes, default 8388608.
<a id="privacy.cacheBytes"></a>
`privacy.cacheBytes`: 0–1073741824 bytes, default 33554432.
<a id="privacy.imageLatencyTracking"></a>
`privacy.imageLatencyTracking`: on or off, default on. Records the image proxy's speed (median, p95, p99, maximum and count, per outcome and per phase) in fixed log-scale histogram buckets, one set per minute for 24 hours, in memory. Only bucket counts are kept: no URLs, hosts, accounts or messages. The history is per server process and resets on restart. A change applies from the next image request; turning it off stops new recording and leaves the recorded figures readable.
<a id="privacy.ratePerMin"></a>
`privacy.ratePerMin`: 10–60000 replenished fetch tokens per account per minute, default 1200 (20 per second; the fixed refill in manual rate mode). The separate burst allowance permits a large message to start without waiting for one minute of refill.

Remote image fetch limits. Every image the server fetches for the reader is
bounded in time, in redirects and in how many run at once. An image that exceeds
a bound shows a small placeholder with its alt text in its own box; the failure is
remembered for `privacy.negativeCacheTtlSecs` (10 seconds by default) so they are not retried in a loop. Queue-capacity failures are retryable and are not negatively cached. **Retry images** clears the affected failures and fetches those references again.

<a id="privacy.fetchConnectTimeoutMs"></a>
`privacy.fetchConnectTimeoutMs`: 500–30000 ms, default 5000. Opening the TCP
connection and the TLS handshake (through an egress route: reaching the proxy,
its tunnel and the origin's TLS handshake). Five seconds is two or three round
trips even on a slow link, plus one lost-packet retransmission.
<a id="privacy.fetchHeadersTimeoutMs"></a>
`privacy.fetchHeadersTimeoutMs`: 500–60000 ms, default 10000. From the start of a
request until the response headers arrive; covers an image CDN fetching from its
origin.
<a id="privacy.fetchIdleTimeoutMs"></a>
`privacy.fetchIdleTimeoutMs`: 500–60000 ms, default 10000. The longest pause
between two parts of the body, so a stalled download stops without waiting for
the total.
<a id="privacy.fetchTotalTimeoutMs"></a>
`privacy.fetchTotalTimeoutMs`: 1000–120000 ms, default 20000. The network budget covers DNS, every redirect and the response body. Queue waiting has its own `privacy.fetchQueueTimeoutMs` allowance (default 60000 ms). The overall original deadline is the queue, network and `privacy.imageDecodeTimeoutMs` budgets combined; it bounds queueing, network work, pipeline processing and decoding; a phase never receives a fresh queue allowance. Network work remains capped by its own configured total and phase timeouts.
<a id="privacy.maxRedirects"></a>
`privacy.maxRedirects`: 0–10, default 3. Each redirect is resolved and checked
against the same address rules as the first request (private, loopback,
link-local and metadata ranges, and IPv6 forms that embed them such as NAT64,
6to4, Teredo and ISATAP).
<a id="privacy.maxConcurrentPerMessage"></a>
`privacy.maxConcurrentPerMessage`: 1–128, default 30. Further images of the message wait for a slot within the queue budget.
<a id="privacy.maxConcurrentPerAccount"></a>
`privacy.maxConcurrentPerAccount`: 1–256, default 128, across all open messages and tabs of one account. Server-wide network and pipeline ceilings apply on top.

The network, queue, concurrency, rate and cache controls are global, hot settings. Timeouts are logged at debug level with the
phase that fired and the elapsed time, never the image address.
<a id="privacy.imageConcurrencyMode"></a>
`privacy.imageConcurrencyMode` is a global, hot enum: `auto` (default), `conservative`, `balanced`, `throughput`, or `manual`. Admin › Privacy offers Automatic, Low resource, Balanced, High throughput and Manual in one themed selector. Applying a profile writes this enum once with an ETag; it never rewrites the numeric settings. A stale or refused write leaves the selected choice available for review and retry.

Adaptive sizing is on by default. Automatic and the three named presets use available CPU/container-memory information, the numeric ceilings below and preset safety caps. They also account for each message's approved image count. The runtime summary reports real instance resource observations, effective limits, numeric ceilings and active network/pipeline/decode/queue counts; unknown memory observations are shown as unavailable. Its effective per-message value is an instance upper bound: an individual message uses at most that bound or its approved image count, whichever is smaller. Manual uses the numeric ceilings directly. The defaults allow ceilings of 30 per message, 128 per account and globally, 128 processing pipelines, and 10 decoders; adaptive modes can select lower effective values for the current instance.

Active or queued work is re-evaluated every five seconds without requiring an open admin page. Linux sizing honors CPU affinity, fractional cgroup quotas and ancestor memory limits/headroom; Windows uses available CPU capacity and physical memory. Decoder admission reserves the sandbox's full 512 MiB bound as well as fetched-image buffers. Retry subsets retain the message's larger approved count. Hot reductions drain existing permits, and hot increases can wake the already queued batch.

Additional parallelism and cache controls are available in Admin › Privacy › Remote image fetching, with links to the policy editors:

| Setting | Default | Range | Meaning |
| --- | ---: | --- | --- |
| <a id="privacy.imageDecodeTimeoutMs"></a>`privacy.imageDecodeTimeoutMs` | 20000 ms | 1000–60000 ms | Time allowed for a sandboxed image decode after fetching. Large photos can take longer than 10 seconds. A decoded raster over 15 MiB uses a smaller display copy to fit the PNG output limit. The original attachment stays unchanged. |
| <a id="privacy.maxConcurrentGlobal"></a>`privacy.maxConcurrentGlobal` | 128 | 1–256 | Active remote image network requests in this process. |
| <a id="privacy.maxConcurrentPipeline"></a>`privacy.maxConcurrentPipeline` | 128 | 1–256 | Admitted image pipelines, retained through decode and cache publication. |
| <a id="privacy.maxConcurrentDecodes"></a>`privacy.maxConcurrentDecodes` | 10 | 1–16 | CPU image decodes running simultaneously. |
| <a id="privacy.maxQueuedRequests"></a>`privacy.maxQueuedRequests` | 2048 | 16–16384 | Requests waiting for network or pipeline capacity; overflow remains retryable. |
| <a id="privacy.rateBurst"></a>`privacy.rateBurst` | 1024 | 1–12000 | Maximum per-account fetch tokens, replenished at `privacy.ratePerMin`; the fixed burst in manual rate mode. |
| <a id="privacy.imageRateMode"></a>`privacy.imageRateMode` | auto | auto, manual | Per-account image fetch rate sizing: auto scales burst and refill from replica capacity, queue load and message image count within the floors and ceilings; manual uses privacy.rateBurst and privacy.ratePerMin exactly |
| <a id="privacy.imageRateBurstFloor"></a>`privacy.imageRateBurstFloor` | 64 | 1–12000 | Lowest per-account burst allowance in automatic rate mode |
| <a id="privacy.imageRateBurstCeiling"></a>`privacy.imageRateBurstCeiling` | 2048 | 1–12000 | Highest per-account burst allowance in automatic rate mode |
| <a id="privacy.imageRateRefillFloor"></a>`privacy.imageRateRefillFloor` | 300 | 10–60000 | Lowest per-account refill, tokens per minute, in automatic rate mode |
| <a id="privacy.imageRateRefillCeiling"></a>`privacy.imageRateRefillCeiling` | 6000 | 10–60000 | Highest per-account refill, tokens per minute, in automatic rate mode |
| <a id="privacy.imageCacheMode"></a>`privacy.imageCacheMode` | auto | auto, manual | Remote image cache sizing: auto derives bytes, entries and lifetime from the memory left after decoder and pipeline reservations and the observed hit rate; manual uses privacy.cacheBytes, privacy.cacheEntries and privacy.cacheTtlSecs exactly |
| <a id="privacy.imageCacheBytesFloor"></a>`privacy.imageCacheBytesFloor` | 16777216 | 0–1073741824 | Smallest cache size in bytes in automatic cache mode |
| <a id="privacy.imageCacheBytesCeiling"></a>`privacy.imageCacheBytesCeiling` | 268435456 | 0–1073741824 | Largest cache size in bytes in automatic cache mode |
| <a id="privacy.cacheEntries"></a>`privacy.cacheEntries` | 4096 | 16–65536 | Most cached remote images; the fixed count in manual cache mode, the ceiling in automatic mode |
| <a id="privacy.cacheEntryBytes"></a>`privacy.cacheEntryBytes` | 4194304 | 65536–16777216 | Largest single re-encoded image kept in the cache, in bytes |
| <a id="privacy.imageCacheTtlFloorSecs"></a>`privacy.imageCacheTtlFloorSecs` | 300 | 0–86400 | Shortest cache lifetime in seconds in automatic cache mode, used on a low hit rate or under memory pressure |
| <a id="privacy.imageCacheTtlCeilingSecs"></a>`privacy.imageCacheTtlCeilingSecs` | 21600 | 0–86400 | Longest cache lifetime in seconds in automatic cache mode, used on a high hit rate with free memory |
| <a id="privacy.cacheTtlSecs"></a>`privacy.cacheTtlSecs` | 3600 s | 0–86400 s | Successful decoded-image reuse; zero disables reuse. |
| <a id="privacy.negativeCacheTtlSecs"></a>`privacy.negativeCacheTtlSecs` | 10 s | 0–300 s | Eligible upstream-failure reuse; zero disables it. |
| <a id="privacy.imageRamMaxMiB"></a>`privacy.imageRamMaxMiB` | 0 (no extra cap) | 0–1048576 MiB | Extra cap in MiB on the RAM tier of the image cache; zero leaves the automatic or manual cache size as the only limit. |
| <a id="privacy.imageDiskEnabled"></a>`privacy.imageDiskEnabled` | off | on, off | Keep re-encoded remote images on disk as a second cache tier behind the RAM tier; off by default. |
| <a id="privacy.imageDiskPath"></a>`privacy.imageDiskPath` | empty (a folder next to the database) | absolute path, at most 512 characters | Absolute directory for the image disk tier; empty uses an image-cache folder next to the database file. |
| <a id="privacy.imageDiskMode"></a>`privacy.imageDiskMode` | auto | auto, manual | Disk tier size: auto takes a tenth of the free space between the floor and ceiling; manual uses privacy.imageDiskMaxMiB exactly. |
| <a id="privacy.imageDiskMaxMiB"></a>`privacy.imageDiskMaxMiB` | 512 | 1–1048576 MiB | Disk tier size in MiB in manual disk mode. |
| <a id="privacy.imageDiskFloorMiB"></a>`privacy.imageDiskFloorMiB` | 64 | 0–1048576 MiB | Smallest disk tier size in MiB in automatic disk mode. |
| <a id="privacy.imageDiskCeilingMiB"></a>`privacy.imageDiskCeilingMiB` | 4096 | 0–1048576 MiB | Largest disk tier size in MiB in automatic disk mode. |
| <a id="privacy.imageDiskEntries"></a>`privacy.imageDiskEntries` | 16384 | 16–1048576 | Most images kept on disk; also bounds the in-memory index. |
| <a id="privacy.imageDiskEntryBytes"></a>`privacy.imageDiskEntryBytes` | 8388608 | 65536–67108864 | Largest single re-encoded image written to disk, in bytes. |
| <a id="privacy.imageDiskMinHits"></a>`privacy.imageDiskMinHits` | 1 | 0–100 | Hits an entry needs before an eviction from RAM writes it to disk instead of dropping it. |
| <a id="privacy.imageDiskWriteQueueMiB"></a>`privacy.imageDiskWriteQueueMiB` | 8 | 1–256 MiB | Bytes in MiB that may wait for the background disk writer; past it, evictions are dropped. |
| <a id="privacy.imageTtlStepSecs"></a>`privacy.imageTtlStepSecs` | 600 s | 0–86400 s | Base seconds added to an entry's remaining lifetime on each hit, scaled up with its decayed hit count; zero keeps every entry at the base lifetime. |
| <a id="privacy.imageTtlMaxSecs"></a>`privacy.imageTtlMaxSecs` | 86400 s | 60–2592000 s | Longest remaining lifetime in seconds an entry can accumulate through hits. |
| <a id="privacy.imageMaxAgeSecs"></a>`privacy.imageMaxAgeSecs` | 604800 s | 3600–7776000 s | Absolute age in seconds after which an entry is refetched no matter how often it is hit. |
| <a id="privacy.imageScoreHalfLifeSecs"></a>`privacy.imageScoreHalfLifeSecs` | 3600 s | 60–604800 s | Half-life in seconds of the hit count and recency used in the priority score. |
| <a id="privacy.imageScoreDemoteMilli"></a>`privacy.imageScoreDemoteMilli` | 300 (0.3) | 0–10000 | Priority score in thousandths below which a RAM entry may be demoted to disk. |
| <a id="privacy.imageScoreHysteresisPercent"></a>`privacy.imageScoreHysteresisPercent` | 50 % | 0–500 % | Percentage the promote threshold sits above the demote threshold, so entries do not flap between tiers. |
| <a id="privacy.imageContextOpenPercent"></a>`privacy.imageContextOpenPercent` | 200 % | 100–1000 % | Score weight in percent for images requested for a message that is open. |
| <a id="privacy.imageContextRecentPercent"></a>`privacy.imageContextRecentPercent` | 150 % | 100–1000 % | Score weight in percent for recently used images; background loads weigh 100. |
| <a id="privacy.imageAccountSharePercent"></a>`privacy.imageAccountSharePercent` | 50 % | 1–100 % | Largest share in percent of the RAM tier one account may fill while other accounts are present. |
| <a id="privacy.imageSweepSecs"></a>`privacy.imageSweepSecs` | 30 s | 5–3600 s | Seconds between background maintenance sweeps of the image cache. |
| <a id="privacy.imageSnapshotSecs"></a>`privacy.imageSnapshotSecs` | 300 s | 0–86400 s (0 turns snapshots off) | Seconds between atomic snapshots of the disk index; zero turns snapshots off and restarts read each file header instead. |
| <a id="privacy.imageSweepBatch"></a>`privacy.imageSweepBatch` | 256 | 16–8192 | Entries one maintenance sweep may expire, rescore or evict. |
| <a id="privacy.imageCacheStaleSecs"></a>`privacy.imageCacheStaleSecs` | 3600 s | 0–86400 s (0 turns it off) | Seconds past its freshness a cached image is still served at once while it is revalidated in the background with `If-None-Match` / `If-Modified-Since` (one revalidation per image, at most four at a time). A `304` renews the entry, a `200` replaces it, an error keeps the old copy. The origin's `Cache-Control` is honoured: `no-store` is not cached, `no-cache` and `max-age=0` are stale at once, `max-age` bounds freshness. |
| <a id="privacy.imageCacheMaxStaleSecs"></a>`privacy.imageCacheMaxStaleSecs` | 86400 s | 0–604800 s | Seconds past its freshness a cached image is kept to answer when the origin cannot be reached (a failed fetch or a remembered failure). Never below the window above. |
| <a id="privacy.imageResizeEnabled"></a>`privacy.imageResizeEnabled` | off | on / off | Scale oversized remote images down to the width the reader's frame asks for (320, 640, 960, 1280 or 1600 pixels, as a `w=` hint). The sandboxed decode is unchanged; the resize reads the sandbox's own PNG output. Animated GIF, APNG and animated WebP are served unscaled, and a resize that would not be smaller is dropped. A resized copy is cached separately from the full image. |
| <a id="privacy.imageResizeMaxWidth"></a>`privacy.imageResizeMaxWidth` | 1600 px | 320–1600 px | Widest image the resize produces; a frame asking for more gets this width. |
| <a id="privacy.imageResizeMaxPixels"></a>`privacy.imageResizeMaxPixels` | 4000000 | 100000–64000000 | Largest decoded image, in pixels, the resize will touch. The size is read from the image header before any pixel is decoded; a larger image is served unscaled. |

These limits are independent: increasing the account limit does not override the global network, pipeline or decoder ceiling. Higher decoder concurrency consumes more CPU and memory. Cached successes do not consume new network tokens. Every cache lookup still requires current authorization; setting TTL to zero does not weaken grants, tracker blocking, SSRF checks or egress routing.

### Image proxy cache tiers

All `privacy.image*` and `privacy.cache*` cache keys above form the **Image proxy** section of Admin › Settings. The cache has two tiers behind one in-memory index. Authentication, the display grant and the SSRF gate run before the cache is read, so an unauthenticated or ungranted request never touches either tier.

- **RAM tier** (small): sized by `privacy.imageCacheMode` and its floors and ceilings, further capped by `privacy.imageRamMaxMiB`.
- **Disk tier** (larger, off by default): `privacy.imageDiskEnabled`, with the directory in `privacy.imageDiskPath` (empty means an `image-cache` folder next to the database file). Size is automatic (a tenth of the usable space between `privacy.imageDiskFloorMiB` and `privacy.imageDiskCeilingMiB`, never more than half of it) or `privacy.imageDiskMaxMiB` exactly.
- Lookup is RAM, then disk, then the network. A disk hit above the promote threshold moves into RAM. A RAM eviction writes to disk only when the image has at least `privacy.imageDiskMinHits` hits and a score above the demote threshold. Writes happen in a background worker, never on a request.
- **Lifetime**: a cold image keeps the base lifetime (`privacy.imageCacheTtlFloorSecs` to `privacy.imageCacheTtlCeilingSecs` in automatic mode, `privacy.cacheTtlSecs` in manual mode). Each hit adds `privacy.imageTtlStepSecs` times one plus the log of the decayed hit count to the remaining lifetime, capped by `privacy.imageTtlMaxSecs` and never past `privacy.imageMaxAgeSecs` from creation. At the maximum age the image is fetched again: the fetch path keeps no upstream `ETag` or `Last-Modified`, so conditional revalidation is not available.
- **Priority score**: value per byte, `(0.2 + ln(1 + hits)) * (0.25 + 0.75 * recency) * context / (1 + size / 32 KiB)`, with hits and recency halving every `privacy.imageScoreHalfLifeSecs`. A request that names a message weighs `privacy.imageContextOpenPercent` (`privacy.imageContextRecentPercent` after ten idle minutes); one that names none weighs 100. The server cannot tell a prefetch from a read beyond that. Placement uses `privacy.imageScoreDemoteMilli` and a promote threshold `privacy.imageScoreHysteresisPercent` above it. `privacy.imageAccountSharePercent` caps one account's share of RAM while other accounts use the cache.
- **Index**: every entry, in either tier, has one in-memory record (tier, size, expiry, last use, hits, `ETag`, file name). A lookup that misses costs a hash and a map probe and no disk access. At start the index is rebuilt by a bounded directory scan; the atomic snapshot written every `privacy.imageSnapshotSecs` supplies hit counts and extended lifetimes for files whose sizes still match. A file that disappears is dropped from the index on the next read. Index records count against the RAM tier.
- **Files**: one file per image, named by a 128-bit hash of the route and URL (the URL is never written), written under a temporary name and renamed, mode 0600 in a directory created 0700 on Unix. Only the cache's own files are ever deleted: leftover temporary files, expired, over-age, truncated or corrupt images and the snapshot. Other files in the directory are left alone.
- **Failures**: a missing, full or read-only directory turns the disk tier off for 30 seconds at a time and the cache keeps serving from RAM; no request fails because of it. The readout shows the reason.

The disk tier needs a writable path. The container images run as a non-root user with `/data` as the volume, and the hardened overlay makes the rest of the filesystem read-only. Nothing is written to disk unless `privacy.imageDiskEnabled` is on. To use it, either leave `privacy.imageDiskPath` empty, which uses `/data/image-cache` on the existing volume, or mount a dedicated writable volume (for example at `/cache/images`) and set the path to it. Admin › Settings › Image proxy shows the configured and effective values, per-tier size, entries, hit rate, hot and cold counts and promotions per minute.

<a id="privacy.imageRetryAttempts"></a>
<a id="privacy.imageRetryDelayMs"></a>
Automatic retry preferences support global/domain/user defaults and administrator locks. `privacy.imageRetryAttempts` is 0–8 (default 3); zero leaves manual retry available. `privacy.imageRetryDelayMs` is 500–60000 ms (default 5000). Users configure these under Settings › Privacy; the delay is shown in seconds. Remote-image retries start after the current frame settles and target only server-identified temporary failures. Permanent remote-image policy, type and size refusals are not retried automatically. The message frame never independently retries external image URLs. Inline message parts, whose HTTP status is unavailable inside the isolated frame, use a bounded fallback with the same effective retry count and delay; setting the count to zero also cancels their scheduled retries immediately. Policy changes update the authenticated frame port without reloading the message.

The reader follows the effective server queue-plus-fetch-plus-decode budget, with a five-second notification grace. It never cancels browser image fetches because a notification expires. Live authenticated frame progress remains available afterwards, and a late completion refreshes retry references once without restarting continuous polling. Switching accounts or messages discards stale results.

<a id="privacy.allowDirect"></a>
`privacy.allowDirect` defaults to false; direct loading also requires the account capability.

<a id="cap.remote_content.direct"></a>
`cap.remote_content.direct` defaults to false and is assigned by administrators.
Direct image loading requires both this permission and `privacy.allowDirect`.
These four resource and deployment limits are global settings.

The reader reports HTML tracker detections separately from remote images that
the server decoded and replaced. The latter counts distinct image URLs for the
current session and message over the signed URL's one-hour lifetime. These
counts are held in memory, can reset after restart or eviction, and retain at
most 256 URLs per message across 1024 recent messages. A saturated count is
shown as a lower bound. They do not count images loaded directly by the browser.

## Feature and integration permissions

These administrator-only settings use the same global, domain, profile, group,
and per-user policy chain. Capability defaults are true except custom CSS and
backgrounds. Broader locks win. The feature catalogue distinguishes enforced,
token-acquisition-only, and pending controls; a defined key alone does not mean
every integration path is governed.

Individual UI-plugin keys use SHA-256 of the original plugin ID as their suffix.
Use `integrationPolicyKeys` from `/admin/features`; do not normalize or construct
keys from displayed plugin names. Existing plugin approval and grants still apply.

WASM plugin policy keys also use SHA-256 of the original ID and are returned in
the same catalogue. Loaded plugins recheck permissions for each invocation and
privileged host import, including requests carrying a cached OAuth token.
Credential imports require an instance explicitly bound by the host to that
account; a guest cannot request another account's credentials. Account-aware
spam classification applies the recipient account's domain and profile policy.

<a id="cap.integration.nextcloud"></a>
`cap.integration.nextcloud` — Allow account-linked Nextcloud files, sharing and calendar/contact/task operations.

<a id="cap.integration.google"></a>
`cap.integration.google` — Allow acquisition and refresh of Google bridge tokens.

<a id="cap.integration.microsoft"></a>
`cap.integration.microsoft` — Allow acquisition and refresh of Microsoft bridge tokens.

<a id="cap.integration"></a><a id="cap.integration.*"></a>
`cap.integration.*` — Permission for an individual integration identifier; runtime coverage is listed in the feature catalogue.

<a id="cap.ui_plugin"></a><a id="cap.ui_plugin.*"></a>
`cap.ui_plugin.*` — Permission for one UI plugin. Use the exact policy key from the integration catalogue.

<a id="cap.ai_assistant"></a>
`cap.ai_assistant` — Allow assistant configuration and invocation.

<a id="cap.plugins"></a>
`cap.plugins` — Allow UI plugins and bridge token acquisition.

<a id="cap.pim.calendar"></a>
`cap.pim.calendar` — Allow calendar methods and subscriptions.

<a id="cap.pim.contacts"></a>
`cap.pim.contacts` — Allow contact and address-book methods.

<a id="cap.pim.tasks"></a>
`cap.pim.tasks` — Allow task methods.

<a id="cap.pim.notes"></a>
`cap.pim.notes` — Allow note methods.

<a id="cap.export"></a>
`cap.export` — Allow mail and PIM exports.

<a id="cap.import"></a>
`cap.import` — Allow mail and PIM imports.

<a id="cap.api_keys"></a>
`cap.api_keys` — API-key policy. Check the feature catalogue for enforcement coverage.

<a id="security.apiKeys.maxLifetimeDays"></a>
`security.apiKeys.maxLifetimeDays` sets the maximum lifetime, in days, of newly created API and MCP keys. Set it in the admin console at server, domain or individual user scope. A positive value requires an expiry within that many days. The default of `0` allows keys without an expiry. Prefer a positive cap, and replace older keys that were created without an expiry. The setting affects key creation. Existing keys retain their expiry and can be revoked in **Integrations → API & MCP keys**.

<a id="cap.oauth_apps"></a>
`cap.oauth_apps` — OAuth-application policy. Check the feature catalogue for enforcement coverage.

<a id="cap.rules"></a>
`cap.rules` — Allow managed mail-rule and vacation methods.

<a id="cap.rules.forward"></a>
`cap.rules.forward` — Forwarding policy. Check the feature catalogue for enforcement coverage.

<a id="cap.remote_images"></a>
`cap.remote_images` — Remote-image capability. Existing privacy settings continue to govern requests; check feature coverage.

<a id="cap.compose.rich_text"></a>
`cap.compose.rich_text` — Whether users may write formatted (HTML) messages. Off sends plain text only. Default `true`; enforced at JMAP Email/set create with an HTML body (feature_gate.rs); composer plain-text only.

<a id="cap.compose.attachments"></a>
`cap.compose.attachments` — Whether users may attach files to messages they write. Inline images in the body are not counted. Default `true`; enforced at JMAP Email/set create with attachment parts (feature_gate.rs); composer attach button.

<a id="cap.compose.share_links"></a>
`cap.compose.share_links` — Whether users may send a large file as a Nextcloud share link instead of an attachment. Default `true`; enforced at POST /api/nextcloud/share-link (feature_gate.rs).

<a id="cap.compose.scheduled_send"></a>
`cap.compose.scheduled_send` — Whether users may schedule a message to be sent later. Default `true`; enforced at JMAP EmailSubmission/set with sendAt (feature_gate.rs).

<a id="cap.compose.read_receipts"></a>
`cap.compose.read_receipts` — Whether users may ask recipients for a read receipt. Default `true`; enforced at JMAP Email/set create with mailwomanRequestReadReceipt (feature_gate.rs).

<a id="cap.signatures"></a>
`cap.signatures` — Whether users may create and edit their own signatures. Default `true`; enforced at writes under /api/account/signatures (feature_gate.rs).

<a id="cap.identities"></a>
`cap.identities` — Whether users may add and edit the identities they send as. Default `true`; enforced at writes under /api/account/identities (feature_gate.rs).

<a id="cap.keys"></a>
`cap.keys` — Whether users have the Keys module and may sign and encrypt messages. Default `true`; enforced at JMAP CryptoKey/* (feature_gate.rs); Keys module, compose sign and encrypt.

<a id="cap.links.trusted"></a>
`cap.links.trusted` — Whether users may change their own list of trusted link domains. The administrator list still applies. Default `true`; enforced at PUT /api/settings/links.* (feature_gate.rs).

<a id="cap.zoom"></a>
`cap.zoom` — Whether users may zoom the message reader. Default `true`; enforced at PUT /api/settings/reader.zoom (feature_gate.rs); reader zoom controls.

<a id="cap.mail.focused_inbox"></a>
`cap.mail.focused_inbox` — Whether users may turn on the Focused and Other inbox tabs. Default `true`; enforced at PUT /api/settings/mail.focusedInbox (feature_gate.rs); Focused and Other tabs.

<a id="cap.views.events"></a>
`cap.views.events` — Whether users have the Events view of calendar mail. Default `true`; enforced at JMAP Email/query on mwViewEvents (feature_gate.rs); Events view.

<a id="cap.views.attachments"></a>
`cap.views.attachments` — Whether users have the Attachments view. The messages stay reachable through search. Default `true`; enforced at Attachments view in the sidebar (web only: the same messages stay reachable by search).

<a id="cap.search.operators"></a>
`cap.search.operators` — Whether users may search with operators such as from:, subject: or has:attachment. Default `true`; enforced at JMAP Email/query text with field operators (feature_gate.rs); search filter chips.

<a id="cap.saved_searches"></a>
`cap.saved_searches` — Whether users may save searches. Default `true`; enforced at writes under /api/account/saved-searches (feature_gate.rs).

<a id="cap.vacation"></a>
`cap.vacation` — Whether users may set an automatic vacation reply. Default `true`; enforced at JMAP VacationResponse/* (feature_gate.rs, besides cap.rules).

<a id="cap.labels"></a>
`cap.labels` — Whether users may put labels on messages. Default `true`; enforced at JMAP Email/set adding a non-system keyword (feature_gate.rs).

<a id="cap.snooze"></a>
`cap.snooze` — Whether users may snooze messages. Ending a snooze stays possible. Default `true`; enforced at JMAP Email/set snoozedUntil (feature_gate.rs).

<a id="cap.follow_up"></a>
`cap.follow_up` — Whether users may set follow-up reminders on messages. Clearing one stays possible. Default `true`; enforced at JMAP Email/set followUpAt (feature_gate.rs).

<a id="cap.masked"></a>
`cap.masked` — Whether users may create and manage masked addresses. Default `true`; enforced at /api/masked (feature_gate.rs).

<a id="cap.directory"></a>
`cap.directory` — Whether users may search the organisation directory. Default `true`; enforced at /api/directory (feature_gate.rs).

<a id="cap.mcp"></a>
`cap.mcp` — Whether the user's keys and tokens may use the MCP endpoint. Default `true`; enforced at /mcp with a key or token (scope_mw.rs).

<a id="cap.appearance.custom"></a>
`cap.appearance.custom` — Whether users may change their theme, accent, custom and badge colours, density and font. Off keeps the administrator appearance. Default `true`; enforced at PUT /api/account/appearance (feature_gate.rs); theme, accent, custom and badge colours, density, font.

<a id="cap.appearance.custom_code"></a>
`cap.appearance.custom_code` — Whether users may save their own CSS and appearance scripts. The deployment switches in Appearance still apply above this. Default `true`; enforced at PUT /api/account/appearance/customization (feature_gate.rs), below appearance.customCssEnabled/customJsEnabled.

<a id="cap.avatars"></a>
`cap.avatars` — Whether users may change mailbox avatars. Default `true`; enforced at PUT /api/accounts/layout with avatars (feature_gate.rs).

<a id="cap.shortcuts"></a>
`cap.shortcuts` — Whether users may change keyboard shortcuts. The default shortcuts keep working. Default `true`; enforced at PUT /api/settings/shortcuts.* (feature_gate.rs); shortcut editor.

<a id="cap.analytics"></a>
`cap.analytics` — Whether users are asked for analytics consent and may send usage events. Default `true`; enforced at POST /api/analytics/events (feature_gate.rs); consent prompt.

<a id="cap.apps.native"></a>
`cap.apps.native` — Whether users may use the desktop and mobile apps. Default `true`; enforced at native bearer sessions (feature_gate.rs).

<a id="access.protocols"></a>
`access.protocols` — Which mail server protocols these users may sign in with: imap, pop3, ews. Sign-ins through a JMAP server follow that server. Default `["imap","pop3","ews"]`; other values are refused. `/jmap/*` and `/api/v1/*` answer `403 {code:"feature_disabled", feature:"access.protocols"}` for an account whose kind is not listed.

<a id="limit.linked_mailboxes"></a>
`limit.linked_mailboxes` — How many mailboxes a user may link, below the server maximum. 0 means only the server maximum applies. Default `0`. `POST /api/accounts/link` answers `409 {code:"limit_exceeded", limit:"limit.linked_mailboxes"}` at the limit.

<a id="limit.attachment_bytes"></a>
`limit.attachment_bytes` — The largest upload, in bytes, the server accepts for one attachment (`POST /jmap/upload/…`, judged by the declared length). A larger upload is refused with `413`. Default `50000000`; 0 means no limit.

<a id="limit.send_per_hour"></a>
`limit.send_per_hour` — Applied by the server: message submissions per clock hour; one over the limit is answered with 429.

<a id="limit.recipients_per_message"></a>
`limit.recipients_per_message` — The most recipients one message may have (To, Cc and Bcc together); a message with more is refused with `403`. Default `0`, which means no limit.

<a id="logs.auth.retentionDays"></a>
### Authentication history (`logs.auth.retentionDays`)
Global, hot. Default 1095 days; range 1–1095. Authentication history is pruned on writes. Durable successful webmail identity is stored separately, so pruning does not change policy identity.

<a id="logs.auth.maxEntries"></a>
### Authentication entry limit (`logs.auth.maxEntries`)
Global, hot. Default 50,000; range 1,000–100,000. Oldest entries are removed on writes. Matching failed attempts in the same minute share one bounded counter; successful authentications remain separate. The privileged authentication log requires unscoped `logs.read` and distinguishes administration from webmail. Unknown transport details remain unavailable; no raw upstream error or credential is stored.

### Retention and log files

Retention limits and log rotation are global settings. They have no domain or user scope because the sweep and the log files belong to the whole server. `docs/admin/retention.md` lists every store, what it holds and who removes it. A limit of 0 keeps rows until they are deleted by hand; the console shows a warning for it. These keys are configurable controls and do not make a deployment compliant with any law.

<a id="encryption.rotationDays"></a>
### Database key rotation interval (days) (`encryption.rotationDays`)
Global, hot. Default `365`. Days after the last key change at which the database key is reported as due for rotation. 0 sets no due date. The key itself is never stored in settings.

<a id="encryption.warnings.enabled"></a>
### Report encryption findings (`encryption.warnings.enabled`)
Global, hot. Default `true`. Show plaintext stores and an overdue key rotation as a finding in the deployment assessment.

<a id="retention.sweeper.enabled"></a>
### Retention sweeper (`retention.sweeper.enabled`)
Global, hot. Default `true`. Run the daily sweep that deletes rows older than the limits on this page. Turning it off keeps every row until it is turned on again.

<a id="retention.sweeper.batchRows"></a>
### Rows per batch (`retention.sweeper.batchRows`)
Global, hot. Default `500`. Rows one delete statement removes. Smaller batches hold database locks for less time.

<a id="retention.sweeper.maxBatches"></a>
### Batches per store per run (`retention.sweeper.maxBatches`)
Global, hot. Default `20`. Most delete statements one store gets in a run. A store with more old rows continues in the next run.

<a id="retention.sweeper.jitterMinutes"></a>
### Start-time spread (minutes) (`retention.sweeper.jitterMinutes`)
Global, hot. Default `30`. The next run starts a random number of minutes up to this value after 24 hours, so several servers do not sweep together.

<a id="retention.sweeper.vacuumAfterRows"></a>
### Reclaim space after (rows) (`retention.sweeper.vacuumAfterRows`)
Global, hot. Default `100000`. When one run deletes at least this many rows the database is compacted (VACUUM). 0 never compacts after a sweep; the weekly vacuum job is separate.

<a id="retention.passwordChangeAudit.days"></a>
### Password-change records (days) (`retention.passwordChangeAudit.days`)
Global, hot. Default `365`. Days a password-change record (account, method, outcome) is kept. 0 keeps them forever.

<a id="retention.ssoLoginAudit.days"></a>
### Single sign-on login records (days) (`retention.ssoLoginAudit.days`)
Global, hot. Default `365`. Days a single sign-on login record (provider, hashed subject, outcome) is kept. 0 keeps them forever.

<a id="retention.dlpAudit.days"></a>
### Data-loss-prevention records (days) (`retention.dlpAudit.days`)
Global, hot. Default `1825`. Days a record of a data-loss-prevention rule match is kept. 0 keeps them forever.

<a id="retention.assistAudit.days"></a>
### Assistant access records (days) (`retention.assistAudit.days`)
Global, hot. Default `730`. Days a record of an assistant using a capability (actor, capability, scope summary) is kept. 0 keeps them forever.

<a id="retention.alertEvents.days"></a>
### Fired alert records (days) (`retention.alertEvents.days`)
Global, hot. Default `1095`. Days a record of a fired administrator alert is kept. 0 keeps them forever.

<a id="retention.jobRuns.days"></a>
### Background job history (days) (`retention.jobRuns.days`)
Global, hot. Default `90`. Days a finished background-job run is kept. A run that is still running is never removed. 0 keeps the history forever.

<a id="retention.outbox.days"></a>
### Sent and cancelled send records (days) (`retention.outbox.days`)
Global, hot. Default `30`. Days the send record of a delivered or cancelled message is kept. A message that is waiting, being retried, failed or uncertain is never removed. 0 keeps them forever.

<a id="retention.expiredCredentials.graceDays"></a>
### Expired credentials (days after expiry) (`retention.expiredCredentials.graceDays`)
Global, hot. Default `1`. Days an expired remembered device, sign-in challenge, sign-in token, OAuth token, webhook nonce, source failure counter is kept after it expired. 0 removes it on the next run.

<a id="retention.ipAddresses.days"></a>
### Reduce stored IP addresses after (days) (`retention.ipAddresses.days`)
Global, hot. Default `1095`. After this many days the IP address in authentication history and audit entries is truncated or hashed and the row is kept. 0 keeps addresses as recorded.

<a id="retention.ipAddresses.mode"></a>
### IP reduction method (`retention.ipAddresses.mode`)
Global, hot. Default `"truncate"`. Truncate keeps the IPv4 /24 or IPv6 /48 prefix. Hash replaces the address with a short keyed hash that still groups the same address.

<a id="retention.user.enabled"></a>
### Users may set retention rules (`retention.user.enabled`)
Global and domain, hot. Default `true`. Users can set their own retention rules for folders and mail. When off, existing user rules stop running; the organisation-wide rules below still run.

<a id="retention.user.minDays"></a>
### Fewest days before a user rule deletes mail (`retention.user.minDays`)
Global and domain, hot. Default `7`. A user rule that deletes mail cannot act on mail younger than this. A smaller value is refused when the rule is saved and raised when it runs.

<a id="retention.user.maxDays"></a>
### Most days a user rule may wait to delete mail (`retention.user.maxDays`)
Global and domain, hot. Default `0`. A user rule that deletes mail cannot wait longer than this. 0 sets no ceiling. A larger value is refused when the rule is saved and lowered when it runs.

<a id="retention.user.maxRules"></a>
### Most retention rules per user (`retention.user.maxRules`)
Global and domain, hot. Default `50`. The most retention rules one user may keep.

<a id="retention.user.allowPermanentDelete"></a>
### User rules may delete mail permanently (`retention.user.allowPermanentDelete`)
Global and domain, hot. Default `false`. When off, a delete rule always moves mail to Trash and the undo window applies before it is purged.

<a id="retention.user.undoDays"></a>
### Undo window for retention rules (days) (`retention.user.undoDays`)
Global and domain, hot. Default `7`. Days mail moved to Trash by a retention rule stays there before it is purged. A user may choose a shorter window. 0 purges at the next run.

<a id="retention.user.mandatory"></a>
### Organisation-wide mail rules (`retention.user.mandatory`)
Global and domain, hot. Default `[]`. Rules every account gets, as folder-role:days entries, for example trash:30 or junk:30. Mail in that folder older than the days is purged. A user cannot change, pause or exclude mail from these. Mail of an account under legal hold is skipped.

<a id="retention.user.protectedFolders"></a>
### Folders retention rules never touch (`retention.user.protectedFolders`)
Global and domain, hot. Default `["drafts"]`. Folders no user rule works on, by role (drafts, sent, inbox, archive) or by folder name. A protected folder wins over an organisation-wide rule for the same folder.

<a id="retention.user.templates"></a>
### Retention templates offered to users (`retention.user.templates`)
Global and domain, hot. Default `["newsletters30","receipts365","notifications14","trash30","junk30","read-archive180"]`. Templates users can adopt in Settings, by id: newsletters30, receipts365, notifications14, trash30, junk30, read-archive180.

<a id="retention.user.runForRestricted"></a>
### Run user rules for restricted accounts (`retention.user.runForRestricted`)
Global, hot. Default `false`. Whether user retention rules also run for accounts under a restriction of processing. Off skips those accounts.

<a id="retention.user.intervalHours"></a>
### Hours between user retention runs (`retention.user.intervalHours`)
Global, hot. Default `24`. Hours between scheduled runs of the user retention job for one account.

<a id="retention.user.batchMessages"></a>
### Messages per retention call (`retention.user.batchMessages`)
Global, hot. Default `200`. Messages one move or delete call handles. At most 200 are used.

<a id="retention.user.maxPerRun"></a>
### Most messages changed per account per run (`retention.user.maxPerRun`)
Global, hot. Default `5000`. Most messages the user retention job changes for one account in one run. The rest waits for the next run.

<a id="retention.user.pauseMs"></a>
### Pause between retention batches (ms) (`retention.user.pauseMs`)
Global, hot. Default `100`. Pause between batches, in milliseconds, so a large cleanup does not load the mail server.

<a id="retention.user.allowStripAttachments"></a>
### Users may remove attachments from old mail (`retention.user.allowStripAttachments`)
Global and domain, hot. Default `false`. When on, users can create a rule that removes large attachments from old mail and leaves a short note in their place. When off, the action is hidden in the rule editor, a rule that uses it is refused when saved, and rules saved earlier are skipped when the job runs (the run record counts them).

<a id="retention.user.strip.minAgeDays"></a>
### Fewest days before attachments are removed (`retention.user.strip.minAgeDays`)
Global and domain, hot. Default `90`. A rule that removes attachments cannot act on mail younger than this. A smaller value is refused when the rule is saved and raised when it runs.

<a id="retention.user.strip.minAttachmentKb"></a>
### Smallest attachment removed (KB) (`retention.user.strip.minAttachmentKb`)
Global and domain, hot. Default `100`. Only attachments at least this size are removed. Smaller attachments stay with the message.

<a id="retention.user.strip.keepInlineImages"></a>
### Keep inline images (`retention.user.strip.keepInlineImages`)
Global and domain, hot. Default `true`. Images shown inside the message body are kept when attachments are removed.

<a id="retention.user.strip.undoDays"></a>
### Undo window after attachments are removed (days) (`retention.user.strip.undoDays`)
Global and domain, hot. Default `-1`. Days the original message stays in Trash after its attachments were removed. -1 follows `retention.user.undoDays`. 0 deletes the original at once.

<a id="retention.user.calendar.enabled"></a>
### Users may delete ended calendar events (`retention.user.calendar.enabled`)
Global and domain, hot. Default `false`. When on, a person can choose calendars whose events are deleted a set number of days after they ended. Recurring events are never touched. When off, the option is hidden in Settings, saving a choice is refused and saved choices are not run (the run reports that they were skipped).

<a id="retention.user.calendar.minDays"></a>
### Fewest days before ended events are deleted (`retention.user.calendar.minDays`)
Global and domain, hot. Default `30`. A smaller value is refused when the choice is saved and raised when it runs.

<a id="retention.user.calendar.maxDays"></a>
### Most days before ended events are deleted (`retention.user.calendar.maxDays`)
Global and domain, hot. Default `3650`. A larger value is refused when saved and lowered when it runs.

<a id="retention.user.notes.enabled"></a>
### Users may remove untouched notes (`retention.user.notes.enabled`)
Global and domain, hot. Default `false`. When on, a person can choose to remove notes not changed for a set number of days (pinned notes are never removed). A removed note is kept sealed for `retention.user.undoDays` days and can be restored in Settings > Retention. When off, the option is hidden and saved choices are not run.

<a id="retention.user.notes.minDays"></a>
### Fewest days before untouched notes are removed (`retention.user.notes.minDays`)
Global and domain, hot. Default `30`. A smaller value is refused when saved and raised when it runs.

<a id="retention.user.notes.maxDays"></a>
### Most days before untouched notes are removed (`retention.user.notes.maxDays`)
Global and domain, hot. Default `3650`. A larger value is refused when saved and lowered when it runs.

<a id="retention.class.short.days"></a>
### Short class ceiling (days) (`retention.class.short.days`)
Global, hot. Default `365`. Ceiling for operational data: sessions, tokens, rate limits, job history and metrics. Applies when the class limit is on.

<a id="retention.class.medium.days"></a>
### Medium class ceiling (days) (`retention.class.medium.days`)
Global, hot. Default `1095`. Ceiling for sign-in history, request protection history and security notices. Must not be below the short class; a lower value is raised to it.

<a id="retention.class.long.days"></a>
### Long class retention (days) (`retention.class.long.days`)
Global, hot. Default `2555`. Days the long class (security audit, administrator actions, requests, consent, tombstones) is kept, archive included. 0 keeps it for ever and the console warns. Must not be below the medium class.

<a id="retention.class.enforce"></a>
### Hold each store to its class ceiling (`retention.class.enforce`)
Global, hot. Default `false`. When on, each store's own limit is clamped to its class ceiling and 0 (keep) counts as the ceiling. When off, per-store limits stand.

<a id="retention.archive.enabled"></a>
### Archive aged rows of the long class (`retention.archive.enabled`)
Global, hot. Default `false`. Move aged rows of the long class into sealed, compressed archive files instead of deleting them.

<a id="retention.archive.directory"></a>
### Archive directory (`retention.archive.directory`)
Global, hot. Default `"archive"`. Directory for archive files, absolute or relative to the server working directory. Parent-directory segments (..) are refused.

<a id="retention.archive.batchRows"></a>
### Rows per archive file (`retention.archive.batchRows`)
Global, hot. Default `1000`. Rows written into one archive file.

<a id="retention.archive.maxSegments"></a>
### Archive files per store per run (`retention.archive.maxSegments`)
Global, hot. Default `10`. Archive files one run may write for each store. The rest waits for the next run.

<a id="retention.archive.keyGeneration"></a>
### Archive sealing key generation (`retention.archive.keyGeneration`)
Global, hot. Default `1`. Generation of the key that seals new archive files. Raise it to rotate the key; earlier files still verify with their own generation.

<a id="retention.archive.verifyDays"></a>
### Days between archive checks (`retention.archive.verifyDays`)
Global, hot. Default `7`. Days between integrity checks of the archive files.

<a id="retention.archive.legalHold"></a>
### Legal hold on the archive (`retention.archive.legalHold`)
Global, hot. Default `false`. Keep every archive file, whatever the long class limit says.

<a id="logging.file.enabled"></a>
### Write log files (`logging.file.enabled`)
Global, hot. Default `false`. Also write the server log to rotating files. Off keeps logging to standard output only, which is what a container normally uses.

<a id="logging.file.directory"></a>
### Log directory (`logging.file.directory`)
Global, hot. Default `"logs"`. Directory for the log files, absolute or relative to the server's working directory. Parent-directory segments (..) are refused.

<a id="logging.file.maxSizeMb"></a>
### Rotate at size (MB) (`logging.file.maxSizeMb`)
Global, hot. Default `50`. The current log file is closed and a new one started when it reaches this size.

<a id="logging.file.rotateHours"></a>
### Rotate at age (hours) (`logging.file.rotateHours`)
Global, hot. Default `24`. The current log file is rotated once it is this old. 0 rotates by size only.

<a id="logging.file.maxAgeDays"></a>
### Keep rotated files (days) (`logging.file.maxAgeDays`)
Global, hot. Default `365`. Rotated log files older than this are deleted.

<a id="logging.file.maxFiles"></a>
### Most rotated files (`logging.file.maxFiles`)
Global, hot. Default `14`. The oldest rotated files beyond this count are deleted.

<a id="logging.file.maxTotalMb"></a>
### Most total size (MB) (`logging.file.maxTotalMb`)
Global, hot. Default `500`. The oldest rotated files are deleted until the log directory is under this size.

<a id="logging.file.compress"></a>
### Compress rotated files (`logging.file.compress`)
Global, hot. Default `true`. Rotated log files are compressed with gzip.

<a id="logging.level"></a>
### Log level (`logging.level`)
Global, hot. Default `"info"`. The level for components that have no level of their own below. The MW_LOG environment variable sets the level at start-up until this setting is read.

<a id="logging.componentLevels"></a>
### Component log levels (`logging.componentLevels`)
Global, hot. Default `[]`. One component=level entry per line, for example mw_imap=debug. Levels are error, warn, info, debug and trace.

<a id="logging.redaction.addresses"></a>
### Email addresses in logs (`logging.redaction.addresses`)
Global, hot. Default `"full"`. Full leaves addresses as logged. Truncated keeps the first letter and the domain. Hashed replaces the local part with a short hash. None removes the address.

<a id="logging.redaction.ips"></a>
### IP addresses in logs (`logging.redaction.ips`)
Global, hot. Default `"full"`. Full leaves addresses as logged. Truncated keeps the IPv4 /24 or IPv6 /48 prefix. Hashed replaces the address with a short hash. None removes it.

<a id="logging.redaction.tokens"></a>
### Secrets in logs (`logging.redaction.tokens`)
Global, hot. Default `true`. Cuts bearer tokens, API keys, passwords in URLs and similar secrets out of log lines.

<a id="retention.sessions.idleDays"></a>
### Unused sessions (days) (`retention.sessions.idleDays`)
Global, hot. Default `1095`. Days a browser or native-client session record, with its address and user agent, may go unused before it is deleted. The session timeouts apply first; this only removes rows left behind. 0 keeps them.

### Message display

<a id="mail.quickReply"></a>
`mail.quickReply` defaults to `false`. When enabled, the reader offers a compact reply tab with prefilled recipients and subject. Users can expand those fields without losing the draft. The same composer handles signatures, threading, encryption, DLP, external-recipient confirmation and submission.
It supports global/domain defaults, administrator locks and user overrides.

<a id="mail.requestReadReceipt"></a>
`mail.requestReadReceipt` defaults to `false` and sets the composing default for
requesting a receipt on supported outgoing mail. It does not compel a recipient
to return a receipt. Incoming receipt responses remain governed separately by
`mail.readReceipts` (`ask`, `never`, `always`, `contactsOnly`, `orgOnly`, `orgAlwaysAskOthers`).

These keys support global and domain defaults, administrator locks and user overrides. The settings apply inside the isolated message renderer, without changing its content security policy or remote-image permissions.

| Key | Values | Default |
| --- | --- | --- |
| <a id="reader.colorMode"></a>`reader.colorMode` | auto, original, adaptive, invert | auto |
| <a id="reader.fontSize"></a>`reader.fontSize` | 12–24 pixels | 14 |
| <a id="reader.lineHeight"></a>`reader.lineHeight` | 1.2–2.2 | 1.6 |
| <a id="reader.contentWidth"></a>`reader.contentWidth` | comfortable, wide, full | wide |
| <a id="reader.loading"></a>`reader.loading` | skeleton, indicator, none | skeleton |
| <a id="reader.loadingDelayMs"></a>`reader.loadingDelayMs` | 0–1000 milliseconds | 120 |
| <a id="reader.zoom"></a>`reader.zoom` | 50–500 percent (the reader snaps to 50, 67, 75, 90, 100, 110, 125, 150, 175, 200, 250, 300, 350, 400, 450, 500) | 100 |
| <a id="reader.autoHideHeader"></a>`reader.autoHideHeader` | true, false (start each message with sender, recipient and metadata details collapsed; Show header reveals them while subject, actions and receipt prompts remain available) | false |
| <a id="reader.scrollHideHeader"></a>`reader.scrollHideHeader` | Compact sender, recipient and message details when scrolling down and restore them when scrolling up. | true |
| <a id="reader.scrollHideAttachments"></a>`reader.scrollHideAttachments` | Hide the attachment bar when scrolling down and restore it when scrolling up. | true |
| <a id="reader.scrollHideRemoteImages"></a>`reader.scrollHideRemoteImages` | Hide remote image controls when scrolling down and restore them when scrolling up. | true |
| <a id="reader.scrollHideLinkedFiles"></a>`reader.scrollHideLinkedFiles` | Hide external link and linked file controls when scrolling down and restore them when scrolling up. | true |
| <a id="reader.attachmentsCollapsed"></a>`reader.attachmentsCollapsed` | true, false (the reader's attachments bar starts collapsed; the user's last toggle is saved here) | false |
| <a id="attachments.bar.searchAndTable"></a>`attachments.bar.searchAndTable` | Show the table button and, for multiple files, the search button. The reader action has its own placement setting. | true |
| <a id="attachments.bar.clickToToggle"></a>`attachments.bar.clickToToggle` | true, false (clicking anywhere on the reader's attachments bar header expands or collapses it; when false only the arrow button does) | true |
| <a id="attachments.bar.showDownloadButtons"></a>`attachments.bar.showDownloadButtons` | always, hover, never (when each attachment in the bar shows its download button; touch screens always show it in hover mode) | hover |
| <a id="attachments.bar.downloadAll"></a>`attachments.bar.downloadAll` | true, false (the bar's Download all button, which saves the allowed attachments as one ZIP file, or a single attachment directly) | true |
| <a id="attachments.bar.zipInlineImages"></a>`attachments.bar.zipInlineImages` | true, false (include images shown inside the message text in the Download all ZIP) | false |
| <a id="attachments.bar.tooltip.showName"></a>`attachments.bar.tooltip.showName` | Show the full file name in each tooltip | true |
| <a id="attachments.bar.tooltip.showSize"></a>`attachments.bar.tooltip.showSize` | Show the file size in each tooltip | true |
| <a id="attachments.bar.tooltip.showType"></a>`attachments.bar.tooltip.showType` | Show the reported file type in each tooltip | true |

Automatic colors adapt in dark themes and preserve original colors in light themes. Inversion reverses message colors while counter-inverting images. Adaptive mode removes sender foreground/background overrides while preserving layout and media sources. Loader delay affects only feedback, never delivery.

<a id="login.showDomainHint"></a>
### `login.showDomainHint`

Global boolean, default `false`. Shows the preferred-domain hint below Email or username on the sign-in page when enabled. Hiding this hint does not change username routing or authentication.

<a id="login.rememberSignins"></a>
### `login.rememberSignins`

Global boolean, default `true`. Allows this browser to remember successful sign-in addresses for later selection. Only addresses are remembered, never passwords, tokens or other credentials. The public sign-in configuration exposes `rememberSignins`; when it is false, the client clears remembered addresses and stops recording them. This does not change session lifetime or authentication requirements.

<a id="login.showAccountHelpNotice"></a>
### `login.showAccountHelpNotice`

Global/domain boolean, default `false`. Shows the account-help notice after a refused mailbox sign-in only when enabled by an administrator. The public configuration exposes only `showAccountHelpNotice`; domain policy uses the trusted sign-in host mapping, never an account lookup. A wrong password and a disabled account retain the same generic refusal.

<a id="login.showRememberedHint"></a>
### `login.showRememberedHint`

Global boolean, default `false`. Controls explanatory text beside remembered sign-in addresses. The public sign-in configuration exposes `showRememberedHint`. Enabling this hint does not enable remembering when `login.rememberSignins` is false.

<a id="signin.retryCooldownSecs"></a>
### `signin.retryCooldownSecs`
Global password sign-in retry cooldown, 0–300 seconds, default 3. Applies to mailbox/native and administrator login using the trusted client IP (IPv6 /64). Only an attempt that does not end in a signed-in session starts the wait: a wrong password, unknown user, disabled account, backend error, or a password that only reaches an MFA challenge. Each attempt holds its slot while it runs, so parallel attempts from one source are still refused; a successful sign-in gives its slot back, so the next user behind the same address is not delayed. MFA continuation and administrator session expiry are unchanged. Refusals return 429 with Retry-After. Bounded process-local state resets on restart and is independent per replica. Existing failure bans remain in force.

<a id="mail.quoteStyle"></a>
### `mail.quoteStyle`

The default is `classic`. Choose `outlook` for structured From, Sent, To, Cc and Subject headers, or `gmail`, `apple-mail` or `thunderbird` for those clients' familiar attribution and inline forward formats. The setting is available globally, per domain and per user. Administrators can lock it. Newly opened replies and inline forwards use the selected style, and existing drafts retain their content.

<a id="mail.externalRecipientWarning"></a>
### `mail.externalRecipientWarning`
Global/domain/user composer safeguard: `off`, `warn` (default), `confirm`, `warn-remember` or `deny` (see `mail.compose.checkInvalidRecipients` for what warn, warn-remember and deny do). Checks To, Cc and Bcc. Confirmation is invalidated when the external recipient set or sending identity changes. This is not a server-side delivery block and does not restrict other mail clients or direct API submissions.

<a id="mail.trustedRecipientDomains"></a>
### `mail.trustedRecipientDomains`
Global/domain/user list of up to 100 exact domains, each at most 253 characters. DNS case and IDNA are normalized; invalid entries grant no trust. Subdomains are not implicitly trusted. The selected sending identity's domain is trusted automatically. Administrators can lock both settings to prevent user overrides; an unlocked user list replaces the inherited list.

<a id="mail.compose.checkInvalidRecipients"></a>
<a id="mail.compose.checkMissingAttachment"></a>
<a id="mail.compose.checkEmptySubject"></a>
### `mail.compose.checkInvalidRecipients`, `mail.compose.checkMissingAttachment`, `mail.compose.checkEmptySubject`

Global/domain/user pre-send checks in the composer. Each takes one of four values; the default is `warn`.

- `allow`: no check and no warning.
- `warn`: Send shows one combined dialog listing every problem, with **Send anyway** and **Review**. The message is never blocked.
- `warn-remember`: like `warn`, with a "Don't ask again for these" option. Choosing it together with Send anyway stores `allow` for that check in the user's own settings. The option is not offered when an administrator has locked the value.
- `deny`: Send is refused with the reason shown in the composer. This is the only value that blocks a message.

The checks are: a recipient address in To, Cc or Bcc that is not a valid mailbox; text that mentions an attachment ("attached", "enclosed", "anexo", "adjunto", "pièce jointe", "angehängt", "allegato", "bijlage" and similar) while nothing is attached (quoted lines, the quoted original and the signature are ignored); and an empty subject. The external-recipient check is `mail.externalRecipientWarning`, which also accepts `warn-remember` and `deny`; its `off` value means no check, and `confirm` keeps its separate "I have checked these recipients" box. Administrators can lock any of these to prevent user overrides. While a draft is open, the composer also shows invalid addresses and a missing subject in a compact strip above the fields; recipients outside the trusted domains appear in a smaller, dismissible line.

<a id="mail.compose.autoAddMentionRecipients"></a>
### `mail.compose.autoAddMentionRecipients`

Global/domain/user boolean, default `false`. Selecting a person from the composer's @mention suggestions inserts the mention in every editor mode. When this setting is enabled, selection also adds the person to To unless the address is already in To, Cc or Bcc. Typing or pasting a mention does not add recipients. Users can change this under Settings → Compose → Addressing; administrators can set a default or lock the effective value through the Mail settings category.

<a id="mail.compose.letterLayout"></a>
<a id="mail.compose.letterWidth"></a>
### Letter layout

Under Settings → Compose, enable **Use letter layout by default** for new rich text messages. The editor's Layout tab lets you change individual messages. The recipient sees the authored text centered in a fluid presentation table. Reply history stays outside the table and plain text is unchanged.

- `mail.compose.letterLayout` defaults to `false`.
- `mail.compose.letterWidth` defaults to 600 pixels and accepts integers from 320 to 960. The table shrinks on narrow screens.

Administrators can set or lock either value independently at global or domain scope under Mail. A width lock alone leaves the layout optional.

<a id="mail.compose.officeShortcuts"></a>
<a id="mail.compose.formattingContextMenu"></a>
<a id="mail.compose.autoPairs"></a>
<a id="mail.compose.continueLists"></a>
<a id="mail.compose.focusOnTyping"></a>
### Composer editing and focus

Each setting is a global, domain, and user boolean that defaults to `true`. Administrators can set or lock the values in the Mail settings category. Users can change unlocked values under Settings → Compose → Composer features.

- `mail.compose.officeShortcuts` — Use keyboard shortcuts such as Ctrl+B, Ctrl+I and Ctrl+U in rich text.
- `mail.compose.formattingContextMenu` — Open text editing and formatting actions from the composer context menu.
- `mail.compose.autoPairs` — Automatically close quotes, parentheses, brackets and braces as you type.
- `mail.compose.continueLists` — Start the next list item when you press Enter.
- `mail.compose.focusOnTyping` — Hide the composer headers and workspace controls while you write. Scroll up to bring them back.

<a id="mail.compose.writingBackground"></a>
### `mail.compose.writingBackground`

Set the default editor background in the Mail settings category. Choose `theme` (the default), `light`, or `dark`. Administrators can set or lock the value globally, by domain, or for an individual user. Users can change an unlocked value under **Settings → Mail → Composing and replies → Composer features → Defaults for new messages → Writing background**, or toggle the current tone from the compose ribbon. This preference controls the writing surface. Message page colour is set in the ribbon’s Layout tab.

<a id="mail.compose.recipientAutocomplete"></a>
<a id="mail.compose.suggestSentRecipients"></a>

### `mail.compose.recipientAutocomplete` and `mail.compose.suggestSentRecipients`

Both default to on. Administrators can set and lock each option globally or by domain. Users can change unlocked options in Compose settings. Turning off recipient autocomplete also turns off suggestions from Sent. Manual addressing and the address book remain available.

Sent suggestions use recipient headers from up to 100 recent messages. Compose keeps up to 256 addresses in memory for the active account. Turning off Sent suggestions clears that cache without changing messages or contacts.

<a id="mail.compose.autoChipRecipients"></a>
<a id="mail.compose.recipientSeparator"></a>
### `mail.compose.autoChipRecipients`, `mail.compose.recipientSeparator`

Global/domain/user. When `autoChipRecipients` is `true` (default), a valid address followed by a space, comma or semicolon (or by Enter or leaving the field) becomes a finished recipient, underlined with the contact's name when one is known, and the separator is added for you. Invalid text stays as typed with a wavy underline. Pasting several addresses splits them. `recipientSeparator` is `comma` (default) or `semicolon` and sets the separator inserted after a finished recipient.

<a id="mail.compose.headerCollapse"></a>
### `mail.compose.headerCollapse`

Global/domain/user. How the composer header (From, To, Cc, Bcc, Subject) behaves: `expanded` (default; always shown until the user folds it), `collapsed` (folded to a one-line summary such as `To: Ana +2 · Cc: 1 · Subject: Re: Invoice`, opened by clicking it) or `auto` (folded while the user writes the body, open while a header field has focus). A header with no recipient and no subject is always open, and a click on a problem in the composer's status bar opens it. A user's own fold or unfold is remembered in that browser. An administrator can set the default and lock it. The composer ribbon's pinned or auto-hide behaviour is the existing `ui.bar.composerRibbon` key.

<a id="mail.compose.headerAutoCollapseSeconds"></a>
### `mail.compose.headerAutoCollapseSeconds`

Global/domain/user, 0 to 60, default 0 (off). The number of seconds the composer body must hold focus before a header that has a recipient and a subject folds to its summary line. Focusing a header field, a problem raised by the status bar, or toggling the Cc/Bcc rows opens it again. In the composer the header also has a chevron in its top-right corner and the Alt+H shortcut. The `layout.headerCollapse` and `layout.ribbonAutoHide` composer features switch the header and ribbon toggles off.

<a id="mail.replyImages"></a>
### `mail.replyImages`
Global/domain/user policy for including the original message's images (inline parts and proxied remote images) in a reply or forward: `ask` (default; the quote shows a prompt with Include images, Not now and Always trust this domain), `allow` (always include), `trusted` (include when the sender's domain is in `mail.replyImageTrustedDomains`, otherwise ask) or `deny` (the quote shows no images and none are fetched). Included images are copied into the draft as inline attachments, so they are fetched through the same authorised, tracker-filtering routes the reader uses. Administrators can lock the value to prevent user overrides. Only newly opened compositions change.

<a id="mail.replyImageTrustedDomains"></a>
### `mail.replyImageTrustedDomains`
Global/domain/user list of up to 200 exact sender domains, each at most 253 characters, used by the `trusted` policy of `mail.replyImages`. Subdomains are not implicitly trusted. Choosing Always trust this domain in the quote prompt appends the sender's domain to the user's own list and, when the policy is still `ask`, switches the user's policy to `trusted`. When an administrator locks either setting the prompt offers only Include images and Not now.

<a id="signin.antiBotMode"></a>
### `signin.antiBotMode`
Global self-hosted ALTCHA proof-of-work policy: `off` (default), `mailbox`, `admin`, or `all`. Applies to initial password login, including native clients; MFA continuation remains protected by existing factor attempt limits. The widget and worker are served locally with no external verification service. Passkey ceremonies retain their challenge/signature protections.
<a id="signin.antiBotDifficulty"></a>
### `signin.antiBotDifficulty`
Global solver counter ceiling, 100–20000, default2000. Higher values increase client CPU work; PBKDF2/SHA-256 cost is fixed and server verification uses the signed derived-key fast path.
<a id="signin.antiBotExpirySecs"></a>
### `signin.antiBotExpirySecs`
Global issued challenge lifetime, 60–600seconds, default180. Every proof is consumed atomically once before credential processing and bound to its login surface and trusted client network. At most10000 outstanding challenges and8 per network are retained; issuance also has a bounded process-local rate limit. Expired rows are removed during issuance. Issued proofs are deliberately omitted by migrate-store; users obtain fresh verification after migration. Replicas require the same persistent server key and database.


## Attachment access policy

Global and domain administrators can restrict original attachment delivery and previews. Policy uses stored message MIME metadata; it does not detect malware or prevent copying bytes already delivered to a client. Under restrictive rules, whole-message and nested-message exports are refused rather than bypassing attachment controls. Proxy downloads require an owned email ID to resolve the blob metadata. Unnamed uploaded blobs cannot satisfy filename rules.

<a id="attachments.previewAllowed"></a>
### `attachments.previewAllowed`

Disable to prevent attachment preview rendering; original downloads have their own control.

<a id="attachments.downloadAllowed"></a>
### `attachments.downloadAllowed`

Disabling also prevents previews that require original bytes. Browser previews are not copy protection.

<a id="attachments.maxBytes"></a>
### `attachments.maxBytes`

Zero is unlimited. Applies to original delivered bytes, including range requests.

<a id="attachments.allowedExtensions"></a>
### `attachments.allowedExtensions`

JSON array of lowercase extensions without a dot, such as ["pdf","tar.gz"]. Empty allows any extension; blocked rules win.

<a id="attachments.blockedExtensions"></a>
### `attachments.blockedExtensions`

JSON array of lowercase extensions. Evaluated against stored MIME filenames, never the download URL name.

<a id="attachments.warnExtensions"></a>
### `attachments.warnExtensions`

JSON array of extensions requiring explicit acknowledgement before original delivery.

<a id="attachments.allowedMimeTypes"></a>
### `attachments.allowedMimeTypes`

JSON array of lowercase types or top-level wildcards such as ["image/*","application/pdf"]. Empty allows any type.

<a id="attachments.blockedMimeTypes"></a>
### `attachments.blockedMimeTypes`

JSON array of lowercase types or top-level wildcards. Blocked rules take precedence.

<a id="attachments.warnMimeTypes"></a>
### `attachments.warnMimeTypes`

JSON array of lowercase types or top-level wildcards requiring acknowledgement. MIME metadata is not malware detection.

## Time zone helpers

### Regional date and time formats

The following global/domain/user settings default to `auto`. Users can change them in **Settings → Time zones → Region, date and time formats**; administrators can set defaults or lock them in the **Time** category. Automatic formatting follows the selected app language, retaining its explicit region or a matching browser language's region. It affects display labels, not stored instants, ISO dates, recurrence calculations or wire formats.

| Setting | Values |
| --- | --- |
| <a id="time.region"></a>`time.region` | `auto` or an uppercase two-letter region such as `GB`, `US`, `PT` or `BR` |
| <a id="time.dateFormat"></a>`time.dateFormat` | `auto`, `short`, `medium`, `long`, `full`, or a display pattern such as `yyyy-MM-dd`, `dd/MM/yyyy`, `MM/dd/yyyy` |
| <a id="time.timeFormat"></a>`time.timeFormat` | `auto`, a standard style, or a display pattern such as `HH:mm:ss` or `h:mm a` |
| <a id="time.hourCycle"></a>`time.hourCycle` | `auto`, `12`, `24`; explicit `H` or `h` pattern tokens take precedence |
| <a id="time.firstDayOfWeek"></a>`time.firstDayOfWeek` | `auto`, or `0` (Sunday) through `6` (Saturday), applied to calendar views and inserted calendar snapshots |

Date patterns support `yyyy`, `yy`, `M`, `MM`, `MMM`, `MMMM`, `d`, `dd`, `EEE` and `EEEE`. Time patterns support `H`, `HH`, `h`, `hh`, `m`, `mm`, `s`, `ss`, `a`, `aaaa`, `z` and `zzzz`. Quote literal text with apostrophes; double an apostrophe to include it. Patterns are bounded to 120 UTF-8 bytes and validated on both client and server. Live examples show the result before saving. Calendar date keys and timezone arithmetic remain independent of these presentation preferences.

<a id="time.displayZone"></a>`time.displayZone` is global/domain/user text, default `local`. Use a supported IANA zone such as `Europe/Lisbon`, or `local` for the device zone. This changes display, not stored message instants.

<a id="time.comparisonZone"></a>`time.comparisonZone` is global/domain/user text, default empty. A second explicit IANA zone supports sender/recipient scheduling comparisons; no person's location is inferred from their address.

<a id="time.showHelpers"></a>`time.showHelpers` is global/domain/user boolean, default true. It controls time comparison helpers. Calendar event zones remain part of each event's actual timezone-aware data.

## Keyboard shortcuts

<a id="shortcuts.enabled"></a>
`shortcuts.enabled` is a global/domain/user boolean, default true. False disables all application shortcuts. The user's Off preset also always disables them. Admin locks use the normal settings policy model.

Each binding below is global/domain/user text (maximum 64 characters): `inherit` uses the selected preset; `disabled` removes that action; otherwise enter one key with optional Ctrl/Cmd, Alt and Shift modifiers. Duplicate chords disable all conflicting actions. Invalid bindings do not execute. Inputs, editors, IME and modal dialogs retain their usual keyboard behavior. Browser-reserved shortcuts may be unavailable on some platforms.

- <a id="shortcuts.compose"></a>`shortcuts.compose` — Compose; default `inherit`.
- <a id="shortcuts.closeTab"></a>`shortcuts.closeTab` — Close current tab, default `inherit`.
- <a id="shortcuts.closeOtherTabs"></a>`shortcuts.closeOtherTabs` — Close other tabs, default `inherit`.
- <a id="shortcuts.closeAllTabs"></a>`shortcuts.closeAllTabs` — Close all tabs, default `inherit`.
- <a id="shortcuts.archive"></a>`shortcuts.archive` — Archive; default `inherit`.
- <a id="shortcuts.reply"></a>`shortcuts.reply` — Reply; default `inherit`.
- <a id="shortcuts.replyAll"></a>`shortcuts.replyAll` — Reply all; default `inherit`.
- <a id="shortcuts.forward"></a>`shortcuts.forward` — Forward; default `inherit`.
- <a id="shortcuts.next"></a>`shortcuts.next` — Next message; default `inherit`.
- <a id="shortcuts.previous"></a>`shortcuts.previous` — Previous message; default `inherit`.
- <a id="shortcuts.search"></a>`shortcuts.search` — Focus search; default `inherit`.
- <a id="shortcuts.refresh"></a>`shortcuts.refresh` — Refresh messages; default `inherit`.
- <a id="shortcuts.settings"></a>`shortcuts.settings` — Open settings; default `inherit`.
- <a id="shortcuts.trash"></a>`shortcuts.trash` — Move to trash; default `inherit`.
- <a id="shortcuts.markRead"></a>`shortcuts.markRead` — Mark read; default `inherit`.
- <a id="shortcuts.markUnread"></a>`shortcuts.markUnread` — Mark unread; default `inherit`.
- <a id="shortcuts.spam"></a>`shortcuts.spam` — Mark as spam; default `inherit`.
- <a id="shortcuts.zoomIn"></a>`shortcuts.zoomIn` — Zoom the message body in (preset Ctrl+= and Ctrl++), only while focus is in the reader; default `inherit`.
- <a id="shortcuts.zoomOut"></a>`shortcuts.zoomOut` — Zoom the message body out (preset Ctrl+-); default `inherit`.
- <a id="shortcuts.zoomReset"></a>`shortcuts.zoomReset` — Reset the message body to 100% (preset Ctrl+0); default `inherit`.
- <a id="shortcuts.openInTab"></a>`shortcuts.openInTab` — Open the focused message-list row in its own workspace tab, whatever the reading pane setting (preset Shift+Enter); default `inherit`.

<a id="notifications.pushAllowed"></a>
### `notifications.pushAllowed`
Administrator ceiling (global/domain, default true) for account-authorized background push registration and delivery. Account notifications must also be enabled. Browser permissions remain device-local.

<a id="offline.persistentStorageAllowed"></a>
### `offline.persistentStorageAllowed`
Administrator ceiling (global/domain, default true) for an explicit browser persistent-storage request. The browser decides whether to grant the request; this setting cannot silently grant permission.

<a id="security.signin.mailboxFailureLimit"></a>
<a id="security.signin.adminFailureLimit"></a>
<a id="security.signin.failureWindowSecs"></a>
<a id="security.signin.lockSecs"></a>
### Temporary credential-failure locks

Global limits default to 10 rejected mailbox credentials and 5 rejected admin credentials per
trusted source IP in a rolling 900-second window. `security.signin.mailboxFailureLimit` and
`security.signin.adminFailureLimit` accept 1–100. `security.signin.failureWindowSecs` and
`security.signin.lockSecs` accept 30–86400 seconds and default to 900. These locks are distinct
from `signin.retryCooldownSecs` (failed-attempt pacing) and manual global IP bans. Source counters
are durable across replicas; rejection while locked does not extend expiry. Admin and mailbox
counters are separate. A successful completed login resets its matching source/surface counter;
issuing an MFA challenge is not success. Typed network, configuration and unknown-challenge errors
do not count as rejected credentials. Existing permanent bans remain until an operator removes them.

<a id="security.signin.geoScope"></a>
<a id="security.signin.geoMode"></a>
<a id="security.signin.geoCountries"></a>
<a id="security.signin.geoUnknown"></a>
### Sign-in country policy

`security.signin.geoScope` is off by default; mailbox, admin, and all apply to new sign-ins only.
`security.signin.geoMode` selects allow (default) or deny for the uppercase two-letter country
list `security.signin.geoCountries` (default empty). `security.signin.geoUnknown` explicitly
allows or denies unmapped addresses (default deny). An active policy with a missing or unreadable
country database refuses admission, including when unknown addresses are allowed. The local database
is managed under Security → Country database or supplied with `MW_GEOIP_DB`
([Country database](country-database.md)); lookups never leave the server. Inspect the current-source
diagnostic under Observability before enabling. Existing authenticated requests and sessions are
not governed by this sign-in policy; broader session geofencing is not implemented.

<a id="trust-tiers"></a>
### Trust tiers, bot classes and the unknown-country admin block

Every request gets one tier: authenticated (a valid session; never scaled), known (anonymous from an IPv4 address or IPv6 /64 with a successful sign-in inside `security.trust.knownTtlDays`) or unknown. The tier scales only anonymous request allowances: the per-address request budget, `/api/discover`, the sign-in cooldown and the challenge difficulty. It never bypasses a password, second factor, sign-in lockout, SSRF gate, active ban or abuse signal. Failed sign-ins and unauthenticated requests never make a source known. The table is bounded and holds a keyed hash of the source, its country, a last-seen time and a small account count. It is kept in memory and saved to the settings store (see Saved known sources below); at startup the saved copy is merged with a rebuild from the successful rows the authentication log still holds (`logs.auth.retentionDays`). A forwarded address counts only through the trusted-proxy rules; `/healthz` and `/readyz` are untouched. Changes apply within 30 seconds.

**Saved known sources.** With `security.trust.persist` on (the default) the table is saved every `security.trust.persistIntervalSecs` (default 300 s, 30-3600), only when it changed, and once at graceful shutdown; a save never delays or fails a sign-in, and a failed save is logged once per interval and retried. Stored, in one row of the settings table named `trust-tier:v1` (no extra table or file): for each source a hash keyed from the server key (the address, or the IPv6 /64, is never stored), its two-letter country code, the last sign-in time, and up to 16 keyed hashes of account identifiers (used only as a count), plus the latest sign-in time per country. At most `security.trust.knownCapacity` sources are kept, the oldest dropped first, and entries older than `security.trust.knownTtlDays` are dropped both when saving and when loading, so nothing outlives the window. The row is authenticated with a key derived from the server key: a row that was edited, copied from another server or written by a newer version is ignored with one log line and the table starts from the authentication-log rebuild. Changing the server key therefore makes the saved table unusable. Replicas that share one store share the row: each save merges what is there (latest sign-in time wins, account hashes are united), and a save can briefly omit a peer's newest entries until the next interval. A snapshot restored after a rollback of the database can bring back sources whose sign-ins were within the window at the time of the snapshot; they expire by their own age. To forget every known source, call `DELETE {console}/security/trust-table` (needs `bans.write` and the ban step-up; Security, Admin probe shows the entry count, last save and entries restored at startup): the table and the saved row are emptied and earlier authentication-log rows are no longer used to rebuild it. Turning the setting off stops writing and loading; use the same action to remove a copy already saved.

Bot classes (`security.trust.ua*`) act only on anonymous requests, by claimed user-agent (a header, not verified identity): `allow` skips the user-agent budget, `limit` keeps it, `block` answers 403 with `X-Robots-Tag: noindex, nofollow, noai`. A signed-in session is never blocked by class. `security.protection.userAgentExceptions` keeps a needed client allowed. The app serves no `robots.txt` or `ai.txt`.

The admin-console country block adds a rule to probing protection (it needs `security.adminProbe.enabled`): a probe of the console (probe list, console path guesses, unauthenticated console API calls, refused console sign-ins) from a source that is not known, not an authenticated administrator, and whose country has no successful sign-in inside the window and is not in `security.trust.adminGeoCountries`, counts toward `security.trust.adminGeoThreshold` and then blocks the source through the same tracker as other admin-probe blocks, with escalating lengths. The block shows in Security, Admin probe with the reason "admin discovery from unknown country" and is lifted with the existing one-click unblock. Without a readable country database nothing is blocked by this rule. To recover a locked-out administrator: sign in from another network, add the network to `security.adminProbe.allowlist`, add the country to `security.trust.adminGeoCountries`, or set `MW_ADMIN_GEO_ENABLED=false` (or `MW_ADMIN_PROBE_ENABLED=false`) and restart.

<a id="account-signin-geography"></a>
### Per-account sign-in country policy

Off by default. `security.signin.accountGeoMode` is a global/domain/user setting: the administrator sets the instance default and can lock or force it; a user changes it under Settings, Security when not locked. `block-unusual-countries` refuses a sign-in from a country the account has not signed in from (the first sign-in is always allowed; the history is the account's own durable country list, see below); `block-foreign-countries` refuses countries outside the allowed list. Allowlisted IPs and countries (an instance-wide pair set by the administrator plus the account's own pair; the administrator can also write the account's own pair) always pass this policy and nothing else. It applies after credentials are proven, to webmail password, passkey, SSO and second-factor sign-ins, never to existing sessions, IMAP/SMTP/app-password clients or the admin console. A blocked sign-in is recorded in the authentication log (reason `account-geo-*`, with the country) and shows a generic message. Saving a policy that would block the caller's current address and country is refused (409 `signinGeographySelfLockout`). Recovery: another allowed network, an administrator editing the user's allowlist or turning the mode off for that user, or the operator setting the instance default and lock.

**Accuracy:** country detection uses an IP geolocation database that can be wrong or out of date. VPNs, mobile carriers, proxies and travel can block a legitimate sign-in or let a foreign one through. Add trusted IPs or countries to the allowlist.

<a id="account-geo-history"></a>
#### Country history for "unusual countries"

`block-unusual-countries` judges "usual" from a separate, durable list kept per account, for `security.signin.accountGeoHistoryDays` days (default 365, 30 to 3650). The retention of the authentication log (`logs.auth.retentionDays`) does not change it.

What is stored, exactly: one row in the settings table per account, key `acct-geo:v1:<account id>`, holding a list of at most 64 entries. Each entry is an ISO 3166 country code, the time of the first and the last successful sign-in from that country, and how many such sign-ins there were. Nothing else: no IP addresses, devices, user agents or sign-in methods. When the list is full the entry with the oldest last-seen time is dropped. Entries whose last sign-in is older than the retention are ignored immediately and removed by an hourly sweep.

When it is written: only after a sign-in has completed (the geography decision allowed it and the session was kept), and only while the account's effective mode is `block-unusual-countries`. The first time the policy needs an account that has no list, the list is seeded once from the successful rows the authentication log still holds. The first sign-in of an account with an empty list is always allowed.

The user sees the list under Settings, Security, Sign-in geography ("Countries seen") and can forget it. Forgetting empties the list, keeps a marker so the log is not read again for what happened before, and the next sign-in is allowed from anywhere and starts the list again. The row is removed when the account's identity is retired. Local-network addresses have no country and are never recorded.

| Key | Default | Range | Meaning |
|---|---|---|---|
| <a id="security.trust.enabled"></a>`security.trust.enabled` | `true` | bool | Derive a trust tier per request. Off treats every anonymous request as unknown with the baseline limits. |
| <a id="security.trust.knownTtlDays"></a>`security.trust.knownTtlDays` | `30` | 1-365 | How long a successful sign-in keeps its source known. |
| <a id="security.trust.knownCapacity"></a>`security.trust.knownCapacity` | `10000` | 100-100000 | Most known sources kept in memory; the oldest is dropped first. |
| <a id="security.trust.persist"></a>`security.trust.persist` | `true` | bool | Save the known-source table to the settings store and load it at startup (see Trust tiers). Off writes and loads nothing; a copy already saved stays until it is forgotten. |
| <a id="security.trust.persistIntervalSecs"></a>`security.trust.persistIntervalSecs` | `300` | 30-3600 | Seconds between saves. A save happens only when the table changed since the last one, and once more at graceful shutdown. |
| <a id="security.trust.unknownPercent"></a>`security.trust.unknownPercent` | `100` | 10-100 | Allowance of an unknown source as a percentage of the configured limits; lower is stricter. |
| <a id="security.trust.knownPercent"></a>`security.trust.knownPercent` | `200` | 100-1000 | Allowance of a known source; 200 doubles request budgets and halves the sign-in cooldown and challenge difficulty. |
| <a id="security.trust.uaMissing"></a>`security.trust.uaMissing` | `limit` | allow, limit, block | Anonymous request with an empty user-agent. |
| <a id="security.trust.uaUncommon"></a>`security.trust.uaUncommon` | `limit` | allow, limit, block | Anonymous request with an unrecognised user-agent. |
| <a id="security.trust.uaAutomation"></a>`security.trust.uaAutomation` | `limit` | allow, limit, block | Anonymous request claiming a script, HTTP library, headless browser or generic bot. |
| <a id="security.trust.uaSearch"></a>`security.trust.uaSearch` | `limit` | allow, limit, block | Anonymous request claiming a search-engine crawler. |
| <a id="security.trust.uaAiTraining"></a>`security.trust.uaAiTraining` | `block` | allow, limit, block | Claimed AI training crawler (GPTBot, ClaudeBot, CCBot, Amazonbot, Bytespider, Google-Extended, Applebot-Extended). |
| <a id="security.trust.uaAiSearch"></a>`security.trust.uaAiSearch` | `block` | allow, limit, block | Claimed AI search crawler (OAI-SearchBot, PerplexityBot, Claude-SearchBot). |
| <a id="security.trust.uaAiUser"></a>`security.trust.uaAiUser` | `block` | allow, limit, block | Claimed user-triggered AI fetcher (ChatGPT-User, Claude-User). |
| <a id="security.trust.uaCustom"></a>`security.trust.uaCustom` | `limit` | allow, limit, block | Anonymous request matching `security.protection.userAgentPatterns`. |
| <a id="security.trust.adminGeoEnabled"></a>`security.trust.adminGeoEnabled` | `true` | bool | Unknown-country admin-discovery block. `MW_ADMIN_GEO_ENABLED=false` pins it off for recovery. |
| <a id="security.trust.adminGeoCountries"></a>`security.trust.adminGeoCountries` | `[]` | uppercase codes | Countries always treated as known, besides those of recent successful sign-ins. |
| <a id="security.trust.adminGeoLookupFailure"></a>`security.trust.adminGeoLookupFailure` | `allow` | allow, unknown | Source without a country: allow (not blocked, logged) or treat as an unknown country. |
| <a id="security.trust.adminGeoThreshold"></a>`security.trust.adminGeoThreshold` | `3` | 1-100 | Probes inside the window that start a block. |
| <a id="security.trust.adminGeoWindowSecs"></a>`security.trust.adminGeoWindowSecs` | `600` | 60-86400 | Window for the threshold. |
| <a id="security.trust.adminGeoBlockOnFirst"></a>`security.trust.adminGeoBlockOnFirst` | `false` | bool | Block on the first probe instead of the threshold. |
| <a id="security.trust.adminGeoBlockSecs"></a>`security.trust.adminGeoBlockSecs` | `3600` | 60-2592000 | First block length. |
| <a id="security.trust.adminGeoSecondBlockSecs"></a>`security.trust.adminGeoSecondBlockSecs` | `86400` | 60-2592000 | Second block length inside the repeat period. |
| <a id="security.trust.adminGeoMaxBlockSecs"></a>`security.trust.adminGeoMaxBlockSecs` | `604800` | 60-2592000 | Third and later block length. |
| <a id="security.trust.adminGeoRepeatDays"></a>`security.trust.adminGeoRepeatDays` | `30` | 1-365 | A block within this many days of the previous one is a repeat. |
| <a id="security.signin.accountGeoMode"></a>`security.signin.accountGeoMode` | `off` | off, block-unusual-countries, block-foreign-countries | Per-account sign-in country policy (global/domain/user; admin lock supported). |
| <a id="security.signin.accountGeoAllowCountries"></a>`security.signin.accountGeoAllowCountries` | `[]` | up to 50 ISO 3166 codes | The account's allowed countries. |
| <a id="security.signin.accountGeoAllowIps"></a>`security.signin.accountGeoAllowIps` | `[]` | up to 50 IPs or CIDRs | The account's allowed IP addresses and networks; a single IPv6 means its /64. |
| <a id="security.signin.accountGeoGlobalAllowCountries"></a>`security.signin.accountGeoGlobalAllowCountries` | `[]` | up to 100 ISO 3166 codes | Countries allowed for every account. |
| <a id="security.signin.accountGeoGlobalAllowIps"></a>`security.signin.accountGeoGlobalAllowIps` | `[]` | up to 100 IPs or CIDRs | Addresses and networks allowed for every account. |
| <a id="security.signin.accountGeoLookupFailure"></a>`security.signin.accountGeoLookupFailure` | `allow` | allow, deny | Source without a country while the per-account policy is on. |
| <a id="security.signin.accountGeoHistoryDays"></a>`security.signin.accountGeoHistoryDays` | `365` | 30-3650 | Days a country stays in an account's own sign-in history (`block-unusual-countries`). Older entries are ignored and removed. |
| <a id="security.geo.noDatabase"></a>`security.geo.noDatabase` | `allow` | allow, treat-as-unknown, block | Shared default when no country database is loaded. |
| <a id="security.geo.notFound"></a>`security.geo.notFound` | `allow` | allow, treat-as-unknown, block | Shared default when the database has no entry for the address. |
| <a id="security.signin.geoNoDatabase"></a>`security.signin.geoNoDatabase` | `block` | allow, block | Instance sign-in country policy (`geoScope`) when no database is loaded. |
| <a id="security.geo.sessionLookupFailure"></a>`security.geo.sessionLookupFailure` | `ignore` | ignore, alert | Session alerts when a request's country cannot be told. |

<a id="geo-lookup-failure"></a>
### When a country cannot be determined

Every country feature needs the local country database (Security, Country database). "No country" has two different causes, which the logs and the console keep apart:

* **no database** (`no-database`): none is loaded or readable. The features below are effectively inert; the Security centre shows a warning card with a link to install one whenever a country feature is switched on while no database is loaded, and the Country database page shows its build date and age.
* **not found** (`not-found`): a database is loaded and has no entry for the address (unallocated or reserved ranges).

A third case is never a failure: **local network** addresses (loopback, private, link-local, 100.64.0.0/10, unique-local IPv6) have no country by nature. They are allowed by every country feature and never blocked, counted or alerted on.

Values: `allow` (carry on, logged), `treat-as-unknown` (handle the source as a country on no list) and `block` (refuse a sign-in). `block` exists only where refusing is safe, which is a new sign-in; the admin-console rule treats it as `treat-as-unknown`, and no setting blocks an already-authenticated session for this reason except the older, explicit `security.signin.geoEnforceSessions`. Defaults keep today's behaviour.

| Feature | No database | Not found |
|---|---|---|
| Per-account sign-in policy | stricter of `security.geo.noDatabase` and `security.signin.accountGeoLookupFailure` (`deny` = `block`) | stricter of `security.geo.notFound` and `security.signin.accountGeoLookupFailure` |
| Instance sign-in policy (`security.signin.geoScope`) | `security.signin.geoNoDatabase` (`block` = fail closed, the default) | `security.signin.geoUnknown` |
| Admin-console unknown-country block | stricter of `security.geo.noDatabase` (capped at `treat-as-unknown`) and `security.trust.adminGeoLookupFailure` (`unknown`) | the same with `security.geo.notFound` |
| Session country-change alerts and travel checks | `security.geo.sessionLookupFailure` (`ignore` or `alert`, one alert per session per day) | same |
| Trust tier known countries, adaptive protection country rules | no country is recorded; nothing is blocked | same |

Precedence: a feature's own key and the shared `security.geo.*` default both apply and the stricter value wins (`allow` < `treat-as-unknown` < `block`). Treat-as-unknown in the per-account policy means: `block-foreign-countries` refuses the sign-in, and `block-unusual-countries` refuses it unless the account has no history (the first sign-in is still allowed).

**Warning:** `block` for the sign-in policies refuses every non-local sign-in whose country cannot be told. With no database loaded that is every sign-in. Install and check the database before choosing it, and keep an allowlisted IP for the administrator.

### Password spray: too many usernames from one source

A person who mistypes a password fails with one or two usernames. A password-spraying client tries one common password against many usernames, so the number of different usernames one source has failed with is a better signal than the number of failures. The tracker counts distinct usernames per source (IPv4 /32, IPv6 /64) inside `security.spray.windowSecs`. The source is the client address resolved through the trusted-proxy rules only: a spoofed `X-Forwarded-For` from an untrusted peer is ignored. Only failures with the reasons auth-rejected and credential-rejected count; authenticated requests, successes and second-factor refusals are exempt. A successful sign-in never counts and removes that username from the source's set, so users behind an office or campus NAT who succeed do not add up.

Defaults: 10 distinct usernames force the proof-of-work challenge for that source, 15 add extra pacing (`security.spray.paceSecs`, 10 seconds between attempts), 25 lock the source for `security.spray.lockSecs` (900) through the existing sign-in lock. A known source (a recent successful sign-in from the same address) has all three thresholds multiplied by `security.spray.knownMultiplier` (3). When the server starts requiring the challenge for a source that was not asked before, the public config turns `antiBot` on for that source and the refused request is answered 403 with `signinChallengeRequired`; the sign-in page then loads the challenge.

Privacy: only a keyed HMAC-SHA256 hash (16 bytes) of the lower-cased username is kept, in memory only, at most 2048 names per source and `security.spray.capacity` sources (the oldest are dropped). Usernames and passwords are never stored. An administrator unlocking a source resets its count.

| Key | Default | Range | Meaning |
| --- | --- | --- | --- |
| <a id="security.spray.enabled"></a>`security.spray.enabled` | `true` | bool | Count the distinct usernames one source fails with. |
| <a id="security.spray.windowSecs"></a>`security.spray.windowSecs` | `900` | 60-86400 | Window in which a source's failures are counted. |
| <a id="security.spray.challengeAt"></a>`security.spray.challengeAt` | `10` | 2-1000 | Distinct failing usernames that force the proof-of-work challenge for the source. |
| <a id="security.spray.paceAt"></a>`security.spray.paceAt` | `15` | 2-1000 | Distinct failing usernames that add extra pacing. |
| <a id="security.spray.lockAt"></a>`security.spray.lockAt` | `25` | 2-1000 | Distinct failing usernames that lock the source through the existing sign-in lock. |
| <a id="security.spray.paceSecs"></a>`security.spray.paceSecs` | `10` | 1-300 | Seconds between attempts at or above the pacing step. |
| <a id="security.spray.lockSecs"></a>`security.spray.lockSecs` | `900` | 30-86400 | Length of the temporary lock. |
| <a id="security.spray.knownMultiplier"></a>`security.spray.knownMultiplier` | `3` | 1-20 | Multiplier on the three thresholds for a known source (recent successful sign-in). |
| <a id="security.spray.capacity"></a>`security.spray.capacity` | `20000` | 100-200000 | Most sources tracked in memory; the oldest are dropped first. |

### Instance-wide spike detection (heightened mode)

Spike detection watches the whole instance rather than one source. Failed sign-ins are counted in five-minute buckets with five metrics: failed sign-ins, distinct failing sources, distinct failing usernames, failure ratio, and a distributed-spray signature (sources that each failed with at least 3 usernames in the bucket). The baseline is a slow exponentially weighted average, kept globally and per hour-of-week slot (168 slots), with time constant `security.spike.adaptHours` (168). The effective baseline is the larger of the slot and the global value until a slot has 36 visits, then the slot (not below 25% of the global value).

A signal needs the observed value to reach `security.spike.multiplierPercent` (400 = 4x) of the baseline and an absolute floor: 20 failures per minute (100 per bucket), 10 sources, 30 usernames per bucket; the ratio signal needs the failure floor and at least 60%. `security.spike.signalsRequired` (2) signals must trigger together; the distributed-spray signature counts as two. During `security.spike.warmupHours` (48) the baseline only learns and nothing is enforced.

A spike bucket and every bucket during heightened mode never update the baseline; each baseline update is clamped to 1.5x the baseline plus half the floor, and a gap over one hour (a restart) is skipped, not filled with zeros. Heightened mode lasts `security.spike.durationSecs` (1800), extended while signals stay above half their trigger level, then expires.

Heightened mode never locks the instance. Unknown-tier anonymous sign-ins need the proof-of-work challenge (`security.spike.forceChallenge`) and wait `security.spike.paceFactorPercent` (300) percent of the usual cooldown. Authenticated users and known sources are unaffected. The audit event `signin-spike-heightened` is the administrator alert, and Security, Adaptive protection shows the state read-only (`GET /security/session-watch`, capability `security.read`).

The baseline is stored as one fixed-size JSON document (about 30 KB) under the settings key `spike:baseline:v1`, written at most once per bucket. The current-bucket sets are in memory, use 64-bit keyed hashes and are bounded.

| Key | Default | Range | Meaning |
| --- | --- | --- | --- |
| <a id="security.spike.enabled"></a>`security.spike.enabled` | `true` | bool | Learn a failed-sign-in baseline and enter heightened mode on an instance-wide spike. Never locks the instance. |
| <a id="security.spike.multiplierPercent"></a>`security.spike.multiplierPercent` | `400` | 150-2000 | A signal counts at this percentage of its baseline (400 = four times). |
| <a id="security.spike.minFailuresPerMin"></a>`security.spike.minFailuresPerMin` | `20` | 1-10000 | Floor for the failure-rate signal (failed sign-ins per minute). |
| <a id="security.spike.minSources"></a>`security.spike.minSources` | `10` | 2-10000 | Floor for distinct failing sources per five-minute bucket. |
| <a id="security.spike.minUsernames"></a>`security.spike.minUsernames` | `30` | 2-10000 | Floor for distinct failing usernames per five-minute bucket. |
| <a id="security.spike.signalsRequired"></a>`security.spike.signalsRequired` | `2` | 1-4 | Signals that must trigger together; the distributed-spray signature counts as two. |
| <a id="security.spike.warmupHours"></a>`security.spike.warmupHours` | `48` | 1-720 | Hours of traffic observed before any enforcement. |
| <a id="security.spike.adaptHours"></a>`security.spike.adaptHours` | `168` | 6-2160 | Time constant of the baseline. |
| <a id="security.spike.durationSecs"></a>`security.spike.durationSecs` | `1800` | 60-86400 | Length of heightened mode, extended while signals stay above half their trigger. |
| <a id="security.spike.forceChallenge"></a>`security.spike.forceChallenge` | `true` | bool | Require the proof-of-work challenge for anonymous sign-ins from unknown sources in heightened mode. |
| <a id="security.spike.paceFactorPercent"></a>`security.spike.paceFactorPercent` | `300` | 100-1000 | Sign-in wait for unknown sources in heightened mode, as a percentage of the usual wait. |

### Session binding

Each web cookie session is bound to keyed hashes of the client that created it: browser family and browser major version number (the number is stored plain so that automatic updates are tolerated), OS family, the `Sec-CH-UA-Platform` hint, optionally the primary `Accept-Language` tag, the country (on by default) and the network (IPv4 /16, IPv6 /48; off by default because mobile networks move). There is no ASN binding; the app has no ASN database. Only web cookie sessions are bound: webmail `/api` and `/jmap`, and the admin console. Requests with an `Authorization` header (native shells), `x-api-key`, IMAP, SMTP, DAV, MCP and OAuth protocol clients, and the sign-in routes are exempt. The record is created at the first cookie request of a session (the first call after the login response), also for sessions that predate the feature.

Tolerant (default): any browser update is accepted; a version going back more than 2 majors, or a different browser family or OS, is a mismatch; the soft attributes (client-hints platform, language, country, network) mismatch only when two of them differ. Strict: any soft difference is a mismatch and a version more than 3 ahead is a mismatch. Missing headers never count. A blank User-Agent is recorded only and never acted on.

The action is set per surface: `off`, `detect` (record only), `step-up` or `revoke`. Defaults are `step-up` for webmail and `revoke` for the admin console. Step-up flags the session: every request except sign-out and the step-up route gets 403 `step_up_required` until the user confirms the password and second factor in the existing step-up dialog.

| Key | Default | Range | Meaning |
| --- | --- | --- | --- |
| <a id="security.sessionBinding.enabled"></a>`security.sessionBinding.enabled` | `true` | bool | Bind each browser session to keyed hashes of its client attributes. |
| <a id="security.sessionBinding.attributes"></a>`security.sessionBinding.attributes` | `["browser","os","hints","country"]` | list | Attributes bound: browser, os, hints, language, country, network (IPv4 /16, IPv6 /48). Unknown names are ignored. |
| <a id="security.sessionBinding.strictness"></a>`security.sessionBinding.strictness` | `tolerant` | tolerant, strict | Tolerant accepts browser updates and one soft change; strict flags any soft difference. |
| <a id="security.sessionBinding.webmailAction"></a>`security.sessionBinding.webmailAction` | `step-up` | off, detect, step-up, revoke | Action on a webmail session mismatch. |
| <a id="security.sessionBinding.adminAction"></a>`security.sessionBinding.adminAction` | `revoke` | off, detect, step-up, revoke | Action on an admin console session mismatch. |

### Session theft detection and country-change alerts

Three findings are checked per cookie session. Rotated-id reuse: after `/api/session/rotate` the old id leaves a hash marker; presenting it again after `security.theft.rotationGraceSecs` (30) revokes the whole session family and alerts, regardless of the configured action. Impossible travel: a country change within `security.theft.minTravelSecs` (3600). Concurrent use: A, B, A alternation within 5 minutes, by country (default) or optionally by network. The response to the last two is set per surface: `alert`, `step-up` or `revoke`; defaults `step-up` for webmail and `revoke` for the admin console.

Retention: `security.theft.retentionDays` (365). Per-session records and rotation markers (hashes, country codes, times) are swept hourly. They are stored in the settings table under `sess-sec:v1:<sha256>`, `sess-rot:v1:<sha256>`, notices under `sec-notice:v1:...` and a ring of the 50 most recent alerts under `sec-alerts:v1:recent`.

Country-change alert: on by default for every session. It alerts once per new country per session (the start country counts as seen), with `security.alerts.countryChangeCooldownSecs` (300) between alerts. An administrator can change the default (`security.alerts.countryChange` is global/domain/user), lock it, or switch it off globally with `security.alerts.countryChangeEnabled`. A user's own "off" is honoured only if `security.alerts.countryChangeUserMute` is true; otherwise the server keeps alerting. Country detection may be inaccurate; VPNs and mobile networks can cause false changes.

Channels (`security.alerts.channels`, a user choice that can be locked): `app`, `email` or `both`. Email means a message delivered into the user's own mailbox through the same path as other security alerts (engine APPEND or the guarded JMAP import). No outbound SMTP is used. If the account has no delivery session the alert stays in the app and the audit log. `security.alerts.emailEnabled` is the administrator switch. Sensitivity (`security.alerts.sensitivity`, a user choice): `low` reports only location findings and never steps up or revokes, halves the travel interval and turns concurrent use off; `normal` follows the configured actions; `high` doubles the travel interval and also checks concurrent networks.

In-app notices: at most 20 per account, kept `security.alerts.noticeRetentionDays` (30). The audit event `session-security-alert` carries the reason, the country pair and the short session id, never the cookie. The user sees notices under Settings, Security, Sessions and can dismiss them or sign out everywhere.

| Key | Default | Range | Meaning |
| --- | --- | --- | --- |
| <a id="security.theft.enabled"></a>`security.theft.enabled` | `true` | bool | Session theft detection: rotated-id reuse, impossible travel, concurrent use. |
| <a id="security.theft.rotationGraceSecs"></a>`security.theft.rotationGraceSecs` | `30` | 0-600 | How long a rotated id may still arrive (an in-flight request) before it counts as reuse. |
| <a id="security.theft.minTravelSecs"></a>`security.theft.minTravelSecs` | `3600` | 60-172800 | A country change sooner than this is impossible travel. |
| <a id="security.theft.concurrentUse"></a>`security.theft.concurrentUse` | `country` | off, country, network | Flag alternating use (A, B, A) from different countries or networks within five minutes. |
| <a id="security.theft.webmailAction"></a>`security.theft.webmailAction` | `step-up` | alert, step-up, revoke | Response on a webmail session. Rotated-id reuse always revokes. |
| <a id="security.theft.adminAction"></a>`security.theft.adminAction` | `revoke` | alert, step-up, revoke | Response on an admin console session. |
| <a id="security.theft.retentionDays"></a>`security.theft.retentionDays` | `365` | 1-3650 | How long per-session records and rotation markers are kept; at least the longest session lifetime. |
| Key | Default | Range | Meaning |
| --- | --- | --- | --- |
| <a id="security.alerts.countryChange"></a>`security.alerts.countryChange` | `true` | bool | Country-change alert (global/domain/user; admin lock supported). Country detection may be inaccurate; VPNs and mobile networks can cause false changes. |
| <a id="security.alerts.countryChangeEnabled"></a>`security.alerts.countryChangeEnabled` | `true` | bool | Global switch; off disables the alert for everyone. |
| <a id="security.alerts.countryChangeCooldownSecs"></a>`security.alerts.countryChangeCooldownSecs` | `300` | 0-86400 | Minimum time between country-change alerts of one session. |
| <a id="security.alerts.countryChangeUserMute"></a>`security.alerts.countryChangeUserMute` | `false` | bool | Whether a user's own "off" is honoured. |
| <a id="security.alerts.channels"></a>`security.alerts.channels` | `both` | app, email, both | Delivery of session security warnings (global/domain/user; lockable). |
| <a id="security.alerts.emailEnabled"></a>`security.alerts.emailEnabled` | `true` | bool | Allow delivery into the user's own mailbox. |
| <a id="security.alerts.sensitivity"></a>`security.alerts.sensitivity` | `normal` | low, normal, high | Per-user sensitivity (global/domain/user; lockable). |
| <a id="security.alerts.noticeRetentionDays"></a>`security.alerts.noticeRetentionDays` | `730` | 1-3650 | How long in-app notices are kept (at most 20 per account). |

Restart behaviour: mailbox idle and absolute timeouts and rotation state were already persisted (`sessions.created_at` and `activity_at`; `rotate_session_security` preserves them; admin sessions use `admin_sessions.expires_at` and `absolute_expires_at`). The in-process `SessionGuard` in `hardening.rs` is a secondary clock that re-seeds leniently after a restart and never overrides the persisted clock. Step-up proofs are in memory and are dropped on restart; the user confirms again.


<a id="contacts.avatarMode"></a>
### Contact pictures (`contacts.avatarMode`)

Generated initials are the default and stay on the device. `off` hides avatars; `contacts` uses only embedded PNG/JPEG photos from the signed-in account address books, with initials as fallback. This global/domain/user setting supports administrator locks. No remote PHOTO URL, external avatar service, or inferred profile lookup is requested.

The server requires an authenticated account and exact contact email, reads at most 16 cards of 256 KiB each, and accepts embedded photos up to 128 KiB and 512 by 512 pixels. Images are re-encoded in the existing media jail and returned privately without caching. Unavailable or malformed pictures use initials. Imported or synchronized vCards can supply embedded photos; editing/uploading a profile photograph is a separate capability.

<a id="nextcloud.syncIntervalSecs"></a>
### Nextcloud refresh interval (`nextcloud.syncIntervalSecs`)
Global/domain/user integer, default 300 seconds, range 0–86400. Zero disables periodic refresh. Positive values have a 60-second runtime minimum. Only already connected native-engine accounts with active collection bindings are considered; the scheduler never logs into mailbox accounts. Two account refreshes run concurrently with a 30-second deadline and exponential failure backoff capped at one day. Manual and scheduled refreshes share the same account lock. Current capability, source route and linked credentials are checked again for each DAV operation.

## Message reader action placement

Every action has an independent global/domain/user enum: `toolbar`, `menu` or `hidden`. Toolbar actions still overflow into More when space is short. Users choose under **Settings > Message display > Message reader actions** and can reset a choice to inherit policy. Administrator locks hold the effective placement. Placement never grants an action blocked by a feature, permission, or the current message context.

<a id="reader.actions.reply"></a>
### Reply (`reader.actions.reply`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.reply-all"></a>
### Reply all (`reader.actions.reply-all`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.forward"></a>
### Forward (`reader.actions.forward`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.edit-draft"></a>
### Edit draft (`reader.actions.edit-draft`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.open-draft"></a>
### Open reply draft (`reader.actions.open-draft`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.delete"></a>
### Delete (`reader.actions.delete`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.archive"></a>
### Archive (`reader.actions.archive`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.move"></a>
### Move (`reader.actions.move`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.conversation"></a>
### View conversation (`reader.actions.conversation`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.links"></a>
### Review links (`reader.actions.links`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.read"></a>
### Read / unread (`reader.actions.read`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.flag"></a>
### Flag / unflag (`reader.actions.flag`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.pin"></a>
### Pin / unpin (`reader.actions.pin`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.spam"></a>
### Mark as spam (`reader.actions.spam`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.security"></a>
### Security mode (`reader.actions.security`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.headers"></a>
### Raw headers (`reader.actions.headers`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.sweep"></a>
### Sweep sender (`reader.actions.sweep`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.print"></a>
### Print (`reader.actions.print`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.export"></a>
### Export (`reader.actions.export`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.properties"></a>
### Message properties (`reader.actions.properties`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.zoom"></a>
### Zoom (`reader.actions.zoom`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.search"></a>
### Related search (`reader.actions.search`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.colors"></a>
### Message colors (`reader.actions.colors`)

Default `toolbar`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.save-sender"></a>
### Save sender (`reader.actions.save-sender`)

Default `menu`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.save-contacts"></a>
### Save message contacts (`reader.actions.save-contacts`)

Default `menu`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.focus-focused"></a>
### Move to Focused (`reader.actions.focus-focused`)

Default `menu`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.focus-other"></a>
### Move to Other (`reader.actions.focus-other`)

Default `menu`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.not-spam"></a>
### Not spam (`reader.actions.not-spam`)

Default `menu`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.view-source"></a>
### View message source (`reader.actions.view-source`)

Default `menu`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.create-filter"></a>
### Create filter (`reader.actions.create-filter`)

Default `menu`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actions.block-sender"></a>
### Block sender (`reader.actions.block-sender`)

Default `menu`. Choose `toolbar`, `menu` or `hidden`; global/domain/user policy and administrator locks apply.

<a id="reader.actionStyle"></a>
### Message action ribbon (`reader.actionStyle`)
Global/domain/user enum, default `icons`; `labels` adds visible text beside each native icon. Both styles preserve accessible action names, keyboard activation and themed explanatory tooltips. Mobile controls keep 44-pixel targets. User configuration is in Message display and administrator locks apply.

### Special-folder mappings

<a id="mail.folderRole.inbox"></a>
`mail.folderRole.inbox`: nullable owned mailbox target, global/domain/user, default null (automatic).

<a id="mail.folderRole.drafts"></a>
`mail.folderRole.drafts`: nullable owned mailbox target, global/domain/user, default null (automatic).

<a id="mail.folderRole.sent"></a>
`mail.folderRole.sent`: nullable owned mailbox target, global/domain/user, default null (automatic).

<a id="mail.folderRole.trash"></a>
`mail.folderRole.trash`: nullable owned mailbox target, global/domain/user, default null (automatic).

<a id="mail.folderRole.junk"></a>
`mail.folderRole.junk`: nullable owned mailbox target, global/domain/user, default null (automatic).

<a id="mail.folderRole.archive"></a>
`mail.folderRole.archive`: nullable owned mailbox target, global/domain/user, default null (automatic).

Use `{"path":"INBOX/Trash"}` for an exact upstream path or `{"id":"mailbox-id"}` for one account. Each role inherits and locks independently. Native engine overrides do not rewrite backend discovery data; resetting restores automatic roles. Missing targets and conflicting role assignments do not silently fall back. Proxy accounts retain their upstream role contract.

<a id="security.signin.geoEnforceSessions"></a>
`security.signin.geoEnforceSessions` defaults to false. When enabled, the same country scope,
list and unknown-address policy checks incoming authenticated mailbox/admin requests,
native bearer requests and signed reader content. It does not silently revoke stored sessions;
access resumes from an allowed source. Public pages and logout remain available. New sign-ins
and recovery sign-ins retain their existing country checks. Long-lived streams already open
before a policy change are checked on reconnect, not terminated retroactively.

## Diagnostics budget (`rateLimit.*`)

Diagnostic runs (`POST {console}/diag/run`) and backend checks (`POST {console}/diag/jobs`) are charged to the signed-in admin session that starts them, in a bucket keyed by the session and not by its address, so admins behind one office address do not share it. Starting a backend check while the same session's check is still running returns the running check and is not charged. A refusal is `429` with `Retry-After` and `retryAfterSecs`. Sign-in, step-up, password changes and linked-mailbox renewals keep their own strict limiters and are not affected.

These keys are written only through `PUT {console}/rate-limits` (security policy permission, step-up confirmation, audited as `rate-limits-changed`); the generic settings routes refuse them. Values are per replica and reset on restart.

<a id="rateLimit.diagnosticsBurst"></a>

`rateLimit.diagnosticsBurst` (default `10`): Diagnostic runs and backend checks an admin session may start in a row. Starting a check that is already running returns that check instead of counting again.

<a id="rateLimit.diagnosticsPerMinute"></a>

`rateLimit.diagnosticsPerMinute` (default `10`): Diagnostic runs and backend checks per minute an admin session regains.

## Leeway for signed-in clients (`ratelimit.*`)

Concurrency gates are per signed-in account, with a process ceiling behind them, and they queue for `ratelimit.queueMs` before refusing. A refusal is `429` (or `503` for a saturated image proxy) with `Retry-After` and `RateLimit-Limit`, `RateLimit-Remaining` and `RateLimit-Reset`. Every key is global; the ones marked domain also accept a per-domain value, resolved from the domain of the signed-in address. The values apply within about fifteen seconds. See [Request protection limiters](request-protection.md) for every limiter and what it is keyed by.

<a id="ratelimit.queueMs"></a>

`ratelimit.queueMs` (default `3000`): Longest a request waits for a free slot (JMAP concurrency, image decoders, preview workers, delivery-status parsing) before it is refused with `429`. Zero refuses at once. Global and per domain.

<a id="ratelimit.jmap.perAccountConcurrent"></a>

`ratelimit.jmap.perAccountConcurrent` (default `8`): JMAP requests one signed-in account may run at once, across its tabs and devices; never shared with another account or with other users behind the same address. Not below 4, the value the session resource advertises as `maxConcurrentRequests`. Global and per domain.

<a id="ratelimit.jmap.globalConcurrent"></a>

`ratelimit.jmap.globalConcurrent` (default Auto): JMAP requests one server process runs at once, all accounts together. Auto is the derived HTTP request limit, at least 256; a stored value (4–16384) wins. Global only.

<a id="ratelimit.session.burst"></a>

`ratelimit.session.burst` (default `60`): Client timing reports one session may send in a row. Keyed by session, never by address. Global and per domain.

<a id="ratelimit.session.perMinute"></a>

`ratelimit.session.perMinute` (default `30`): Client timing reports per minute a session regains. Global and per domain.

<a id="ratelimit.anon.burst"></a>

`ratelimit.anon.burst` (default `60`): Requests one address may make to the anonymous cookie-consent routes in a row. The sign-in routes and the per-address request-protection budget are not affected. Global only.

<a id="ratelimit.anon.perMinute"></a>

`ratelimit.anon.perMinute` (default `30`): Requests per minute an address regains on those routes. Global only.

<a id="ratelimit.trustedMultiplier"></a>

`ratelimit.trustedMultiplier` (default `150`): Percentage of `security.protection.accountRequests` a signed-in mailbox gets when the request comes from a source with a successful sign-in on record (`security.trust.knownTtlDays`). 100 keeps the base allowance. Applies only while request protection enforces the account budget; it never relaxes the anonymous, administrator or user-agent budgets or an active block. Global only.

## Aggregate and adaptive request protection

State is bounded to 20,000 subjects and 10,000 decision events. Expired state is excluded from enforcement and views immediately. A lifecycle-bound maintenance task removes at most 128 expired subjects and 128 expired events per minute, with additional cleanup during administrative reads and new-subject admission; physical removal can therefore lag logical expiry during a backlog. Empty OFF deployments perform no counter or maintenance writes. Decision events expire logically after 30 days.

<a id="security.protection.rateMode"></a>

`security.protection.rateMode` (default `"off"`): Off by default. Observe records budget exhaustion without refusal; enforce returns a temporary 429. Existing protocol concurrency limits remain independent.

<a id="security.protection.adaptiveMode"></a>

`security.protection.adaptiveMode` (default `"off"`): Off by default. Observe records explainable typed anomalies and proposed actions; enforce applies bounded temporary throttles or blocks. This is a deterministic counter policy, not an AI classifier.

<a id="security.protection.clientRequests"></a>

`security.protection.clientRequests` (default `600`): Requests per window from one source address that is not signed in, and every sign-in or identity-confirmation request, across replicas. A request with a valid mailbox or admin session uses its own allowance instead. Zero disables this dimension; the source address comes only from the trusted proxy resolver.

<a id="security.protection.accountRequests"></a>

`security.protection.accountRequests` (default `1800`): Requests per window for one signed-in mailbox, across its sessions, devices and addresses and across replicas. Kept above the anonymous allowance so signed-in use has more room than an unknown address. Zero disables this dimension.

<a id="security.protection.adminRequests"></a>

`security.protection.adminRequests` (default `1200`): Requests per window for one signed-in administrator, across replicas. Kept above the anonymous allowance. Zero disables this dimension.

<a id="security.protection.rateWindowSecs"></a>

`security.protection.rateWindowSecs` (default `60`): Fixed request-budget interval. Capacity load shedding and ordinary not-found responses are not adaptive evidence.

<a id="security.protection.adaptiveClients"></a>

`security.protection.adaptiveClients` (default `true`): Enable this subject dimension when adaptive mode is active. Accounts and administrators are counted only after their identity is verified.

<a id="security.protection.adaptiveAccounts"></a>

`security.protection.adaptiveAccounts` (default `true`): Enable this subject dimension when adaptive mode is active. Accounts and administrators are counted only after their identity is verified.

<a id="security.protection.adaptiveAdmins"></a>

`security.protection.adaptiveAdmins` (default `true`): Enable this subject dimension when adaptive mode is active. Accounts and administrators are counted only after their identity is verified.

<a id="security.protection.shortWindowSecs"></a>

`security.protection.shortWindowSecs` (default `300`): Rolling observation window. Long windows support hours through thirty days; bucket rounding can retain at most one extra sixty-fourth of a window.

<a id="security.protection.shortMinimumSamples"></a>

`security.protection.shortMinimumSamples` (default `30`): Minimum observed normal plus anomalous requests before the ratio trigger applies. The absolute anomaly threshold is independent of this minimum.

<a id="security.protection.shortAbsoluteAnomalies"></a>

`security.protection.shortAbsoluteAnomalies` (default `20`): Trigger when this many selected anomalies accumulate, even when normal requests dilute the ratio. Zero disables this trigger.

<a id="security.protection.shortRatioPercent"></a>

`security.protection.shortRatioPercent` (default `50`): Trigger when selected anomalies reach this percentage after the minimum sample count. Either the absolute or ratio trigger suffices. Zero disables this trigger.

<a id="security.protection.longWindowSecs"></a>

`security.protection.longWindowSecs` (default `604800`): Rolling observation window. Long windows support hours through thirty days; bucket rounding can retain at most one extra sixty-fourth of a window.

<a id="security.protection.longMinimumSamples"></a>

`security.protection.longMinimumSamples` (default `100`): Minimum observed normal plus anomalous requests before the ratio trigger applies. The absolute anomaly threshold is independent of this minimum.

<a id="security.protection.longAbsoluteAnomalies"></a>

`security.protection.longAbsoluteAnomalies` (default `100`): Trigger when this many selected anomalies accumulate, even when normal requests dilute the ratio. Zero disables this trigger.

<a id="security.protection.longRatioPercent"></a>

`security.protection.longRatioPercent` (default `25`): Trigger when selected anomalies reach this percentage after the minimum sample count. Either the absolute or ratio trigger suffices. Zero disables this trigger.

<a id="security.protection.normalCapPerBucket"></a>

`security.protection.normalCapPerBucket` (default `1000`): Bound the normal baseline learned in each rolling-window bucket. Independent absolute anomaly budgets prevent unlimited valid-request padding from hiding abuse.

<a id="security.protection.signals"></a>

`security.protection.signals` (default `["malformed","oversized","credential-rejected"]`): Select authoritative malformed, oversized, credential-rejected, permission-denied, body-deadline or opt-in admin-route-miss observations. Admin route probing excludes entity-not-found responses and static assets; generic status codes, capacity refusals and user-agent strings do not establish abuse.

<a id="security.protection.throttleSecs"></a>

`security.protection.throttleSecs` (default `3`): First threshold crossing starts a fixed throttle deadline. Requests during that deadline do not extend it.

<a id="security.protection.blockSecs"></a>

`security.protection.blockSecs` (default `300`): A later threshold crossing before recovery may escalate to this bounded block. No permanent account lock is created.

<a id="security.protection.decaySecs"></a>

`security.protection.decaySecs` (default `86400`): After this anomaly-free interval and expiry of the current action, escalation returns to its initial stage. Rolling evidence expires according to its configured windows.

<a id="security.protection.exemptClients"></a>

`security.protection.exemptClients` (default `[]`): Exact IP addresses or CIDR networks exempt only the client dimension. Verified account limits still apply. Use deliberately for shared NAT networks; forwarded addresses are trusted only through configured proxies.

<a id="security.protection.exemptAccounts"></a>

`security.protection.exemptAccounts` (default `[]`): Exact server-verified native mailbox account IDs exempt only their account dimension, never the source-client dimension. Proxy account subjects use `proxy:` followed by SHA-256 of the JSON tuple containing the verified canonical service authority and upstream account ID; independent services sharing an account ID remain separate. Proxy exemptions must use this qualified subject, never a raw upstream account ID. Legacy proxy API keys without a verified service realm cannot access protected work while account-level enforcement is enabled; observe-only mode leaves them accessible but cannot record an account dimension. Trusted-client protection still applies. Email addresses and caller-supplied account parameters are not identity evidence.

<a id="security.protection.exemptAdmins"></a>

`security.protection.exemptAdmins` (default `[]`): Exact authenticated administrator IDs exempt only their administrator dimension. Existing sign-in failure locks and strict administrator session deadlines remain unchanged.

<a id="security.protection.storageFailure"></a>

`security.protection.storageFailure` (default `"closed"`): Closed refuses protected work when an enabled enforcement budget cannot be checked. Open temporarily permits it with a bounded operational warning. Observe-only failures never impose an enforcement action.

<a id="security.adminProbe"></a>
<a id="security.protection.probePathMode"></a>
### Immediate scanner-path protection (`security.protection.probePathMode`)

Global enum: `off`, `observe`, `enforce`; default **enforce**. Recognized CMS,
webmail, hosting-panel and server-console scans block their source on the first
request for `security.protection.blockSecs` (default 300 seconds). Independent of
the aggregate and adaptive switches, which remain off by default. Observe records
without refusing; Off disables this path rule. Honors
`security.protection.exemptClients` and verified operator recovery. The editable
scored admin-probe paths below do not replace this immediate catalog.
See [Request protection](request-protection.md#console-addresses-and-scanner-paths).

### Probing protection (`security.adminProbe.*`)

Counts requests that look for the admin console, per client network (an IPv4
address or an IPv6 /64, resolved through the trusted-proxy rules), and slows
then blocks a source that keeps going. These keys are changed through
`PUT {console}/security/admin-probe/policy` (step-up `banManage`), not the
generic settings route. See [Probing protection](../security/admin-panel.md#admin-probe-protection).

| Key | Default | Range | Meaning |
|---|---|---|---|
| <a id="security.adminProbe.enabled"></a>`security.adminProbe.enabled` | `true` | bool | On or off. `MW_ADMIN_PROBE_ENABLED` pins it. |
| <a id="security.adminProbe.graceAllowance"></a>`security.adminProbe.graceAllowance` | `10` | 0–1000 | Misses per window that are ignored; the score drains at this many points per window. |
| <a id="security.adminProbe.windowSecs"></a>`security.adminProbe.windowSecs` | `600` | 60–86400 | The grace window. |
| <a id="security.adminProbe.blockAfter"></a>`security.adminProbe.blockAfter` | `10` | 1–1000 | Misses above the grace allowance that start a block. |
| <a id="security.adminProbe.tarpitDelayMs"></a>`security.adminProbe.tarpitDelayMs` | `1500` | 0–10000 | Delay on each counted miss above the grace allowance (0 = off). |
| <a id="security.adminProbe.blockSecs"></a>`security.adminProbe.blockSecs` | `900` | 60–604800 | First block. |
| <a id="security.adminProbe.maxBlockSecs"></a>`security.adminProbe.maxBlockSecs` | `86400` | 60–2592000 | Cap for repeat blocks, which double each time. Must be at least `blockSecs`. |
| <a id="security.adminProbe.repeatWindowSecs"></a>`security.adminProbe.repeatWindowSecs` | `86400` | 0–2592000 | A block starting this soon after the previous one ended is a repeat. |
| <a id="security.adminProbe.blockStatus"></a>`security.adminProbe.blockStatus` | `"429"` | `429`, `403` | Status of the blocked answer (with `Retry-After`). |
| <a id="security.adminProbe.signals"></a>`security.adminProbe.signals` | all four | `probe-path`, `slug-guess`, `admin-signin-failed`, `admin-unauthenticated` | Which misses count. |
| <a id="security.adminProbe.probePaths"></a>`security.adminProbe.probePaths` | 340 paths (`/admin`, `/wp-admin`, `/.env`, `/manager/html`, `/jolokia`, …) | up to 512, each starting with `/` | Paths scanners ask for; matched as whole segments, any case. |
| <a id="security.adminProbe.allowlist"></a>`security.adminProbe.allowlist` | `[]` | up to 100 IPs/CIDRs | Never counted or blocked. |
| <a id="security.adminProbe.auditIp"></a>`security.adminProbe.auditIp` | `"masked"` | `masked`, `full` | Source in the audit log and the API: IPv4 /24 and IPv6 /48, or the address. |
| <a id="security.adminProbe.fail2banLog"></a>`security.adminProbe.fail2banLog` | `true` | bool | Write the `mailwoman[admin-probe]` line on each block. |

<a id="mail.requestDeliveryReceipt"></a>

`mail.requestDeliveryReceipt` defaults to false and controls the saved delivery-notification preference for new messages. The separate `receipts.dsnAllowed` policy governs whether the request is permitted; SMTP DSN support is still required.

<a id="appearance.customCssEnabled"></a>
### Personal appearance CSS (`appearance.customCssEnabled`)

Global switch, disabled by default. Enables restricted, parsed visual CSS scoped to the owner’s mailbox or administrator workspace. Network resources, imports, attributes, and positioning are refused. Enforced mailbox appearance locks pause custom CSS without deleting the saved source.

<a id="appearance.customJsEnabled"></a>
### Personal appearance scripts (`appearance.customJsEnabled`)

Global switch, disabled by default. Scripts run in a time-limited worker inside an opaque sandbox and can request only supported appearance changes. They receive no mail or account identifiers and have no application DOM access. This is an appearance API, not general application JavaScript.

<a id="mail.modifierSelection"></a>
<a id="mail.dragToFolder"></a>

`mail.modifierSelection` and `mail.dragToFolder` default to true and support global, domain and user values. Administrators can lock either interaction. Disabling modifier selection leaves the explicit selection toolbar available. Disabling drag does not disable the ordinary Move action. Dragging carries only a temporary local token, is fenced to the current account generation, and accepts real loaded folders only; it never grants permission beyond the server-authorized move.

<a id="admin.allowLastSuperadminLoss"></a>
### Last Super admin protection (`admin.allowLastSuperadminLoss`)

Global boolean, default `false`. The final enabled, unscoped Super admin is protected from deletion, disablement, role removal, deny overrides, and removal of its final passwordless sign-in credential. Built-in role definitions remain immutable. A full Super admin may explicitly enable loss of this access, with fresh authentication and consequence confirmation. The setting does not remove any access itself. Policy writes and destructive account mutations share one database lock across instances; deleting the policy restores protection. Losing all Super admin access requires local deployment administration to recover; it is never repaired by silently granting browser users privileges. With the deployment database and server key available locally, use `mailwoman admin admins create recovery-admin` (password from standard input), then `mailwoman admin admins grant-role recovery-admin super_admin`. Do not put the password in command-line arguments.

<a id="privacy.remoteImageDownloads"></a>
### Manual remote image downloads (`privacy.remoteImageDownloads`)

Global/domain/user boolean, default false. Allows an explicit image download through the privacy proxy without granting automatic image display. Signing and redemption both verify the current policy, session and exact image reference in the owned message. Existing image address, route, type, size and tracker protections apply; SVG is refused. Accepted images are decoded and served as PNG attachments, not original remote bytes. There is no direct external-link fallback. The server inspects at most 32 MiB of cached MIME and 1 MiB of HTML across 64 parts and 4,096 references. Missing, truncated, oversized or client-only decrypted bodies are unavailable for this action; client-provided HTML and reference markers are never trusted. Linked-file downloads also require an exact accepted link in the owned message. Manual image signing requires the expected account header, and redemption requires the same currently authenticated signing session and account.

<a id="privacy.remoteImagesToast"></a>
### Loading-images notification (`privacy.remoteImagesToast`)

Global/domain/user boolean, default true, with administrator locks. When a message's remote images load through the privacy proxy (after Show images, an existing sender or domain grant, or the `proxy` mode), the reader shows one notification for that message: "Loading images…", replaced in place by "Images loaded" or by the number of images that could not load with a Retry action. A load that is displayed within about 300 ms shows nothing. Switching message closes it. It is presentation only: which images load, and through what path, is still decided by `privacy.remoteContent` and the image grants. Users can turn it off in Settings › Privacy unless an administrator locks it.

<a id="privacy.sessions.showLinkedOrigin"></a>
### Linked mailbox origin in sessions (`privacy.sessions.showLinkedOrigin`)

Global/domain/user choice, default `"full"`, with administrator locks. A session created by linking a mailbox is listed in Settings > Security > Sessions as "Linked mailbox access". With `full` the row adds "from" and the sign-in name of the account that owns the link; `masked-local-part` keeps the first character and the domain (`a***@example.com`); `hidden` shows only that the session is linked. The linked mailbox address, the link type, the link creation time and a Revoke link access action are in the row's Link details. If the owning account no longer exists the row says "Unknown (removed account)". The origin is returned only in the signed-in user's own session list and the account id of the origin is never returned; the administrator sessions list does not include it. An unreadable setting is treated as `hidden`. The sessions search also matches the origin and mailbox addresses.

<a id="mail.resumeTabs"></a>
### Resume workspace tabs

`mail.resumeTabs` defaults to true and supports global, domain and user values with administrator locks. The browser stores bounded tab references, order, pins and active tab under both the wire account ID and verified storage authority, never message bodies or attachment URLs. Reopening resolves references under current authorization. Missing storage authority disables private persistence and automatic restoration; legacy raw-account-only records are not migrated automatically. Disabling the setting clears this workspace record without deleting the separate account-owned draft store.

<a id="mail.folderCounts"></a>
### Folder count display (`mail.folderCounts`)

Global/domain/user choice, default `"both"`. Select `none`, `unread`, `unreadIfAny`, `total`, or `both` for folder badges. `unread` shows the unread count, including 0; `unreadIfAny` shows it only while the folder has unread mail, and no bubble at 0. The Focused/Other inbox tabs follow the same choice. Users can change this under Settings > Folders unless an administrator locks the inherited value. Hiding counts changes their presentation only; it does not alter read state or mailbox totals. The value is resolved for the sign-in account, so every linked mailbox shows the same counts.

<a id="mail.folderCountScope"></a>
### Folders with counts (`mail.folderCountScope`)

Global/domain/user choice, default `"all"`. `all` keeps a count on every folder; `main` limits counts to folders with a role: Inbox, Drafts, Sent, Archive, Junk, Trash, Outbox and any other special-use folder the server reports. Custom folders and their subfolders then show no count. Users can change this under Settings > Folders unless locked. Resolved for the sign-in account, like `mail.folderCounts`.

<a id="mail.compactFolderBadges"></a>
### Secondary folder badge size (`mail.compactFolderBadges`)

Global/domain/user boolean, default `true`. Uses smaller badges outside Inbox. Users can inherit or override this in Settings > Folders unless locked by an administrator. Folder names remain left-aligned and long names truncate without displacing the count.

<a id="mail.focusedInbox"></a>
### Focused inbox (`mail.focusedInbox`)

Global/domain/user boolean, default `false`. When on, Inbox shows two tabs above the message list, Focused and Other; messages from newsletters and automated senders (no-reply, notification, marketing and similar addresses) go to Other. Other folders and search results always list every message. The Inbox header has no switch of its own: users turn it on or off in Settings > Folders and sidebar, and an administrator can set the deployment or domain default and lock it, which disables that control. Resolved for the sign-in account, like `mail.folderCounts`, so every linked mailbox shows the same tabs.

<a id="mail.accountUnreadBadge"></a>
### Unread count beside the mailbox name (`mail.accountUnreadBadge`)

Global/domain/user boolean, default `false`. When on, the sidebar head shows the Inbox unread count next to the signed-in address or nickname (the plain address, and the mailbox picker's button). The per-mailbox counts inside the mailbox menu are shown either way. Users can change this under Settings > Folders unless locked. Resolved for the sign-in account, like `mail.folderCounts`.

<a id="mail.priorityMarks"></a>
### Priority marks (`mail.priorityMarks`)

Global/domain/user setting, default `"both"`. Which priority marks the message list, conversations and reader show: both high and low, high only, or none. Users choose under Settings > Folders and sidebar unless locked.

<a id="mail.badge.auth"></a>
<a id="mail.badge.spam"></a>
<a id="mail.badge.sanitized"></a>
<a id="mail.badge.folder"></a>
<a id="mail.badge.list"></a>
### Reader badges (`mail.badge.auth`, `mail.badge.spam`, `mail.badge.sanitized`, `mail.badge.folder`, `mail.badge.list`)

Global/domain/user settings, one per badge in the reader's header row: the DMARC authentication badge (default `"always"`), the spam score badge (`"always"`), the sanitized HTML badge (`"notable"`) the folder badge (`"always"`) and the mailing list badge (`"always"`, shown when the message has a `List-Id` or `List-Unsubscribe` header; for it, `notable` means mail is still arriving after the user unsubscribed). Values: `always`, `notable` (only when there is something to look at: an authentication problem, a spam score above the ham band, HTML that was blocked, a message in Junk or Trash) and `never`. Users choose under Settings > Message display > Message badges, or right-click a badge, unless locked; a lock disables the control and the right-click items. The spam header is still read when its badge is hidden, because the notices below the header depend on it. `mail.showAuthStatus` keeps its own meaning: it leaves the SPF, DKIM and DMARC results out of the security details. Priority marks keep their own setting, `mail.priorityMarks`.

<a id="mail.list.unsubscribeMode"></a>
### Mailing list unsubscribe (`mail.list.unsubscribeMode`)

Global/domain/user setting, default `"ask"`. How the Unsubscribe action of the mailing list badge works when the message offers an RFC 8058 one-click `https` URL (`List-Unsubscribe` plus `List-Unsubscribe-Post: List-Unsubscribe=One-Click`). `ask` shows a confirmation, then the server sends the request (`POST /api/mail/list-unsubscribe`, egress class `unsubscribe`, so the list host sees the server and not the reader); `one-click-direct` sends it without the confirmation; `open-link` never sends it and only opens the list's web link or mail draft after the usual destination review. Without a one-click URL the web link or mail draft is always used. "Unsubscribed on" is stored in the user's browser only; "Always keep" is stored in the user's settings (`mail.list.keep`).

<a id="mail.list.keep"></a>
### Always keep (`mail.list.keep`)

Global/domain/user setting, default empty. The senders and mailing lists a user chose to always keep, one entry per line: `sender:alice@example.org` or `list:news.example.org` (the part of `List-Id` between the angle brackets). The reader's mailing list badge writes it ("Always keep"), so the choice follows the user to every browser. A kept sender is skipped by "Clean up this sender", by the unsubscribe suggestions and by the user's retention rules (retention sees only the sender, so `list:` entries do not stop a retention rule). An administrator can add entries globally or for a domain; a user adds their own on top.

<a id="mail.badge.density"></a>
### Reader badge density (`mail.badge.density`)

Global/domain/user setting, default `"compact"`. `compact` or `comfortable` height and padding for every badge in the reader's header row.

<a id="mail.badge.labels"></a>
### Reader badge labels (`mail.badge.labels`)

Global/domain/user setting, default `"text"`. `text` shows an icon and a short label; `icon` shows the icon only (the accessible name and the tooltip keep the full text; the spam score keeps its number).

<a id="mail.priorityMarks.style"></a>
### Priority mark style (`mail.priorityMarks.style`)

Global/domain/user setting, default `"icon"`. How a priority mark looks: an icon, an icon with the words High or Low, or a thin bar. Icon and text keep the meaning without colour.

<a id="mail.compose.priority.enabled"></a>
### Priority selector in the composer (`mail.compose.priority.enabled`)

Global/domain/user setting, default `true`. Show the Normal, High and Low priority selector in the composer Options group. When off, new mail is sent without priority headers.

<a id="mail.compose.priority.default"></a>
### Default message priority (`mail.compose.priority.default`)

Global/domain/user setting, default `"normal"`. The priority a new message starts with in the composer.

<a id="mail.priority.sendHeaders"></a>
### Priority headers written on send (`mail.priority.sendHeaders`)

Global/domain setting, default `["Importance","X-Priority","X-MSMail-Priority"]`. Which headers a high or low priority message gets when sent: any of Importance, X-Priority and X-MSMail-Priority. The server applies it to every message the composer submits. The engine writes Importance and X-Priority as a pair, so listing either one writes both; listing neither removes both, and X-MSMail-Priority (High, Low) is written only when listed. Messages stored before Mailwoman read priority headers show no mark in the list until they are opened once (the client reads the headers then and remembers the answer for the session); `is:high-priority` and `is:low-priority` find them after the account's search index is rebuilt.

<a id="mail.priority.trustSenderHeaders"></a>
### Trust sender-set priority (`mail.priority.trustSenderHeaders`)

Global/domain setting, default `"always"`. Whether a priority the sender set is shown: always, only when the message passed an aligned DMARC check, or never. Use trusted or never against senders who mark every message high priority.

<a id="properties.folder.enabled"></a>
### Folder properties dialog (`properties.folder.enabled`)

Global/domain/user setting, default `true`. Offer Properties in the folder menus and on the shortcut. When off, the dialog is not available.

<a id="properties.message.enabled"></a>
### Message properties dialog (`properties.message.enabled`)

Global/domain/user setting, default `true`. Offer Properties in the message menus and on the shortcut. When off, the dialog is not available.

<a id="properties.folder.sections"></a>
### Folder dialog sections (`properties.folder.sections`)

Global/domain setting, default `["general","remote","size","offline","overrides","notes","actions"]`. The sections of the folder Properties dialog: general, remote, size, offline, overrides, notes, actions. A section not listed is hidden.

<a id="properties.message.sections"></a>
### Message dialog sections (`properties.message.sections`)

Global/domain setting, default `["summary","scoring","headers","attachments","actions"]`. The sections of the message Properties dialog: summary, scoring, headers, attachments, actions. A section not listed is hidden.

<a id="properties.remoteLocation.visibility"></a>
### Remote location detail (`properties.remoteLocation.visibility`)

Global/domain setting, default `"masked-host"`. How much of the server-side location users see: full (host and path), masked-host (host partly hidden), path-only (mailbox path without the host), or hidden.

<a id="properties.headers.raw"></a>
### Raw headers (`properties.headers.raw`)

Global/domain setting, default `true`. Allow the message Properties dialog to list the raw headers. When off, only the parsed summary shows.

<a id="properties.scoring.show"></a>
### Scoring and authentication details (`properties.scoring.show`)

Global/domain setting, default `true`. Show spam score, authentication results and security signals in the message Properties dialog.

<a id="properties.folder.overrides.allowed"></a>
### Per-folder overrides allowed (`properties.folder.overrides.allowed`)

Global/domain setting, default `["counters","badgeColour","compactBadge","notifications","sort","threading","previewLines","markReadDelay","replyIdentity","unifiedInbox","hideWhenEmpty"]`. Which settings a user may override for a single folder. An override not listed is hidden and any stored value is ignored.

<a id="properties.folder.notes.enabled"></a>
### Folder notes (`properties.folder.notes.enabled`)

Global/domain/user setting, default `true`. Allow a description or note on each folder.

<a id="properties.folder.notes.maxLength"></a>
### Folder note length (`properties.folder.notes.maxLength`)

Global/domain setting, default `2000`. The most characters a folder note may hold.

<a id="properties.folder.sizeCompute"></a>
### Folder size computation (`properties.folder.sizeCompute`)

Global/domain setting, default `"on-open"`. When the size of a folder on the server is worked out: never, when the dialog opens, or in the background. Counting a large mailbox costs the server a scan. With `off` the server refuses `Mailbox/stats` with `sizeComputeOff` (HTTP 403), so a modified client cannot compute sizes either.

<a id="properties.offlineClear.enabled"></a>
### Clear offline cache per folder (`properties.offlineClear.enabled`)

Global/domain setting, default `true`. Allow users to clear the offline cache of a single folder from its Properties dialog.

<a id="export.folder.enabled"></a>
### Folder export (`export.folder.enabled`)

Global/domain setting, default `true`. Allow users to download a whole folder as a ZIP of messages. Each export is audited.

<a id="export.folder.format"></a>
### Folder export format (`export.folder.format`)

Global/domain setting, default `"both"`. The formats a folder export offers: a ZIP of .eml files, a ZIP holding an mbox file, or both.

<a id="export.folder.maxBytes"></a>
### Folder export size limit (`export.folder.maxBytes`)

Global/domain setting, default `2147483648`. The most bytes of messages one folder export may hold. A larger folder is refused with the size shown.

<a id="export.folder.maxMessages"></a>
### Folder export message limit (`export.folder.maxMessages`)

Global/domain setting, default `100000`. The most messages one folder export may hold.

<a id="export.folder.includeSubfolders"></a>
### Include subfolders in export (`export.folder.includeSubfolders`)

Global/domain/user setting, default `true`. Whether a folder export includes its subfolders by default, kept as a folder structure in the ZIP.

<a id="export.message.download.enabled"></a>
### Message download (`export.message.download.enabled`)

Global/domain setting, default `true`. Allow users to download a message as .eml, its headers only, or as an mbox file.

<a id="export.dialog.enabled"></a>
### Export dialog (`export.dialog.enabled`)

Global/domain/user setting, default `true`. Export in the message view and the message menus opens a dialog in place. When off, the menus offer a plain .eml download of the one message and nothing else.

<a id="export.formats"></a>
### Export dialog formats (`export.formats`)

Global/domain setting, default `["eml","mbox","txt","md","msg","docx","csv","json","pdf"]`. The formats the export dialog offers. The server refuses `/api/export/<id>` for a server-built format (eml, mbox, txt, md, msg, docx) that is not listed, and for every format while `export.message.download.enabled` is off; each message export, served or refused, writes a `user-message-export` audit row. `csv` and `json` are built in the browser from the message list rows and `pdf` is a print hint, so for those the list only decides what the dialog shows.

<a id="export.defaultFormat"></a>
### Export dialog default format (`export.defaultFormat`)

Global/domain/user setting, default `"eml"`. The format the dialog starts with; the first listed format is used when this one is not offered.

<a id="export.defaultScope"></a>
### Export dialog default scope (`export.defaultScope`)

Global/domain/user setting, default `"message"`. The scope the dialog starts with (message, conversation, selection, folder) when the place it was opened from offers it.

<a id="properties.message.permanentDelete"></a>
### Permanent delete from properties (`properties.message.permanentDelete`)

Global/domain setting, default `"allow"`. Whether the message dialog may delete a message for good: allow, ask twice, or deny. A message under legal hold is never deleted. Deleting this way cannot be undone. The server enforces it: a JMAP `Email/set` destroy marked `mailwomanPermanent` (what the message and selection Properties dialogs send) is refused with `permanentDeleteDenied` when the value is `deny`, and every destroy is refused with `legalHold` or `processingRestricted` while the account is under a legal hold (`dsr.legalHold.subjects`) or an active processing restriction.

<a id="properties.shortcut.enabled"></a>
### Properties shortcut (`properties.shortcut.enabled`)

Global/domain/user setting, default `true`. Open the Properties dialog from the keyboard on a focused folder or selected message.

<a id="properties.shortcut.key"></a>
### Properties shortcut key (`properties.shortcut.key`)

Global/domain/user setting, default `"Alt+Enter"`. The key combination that opens Properties; Alt+Enter by default.

<a id="metrics.defaultRangeSeconds"></a>
### Default request history range (`metrics.defaultRangeSeconds`)

Global seconds, default 3,600; bounded from 60 to 34,560,000. Applies when both history endpoints are omitted. Effective default is capped by the maximum range and retention.

<a id="metrics.maxRangeSeconds"></a>
### Maximum request history range (`metrics.maxRangeSeconds`)

Global seconds, default 2,592,000 (30 days); bounded from 3,600 to 34,560,000. The effective limit also respects `metrics.rollupDays` (1–1095 days). Request history records response-ready latency for requests that reach application middleware, not full streamed transfers or transport-parser rejections. Aggregate snapshots flush every 15 seconds; a sudden process loss can lose the unflushed tail. Minute snapshots are retained for 48 hours, hourly snapshots for the configured retention. Percentiles combine histogram counts across replicas, with no request paths, addresses or identities stored. Missing periods remain unavailable, not zero. Queries return at most 1,000 points and refuse scans exceeding 20,000 stored buckets; reduce the range if the deployment has too many replica snapshots. Only unscoped Dashboard read or Observability read access can see this server-wide history.

<a id="contacts.senderIcons"></a>
### Bundled sender icons (`contacts.senderIcons`)

Enabled by default, with global/domain/user overrides and administrator locks.
Recognised sender domains use bundled SVG icons; unknown senders use deterministic
initials from a 192-colour palette with at least 4.5:1 white-text contrast. Embedded
contact photos take priority when contact-photo mode is selected; hiding avatars
also hides domain icons. Government domains use a generic civic icon, not an
identity seal. Domain matching is an appearance hint, never authentication
verification. It does not request favicons, remote logos, or external profiles.

<a id="mail.brandAvatars"></a>
### Brand logos beside verified senders (`mail.brandAvatars`)

Enabled by default, with global/domain/user overrides and administrator locks.
The reader and the message list show a bundled brand logo beside the sender when the From domain, or any subdomain of it (`e.amazon.com`, `news.vinted.com`), belongs to a known brand. Public mailbox providers (Gmail, Outlook) are never brands. A logo is hidden, and the initials get an "unverified sender" tooltip, only when the message's cached authentication verdict says it failed: DMARC failed, DKIM failed without a DMARC pass, or SPF and DKIM both failed. A message that has not been checked yet keeps its logo.

<a id="mail.brandAvatars.requireAuth"></a>
### Authentication needed for brand logos (`mail.brandAvatars.requireAuth`)

`never` shows the logo whenever the domain matches. `known-failure` (default) allows unchecked messages and hides the logo on a known failure. `dmarc-or-dkim` requires aligned DMARC or a matching DKIM signature without a known failure. `dmarc` requires an aligned DMARC pass. `always` requires both aligned DMARC and DKIM for a domain of the same brand. Administrators can set or lock user and domain overrides.

Domain matching uses whole registrable-domain suffixes, so `paypal.com.evil.io` or `evilpaypal.com` never match. Logos are bundled with the app and nothing is requested
from the sender or a logo service. See `docs/brand-logos.md`.

<a id="contacts.favoritesFirst"></a>
### Favorites first in suggestions (`contacts.favoritesFirst`)

Enabled by default, with global/domain/user overrides and administrator locks.
When on, recipient suggestions in Compose list contacts marked as favorites ahead
of other matches; within each group the usual ranking applies. It only changes
the order: no suggestion is hidden, and favorites are a flag on the contact
(`CATEGORIES:favorite` in its vCard), stored per address book.

<a id="contacts.saveFromMessage.enabled"></a>
<a id="contacts.saveFromMessage.defaultScope"></a>
<a id="contacts.saveFromMessage.skipAutomated"></a>
<a id="contacts.saveFromMessage.addNote"></a>
<a id="contacts.saveFromMessage.defaultBook"></a>
<a id="contacts.saveSender.enabled"></a>
<a id="contacts.saveSender.useReplyTo"></a>
### Save contacts from a message (`contacts.saveFromMessage.*`, `contacts.saveSender.*`)

Message menus (list, thread row, reader More) offer Save sender as contact (one click) and Save contacts from this message (a dialog to choose among the sender, Reply-To, To and Cc). Both use the normal contact create path, so the Contacts feature switch, address-book rights and contact limits apply. Each key has global, domain and user values and administrator locks.

- `contacts.saveFromMessage.enabled` (default on): shows or hides Save contacts from this message.
- `contacts.saveFromMessage.defaultScope` (`sender`, `sender+replyto`, `all`; default `sender`): which participants are ticked when the dialog opens.
- `contacts.saveFromMessage.skipAutomated` (default on): no-reply, notification, mailer-daemon and bounce addresses, and the user's own addresses, are left out unless ticked by hand.
- `contacts.saveFromMessage.addNote` (default on): adds the note "Saved from a message on <date>" to the new contact.
- `contacts.saveFromMessage.defaultBook` (default `default`): address book id that receives the contact; `default` or an unknown id uses the default book.
- `contacts.saveSender.enabled` (default on): shows or hides the one-click Save sender as contact item.
- `contacts.saveSender.useReplyTo` (default off): saves Reply-To instead of From when the sender is a mailing list or notification address.

No avatar or remote content is fetched when saving.

<a id="mail.draftSaveMode"></a>
<a id="mail.saveEmptyDrafts"></a>
<a id="mail.draftDebounceMs"></a>
<a id="mail.draftIntervalSecs"></a>

By default, the composer skips automatic saves for new drafts that are empty or contain only a signature. Enable `mail.saveEmptyDrafts` to keep these drafts automatically. Users can also choose **Save to Drafts** to keep one explicitly.

Account draft saving supports global, domain and user defaults and administrator locks. `mail.draftSaveMode` defaults to `realtime` (after a typing pause), with `periodic` and `manual` alternatives. `mail.draftDebounceMs` defaults to 1000 and accepts 500–10000 milliseconds; `mail.draftIntervalSecs` defaults to 30 and accepts 5–3600 seconds. Manual mode disables scheduled upstream writes. These settings do not grant backend capabilities: a mapped, writable native IMAP Drafts folder and confirmed APPENDUID are required. Unsupported backends remain explicit. Interrupted or unconfirmed saves retain a durable uncertain claim and are never automatically repeated.

<a id="mail.showFrom"></a>

`mail.showFrom` is a global/domain/user boolean, default false. It controls the initial visibility of the composer From field. A per-compose ribbon action can reveal the field; visibility never grants permission to send as an address. Typed one-message addresses must pass current native or upstream sender authorization and are not saved as identities.

<a id="mail.replyFromMode"></a>

`mail.replyFromMode` is a global/domain/user enum, default `match`. When replying, replying to all or forwarding, `match` sends from the identity whose address the original was addressed to (To, then Cc; case-insensitive, and `user+tag@host` matches `user@host`; an exact address beats a plus-tag match) and falls back to the default identity. `default` always uses the default identity, `ask` matches the same way but lists the other candidates for a one-click change, and `keep` leaves the composer identity unchanged. The choice never grants permission to send as an address.

<a id="mail.replyAll.excludeOwnAddresses"></a>

`mail.replyAll.excludeOwnAddresses` is on by default and supports global, domain, and user values. Reply All omits the active mailbox address, its saved sending identities, and their plus aliases from To and Cc. Administrators can set a default or lock the value in Settings policy.

<a id="mail.replyFrom.useVirtualIdentity"></a>

`mail.replyFrom.useVirtualIdentity` is a global/domain/user boolean, off by default. In reply matching modes, it allows the composer to use an unambiguous original delivery address as a temporary From address if it has no saved identity and the server authorizes it. The draft keeps that sender choice. The server checks authorization again before sending.

<a id="mail.senderRestrictions"></a>

`mail.senderRestrictions` is an optional administrator-only policy available at server, domain, and mailbox scope. Open a mailbox in **Users → Sender restrictions** to set an override, inherit a broader policy, or try an address in the preview. The default `{}` adds no restriction. The `addresses`, `domains`, and `patterns` lists match exact addresses, exact domains, and complete From addresses respectively. A match in any list lets the address proceed to the upstream authority. The policy does not grant Send As permission.

<a id="mail.replyFrom.headerPriority"></a>

`mail.replyFrom.headerPriority` is a global/domain/user list of header names, default `Delivered-To`, `X-Original-To`, `To`, `Cc`. It is read when `mail.replyFromMode` is `match` or `ask`: the configured order determines which header supplies an exact, plus-address, or wildcard match. Domain-only matches are considered after all configured headers have been checked for an address match. Accepted names are `Delivered-To`, `X-Original-To`, `Envelope-To`, `X-Forwarded-To`, `Resent-To`, `To` and `Cc` (case-insensitive; unknown names and repeats are ignored, an empty or invalid list means the default). A header that is not listed is not read. The match order is: the exact address; plus-addressing (`user+tag@host` reaches `user@host`, and the reverse); an identity address written with `*` (`*@host` catches every address at that host, `user+*@host` any tag, `user@*.host` any subdomain); and, for the delivery headers other than `X-Original-To`, the same domain or a parent domain of the received address, which is how mail delivered to a catch-all alias is answered from the identity at that domain. The composer's status line names the header that matched ("From me@example.org (matched Delivered-To)"). The delivery headers are read from the stored message when a reply is opened, so they work for mail of IMAP, POP3 and JMAP accounts alike. The choice never grants permission to send as an address; a header cannot select an identity the account does not have.

<a id="privacy.stripMailerHeaders"></a>
### Outgoing mailer header privacy (`privacy.stripMailerHeaders`)

Defaults to true; global, domain and account overrides are supported, with administrator locks. Native SMTP/EWS submissions remove top-level X-Mailer, User-Agent and X-MimeOLE. Bodies, attachments and ARF report payloads are unchanged; upstream JMAP proxy sends are outside this boundary. See [outgoing header privacy](../deploy/outgoing-header-privacy.md) for pre-signed message conflicts and relay limitations.

<a id="security.protocol.framingMode"></a>
<a id="security.protocol.hostMode"></a>
<a id="security.protocol.hostPinningMode"></a>
<a id="security.protocol.pathControlMode"></a>
<a id="security.protocol.targetMode"></a>
<a id="security.protocol.pathLengthMode"></a>
<a id="security.protocol.methodMode"></a>
<a id="security.protocol.duplicateHeadersMode"></a>
<a id="security.protocol.forwardedMode"></a>
<a id="security.protocol.headerHygieneMode"></a>
<a id="security.protocol.bodyMode"></a>
<a id="security.protocol.maxPathBytes"></a>
<a id="security.protocol.maxQueryBytes"></a>
<a id="security.protocol.maxHeaderCount"></a>
<a id="security.protocol.maxHeaderValueBytes"></a>
<a id="security.protocol.maxCookieBytes"></a>
<a id="security.protocol.maxBodyBytes"></a>
<a id="security.protocol.allowedMethods"></a>
<a id="security.protocol.allowedHosts"></a>
<a id="security.protocol.exemptPrefixes"></a>

An early middleware checks the method, version, request target and headers of every request before routing, sign-in or body parsing, and classes what it finds. Each class `*Mode` is `off`, `detect` (log, count, feed adaptive protection, allow) or `enforce` (reject with a minimal 400, 405, 413, 414, 417 or 431 that repeats nothing the client sent; `Connection: close` after framing and Host rejects). Defaults: `framingMode`, `hostMode` and `pathControlMode` enforce; every heuristic class detects. `/healthz` and `/readyz` are never refused. Counters per class and mode are shown in the Adaptive protection page and `GET /bans/protection`. `exemptPrefixes` switches the heuristic classes off for whole path segments under a prefix; framing and path-control findings are never exempted. The guard sees only what the HTTP server hands the application: see [protocol guard](protocol-guard.md) for what the framework already refuses, what a front proxy must do, and the deferred custom-rule and virtual-patching plan.

<a id="security.health.mode"></a>
<a id="security.health.networks"></a>

`/healthz` and `/readyz` answer only to internal clients by default; anyone else gets the same 404 as an unknown path. `security.health.mode` is `internal-only` (loopback, private, link-local and unique-local client addresses; the default), `allowlist` (those plus `security.health.networks`, for example an external uptime monitor) or `open`. A request carrying the token in `MW_HEALTH_TOKEN` (header `X-Health-Token` or query parameter `token`) is admitted from any address in every mode; the token is an environment variable and is never stored or shown. A request that is not admitted is also not exempt from source bans, the protocol guard, admin-probe or request protection: the exemption those layers give the health paths applies only to admitted requests. The client address is the one resolved through `MW_FORWARDED_MODE` and `MW_TRUSTED_PROXIES`. **Behind a reverse proxy that is not configured that way, every request appears to come from the proxy, which is normally a private address, so the default rule admits the whole internet.** Configure the trusted proxy (see [reverse proxy](../deploy/reverse-proxy.md)) or set a token and the allowlist mode. Kubernetes kubelet probes come from the node address and Docker healthchecks from loopback, both internal.

<a id="security.protection.userAgentMode"></a>
<a id="security.protection.userAgentBlockBots"></a>
<a id="security.protection.userAgentCategories"></a>
<a id="security.protection.userAgentWeakRequests"></a>
<a id="security.protection.userAgentCrawlerRequests"></a>
<a id="security.protection.userAgentWindowSecs"></a>
<a id="security.protection.userAgentMaxAction"></a>
<a id="security.protection.userAgentScope"></a>
<a id="security.protection.userAgentAdaptive"></a>
<a id="security.protection.userAgentPatterns"></a>
<a id="security.protection.userAgentExceptions"></a>

User-agent protection is independently enabled (`userAgentMode: enforce`) even when the older rate/adaptive modes are off. It classifies self-claimed headers, not verified bot identities; see [crawler identification](crawler-identification.md). `userAgentBlockBots` defaults to `true`: selected recognized search, AI, automation and custom bot classes receive a temporary HTTP 429 block on their first request for `security.protection.blockSecs`. Missing or unfamiliar headers retain request budgets, and a single such header does not cause immediate refusal. Known browser and mail-client families have no extra budget. Authenticated sessions are excluded unless `userAgentScope` is `all`; sign-in requests remain anonymous. Public documents are covered; static resources and narrow recovery controls remain available.

`userAgentCategories` selects missing, uncommon, automation, search, ai-training, ai-search and ai-user. Setting `userAgentBlockBots: false` restores the previous request-budget behavior for bot classes: 600 requests per 60 seconds for missing/uncommon/automation/custom claims and 300 for search/AI claims by default. `userAgentWeakRequests`, `userAgentCrawlerRequests` and `userAgentWindowSecs` tune those allowances. `userAgentAdaptive` combines weak/repeated-request evidence with existing authoritative anomaly signals and rolling windows; missing or unfamiliar headers alone are not anomalies. `userAgentMaxAction` defaults to throttle and caps only weak/repeated escalation, not immediate bot blocks. Rate exhaustion and bot blocks use HTTP 429 with a temporary retry duration. Observe records decisions without refusing; off disables this extra dimension.

`userAgentPatterns` and `userAgentExceptions` accept at most 32 case-insensitive Rust regular expressions, each at most 256 bytes, with bounded compiled size and no backreferences/lookaround. Additional matches use the custom automation class and are covered by first-request bot blocking when selected. Exceptions affect only this dimension, never other sign-in, rate or adaptive protections. Source addresses use the existing trusted-proxy rules and keyed identifiers; raw headers are not retained. The editor simulator previews the same classifier and policy without updating counters.

The "what would happen" simulator (Security, Adaptive protection) can also include the trust tier (unknown, known, signed in), the claimed user-agent class, the country lookup result (a country code, not found, no database, or a local network address) and whether the request is an admin-console discovery probe. It then explains, in plain language: the per-address budget after `security.trust.unknownPercent` or `security.trust.knownPercent`, the sign-in cooldown and challenge difficulty after the same scaling, the action for the user-agent class (a signed-in session is never blocked by class), whether the unknown-country admin block would count the probe, with its threshold, window and first block length, and what sign-in heightened mode adds while it is on. These numbers come from the same functions the live request path calls (the simulator does not repeat their arithmetic), and the simulator never writes, counts or blocks anything. Saved trust and geography settings are used; unsaved drafts apply only to the protection rules.

The optional [client interface access gate](client-access.md) has a dedicated redacted, conditional API rather than plaintext settings-registry keys. Access-key and entry-slug restrictions both default to disabled.

## Session mail cache and speculative reads

The `mail.cache.*` policies apply to the current authenticated mailbox session.
Global/domain defaults and locks govern user overrides. This cache stores only
session memory; it does not enable persistent offline storage. Opening a cached
folder or message can paint immediately while the authenticated transport refreshes
it. Changes, sign-out and account-authority transitions invalidate cached data.
Serialized UTF-8 payload bytes count against the configured budget; browser object
and allocator overhead is not included in that number.

<a id="mail.cache.enabled"></a>
`mail.cache.enabled` — Enable session-memory caching. Default: `true`.

<a id="mail.cache.mailboxes"></a>
`mail.cache.mailboxes` — Cache folder first pages. Default: `true`.

<a id="mail.cache.messages"></a>
`mail.cache.messages` — Cache opened message payloads. Default: `true`.

<a id="mail.cache.refreshOnOpen"></a>
`mail.cache.refreshOnOpen` — Refresh in the background on every explicit open; false permits fresh-cache reuse. Default: `true`.

<a id="mail.cache.freshSeconds"></a>
`mail.cache.freshSeconds` — Fresh reuse interval,0–3600seconds, clamped to maximum age. Default: `30`.

<a id="mail.cache.maxAgeSeconds"></a>
`mail.cache.maxAgeSeconds` — Maximum age,1–86400seconds. Default: `300`.

<a id="mail.cache.maxEntries"></a>
`mail.cache.maxEntries` — LRU entry limit,1–512. Default: `32`.

<a id="mail.cache.maxBytes"></a>
`mail.cache.maxBytes` — Serialized payload budget,65536–268435456bytes. Default: `16777216`.

<a id="mail.cache.prefetchEnabled"></a>
`mail.cache.prefetchEnabled` — Enable bounded speculative folder-header reads. Default: `true`.

<a id="mail.cache.hoverEnabled"></a>
`mail.cache.hoverEnabled` — Pointer dwell triggers, only when master enabled. Default: `true`.

<a id="mail.cache.focusEnabled"></a>
`mail.cache.focusEnabled` — Keyboard focus triggers, only when master enabled. Default: `true`.

<a id="mail.cache.dwellMs"></a>
`mail.cache.dwellMs` — Pointer/focus dwell,0–10000milliseconds. Default: `200`.

<a id="mail.cache.idleEnabled"></a>
`mail.cache.idleEnabled` — Idle folder warming, only when master enabled. Default: `true`.

<a id="mail.cache.idleDelayMs"></a>
`mail.cache.idleDelayMs` — Idle delay,100–60000milliseconds. Default: `1500`.

<a id="mail.cache.maxConcurrency"></a>
`mail.cache.maxConcurrency` — Background read concurrency,1–4. Default: `1`.

<a id="mail.cache.maxQueued"></a>
`mail.cache.maxQueued` — Waiting speculative requests,1–64. Default: `8`.

<a id="mail.cache.preloadHeaders"></a>
`mail.cache.preloadHeaders` — Fetch additional recipient, delivery and reply headers with folder and search lists, including speculative folder reads. The reader loads those details on open when header preloading is off. Default: `false`.

<a id="privacy.bodyImageCacheEnabled"></a>
`privacy.bodyImageCacheEnabled` — Enable private browser caching of message-body images. Default: `true`. See [Body image browser cache](body-image-browser-cache.md).

<a id="privacy.bodyImageCacheTtlSecs"></a>
`privacy.bodyImageCacheTtlSecs` — Browser freshness lifetime from 60 to 94608000 seconds (three years). Default: `600`. User settings and administrator locks apply.

<a id="time.messageYear"></a>
`time.messageYear` — Show the message date's year: `auto` (show it for dates outside the current year), `always` or `never`. Default: `auto`. Configurable at server, domain and user scope.

<a id="time.messageShowTime"></a>
`time.messageShowTime` — Include the time in the message-list date. Default: `true`. Configurable at server, domain and user scope.

### Smart Archive

Smart Archive is disabled by default, and replacing normal Archive is separately disabled. Settings apply at server, domain and user scope; administrators can lock them. Context menus retain ordinary Archive; Smart Archive and its matching strategies appear only when enabled. Its submenu contains no settings shortcut. Matching uses metadata only, checks exact sender addresses or domain boundaries, and excludes the selected messages from its evidence. Unmatched messages use the configured fallback. Confirmation cancellation makes no changes. Smart moves support Undo.

<a id="mail.smartArchive.enabled"></a>
`mail.smartArchive.enabled` — Enable Smart Archive. Off by default. Default: `false`.

<a id="mail.smartArchive.replaceArchive"></a>
`mail.smartArchive.replaceArchive` — Replace the main Archive action. Ordinary Archive remains in context menus. Off by default. Default: `false`.

<a id="mail.smartArchive.strategy"></a>
`mail.smartArchive.strategy` — Matching: sender, domain, conversation or sender-frequency. Default: `"sender"`.

<a id="mail.smartArchive.multipleFolders"></a>
`mail.smartArchive.multipleFolders` — Ask, latest or most-used when related messages occupy several folders. Default: `"ask"`.

<a id="mail.smartArchive.confirmation"></a>
`mail.smartArchive.confirmation` — always, when-needed or never. Required destination choices still ask. Default: `"when-needed"`.

<a id="mail.smartArchive.fallback"></a>
`mail.smartArchive.fallback` — archive, choose or cancel when no filed history matches. Default: `"archive"`.

<a id="mail.smartArchive.historyLimit"></a>
`mail.smartArchive.historyLimit` — Inspect 10 to 100,000 matching metadata records independently per eligible folder for sender, domain or conversation history. Default: `1000`. Pages contain at most 200 metadata records and never request bodies. Reaching the limit requires review rather than proving there is no match.

<a id="mail.smartArchive.includeSubdomains"></a>
`mail.smartArchive.includeSubdomains` — Include child domains when matching a sender domain. Off by default. Default: `false`.

<a id="mail.smartArchive.excludedFolders"></a>
`mail.smartArchive.excludedFolders` — Additional role:name or id:folder-id exclusions. Default folders (including Archive), current, virtual and non-writable folders never count as matching destinations. Ordinary Archive is allowed only as the configured fallback. Default: `["role:inbox","role:sent","role:drafts","role:junk","role:trash"]`.

<a id="reader.actions.smart-archive"></a>
`reader.actions.smart-archive` — `toolbar`, `menu` or `hidden`. Default: `toolbar`; shown only while Smart Archive is enabled and replacement is off. Row actions accept `quick:smart-archive` or `more:smart-archive` in `mail.rowActions`.

<a id="mail.cache.preloadMessages"></a>
`mail.cache.preloadMessages` — Preload visible and nearby message bodies during idle, hover and focus. Default: `true`.

<a id="mail.cache.excludedFolders"></a>
`mail.cache.excludedFolders` — Exact role:<role> or id:<folder ID> exclusions, up to100rules. Default: `["role:trash","role:junk"]`.

Speculative reads use the existing configured transport and never activate a
reader, mark messages read, issue read receipts, fetch attachments, or fetch/sign
remote images. Foreground reads take priority; disablement and authority changes
cancel pending work. Save-Data, hidden documents and offline state suppress new
speculative work. Existing sanitizer/quarantine rules still apply to displayed
message bodies.

## Plain-text response templates

<a id="mail.templates.enabled"></a>
`mail.templates.enabled` defaults to true and supports global/domain/user defaults
and locks. It controls template use; it never sends a message automatically.

<a id="mail.templates.showInSidebar"></a>
`mail.templates.showInSidebar` defaults to true. Users can hide the Templates
workspace from the sidebar. Administrators can set and lock this preference.
In the workspace, a personal or shared template can start a new draft with its
optional subject, To, Cc and Bcc fields and plain-text body. Existing body-only
templates work in the workspace and in the compose ribbon.

<a id="mail.templates.allowPersonal"></a>
`mail.templates.allowPersonal` defaults to true and is administrative only
(global/domain/admin-user). False refuses new personal-template writes; removal
remains available.

<a id="mail.templates.shared"></a>
`mail.templates.shared` defaults to an empty list. Administrators control writes; authenticated users can read the shared library and the effective `mail.templates.allowPersonal` flag for their own account. Neither setting accepts ordinary user writes.

<a id="mail.templates.personal"></a>
`mail.templates.personal` defaults to an empty list and supports user overrides.
Writes require effective enabled and allowPersonal policies. Each list permits
20 unique entries with exact fields id/title/body: ASCII identifier1–64,
nonblank title1–80 Unicode characters without controls, and nonblank literal body
up to8000 Unicode characters permitting line breaks and tabs. The serialized list
is limited to65536bytes. Unknown fields, duplicate IDs and forbidden controls are
rejected. Text and whitespace are preserved; templates are never evaluated as code
or HTML.

## Mail composition, delivery and display

<a id="mail.composeWindow"></a>
`mail.composeWindow` chooses tab (default) or window for composing; global/domain/user policy.

<a id="mail.replyCopyToOriginal"></a>
`mail.replyCopyToOriginal` defaults false; prefer the original folder for reply copies when allowed.

<a id="mail.forwardMode"></a>
`mail.forwardMode` chooses inline (default) or attachment forwarding; global/domain/user policy.

<a id="mail.allowSend"></a>
`mail.allowSend` defaults true. When false for a user, the server refuses `EmailSubmission/set` creates with `403 setting_disabled` and the composer disables Send and its shortcut; drafts can still be saved. Global/domain/user policy; users can only change it when it is not locked.

<a id="mail.allowReply"></a>
`mail.allowReply` defaults true. When false, the reader and its shortcuts offer no Reply or Reply all. Enforced in the web client only.

<a id="mail.allowForward"></a>
`mail.allowForward` defaults true. When false, the reader and its shortcuts offer no inline or attachment Forward, and the selection toolbar's forward-as-attachment is disabled. Enforced in the web client only.

<a id="mail.allowDownload"></a>
`mail.allowDownload` defaults true. When false, the web client offers no message download, bulk download or attachment download, and `GET /api/export/{stableId}` (export and bulk mbox download) answers `403 setting_disabled`. `GET /jmap/download/...?download=true` answers the same `403`; the web client adds `download=true` to the single-message `.eml` download and to an attachment download link served by the server. Requests without it (message headers, spam score, inline parts and previews, which the reader fetches through the same route) are not refused, and an attachment the reader already fetched for preview is saved from the browser without another request, so a user who calls `/jmap/download` directly without `download=true` can still fetch a blob.

<a id="mail.allowPrint"></a>
`mail.allowPrint` defaults true. When false, the reader offers no Print action. Enforced in the web client only.

<a id="mail.showSpam"></a>
`mail.showSpam` defaults true. When false, the Junk folder is left out of the folder list and navigation, and messages marked `$junk` are left out of search results. Nothing is deleted. Enforced in the web client only.

<a id="mail.showAuthStatus"></a>
`mail.showAuthStatus` defaults true. When false, the reader does not show the SPF, DKIM and DMARC results of the Authentication-Results header. Unrelated warnings (spoofed sender, unsafe content) are not tied to this setting.

<a id="mail.closeOnDelete"></a>
`mail.closeOnDelete` defaults true. When true, deleting or moving to Trash the message open in the reader, a tab or a detached pane closes that view, whether the delete came from the reader, the list, a shortcut, a bulk action or another client. When false the reader keeps its previous behaviour (`mail.afterDelete` decides what is shown next).

<a id="mail.reader.unsafeHtmlMode"></a>
`mail.reader.unsafeHtmlMode` defaults `sanitized`. For messages whose HTML is detected as unsafe: `sanitized` shows the cleaned HTML automatically, `ask` offers a per-message button to show it, `strict` shows only safe text. Active content and automatic remote resources stay blocked in every mode. Global/domain/user policy; a lock enforces the mode.

<a id="reader.attachmentsDensity"></a>
`reader.attachmentsDensity` accepts `compact` (the default strip), `comfortable` (larger previews), and `list` (compact rows in columns that fit the reader). The layout and the three tooltip fields can be set at server, domain, or user scope.

<a id="cap.reading.delete_sender"></a>
`cap.reading.delete_sender` is an administrator-only global/domain capability, off by default. It permits the optional reader action to find all matching sender messages across folders and move them to Trash after confirmation. The user must also choose Toolbar or More for `reader.actions.delete-sender`, whose default is Hidden. Candidate queries are bounded and incomplete/truncated results refuse the action. Exact From addresses and mailbox rights are checked; this action never permanently deletes messages and uses normal Trash Undo.

<a id="reader.actions.delete-sender"></a>
`reader.actions.delete-sender` chooses `toolbar`, `menu`, or `hidden` (default). Global/domain/user policy. It does not grant the administrator capability.

<a id="reader.actions.finish-followup"></a>
`reader.actions.finish-followup` chooses `toolbar`, `menu` (default), or `hidden`. The action marks active follow-ups finished and reopens completed follow-ups as flagged messages. Both changes support Undo.

<a id="cap.reading.original_html"></a>
`cap.reading.original_html` defaults true. When false, the isolated original HTML reader option is not offered. It does not authorize scripts or unrestricted remote resources. See `mail.reader.allowOriginalHtml`.

<a id="images.trustedHosts"></a>
`images.trustedHosts` is a list of image hosts (up to 100 canonical domains, 253 characters each; default empty). Remote images from a listed host, or a subdomain of it, load through the image proxy without a per-message grant while `privacy.remoteContent` is `ask`. It never lifts `privacy.remoteContent=block`, and a host also in `images.blockedHosts` stays blocked. The reader sets one state per host (Always show, Ask, Never show), so a host is in at most one of the two lists. Global/domain/user policy; a locked value hides the control.

<a id="images.blockedHosts"></a>
`images.blockedHosts` is a list of image hosts (up to 100 canonical domains; default empty) whose images never load, in any `privacy.remoteContent` mode, whatever grants exist. The server refuses to sign or fetch them. Blocked wins over `images.trustedHosts`. Global/domain/user policy.

<a id="links.trustedSenderDomains"></a>
`links.trustedSenderDomains` is a list of exact sender DNS domains (up to 100 canonical lowercase domains, 253 characters each). Empty by default. Global/domain/user policy; administrators can set a default or lock the list. Reviewed links in messages with one From address on a listed domain become enabled automatically. Subdomains require separate entries; IP literals, wildcards, display names and similarly named suffix domains do not match. This setting is separate from exact sender addresses, trusted destination websites, and remote-image grants. Users can allow or revoke the sender domain from the reader's Link options menu, or manage the list in Settings > Privacy.

The remote-image menu keeps its per-sender and per-domain grants available after a one-message Show images grant, so permission can be promoted without first revoking it. Existing image-blocking policy and blocked image hosts still take precedence; enabling links does not grant images.

<a id="links.trustedSenders"></a>
`links.trustedSenders` is a list of exact sender mailboxes (up to 100 entries, 254 characters each). Links in messages from a listed sender may open from Review links without per-message consent. Default empty. Global/domain/user policy.

<a id="appearance.uiScale"></a>
`appearance.uiScale` scales the whole webmail interface, including controls, spacing and text, from 50–400% (default 100). It is independent of message zoom. Global/domain/user defaults and locks apply. Floating menus remain anchored and viewport-sized panels stay within the browser window.

<a id="appearance.fontSize"></a>
`appearance.fontSize` is the interface font size in pixels, 12 to 24, default 14. Global/domain/user policy.

<a id="appearance.fontWeight"></a>
`appearance.fontWeight` is the base interface font weight: `300`, `400` (default), `500` or `600`. Emphasized text keeps its hierarchy relative to the base. Global/domain/user policy.

<a id="appearance.fontColor"></a>
`appearance.fontColor` is the interface text colour as `#RRGGBB`, up to 7 characters. Empty (default) follows the theme. Global/domain/user policy.

<a id="appearance.lowContrast"></a>
`appearance.lowContrast` defaults false. When true, interface text contrast is softened. Global/domain/user policy.

<a id="mail.messageListStyle"></a>
`mail.messageListStyle` is `cards` (default) or `table`; `table` shows Gmail-style rows with column headings. Global/domain/user policy.

<a id="mail.messageListOrder"></a>
`mail.messageListOrder` orders the full paginated message list: `newest` (default) and `oldest` use received time; `sender`/`sender-desc` and `subject`/`subject-desc` select ascending/descending text order; `sent-newest`/`sent-oldest` use sent time; `importance`/`importance-asc` select high/low importance first; `size`/`size-asc` select largest/smallest first. Global/domain/user policy.

<a id="mail.messageListGroup"></a>
`mail.messageListGroup` groups the message list: `none` (default), `received`, `sent`, `sender`, `subject`, `importance` or `size`. The grouping comparator precedes the selected message order for every server page; explicit grouped ordering supersedes semantic relevance ranking. Global/domain/user policy.

<a id="mail.list.pageSize"></a>
`mail.list.pageSize` sets how many messages the message list fetches per page as a user scrolls to the end (default 50, range 20 to 200). Global/domain/user policy; an administrator lock fixes the value.

<a id="mail.messageListPreview"></a>
`mail.messageListPreview` defaults true. When false, the message list shows no body snippets. Global/domain/user policy.

<a id="mail.rowActionsMode"></a>
`mail.rowActionsMode` defaults `open`. Controls the quick-action buttons on each message list row: `open` shows the full set as before (revealed on row hover or keyboard focus), `hover` shows three controls (flag, archive, delete) and a More button that reveals pin, snooze and label, `click` shows one button per row that opens the actions, and `off` removes them from the rows (the context menu and toolbar still carry every action). On touch screens `hover` behaves like `click`. Global/domain/user policy: an administrator sets the default or locks the value for everyone, otherwise each user chooses in Settings; enforced in the web client only.

<a id="mail.send.recallDelaySeconds"></a>
`mail.send.recallDelaySeconds` defaults 10 and accepts 0 to 1800 seconds. After Send, the message waits in the Outbox for this long and can be recalled; 0 sends at once. Global/domain/user policy: each user chooses in Settings (Off, 5 s, 10 s, 20 s, 30 s, 1, 2, 5, 10 or 30 minutes, or a custom value) up to the limit below, unless an administrator locks the value. See [Outbox, recall and scheduled sending](outbox-recall.md).

<a id="mail.send.recallDelayMaxSeconds"></a>
`mail.send.recallDelayMaxSeconds` defaults and is capped at 1800. The longest window a user may choose. The engine shortens a longer request to this value when the submission is created. Global/domain policy.

<a id="mail.send.allowRecall"></a>
`mail.send.allowRecall` defaults true. When false, new messages are sent immediately (no hold) and cannot be recalled; scheduled sends remain cancellable until their time. Global/domain policy.

<a id="mail.send.presets"></a>
`mail.send.presets` defines up to 32 editable scheduled-send shortcuts. The defaults are in one hour, today at 17:00, tomorrow at 09:00 and Monday at 09:00. Users can always choose a custom date and time when scheduling is available. Administrators can set or lock the list globally or by domain. Users can edit their own list when it is unlocked.

<a id="mail.send.maxDelayedSeconds"></a>
`mail.send.maxDelayedSeconds` defaults 7776000 (90 days) and accepts 0 to 31536000 (1 year). How far ahead a message may be scheduled; a later `sendAt` is refused. 0 turns scheduled sending off. Global/domain policy.

<a id="mail.send.maxQueued"></a>
`mail.send.maxQueued` defaults 200 and accepts 1 to 5000. The number of messages one mailbox may have waiting (undo window or scheduled); a further send is refused with `overQuota` and is never dropped. Global/domain policy.

<a id="mail.showGoToTop"></a>
`mail.showGoToTop` defaults false. When true, the message list shows a Go to top button that scrolls the list back to its first message without reloading it; scrolling is instant when the user prefers reduced motion. When false the button is not shown. Global/domain/user policy; enforced in the web client only.

<a id="mail.showRibbonCompose"></a>
`mail.showRibbonCompose` defaults to false. Enable it to show Compose on the ribbon’s Home tab. Administrators can set or lock the value globally or by domain. Users can change an unlocked value under Mail features. The Compose shortcut and other layouts are unaffected.

Ribbon sidebar buttons default to off. Administrators can set or lock each option globally or by domain. Users can change unlocked options under **Settings → Appearance**.

- <a id="mail.showRibbonSidebarCompose"></a>`mail.showRibbonSidebarCompose` shows **Compose** in the sidebar when the ribbon layout is active.
- <a id="mail.showRibbonSidebarCreateFolder"></a>`mail.showRibbonSidebarCreateFolder` shows **Create folder** in the sidebar when the ribbon layout is active.
- <a id="mail.showRibbonSidebarSettings"></a>`mail.showRibbonSidebarSettings` shows **Settings** in the sidebar when the ribbon layout is active.
- <a id="mail.showRibbonSidebarLogout"></a>`mail.showRibbonSidebarLogout` shows **Log out** in the sidebar when the ribbon layout is active.

<a id="mail.showCreateFolderButton"></a>
`mail.showCreateFolderButton` defaults false. When true, the sidebar shows an icon-only Create folder button next to Compose; it opens the same dialog as the Create folder menu item, with the parent set to the top level. When false the button is not shown (the folder context menu still offers New subfolder). Global/domain/user policy; enforced in the web client only.

<a id="mail.afterDelete"></a>
`mail.afterDelete` chooses what the reader shows after the open message is deleted: `next` (default), `previous` or `close`. Global/domain/user policy. See `mail.closeOnDelete`.

<a id="reader.attachmentsAtEnd"></a>
`reader.attachmentsAtEnd` defaults false. When true, the reader shows attachments after the message body instead of before it. Global/domain/user policy.

<a id="notifications.askPermission"></a>
`notifications.askPermission` defaults true. When true, the web client offers the browser notification permission prompt on devices that have neither allowed nor blocked notifications. Global/domain/user policy.

### Sending identity defaults

An account's saved sending identities retain an optional organization (up to 255 characters), automatic Bcc recipient list (up to 20 addresses and 4096 characters), and associated OpenPGP signing-key ID. These are defaults for the composer, not additional permission to use a sender address. Reply-To and the selected signature remain separate fields. Header control characters and invalid recipient lists are refused. Signature references must belong to the current personal identity; signing-key associations must refer to a valid, own, signing-capable OpenPGP key in the current native account. Existing identities are preserved when upgrading. SQLite and PostgreSQL persist the fields, including store transfers.

<a id="cookies.enabled"></a>
### `cookies.enabled`

Global/domain boolean, default `false`. Turns the consent control on for the sign-in page and the mail app. The public configuration at `GET /api/cookies/config` reports `enabled` and the resolved mode; a client with the control off applies no consent rules and blocks nothing.

<a id="cookies.mode"></a>
### `cookies.mode`

Global/domain enum `optIn` | `optOut` | `noticeOnly`, default `optIn`. Applies outside the regions listed in `cookies.strictRegions`. In `optIn` every optional category starts off and storage of a category that was not accepted is blocked and purged. In `optOut` the `cookies.<category>.default` values apply until the visitor rejects. In `noticeOnly` the visitor sees the information and the defaults apply; there are no toggles.

<a id="cookies.regionMode"></a>
### `cookies.regionMode`

Global/domain enum `optIn` | `optOut` | `noticeOnly` | `same`, default `optIn`. The model for visitors whose country is in `cookies.strictRegions`.

<a id="cookies.strictRegions"></a>
### `cookies.strictRegions`

Global/domain list of up to 80 two-letter country codes. Default: the EU and EEA states, GB and CH. The visitor country comes from the header named by `cookies.regionHeader`, else from the region subtag of the first `Accept-Language` entry. The decision is an input to the control only and is stored as a region code, never an address.

<a id="cookies.regionHeader"></a>
### `cookies.regionHeader`

Global/domain text, default `X-Country-Code`. Only a trusted proxy should set this header; a client that can reach the server directly can send any value, so enable it only behind a proxy that overwrites it. When absent, the region subtag of `Accept-Language` is used.

<a id="cookies.unknownRegion"></a>
### `cookies.unknownRegion`

Global/domain enum `strict` | `normal`, default `strict`.

<a id="cookies.functional.enabled"></a>
### `cookies.functional.enabled`

Global/domain boolean, default `true`. When off the category is not offered, and its storage is treated as not consented.

<a id="cookies.functional.default"></a>
### `cookies.functional.default`

Global/domain boolean, default `true`. Used as the initial toggle in `optIn` and as the applied state in `optOut` and `noticeOnly`.

<a id="cookies.analytics.enabled"></a>
### `cookies.analytics.enabled`

Global/domain boolean, default `false`. The application sets no analytics storage itself; turn this on when the analytics tag (Analytics section) or a plugin does.

<a id="cookies.analytics.default"></a>
### `cookies.analytics.default`

Global/domain boolean, default `false`.

<a id="cookies.marketing.enabled"></a>
### `cookies.marketing.enabled`

Global/domain boolean, default `false`. The application sets no marketing storage itself.

<a id="cookies.marketing.default"></a>
### `cookies.marketing.default`

Global/domain boolean, default `false`.

<a id="cookies.layout"></a>
### `cookies.layout`

Global/domain enum `banner` | `card` | `modal`, default `banner`. `modal` traps focus; the others leave the page usable.

<a id="cookies.position"></a>
### `cookies.position`

Global/domain enum `bottom` | `top` | `start` | `end` | `center`, default `bottom`. `start` and `end` follow the reading direction.

<a id="cookies.rejectProminent"></a>
### `cookies.rejectProminent`

Global/domain boolean, default `true`. When off, Reject all is a text link.

<a id="cookies.policyUrl"></a>
### `cookies.policyUrl`

Global/domain `https://` URL or null. Shown as a link in the control and in the Cookie preferences dialog.

<a id="cookies.privacyUrl"></a>
### `cookies.privacyUrl`

Global/domain `https://` URL or null.

<a id="cookies.policyVersion"></a>
### `cookies.policyVersion`

Global/domain integer 1 to 1,000,000, default 1. Stored with each decision. A stored decision with a different version is stale when `cookies.repromptOnVersion` is on.

<a id="cookies.lifetimeDays"></a>
### `cookies.lifetimeDays`

Global/domain integer 1 to 730, default 365.

<a id="cookies.repromptOnVersion"></a>
### `cookies.repromptOnVersion`

Global/domain boolean, default `true`.

<a id="cookies.honourGpc"></a>
### `cookies.honourGpc`

Global/domain boolean, default `true`. The client reads `navigator.globalPrivacyControl`. A signal sets the optional categories to off, and the control records the signal with the decision.

<a id="cookies.honourDnt"></a>
### `cookies.honourDnt`

Global/domain boolean, default `false`. Do Not Track is deprecated in browsers; this is available when your policy asks for it.

<a id="cookies.logConsent"></a>
### `cookies.logConsent`

Global/domain boolean, default `true`. Each row holds time, domain, policy version, decision, category choices, region code, the privacy signal and, for a signed-in visitor, the account id. No address, IP address or user agent is stored. When off, decisions stay in the browser and statistics stay empty.

<a id="cookies.logRetentionDays"></a>
### `cookies.logRetentionDays`

Global/domain integer 0 to 3650. The default of 0 keeps consent records without an age limit.

<a id="cookies.scanIntervalHours"></a>
### `cookies.scanIntervalHours`

Global/domain integer 0 to 720, default 24. The scan reads names only. A scan runs at load when the last one in this browser is older than the interval; a visitor or administrator can also run it on demand. Names no inventory entry or rule classifies are reported to the Unclassified list of the admin Cookies tab.

<a id="cookies.unclassified"></a>
### `cookies.unclassified`

Global/domain enum `report` | `functional` | `analytics` | `marketing`, default `report`. With a category, storage that is not in the inventory or a rule is purged when that category is not consented.

<a id="cookies.text.title"></a>
### `cookies.text.title`

Global/domain map of locale to text, up to 1,000 characters each. Empty uses the built-in text of the visitor's language.

<a id="cookies.text.body"></a>
### `cookies.text.body`

Global/domain map of locale to text, up to 1,000 characters each. Plain text; no markup is rendered.

<a id="cookies.label.necessary"></a>
### `cookies.label.necessary`

Global/domain map of locale to text, up to 120 characters each.

<a id="cookies.description.necessary"></a>
### `cookies.description.necessary`

Global/domain map of locale to text, up to 600 characters each.

<a id="cookies.label.functional"></a>
### `cookies.label.functional`

Global/domain map of locale to text, up to 120 characters each.

<a id="cookies.description.functional"></a>
### `cookies.description.functional`

Global/domain map of locale to text, up to 600 characters each.

<a id="cookies.label.analytics"></a>
### `cookies.label.analytics`

Global/domain map of locale to text, up to 120 characters each.

<a id="cookies.description.analytics"></a>
### `cookies.description.analytics`

Global/domain map of locale to text, up to 600 characters each.

<a id="cookies.label.marketing"></a>
### `cookies.label.marketing`

Global/domain map of locale to text, up to 120 characters each.

<a id="cookies.description.marketing"></a>
### `cookies.description.marketing`

Global/domain map of locale to text, up to 600 characters each.

<a id="restriction.enabled"></a>
### Restrictions of processing allowed (`restriction.enabled`)
Global and domain, hot. Default `true`. When off, restrictions can no longer be applied; existing restrictions stay in force until lifted.

<a id="restriction.autoApplyOnApproval"></a>
### Apply a restriction when its request is approved (`restriction.autoApplyOnApproval`)
Global and domain, hot. Default `true`. Approving an Art. 18 restriction request applies the restriction at once instead of waiting for an administrator.

<a id="restriction.defaultExpiryDays"></a>
### Days until a restriction ends (`restriction.defaultExpiryDays`)
Global and domain, hot. Default `0`. 0 keeps a restriction until an administrator lifts it.

<a id="restriction.notifyUser"></a>
### Tell the person when a restriction applies or ends (`restriction.notifyUser`)
Global and domain, hot. Default `true`.

<a id="restriction.scope.indexing"></a>
### Restriction pauses search indexing by default (`restriction.scope.indexing`)
Global and domain, hot. Default `true`. A new restriction includes this scope unless the administrator clears it.

<a id="restriction.scope.assistant"></a>
### Restriction pauses the assistant by default (`restriction.scope.assistant`)
Global and domain, hot. Default `true`. A new restriction includes this scope unless the administrator clears it.

<a id="restriction.scope.analytics"></a>
### Restriction pauses analytics by default (`restriction.scope.analytics`)
Global and domain, hot. Default `true`. A new restriction includes this scope unless the administrator clears it.

<a id="restriction.scope.classification"></a>
### Restriction pauses local rules, spam verdicts and auto-filing by default (`restriction.scope.classification`)
Global and domain, hot. Default `true`. A new restriction includes this scope unless the administrator clears it.

<a id="restriction.scope.push"></a>
### Restriction pauses push notifications by default (`restriction.scope.push`)
Global and domain, hot. Default `true`. A new restriction includes this scope unless the administrator clears it.

<a id="restriction.scope.thirdParty"></a>
### Restriction pauses sharing with third parties by default (`restriction.scope.thirdParty`)
Global and domain, hot. Default `true`. A new restriction includes this scope unless the administrator clears it.

<a id="consent.enabled"></a>
### Purpose consent ledger and Your data section (`consent.enabled`)
Global and domain, hot. Default `true`. Records each person's decisions per purpose and shows them under Settings > Privacy > Your data.

<a id="consent.receipts.retentionDays"></a>
### Days consent receipts are kept (`consent.receipts.retentionDays`)
Global, hot. Default `1825`. Older ledger rows are purged. 0 keeps them.

<a id="consent.art22.notice"></a>
### Automated processing notice (`consent.art22.notice`)
Global and domain, hot. Default `true`. Shows people a notice about automated processing.

<a id="consent.analytics.basis"></a>
### Legal basis shown for analytics (`consent.analytics.basis`)
Global and domain, hot. Default `consent`. One of `consent`, `legitimateInterest`, `contract`, `legalObligation`. Only `consent` makes the purpose wait for a yes; for the others it runs until the person withdraws.

<a id="consent.analytics.text"></a>
### Consent text of analytics (`consent.analytics.text`)
Global and domain, hot. Default `{}`. Map of locale to text, up to 2000 characters each. Empty uses the built-in text.

<a id="consent.analyticsTag.basis"></a>
### Legal basis shown for the analytics tag (`consent.analyticsTag.basis`)
Global and domain, hot. Default `consent`. One of `consent`, `legitimateInterest`, `contract`, `legalObligation`. Only `consent` makes the purpose wait for a yes; for the others it runs until the person withdraws.

<a id="consent.analyticsTag.text"></a>
### Consent text of the analytics tag (`consent.analyticsTag.text`)
Global and domain, hot. Default `{}`. Map of locale to text, up to 2000 characters each. Empty uses the built-in text.

<a id="consent.assistant.basis"></a>
### Legal basis shown for the assistant (`consent.assistant.basis`)
Global and domain, hot. Default `contract`. One of `consent`, `legitimateInterest`, `contract`, `legalObligation`. Only `consent` makes the purpose wait for a yes; for the others it runs until the person withdraws.

<a id="consent.assistant.version"></a>
### Consent text version of the assistant (`consent.assistant.version`)
Global and domain, hot. Default `1`. Raising it asks everyone again; a yes for an older version no longer counts.

<a id="consent.assistant.text"></a>
### Consent text of the assistant (`consent.assistant.text`)
Global and domain, hot. Default `{}`. Map of locale to text, up to 2000 characters each. Empty uses the built-in text.

<a id="consent.push.basis"></a>
### Legal basis shown for push notifications (`consent.push.basis`)
Global and domain, hot. Default `contract`. One of `consent`, `legitimateInterest`, `contract`, `legalObligation`. Only `consent` makes the purpose wait for a yes; for the others it runs until the person withdraws.

<a id="consent.push.version"></a>
### Consent text version of push notifications (`consent.push.version`)
Global and domain, hot. Default `1`. Raising it asks everyone again; a yes for an older version no longer counts.

<a id="consent.push.text"></a>
### Consent text of push notifications (`consent.push.text`)
Global and domain, hot. Default `{}`. Map of locale to text, up to 2000 characters each. Empty uses the built-in text.

<a id="consent.openTracking.basis"></a>
### Legal basis shown for open tracking (`consent.openTracking.basis`)
Global and domain, hot. Default `contract`. One of `consent`, `legitimateInterest`, `contract`, `legalObligation`. Only `consent` makes the purpose wait for a yes; for the others it runs until the person withdraws.

<a id="consent.openTracking.version"></a>
### Consent text version of open tracking (`consent.openTracking.version`)
Global and domain, hot. Default `1`. Raising it asks everyone again; a yes for an older version no longer counts.

<a id="consent.openTracking.text"></a>
### Consent text of open tracking (`consent.openTracking.text`)
Global and domain, hot. Default `{}`. Map of locale to text, up to 2000 characters each. Empty uses the built-in text.

<a id="consent.remoteContent.basis"></a>
### Legal basis shown for remote content (`consent.remoteContent.basis`)
Global and domain, hot. Default `consent`. One of `consent`, `legitimateInterest`, `contract`, `legalObligation`. Only `consent` makes the purpose wait for a yes; for the others it runs until the person withdraws.

<a id="consent.remoteContent.text"></a>
### Consent text of remote content (`consent.remoteContent.text`)
Global and domain, hot. Default `{}`. Map of locale to text, up to 2000 characters each. Empty uses the built-in text.

<a id="consent.integrations.basis"></a>
### Legal basis shown for integrations (`consent.integrations.basis`)
Global and domain, hot. Default `contract`. One of `consent`, `legitimateInterest`, `contract`, `legalObligation`. Only `consent` makes the purpose wait for a yes; for the others it runs until the person withdraws.

<a id="consent.integrations.version"></a>
### Consent text version of integrations (`consent.integrations.version`)
Global and domain, hot. Default `1`. Raising it asks everyone again; a yes for an older version no longer counts.

<a id="consent.integrations.text"></a>
### Consent text of integrations (`consent.integrations.text`)
Global and domain, hot. Default `{}`. Map of locale to text, up to 2000 characters each. Empty uses the built-in text.

<a id="consent.telemetry.basis"></a>
### Legal basis shown for telemetry (`consent.telemetry.basis`)
Global and domain, hot. Default `legitimateInterest`. One of `consent`, `legitimateInterest`, `contract`, `legalObligation`. Only `consent` makes the purpose wait for a yes; for the others it runs until the person withdraws.

<a id="consent.telemetry.text"></a>
### Consent text of telemetry (`consent.telemetry.text`)
Global and domain, hot. Default `{}`. Map of locale to text, up to 2000 characters each. Empty uses the built-in text.

<a id="reader.attachmentActionStyle"></a>
`reader.attachmentActionStyle` is `icons` (default), `labels`, or `icons-labels`. Download and File details stay beside the attachment preview title. Global/domain/user policy, lockable.

<a id="reader.attachmentThumbnails"></a>
`reader.attachmentThumbnails` is a boolean, default `false`. Image attachments display file icons without fetching thumbnail bytes until explicitly enabled. Enabled previews load near the visible area and still follow attachment policy. Global/domain/user policy, lockable.

<a id="mail.conversations.allowed"></a>
`mail.conversations.allowed` controls availability of conversation grouping globally or per domain. Default `true`; users still opt in separately with `mail.conversations` (default `false`).

<a id="mail.search.defaultScope"></a>
`mail.search.defaultScope` is `folder` (default) or `all`. Searches start in the current folder unless the user chooses all folders. Global/domain/user policy, lockable.

<a id="retention.imageHandles.graceDays"></a>
### Expired image handle retention

The sweeper keeps expired handles for 180 days by default. A value of 0 removes them after expiry. The grace period does not extend signed-link validity.

<a id="notifications.view.enabled"></a>
`notifications.view.enabled` defaults true. Users can disable the Notifications view; administrators can set or lock it globally, per domain or per user. Disabling it removes its sidebar entry, closes open Notifications tabs and prevents restoring or opening the view. It does not disable security notices, notification collection, mail toasts or browser notifications.

<a id="notifications.view.showInSidebar"></a>
`notifications.view.showInSidebar` defaults true. Users and administrators can hide the sidebar entry while keeping the enabled view available through its existing tabs or route. An administrator can lock this preference independently. Both preferences are under Notifications in user settings and the administration settings registry.

<a id="mail.unifiedAccount"></a>
`mail.unifiedAccount` defaults false. Enables a unified virtual account in the account selector with combined Inbox, Sent, Drafts and other folders and their counters. It is independent of `mail.unifiedInbox`, which enables the separate Unified message view. Both settings support user overrides and administrator defaults or locks; neither enables the other.

<a id="accounts.settings.inheritGroups"></a>
`accounts.settings.inheritGroups` defaults to `[]`. Each linked mailbox independently chooses the preference groups it inherits from the verified primary account: reader, compose, mail, folders, notifications, time, interface and privacy. The effective value is inherited only when the linked mailbox has neither a local override nor an administrator value or lock. A local choice overrides inheritance; resetting it resumes inheritance. The API marks inherited values with `inherited: true`. Inheritance is resolved on the server for settings reads and runtime use. It never inherits themes stored through the dedicated appearance API, signatures, credentials, security factors, notification rules or folder IDs.

Counter and Focused inbox preferences are mailbox-bound, following the same opt-in inheritance rules. In Settings > Linked accounts, select groups while the child account is active. Users may also use Appearance > Import and export preferences to choose a verified source mailbox, review its portable settings and appearance, and apply selected changes to the active mailbox. File export/import remains available. Folder customizations require matching account identity, storage authority and server origin. Sign-in controls stay visible with a scope explanation and a switch to the primary account; mailbox-specific Privacy, Nextcloud, Packages, access keys and appearance customization are directly configurable on supported linked routes.


<a id="mail.followUp.presets"></a>
<a id="mail.snooze.presets"></a>
### Snooze and follow-up defaults

`mail.snooze.presets` and `mail.followUp.presets` are independent global/domain/user settings using the same guided editor and validation. Find them under **Message display > Snooze** and **Message display > Flag for follow-up**. Administrators can set defaults and lock either list independently. Users can change names, times, order and enabled presets, or restore inheritance. An explicitly empty list removes presets but keeps the custom date/time option.

Only Later today (3 hours), Tomorrow (09:00) and Next week (09:00) start enabled. Additional hour/day, week/month-end and calendar presets are supplied disabled. Calendar rules include the next chosen weekday, the first through fifth or last chosen weekday of next month, the next chosen day of a month, and January 1 next year. The next weekday always means a later calendar date; a missing fifth weekday is omitted rather than spilling into the following month. A day absent from a month skips that month. Calendar times use the configured regional time zone and week start; elapsed-hour rules count actual hours across daylight-saving changes. Follow-up keeps messages visible; snooze hides them until the chosen time.


<a id="reader.filePreviews"></a>
### File preview policy and tools

`reader.filePreviews` is available at global, domain and user scope. Administrators can set defaults or lock the complete configuration; users can save a local choice or restore the effective administrator default under **Message display > Attachments > File previews**. Existing attachment allow/block rules, download and print permissions still apply. Settings export/import includes this configuration.

The editor controls preview enablement, a 1–256 MiB size limit (64 MiB by default), individual file categories, allowed image extensions and allowed text/source extensions. An empty text-extension list allows all recognized text formats; `*` allows every recognized image format. Each tool can appear on the toolbar, in the More actions menu, or be hidden. PDF tools remain available by default. Hiding a tool is a presentation preference, not an access-control boundary.

Recognized categories include PDF, images, plain text, HTML, source code, audio, video, attached messages and calendar files. HTML is sanitized inside a script-free isolated frame with remote resources blocked; source code is displayed as text. Image decoding first uses the browser. An optional bounded WASM conversion worker additionally supports BMP, ICO, TIFF, PNM, TGA, DDS, farbfeld, QOI, HDR and EXR, alongside PNG/JPEG/GIF/WebP. Conversion accepts at most 4 MiB and returns at most 8 MiB of PNG data. HEIC/HEIF, JPEG XL, JPEG 2000 and camera RAW require browser support; unsupported files can still be downloaded when policy permits. Image support depends on the codec and file variant.


### Layout names

The saved `default` layout is displayed as **Focus**; `ribbon` is **Command Ribbon**. Saved preferences keep the same values.


<a id="mail.afterMove"></a>
### Reader after moving messages

`mail.afterMove` is a global/domain/user enum: `keep` (default), `next`, `previous`, or `close`. Users find it in Settings > Appearance beside the after-delete setting; administrators can set defaults and lock it. The setting is portable through preference export/import. It applies to successful explicit folder moves and source-account moves between accounts; copies, archive, spam and delete retain their existing behavior. A refused move keeps its reader open. Next/previous follow the pre-move display order, skip the successfully moved messages, fall back to a remaining neighbour at the end of the list and close if none remains. The active reading pane or message tab advances; other affected message tabs close when a non-keep option is selected. If the source list is no longer current, no unrelated next message is opened.


### Command Ribbon controls

In Command Ribbon, the main toolbar moves into the Home ribbon, with compose, logout, sorting/grouping, undo/redo, refresh, workspace and sidebar controls. Search, guided filters and inbox filtering live in the ribbon header. Home also exposes contextual message commands from the shared message action registry; permission restrictions and configured hidden/menu placements still apply. View retains appearance controls and Folder provides folder navigation and creation.


<a id="shortcuts.activationToast"></a>
### Shortcut feedback

`shortcuts.activationToast` defaults false and supports global/domain/user defaults and locks. In Settings > Keyboard and display > Keyboard shortcuts, users can enable a brief toast naming the action and pressed keys. It acknowledges an accepted keyboard activation, not completion of an asynchronous operation. Typing, declined actions, menu-driven execution and held-key repeats do not emit it. Feedback replaces its previous toast and also covers the app-level Undo/Redo keys.

### Notification preferences and browser registration

Notification rules and quiet hours save automatically after a short typing pause. Writes are serialized, newer edits are retained during a request, and leaving the section flushes a pending change while the verified account remains current. Save failures offer Retry. Browser registration stays disabled until the related preferences have saved.

Register background notifications requests browser permission on the user's click, ensures the scoped service worker exists and waits at most ten seconds for activation. Errors distinguish permission refusal, worker startup, VAPID/server registration and browser subscription failure. Existing browser subscriptions can be reused; the server still refuses endpoints bound to an unrelated account. Registration status is separate from the existence of a browser subscription. Actual delivery also requires supported browser/OS push services and the deployed server's outbound connectivity.


## Reader, workspace, synchronization and operational policies

These settings use the same global, domain, group, profile and account policy resolution as the sections above. User overrides apply only where the registry permits them; administrator locks take precedence. The console shows the effective value and its source.

Setting | Purpose |
--- | --- |
<a id="mail.attachmentWarnings"></a>`mail.attachmentWarnings` | Show a warning bar for suspicious attachment filenames and risky extensions |
<a id="mail.attachmentWarningsRequired"></a>`mail.attachmentWarningsRequired` | Mars/Olympus |
<a id="mail.attachmentWarningTypes"></a>`mail.attachmentWarningTypes` | Attachment warning categories shown to this user unless warnings are required by administrator policy |
<a id="views.notifications.visibility"></a>`views.notifications.visibility` | Sidebar visibility for notifications: visible, hidden, or only when notable; feature policy remains a ceiling |
<a id="views.notifications.name"></a>`views.notifications.name` | Custom sidebar name for notifications; empty uses the translated default |
<a id="views.notifications.showCount"></a>`views.notifications.showCount` | Show the notable-item count beside notifications |
<a id="views.calendar.visibility"></a>`views.calendar.visibility` | Sidebar visibility for calendar: visible, hidden, or only when notable; feature policy remains a ceiling |
<a id="views.calendar.name"></a>`views.calendar.name` | Custom sidebar name for calendar; empty uses the translated default |
<a id="views.calendar.showCount"></a>`views.calendar.showCount` | Show the notable-item count beside calendar |
<a id="views.tasks.visibility"></a>`views.tasks.visibility` | Sidebar visibility for tasks: visible, hidden, or only when notable; feature policy remains a ceiling |
<a id="views.tasks.name"></a>`views.tasks.name` | Custom sidebar name for tasks; empty uses the translated default |
<a id="views.tasks.showCount"></a>`views.tasks.showCount` | Show the notable-item count beside tasks |
<a id="views.notes.visibility"></a>`views.notes.visibility` | Sidebar visibility for notes: visible, hidden, or only when notable; feature policy remains a ceiling |
<a id="views.notes.name"></a>`views.notes.name` | Custom sidebar name for notes; empty uses the translated default |
<a id="views.notes.showCount"></a>`views.notes.showCount` | Show the notable-item count beside notes |
<a id="views.contacts.visibility"></a>`views.contacts.visibility` | Sidebar visibility for contacts: visible, hidden, or only when notable; feature policy remains a ceiling |
<a id="views.contacts.name"></a>`views.contacts.name` | Custom sidebar name for contacts; empty uses the translated default |
<a id="views.contacts.showCount"></a>`views.contacts.showCount` | Show the notable-item count beside contacts |
<a id="views.keys.visibility"></a>`views.keys.visibility` | Sidebar visibility for keys: visible, hidden, or only when notable; feature policy remains a ceiling |
<a id="views.keys.name"></a>`views.keys.name` | Custom sidebar name for keys; empty uses the translated default |
<a id="views.keys.showCount"></a>`views.keys.showCount` | Show the notable-item count beside keys |
<a id="views.attachments.visibility"></a>`views.attachments.visibility` | Sidebar visibility for attachments: visible, hidden, or only when notable; feature policy remains a ceiling |
<a id="views.attachments.name"></a>`views.attachments.name` | Custom sidebar name for attachments; empty uses the translated default Applied by the web app. |
<a id="views.attachments.showCount"></a>`views.attachments.showCount` | Show the notable-item count beside attachments Applied by the web app. |
<a id="views.outbox.visibility"></a>`views.outbox.visibility` | Sidebar visibility for outbox: visible, hidden, or only when notable; feature policy remains a ceiling |
<a id="views.outbox.name"></a>`views.outbox.name` | Custom sidebar name for outbox; empty uses the translated default Applied by the web app. |
<a id="views.outbox.showCount"></a>`views.outbox.showCount` | Show the notable-item count beside outbox Applied by the web app. |
<a id="views.templates.visibility"></a>`views.templates.visibility` | Sidebar visibility for templates: visible, hidden, or only when notable; feature policy remains a ceiling |
<a id="views.templates.name"></a>`views.templates.name` | Custom sidebar name for templates; empty uses the translated default |
<a id="views.templates.showCount"></a>`views.templates.showCount` | Show the notable-item count beside templates Applied by the web app. |
<a id="accounts.linked.directLogin"></a>`accounts.linked.directLogin` | Allow this linked mailbox to sign in to Mailwoman directly; false requires a verified primary-account link; administrator locks override user choices |
<a id="accounts.linked.allowUserLoginPolicy"></a>`accounts.linked.allowUserLoginPolicy` | Allow users to change direct-login policy for verified linked mailboxes; disabled by default; administrator locks on the direct-login setting always win |
<a id="mail.badge.importance"></a>`mail.badge.importance` | Visibility of importance message badges; always, only when notable, or never |
<a id="mail.badge.follow-up"></a>`mail.badge.follow-up` | Visibility of follow-up message badges; always, only when notable, or never |
<a id="mail.badge.snooze"></a>`mail.badge.snooze` | Visibility of snooze message badges; always, only when notable, or never |
<a id="mail.badge.receipts"></a>`mail.badge.receipts` | Visibility of receipts message badges; always, only when notable, or never |
<a id="mail.badge.delivery"></a>`mail.badge.delivery` | Visibility of delivery message badges; always, only when notable, or never |
<a id="mail.badge.dates"></a>`mail.badge.dates` | Visibility of dates message badges; always, only when notable, or never |
<a id="mail.badge.sensitivity"></a>`mail.badge.sensitivity` | Visibility of sensitivity message badges; always, only when notable, or never |
<a id="mail.badge.reply-by"></a>`mail.badge.reply-by` | Visibility of reply-by message badges; always, only when notable, or never |
<a id="mail.badge.expires"></a>`mail.badge.expires` | Visibility of expires message badges; always, only when notable, or never |
<a id="mail.badge.supersedes"></a>`mail.badge.supersedes` | Visibility of supersedes message badges; always, only when notable, or never |
<a id="mail.badge.auth.sent"></a>`mail.badge.auth.sent` | Authentication classifications on messages in Sent; hidden by default because recipient authentication results are usually unavailable |
<a id="mail.badge.spam.sent"></a>`mail.badge.spam.sent` | Spam classifications on messages in Sent; hidden by default because recipient spam scores are usually unavailable |
<a id="reader.actions.view-draft"></a>`reader.actions.view-draft` | where the view reply draft reader action appears: toolbar, More menu, or hidden |
<a id="mail.unifiedAccount.accounts"></a>`mail.unifiedAccount.accounts` | Included virtual-account keys: primary or verified link IDs; * includes all accounts within administrator bounds |
<a id="mail.unifiedAccount.folders"></a>`mail.unifiedAccount.folders` | Included folders as JSON [account key, folder ID], or role:inbox etc; * includes all folders within administrator bounds |
<a id="mail.unifiedAccount.allowedAccounts"></a>`mail.unifiedAccount.allowedAccounts` | Mars/Olympus |
<a id="mail.unifiedAccount.allowedFolders"></a>`mail.unifiedAccount.allowedFolders` | Mars/Olympus |
<a id="mail.unifiedAccount.openFirst"></a>`mail.unifiedAccount.openFirst` | Open the unified virtual account first when linked mailboxes are available and more than one account is usable |
<a id="mail.unifiedAccount.name"></a>`mail.unifiedAccount.name` | Display name of the unified virtual account; empty uses the translated default |
<a id="mail.unifiedAccount.avatar"></a>`mail.unifiedAccount.avatar` | Unified virtual-account avatar as a bounded JSON letter or icon specification; empty uses the default |
<a id="sync.headersWindow"></a>`sync.headersWindow` | Headers to synchronize for offline use: 30, 90 or 365 days, or all available mail within the storage budget |
<a id="sync.bodies"></a>`sync.bodies` | Fetch message bodies when opened or prefetch them for offline reading |
<a id="sync.attachments"></a>`sync.attachments` | Cache attachments when opened, prefetch inline images, or prefetch all permitted attachments |
<a id="offline.enabled"></a>`offline.enabled` | Keep encrypted mail and PIM snapshots on this device for offline startup, reading and queued work |
<a id="incidents.auto.enabled"></a>`incidents.auto.enabled` | Automatically record operational incident candidates from existing health and session-security signals |
<a id="incidents.auto.failureSamples"></a>`incidents.auto.failureSamples` | Consecutive failed health samples before opening an incident |
<a id="incidents.nis2.trustService"></a>`incidents.nis2.trustService` | Use the 24-hour incident notification deadline for relevant trust-service incidents |
<a id="incidents.notify.email"></a>`incidents.notify.email` | Email operational incident and reporting reminders using the compliance relay |
<a id="incidents.notify.operatorAddresses"></a>`incidents.notify.operatorAddresses` | Operational incident email recipients |
<a id="incidents.auto.resolveTransient"></a>`incidents.auto.resolveTransient` | Automatically verify recovery and resolve brief health-generated service disruptions; never submits a regulatory report or classifies legal significance |
<a id="incidents.auto.transientMinutes"></a>`incidents.auto.transientMinutes` | Failures lasting longer than this threshold remain open for operator review; brief automatic episodes do not send escalation email |
<a id="incidents.auto.recoverySamples"></a>`incidents.auto.recoverySamples` | Consecutive healthy samples required for automatic recovery verification |
<a id="incidents.retention.days"></a>`incidents.retention.days` | Days to keep closed operational incident records; open incidents are retained |
<a id="retention.complianceMail.days"></a>`retention.complianceMail.days` | Days to retain completed outbound compliance notifications |
<a id="compliance.mail.enabled"></a>`compliance.mail.enabled` | Send compliance notifications through the configured SMTP relay |
<a id="compliance.mail.host"></a>`compliance.mail.host` | SMTP relay hostname |
<a id="compliance.mail.port"></a>`compliance.mail.port` | SMTP relay port |
<a id="compliance.mail.security"></a>`compliance.mail.security` | Verified TLS is required |
<a id="compliance.mail.from"></a>`compliance.mail.from` | Sender mailbox address |
<a id="compliance.mail.username"></a>`compliance.mail.username` | SMTP username; password comes from MW_COMPLIANCE_SMTP_PASSWORD or MW_COMPLIANCE_SMTP_PASSWORD_FILE |
<a id="compliance.mail.requireProxy"></a>`compliance.mail.requireProxy` | Require an explicit system_mail proxy route; disable only to allow direct relay connections |
<a id="compliance.mail.allowPrivate"></a>`compliance.mail.allowPrivate` | Allow an operator-owned private SMTP relay; metadata and reserved addresses remain blocked |
<a id="dsr.notify.emailAdmins"></a>`dsr.notify.emailAdmins` | Email operators about incoming requests and deadlines |
<a id="dsr.notify.operatorAddresses"></a>`dsr.notify.operatorAddresses` | Operator email recipients |
<a id="dsr.notify.emailRequester"></a>`dsr.notify.emailRequester` | Email requester progress notices |
<a id="breach.notify.email"></a>`breach.notify.email` | Email configured breach operator addresses |
<a id="breach.subjects.email"></a>`breach.subjects.email` | Email explicitly selected breach notice recipients |
<a id="retention.rememberedDevices.graceDays"></a>`retention.rememberedDevices.graceDays` | Days to keep remembered-device records after expiry |
<a id="retention.sourceFailures.graceDays"></a>`retention.sourceFailures.graceDays` | Days to keep per-source authentication failure records after expiry |

Offline access is opt-in (`offline.enabled`). `sync.headersWindow` selects 30, 90 or 365 days, or all available headers, constrained by the encrypted storage budget. It does not hide older mail when online. `sync.bodies` selects on-demand loading or prefetching. `sync.attachments` selects on-demand loading, inline images or permitted attachments. Prefetch never acknowledges an attachment risk warning and limits each file to 10 MiB. Offline composition can stage individual attachments up to 50 MiB in the encrypted pending-file store.

Queued changes and unsent drafts do not participate in read-cache eviction. Removing read caches preserves this work. Background replay requires a browser with one-shot Background Sync; other browsers replay while a Mailwoman window is open. A live server identity and storage authority must match before replay can start.

<a id="offline.eviction"></a>
`offline.eviction` controls read-cache eviction: `lru` (default), `oldest` or `manual`. Users can change it unless an administrator locks it. Pins, follow-up flags, unsent drafts and pending outbound work are protected from read-cache eviction. Manual mode refuses new cache entries when the budget is full.

<a id="mail.unifiedAccount.groups"></a>

- `mail.unifiedAccount.groups`: Up to 16 named virtual mailbox groups, each with its own included accounts and folders. Global and domain allowed-account/folder bounds apply to every group. A JSON string of `{id,name,accounts,folders,avatar?}` records; users can manage these in Linked mailboxes.
<a id="mail.unifiedAccount.primaryGroup"></a>

- `mail.unifiedAccount.primaryGroup`: Group ID to open first when the virtual account is the primary mailbox; empty selects the default unified account.

<a id="accounts.preloadLinked"></a>

`accounts.preloadLinked` preloads linked mailbox folders and the first inbox page in a bounded, memory-only session cache. Default: enabled. Requires the mail cache, an enabled linked-mailbox policy and a ready verified link. Administrators may set and lock it globally, by domain or per user. Switching still authorizes the link on the server before publishing cached data.

<a id="accounts.showConnectionStatus"></a>

`accounts.showConnectionStatus` shows a small connection-status icon beside mailbox names and in the mailbox switcher. Default: disabled. Hovering the icon reveals the observed mailbox status. The status also appears as text in Settings → Linked mailboxes even while icons are hidden. A saved credential alone is shown as not checked, rather than assumed healthy. This describes mailbox requests, separately from the Mailwoman server's realtime connection. Users can opt in; administrators can set or lock the preference globally, by domain, group/profile or individual user through the normal settings policy.

<a id="accounts.showFolderCountsOnHover"></a>

`accounts.showFolderCountsOnHover` shows Inbox, Spam and notification folder counts when hovering over a mailbox in the account picker. It is off by default. Administrators can set or lock it globally or by domain. Users can change their own preference when it is unlocked.

## Notification channels, local cache and action transport

New-mail channel settings use the normal global/domain/group/user inheritance
and administrator locks. Toasts, browser notifications, tab attention and row
highlights are independent. The new-mail master switch, quiet hours, folder scope,
muted folders and content rules are checked before any channel is activated.
A matching mute rule takes priority over notify rules. Sent, Drafts and Trash do
not count as received mail; spam alerts require explicit opt-in. Folder-scoped
and content-filtered system alerts require an open client; opaque background
system alerts are suppressed when folder selection or content rules cannot be
safely evaluated from an opaque wake.

Notification rules have a dedicated list/editor page. New rules remain local
until valid, and request failures use retryable toasts. Other controls autosave.
Send success means acceptance by the outgoing service, not confirmed delivery to
a recipient. The Outbox retains failures even when transient alerts are muted.

`offline.persistentStorageAllowed` defaults to true. Encrypted offline
caching remains opt-in. `offline.requestPersistence` offers a user-gesture request
when caching is enabled. The browser decides whether persistence is granted and
whether a permission dialog appears; it also controls the quota. A cache budget
does not allocate disk space or override browser limits. Budgets support up to
100,000 MiB. Usage and quota estimates are shown beside the cache controls.

`realtime.actions.enabled` enables the bounded JSON WebSocket action endpoint.
`realtime.actions.preferWebSocket` selects it for supported actions. Authentication,
files and administrative requests retain HTTP. The WebSocket dispatches through
the same HTTP router with CSRF, source identity, account/linked fences, scopes,
rate limits, feature policy, idempotency and auditing intact. HTTP fallback happens
only before dispatch; losing a mutation acknowledgement is an uncertain outcome,
never proof that it should be replayed.

### Sign-in mail summary

These global/domain/user settings control the welcome toast in Settings → Notifications → New mail. Administrators can hold each value. The first successful check establishes a baseline silently; later checks count received mail within a bounded time window. Checkpoints are sealed, scoped to verified mailbox authority, shared across devices and atomically acknowledged to avoid duplicate tab alerts. Foreground checks renew only the active mailbox checkpoint, at most once per minute; offline or failed counts do not advance it. Inactive checkpoints expire after 366 days.

| Setting | Default | Meaning |
|---|---|---|
| <a id="notifications.loginSummary.enabled"></a>`notifications.loginSummary.enabled` | `true` | Show new Inbox and Spam counts since the last successful mail check. The first check establishes a baseline silently. |
| <a id="notifications.loginSummary.inbox"></a>`notifications.loginSummary.inbox` | `true` | Count messages received in the Inbox since the previous check. |
| <a id="notifications.loginSummary.spam"></a>`notifications.loginSummary.spam` | `true` | Include a separate Spam count, independently of live spam alerts. |
| <a id="notifications.loginSummary.unreadOnly"></a>`notifications.loginSummary.unreadOnly` | `false` | Exclude messages already marked as read from the summary. |
| <a id="notifications.loginSummary.linkedAccounts"></a>`notifications.loginSummary.linkedAccounts` | `true` | Also check linked mailboxes. Each mailbox uses its own summary preferences and policy. |
| <a id="notifications.loginSummary.quietHours"></a>`notifications.loginSummary.quietHours` | `true` | Suppress this summary during configured quiet hours. The check is still recorded. |
| <a id="notifications.loginSummary.showEmpty"></a>`notifications.loginSummary.showEmpty` | `false` | Show the summary even when no new messages were found. |
| <a id="notifications.loginSummary.durationSeconds"></a>`notifications.loginSummary.durationSeconds` | `15` | Seconds the summary stays visible; hover or focus pauses dismissal. |
| <a id="notifications.loginSummary.minimumAwayMinutes"></a>`notifications.loginSummary.minimumAwayMinutes` | `1` | Skip the summary after brief reloads or account switches. Zero allows every successful return. |
| <a id="notifications.loginSummary.lookbackDays"></a>`notifications.loginSummary.lookbackDays` | `60` | Count at most this many days of received mail after a long absence. |

<a id="notifications.incoming.toast"></a>
### New-mail toast (`notifications.incoming.toast`)

Show an in-app alert when matching mail arrives.

Built-in default: `true`. Administrator policy can hold the effective value.

<a id="notifications.incoming.native"></a>
### Native new-mail notification (`notifications.incoming.native`)

Use browser or operating-system notifications. Browser permission is required.

Built-in default: `true`. Administrator policy can hold the effective value.

<a id="notifications.incoming.tab"></a>
### Flash the browser tab (`notifications.incoming.tab`)

Alternate the tab title until focused or the alert timeout expires. Reduced motion uses a steady indicator.

Built-in default: `false`. Administrator policy can hold the effective value.

<a id="notifications.incoming.highlight"></a>
### Highlight arriving messages (`notifications.incoming.highlight`)

Briefly highlight newly received rows without changing selection.

Built-in default: `true`. Administrator policy can hold the effective value.

<a id="notifications.incoming.foreground"></a>
### Native notifications while focused (`notifications.incoming.foreground`)

Also show native alerts while this window is being used.

Built-in default: `false`. Administrator policy can hold the effective value.

<a id="notifications.incoming.onlyMatchingRules"></a>
### Only notify matching rules (`notifications.incoming.onlyMatchingRules`)

Notify only mail matching a Notify rule. Matching mute rules, quiet hours and muted folders still take priority.

Built-in default: `false`. Administrator policy can hold the effective value.

<a id="notifications.incoming.includeJunk"></a>
### Allow spam-folder alerts (`notifications.incoming.includeJunk`)

Spam is muted unless this is enabled. Folder scope and mute rules still apply.

Built-in default: `false`. Administrator policy can hold the effective value.

<a id="notifications.incoming.durationSeconds"></a>
### New-mail attention duration (`notifications.incoming.durationSeconds`)

Seconds before tab attention and row highlights stop (2–120).

Built-in default: `15`. Administrator policy can hold the effective value.

<a id="notifications.incoming.scope"></a>
### New-mail folder scope (`notifications.incoming.scope`)

Choose Inbox only, all received folders, or selected folders. Drafts, Sent and Trash never trigger new-mail alerts.

Built-in default: `'received'`. Administrator policy can hold the effective value.

<a id="notifications.events.queued"></a>
### Message queued or scheduled (`notifications.events.queued`)

Choose alerts after a message is successfully queued or scheduled.

Built-in default: `'toast'`. Administrator policy can hold the effective value.

<a id="notifications.events.sent"></a>
### Message accepted by the mail server (`notifications.events.sent`)

Choose alerts after successful submission. This does not prove recipient delivery.

Built-in default: `'toast'`. Administrator policy can hold the effective value.

<a id="notifications.events.failed"></a>
### Sending failed or uncertain (`notifications.events.failed`)

Choose alerts for send failures and uncertain outcomes; the Outbox retains the status.

Built-in default: `'toast'`. Administrator policy can hold the effective value.

<a id="notifications.events.security"></a>
### New security notices (`notifications.events.security`)

Choose alerts for new security-centre records. Records remain available when alerts are muted.

Built-in default: `'toast'`. Administrator policy can hold the effective value.

<a id="notifications.events.update"></a>
### New application version (`notifications.events.update`)

Choose alerts when a new application version becomes available.

Built-in default: `'toast'`. Administrator policy can hold the effective value.

<a id="notifications.toasts.enabled"></a>
### Show toasts (`notifications.toasts.enabled`)

Enable transient in-app alerts. Persistent progress and undo controls stay available.

Built-in default: `true`. Administrator policy can hold the effective value.

<a id="notifications.toasts.success"></a>
### Success toasts (`notifications.toasts.success`)

Show success confirmations.

Built-in default: `true`. Administrator policy can hold the effective value.

<a id="notifications.toasts.info"></a>
### Information toasts (`notifications.toasts.info`)

Show informational alerts.

Built-in default: `true`. Administrator policy can hold the effective value.

<a id="notifications.toasts.warning"></a>
### Warning toasts (`notifications.toasts.warning`)

Show transient warnings.

Built-in default: `true`. Administrator policy can hold the effective value.

<a id="notifications.toasts.error"></a>
### Error toasts (`notifications.toasts.error`)

Show transient error alerts. Errors still remain in their owning views.

Built-in default: `true`. Administrator policy can hold the effective value.

<a id="notifications.toasts.durationSeconds"></a>
### Toast duration (`notifications.toasts.durationSeconds`)

Default duration in seconds for ordinary alerts. Timed actions keep their own deadlines.

Built-in default: `5`. Administrator policy can hold the effective value.

<a id="notifications.toasts.limit"></a>
### Visible toast limit (`notifications.toasts.limit`)

Maximum number of ordinary toasts visible together (1–8).

Built-in default: `3`. Administrator policy can hold the effective value.

<a id="notifications.toasts.swipe"></a>
### Swipe to dismiss (`notifications.toasts.swipe`)

Allow dismissing toasts with a horizontal touch or pen gesture.

Built-in default: `true`. Administrator policy can hold the effective value.

<a id="offline.requestPersistence"></a>
### Offer persistent browser storage (`offline.requestPersistence`)

When encrypted offline mail is enabled, offer a browser persistence request to protect the cache from automatic eviction.

Built-in default: `true`. Administrator policy can hold the effective value.

<a id="notifications.incoming.folders"></a>
### Selected notification folders (`notifications.incoming.folders`)

Mailbox IDs allowed when selected-folder scope is used. Configure these for the intended account; IDs are not display names.

Built-in default: `[]`. Administrator policy can hold the effective value.

<a id="notifications.incoming.mutedFolders"></a>
### Muted notification folders (`notifications.incoming.mutedFolders`)

Mailbox IDs which suppress alerts, including messages also present in another allowed folder.

Built-in default: `[]`. Administrator policy can hold the effective value.

<a id="realtime.actions.enabled"></a>
### Allow WebSocket actions (`realtime.actions.enabled`)

Allow supported authenticated JSON actions over WebSocket. All original HTTP route guards still apply.

Built-in default: `true`. Administrator policy can hold the effective value.

<a id="realtime.actions.preferWebSocket"></a>
### Prefer WebSocket actions (`realtime.actions.preferWebSocket`)

Prefer WebSocket actions with HTTP fallback before dispatch. Authentication, files and admin requests keep HTTP.

Built-in default: `true`. Administrator policy can hold the effective value.

<a id="mail.rowActions"></a>
### Message-list quick actions (`mail.rowActions`)

Ordered quick: or more: action identifiers. Omitted actions are hidden. Configure through the message-list quick-action editor.

Built-in default: `built-in ordered actions`. Administrator policy can hold the effective value.


<a id="mail.notices.enabled"></a>
`mail.notices.enabled` — Enable separate post-signature message notices. Default: `true`; the library is empty by default.

<a id="mail.notices.templates"></a>
`mail.notices.templates` — Up to 20 reusable notices, managed in Settings → Composing → Message notices. Each has required plain text, optional sanitized HTML, enabled/automatic flags, sender identities, message kinds, recipient audience/domains, and case-insensitive subject/body substring rules. All configured conditions must match. Manual selection overrides automatic matching; disabled notices never apply. Notices enter plaintext before signing/encryption, and rich text after the signature. Default: `[]`. Supports global/domain/user defaults and locks; existing drafts retain their selection mode and IDs, not copied notice text.


The JSON action socket dispatches up to eight independent requests concurrently, preserving IDs and all normal HTTP authorization, account, CSRF and policy checks. Eligible account JSON reads (including drafts, preferences, receipt decisions and appearance configuration) use the socket when enabled; bootstrap/authentication, binary files and browser-native credential flows retain their HTTP transports. A socket that cannot open still permits pre-dispatch HTTP fallback. Lost mutation acknowledgements are not automatically replayed.

### Background database maintenance

Global-only, hot-reloaded controls: `maintenance.database.enabled`,
`maintenance.database.orphanBodies`, `maintenance.database.incrementalVacuum`,
`maintenance.database.intervalSeconds`, `maintenance.database.batchRows`,
`maintenance.database.batchMiB`, `maintenance.database.graceHours`,
`maintenance.database.batchPages`, `maintenance.database.maxRunMs`,
`maintenance.database.minFreeMiB`, and `maintenance.database.maxWalMiB`.
See [database maintenance](database-maintenance.md#background-maintenance) for
limits, conversion requirements and live-system behavior.


<a id="mail.signaturePosition"></a>
`mail.signaturePosition` selects `above-quote` (default) or `end` for
signatures. Administrators can supply defaults and policy locks; users can
configure it when allowed. A new message's signature follows the author's text.

<a id="retention.requestMetrics.detailDays"></a>
`retention.requestMetrics.detailDays` retains normalized not-found path details for
30 days by default. Aggregate request counts and latency histograms retain their
own retention policy. Zero removes path detail after the current bucket closes.

<a id="observability.database.growthAlerts"></a>
`observability.database.growthAlerts` enables sustained database-growth warnings
by default. Alerts describe observed allocation changes rather than assuming a
large file is actively growing.

<a id="observability.database.growthMiBPerMinute"></a>
`observability.database.growthMiBPerMinute` is the configured growth warning
threshold in MiB/minute (default 64); the registry bounds the value.

<a id="compliance.mail.protocol"></a>
`compliance.mail.protocol` selects SMTP (default) or JMAP for system notification
submission. Both retain proxy policy and uncertain-delivery handling.

<a id="compliance.mail.jmapSessionUrl"></a>
`compliance.mail.jmapSessionUrl` is the HTTPS session discovery URL for JMAP
system notifications. It defaults to null; credentials come from the dedicated
environment variables, not this setting. See [notifications](notifications.md).

#### Background maintenance controls

| Setting | Default and meaning |
| --- | --- |
| <a id="maintenance.database.enabled"></a>`maintenance.database.enabled` | `true`: run bounded background housekeeping. |
| <a id="maintenance.database.orphanBodies"></a>`maintenance.database.orphanBodies` | `true`: collect bodies that remain unreferenced after the grace period. |
| <a id="maintenance.database.incrementalVacuum"></a>`maintenance.database.incrementalVacuum` | `true`: reclaim free pages when SQLite incremental mode is available. |
| <a id="maintenance.database.intervalSeconds"></a>`maintenance.database.intervalSeconds` | `60`: idle seconds between batches. |
| <a id="maintenance.database.batchRows"></a>`maintenance.database.batchRows` | `64`: maximum bodies scanned and collected per batch. |
| <a id="maintenance.database.batchMiB"></a>`maintenance.database.batchMiB` | `16`: target payload per batch. Larger unreferenced bodies are collected individually. |
| <a id="maintenance.database.graceHours"></a>`maintenance.database.graceHours` | `24`: minimum orphan observation grace before deletion. |
| <a id="maintenance.database.batchPages"></a>`maintenance.database.batchPages` | `1024`: maximum pages reclaimed in eight-page steps. |
| <a id="maintenance.database.maxRunMs"></a>`maintenance.database.maxRunMs` | `250`: SQL work budget; short waits/checkpoints can add time. |
| <a id="maintenance.database.minFreeMiB"></a>`maintenance.database.minFreeMiB` | `16`: free-page threshold before physical reclamation. |
| <a id="maintenance.database.maxWalMiB"></a>`maintenance.database.maxWalMiB` | `32`: defer background writes/reclamation while the WAL file exceeds this size. |

## Web delivery and translation performance

<a id="web.i18n.retainedLocales"></a>
<a id="web.i18n.concurrentLoads"></a>
<a id="web.prefetch.enabled"></a>
<a id="web.prefetch.idleDelayMs"></a>
<a id="web.offline.precacheMode"></a>
<a id="web.offline.precacheConcurrency"></a>
<a id="web.offline.respectSaveData"></a>

These global controls tune parsed translation retention, catalog concurrency, idle prefetch and service-worker installation prewarming. See [Web delivery controls](../perf/web-delivery-controls.md) for defaults, bounds, refresh behavior and reduced offline coverage in core mode. They do not change security policy or message cache retention.

## Public static asset RAM cache

These global controls apply only to public static representations; mail/API data
and final dynamic HTML are excluded. Maintenance → Cache shows actual resident
owned payloads, loader activity and process counters, and offers an authenticated
clear action. Active responses finish normally and enabled preload may refill.

<a id="web.assets.cache.enabled"></a>
`web.assets.cache.enabled` defaults to `true`; disabling releases retained entries
while preserving bounded asynchronous loading.

<a id="web.assets.cache.budgetMiB"></a>
`web.assets.cache.budgetMiB` defaults to 128 (8–512 MiB). This is an owned resident
payload budget, excluding active responses, metadata and embedded static bytes;
it is not a process RSS limit.

<a id="web.assets.cache.maxFileMiB"></a>
`web.assets.cache.maxFileMiB` defaults to 8 (1–16 MiB), capped by the budget. Larger
owned files bypass retention but still use the bounded loader. Embedded borrowed
bytes are referenced without a duplicate raw allocation.

<a id="web.assets.cache.maxEntries"></a>
`web.assets.cache.maxEntries` defaults to 4096 (16–4096), including embedded
metadata references.

<a id="web.assets.cache.revalidateSeconds"></a>
`web.assets.cache.revalidateSeconds` defaults to 1 (1–60 seconds). Deployed
files without a content hash in their name (shell, service worker, manifest) and
retained-build bytes can remain stale for this interval; after it, a deployed
file whose length and modification time are unchanged is kept without a re-read.
Content-hashed deployed files and embedded build bytes do not expire. When the
deployed `index.html` changes, the cache drops the previous build's entries and
preloads again.

<a id="web.assets.cache.preload"></a>
`web.assets.cache.preload` is `off`, `shell`, `core` or `app` (default). `shell`
loads `index.html`; `core` adds `sw.js`, the manifest and at most sixteen
scripts/styles named by the shell; `app` loads `index.html`, `sw.js`, the
manifest, every content-hashed script, stylesheet and WebAssembly module under
`assets/`, and the `en` catalogs. Only `en` catalogs are preloaded because the
server has no default-locale setting; other locales, fonts, images and pdf.js
are cached on first use. Preload starts after startup, waits while foreground
loads are pending, uses one of the two loader slots, and stops at three quarters
of the budget or entry limit. Maintenance → Cache shows its progress.

## Key reference

Every key in the settings registry, generated from the registry and checked against the code that reads it. Columns:

- **Type**: what the key accepts. A write outside the type or range is refused.
- **Default**: the value in use when nothing is set at any scope.
- **Set at**: where a value may be stored: the whole server, a domain, a user. Where **user** is listed, users may set their own value unless an administrator locks it. A feature profile or group may carry a value wherever a domain may.
- **Environment**: the variable tied to the key, and whether it is a pin or a fallback (see [How a value is chosen](#how-a-value-is-chosen)).
- **Effect**: whether the server or the web app reads the saved value and changes behaviour. **No effect** means saving the key currently changes nothing.

### Mail keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="mail.reader.unsafehtmlmode"></a>[`mail.reader.unsafeHtmlMode`](#mail.reader.unsafeHtmlMode) | one of `ask`, `strict`, `sanitized` | `"sanitized"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.composewindow"></a>[`mail.composeWindow`](#mail.composeWindow) | one of `tab`, `window` | `"tab"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.replycopytooriginal"></a>[`mail.replyCopyToOriginal`](#mail.replyCopyToOriginal) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.signatureposition"></a>[`mail.signaturePosition`](#mail.signaturePosition) | one of `above-quote`, `end` | `"above-quote"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.forwardmode"></a>[`mail.forwardMode`](#mail.forwardMode) | one of `inline`, `attachment` | `"inline"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.allowsend"></a>[`mail.allowSend`](#mail.allowSend) | on or off | `true` | server, domain, user |  | Applied by the server and the web app. |
| <a id="mail.allowreply"></a>[`mail.allowReply`](#mail.allowReply) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.allowforward"></a>[`mail.allowForward`](#mail.allowForward) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.allowdownload"></a>[`mail.allowDownload`](#mail.allowDownload) | on or off | `true` | server, domain, user |  | Applied by the server and the web app. |
| <a id="mail.allowprint"></a>[`mail.allowPrint`](#mail.allowPrint) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.showspam"></a>[`mail.showSpam`](#mail.showSpam) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.showauthstatus"></a>[`mail.showAuthStatus`](#mail.showAuthStatus) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.closeondelete"></a>[`mail.closeOnDelete`](#mail.closeOnDelete) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.rowactions"></a>[`mail.rowActions`](#mail.rowActions) | list of up to 8 strings, each up to 32 characters | `["quick:view-draft","quick:pin","quick:snooze","quick:label","quick:flag","quick:archive","quick:delete"]` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.rowactionsmode"></a>[`mail.rowActionsMode`](#mail.rowActionsMode) | one of `open`, `hover`, `click`, `off` | `"open"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.showgototop"></a>[`mail.showGoToTop`](#mail.showGoToTop) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.showcreatefolderbutton"></a>[`mail.showCreateFolderButton`](#mail.showCreateFolderButton) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.showribboncompose"></a>[`mail.showRibbonCompose`](#mail.showRibbonCompose) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.showribbonsidebarcompose"></a>[`mail.showRibbonSidebarCompose`](#mail.showRibbonSidebarCompose) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.showribbonsidebarcreatefolder"></a>[`mail.showRibbonSidebarCreateFolder`](#mail.showRibbonSidebarCreateFolder) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.showribbonsidebarlogout"></a>[`mail.showRibbonSidebarLogout`](#mail.showRibbonSidebarLogout) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.showribbonsidebarsettings"></a>[`mail.showRibbonSidebarSettings`](#mail.showRibbonSidebarSettings) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.cache.refreshonopen"></a>[`mail.cache.refreshOnOpen`](#mail.cache.refreshOnOpen) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`mail.cache.enabled`](#mail.cache.enabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`mail.cache.mailboxes`](#mail.cache.mailboxes) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`mail.cache.messages`](#mail.cache.messages) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.cache.keepindefinitely"></a>[`mail.cache.keepIndefinitely`](#mail.cache.keepIndefinitely) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.cache.freshseconds"></a>[`mail.cache.freshSeconds`](#mail.cache.freshSeconds) | integer, 0 to 3600 | `30` | server, domain, user |  | Applied by the web app only. The web app lowers a value above `mail.cache.maxAgeSeconds` to that value. |
| <a id="mail.cache.maxageseconds"></a>[`mail.cache.maxAgeSeconds`](#mail.cache.maxAgeSeconds) | integer, 1 to 86,400 | `300` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.cache.maxentries"></a>[`mail.cache.maxEntries`](#mail.cache.maxEntries) | integer, 1 to 512 | `32` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.cache.maxbytes"></a>[`mail.cache.maxBytes`](#mail.cache.maxBytes) | integer, 65,536 to 268,435,456 | `16777216` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.cache.prefetchenabled"></a>[`mail.cache.prefetchEnabled`](#mail.cache.prefetchEnabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.cache.hoverenabled"></a>[`mail.cache.hoverEnabled`](#mail.cache.hoverEnabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.cache.focusenabled"></a>[`mail.cache.focusEnabled`](#mail.cache.focusEnabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.cache.dwellms"></a>[`mail.cache.dwellMs`](#mail.cache.dwellMs) | integer, 0 to 10,000 | `200` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.cache.idleenabled"></a>[`mail.cache.idleEnabled`](#mail.cache.idleEnabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.cache.idledelayms"></a>[`mail.cache.idleDelayMs`](#mail.cache.idleDelayMs) | integer, 100 to 60,000 | `1500` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.cache.maxconcurrency"></a>[`mail.cache.maxConcurrency`](#mail.cache.maxConcurrency) | integer, 1 to 4 | `1` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.cache.maxqueued"></a>[`mail.cache.maxQueued`](#mail.cache.maxQueued) | integer, 1 to 64 | `8` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.cache.preloadheaders"></a>[`mail.cache.preloadHeaders`](#mail.cache.preloadHeaders) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.cache.preloadmessages"></a>[`mail.cache.preloadMessages`](#mail.cache.preloadMessages) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.cache.excludedfolders"></a>[`mail.cache.excludedFolders`](#mail.cache.excludedFolders) | list of up to 100 strings, each up to 256 characters | `["role:trash","role:junk"]` | server, domain, user |  | Applied by the web app only. |
| [`mail.notices.enabled`](#mail.notices.enabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`mail.notices.templates`](#mail.notices.templates) | list of up to 20 notices | `[]` | server, domain, user |  | Applied by the web app only. |
| [`mail.templates.enabled`](#mail.templates.enabled) | on or off | `true` | server, domain, user |  | Applied by the server and the web app. |
| <a id="mail.templates.showinsidebar"></a>[`mail.templates.showInSidebar`](#mail.templates.showInSidebar) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.templates.allowpersonal"></a>[`mail.templates.allowPersonal`](#mail.templates.allowPersonal) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server and the web app. |
| [`mail.templates.shared`](#mail.templates.shared) | list of up to 20 templates (title up to 80 characters, text up to 8000, HTML up to 32000, 65536 bytes in all) | `[]` | server, domain, one user (administrator only) |  | Applied by the web app only. |
| <a id="mail.followup.presets"></a>[`mail.followUp.presets`](#mail.followUp.presets) | list of up to 32 snooze presets | built-in list of presets | server, domain, user |  | Applied by the web app only. |
| [`mail.snooze.presets`](#mail.snooze.presets) | list of up to 32 snooze presets | built-in list of presets | server, domain, user |  | Applied by the web app only. |
| [`mail.templates.personal`](#mail.templates.personal) | list of up to 20 templates (title up to 80 characters, text up to 8000, HTML up to 32000, 65536 bytes in all) | `[]` | server, domain, user |  | Applied by the server and the web app. |
| <a id="mail.folderrole.inbox"></a>[`mail.folderRole.inbox`](#mail.folderRole.inbox) | exact folder ID or upstream folder path, up to 512 characters; may be unset | `null` | server, domain, user |  | Applied by the server. |
| <a id="mail.folderrole.drafts"></a>[`mail.folderRole.drafts`](#mail.folderRole.drafts) | exact folder ID or upstream folder path, up to 512 characters; may be unset | `null` | server, domain, user |  | Applied by the server. |
| <a id="mail.folderrole.sent"></a>[`mail.folderRole.sent`](#mail.folderRole.sent) | exact folder ID or upstream folder path, up to 512 characters; may be unset | `null` | server, domain, user |  | Applied by the server. |
| <a id="mail.folderrole.trash"></a>[`mail.folderRole.trash`](#mail.folderRole.trash) | exact folder ID or upstream folder path, up to 512 characters; may be unset | `null` | server, domain, user |  | Applied by the server. |
| <a id="mail.folderrole.junk"></a>[`mail.folderRole.junk`](#mail.folderRole.junk) | exact folder ID or upstream folder path, up to 512 characters; may be unset | `null` | server, domain, user |  | Applied by the server. |
| <a id="mail.folderrole.archive"></a>[`mail.folderRole.archive`](#mail.folderRole.archive) | exact folder ID or upstream folder path, up to 512 characters; may be unset | `null` | server, domain, user |  | Applied by the server. |
| <a id="mail.externalrecipientwarning"></a>[`mail.externalRecipientWarning`](#mail.externalRecipientWarning) | one of `off`, `warn`, `confirm`, `warn-remember`, `deny` | `"warn"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.replyimages"></a>[`mail.replyImages`](#mail.replyImages) | one of `ask`, `allow`, `trusted`, `deny` | `"ask"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.replyimagetrusteddomains"></a>[`mail.replyImageTrustedDomains`](#mail.replyImageTrustedDomains) | list of up to 200 strings, each up to 253 characters | `[]` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.trustedrecipientdomains"></a>[`mail.trustedRecipientDomains`](#mail.trustedRecipientDomains) | list of up to 100 strings, each up to 253 characters | `[]` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.compose.checkinvalidrecipients"></a>[`mail.compose.checkInvalidRecipients`](#mail.compose.checkInvalidRecipients) | one of `allow`, `warn`, `warn-remember`, `deny` | `"warn"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.compose.checkmissingattachment"></a>[`mail.compose.checkMissingAttachment`](#mail.compose.checkMissingAttachment) | one of `allow`, `warn`, `warn-remember`, `deny` | `"warn"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.compose.checkemptysubject"></a>[`mail.compose.checkEmptySubject`](#mail.compose.checkEmptySubject) | one of `allow`, `warn`, `warn-remember`, `deny` | `"warn"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.compose.headercollapse"></a>[`mail.compose.headerCollapse`](#mail.compose.headerCollapse) | one of `expanded`, `collapsed`, `auto` | `"expanded"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.compose.headerautocollapseseconds"></a>[`mail.compose.headerAutoCollapseSeconds`](#mail.compose.headerAutoCollapseSeconds) | integer, 0 to 60 | `0` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.compose.autoaddmentionrecipients"></a>[`mail.compose.autoAddMentionRecipients`](#mail.compose.autoAddMentionRecipients) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.compose.autochiprecipients"></a>[`mail.compose.autoChipRecipients`](#mail.compose.autoChipRecipients) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.compose.recipientautocomplete"></a>[`mail.compose.recipientAutocomplete`](#mail.compose.recipientAutocomplete) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.compose.recipientseparator"></a>[`mail.compose.recipientSeparator`](#mail.compose.recipientSeparator) | one of `comma`, `semicolon` | `"comma"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.compose.suggestsentrecipients"></a>[`mail.compose.suggestSentRecipients`](#mail.compose.suggestSentRecipients) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.quotestyle"></a>[`mail.quoteStyle`](#mail.quoteStyle) | one of `classic`, `outlook`, `gmail`, `apple-mail`, `thunderbird` | `"classic"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.quickreply"></a>[`mail.quickReply`](#mail.quickReply) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.requestreadreceipt"></a>[`mail.requestReadReceipt`](#mail.requestReadReceipt) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.requestdeliveryreceipt"></a>[`mail.requestDeliveryReceipt`](#mail.requestDeliveryReceipt) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.showfrom"></a>[`mail.showFrom`](#mail.showFrom) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.replyall.excludeownaddresses"></a>[`mail.replyAll.excludeOwnAddresses`](#mail.replyAll.excludeOwnAddresses) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.replyfrommode"></a>[`mail.replyFromMode`](#mail.replyFromMode) | one of `match`, `default`, `ask`, `keep` | `"match"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.replyfrom.headerpriority"></a>[`mail.replyFrom.headerPriority`](#mail.replyFrom.headerPriority) | list of up to 8 strings, each up to 32 characters | `["Delivered-To","X-Original-To","To","Cc"]` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.replyfrom.usevirtualidentity"></a>[`mail.replyFrom.useVirtualIdentity`](#mail.replyFrom.useVirtualIdentity) | boolean | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.modifierselection"></a>[`mail.modifierSelection`](#mail.modifierSelection) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.draftsavemode"></a>[`mail.draftSaveMode`](#mail.draftSaveMode) | one of `realtime`, `periodic`, `manual` | `"realtime"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.draftdebouncems"></a>[`mail.draftDebounceMs`](#mail.draftDebounceMs) | integer, 500 to 10,000 | `1000` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.draftintervalsecs"></a>[`mail.draftIntervalSecs`](#mail.draftIntervalSecs) | integer, 5 to 3600 | `30` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.send.recalldelayseconds"></a>[`mail.send.recallDelaySeconds`](#mail.send.recallDelaySeconds) | integer, 0 to 1800 | `10` | server, domain, user |  | Applied by the server and the web app. |
| <a id="mail.send.recalldelaymaxseconds"></a>[`mail.send.recallDelayMaxSeconds`](#mail.send.recallDelayMaxSeconds) | integer, 0 to 1800 | `1800` | server, domain |  | Applied by the server and the web app. |
| <a id="mail.send.allowrecall"></a>[`mail.send.allowRecall`](#mail.send.allowRecall) | on or off | `true` | server, domain |  | Applied by the server and the web app. |
| [`mail.send.presets`](#mail.send.presets) | list of up to 32 scheduled-send presets | built-in list of presets | server, domain, user |  | Applied by the web app only. |
| <a id="mail.send.maxdelayedseconds"></a>[`mail.send.maxDelayedSeconds`](#mail.send.maxDelayedSeconds) | integer, 0 to 31,536,000 | `7776000` | server, domain |  | Applied by the server and the web app. |
| <a id="mail.send.maxqueued"></a>[`mail.send.maxQueued`](#mail.send.maxQueued) | integer, 1 to 5000 | `200` | server, domain |  | Applied by the server. |
| <a id="mail.resumetabs"></a>[`mail.resumeTabs`](#mail.resumeTabs) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.dragtofolder"></a>[`mail.dragToFolder`](#mail.dragToFolder) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.foldercounts"></a>[`mail.folderCounts`](#mail.folderCounts) | one of `none`, `unread`, `unreadIfAny`, `total`, `both` | `"both"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.foldercountscope"></a>[`mail.folderCountScope`](#mail.folderCountScope) | one of `all`, `main` | `"all"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.compactfolderbadges"></a>[`mail.compactFolderBadges`](#mail.compactFolderBadges) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.focusedinbox"></a>[`mail.focusedInbox`](#mail.focusedInbox) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.prioritymarks"></a>[`mail.priorityMarks`](#mail.priorityMarks) | one of `both`, `high`, `off` | `"both"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.prioritymarks.style"></a>[`mail.priorityMarks.style`](#mail.priorityMarks.style) | one of `icon`, `iconText`, `bar` | `"icon"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.auth`](#mail.badge.auth) | one of `always`, `notable`, `never` | `"always"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.spam`](#mail.badge.spam) | one of `always`, `notable`, `never` | `"always"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.auth.sent`](#mail.badge.auth.sent) | one of `always`, `notable`, `never` | `"never"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.spam.sent`](#mail.badge.spam.sent) | one of `always`, `notable`, `never` | `"never"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.sanitized`](#mail.badge.sanitized) | one of `always`, `notable`, `never` | `"notable"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.folder`](#mail.badge.folder) | one of `always`, `notable`, `never` | `"always"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.list`](#mail.badge.list) | one of `always`, `notable`, `never` | `"always"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.list.unsubscribemode"></a>[`mail.list.unsubscribeMode`](#mail.list.unsubscribeMode) | one of `ask`, `one-click-direct`, `open-link` | `"ask"` | server, domain, user |  | Applied by the web app only. |
| [`mail.list.keep`](#mail.list.keep) | list of up to 500 strings, each up to 300 characters | `[]` | server, domain, user |  | Applied by the server and the web app. Only `sender:` entries are honoured by retention rules; `list:` entries are ignored. |
| [`mail.badge.density`](#mail.badge.density) | one of `compact`, `comfortable` | `"compact"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.labels`](#mail.badge.labels) | one of `text`, `icon` | `"text"` | server, domain, user |  | Applied by the web app only. |
| [`mail.compose.priority.enabled`](#mail.compose.priority.enabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`mail.compose.priority.default`](#mail.compose.priority.default) | one of `normal`, `high`, `low` | `"normal"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.priority.sendheaders"></a>[`mail.priority.sendHeaders`](#mail.priority.sendHeaders) | list of up to 3 strings, each up to 32 characters | `["Importance","X-Priority","X-MSMail-Priority"]` | server, domain |  | Applied by the server and the web app. `Importance` and `X-Priority` are written together: listing only one still writes both. |
| <a id="mail.priority.trustsenderheaders"></a>[`mail.priority.trustSenderHeaders`](#mail.priority.trustSenderHeaders) | one of `always`, `trusted`, `never` | `"always"` | server, domain |  | Applied by the web app only. |
| [`properties.folder.enabled`](#properties.folder.enabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`properties.message.enabled`](#properties.message.enabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`properties.folder.sections`](#properties.folder.sections) | list of up to 10 strings, each up to 24 characters | `["general","remote","size","offline","overrides","notes","actions"]` | server, domain |  | Applied by the web app only. |
| [`properties.message.sections`](#properties.message.sections) | list of up to 10 strings, each up to 24 characters | `["summary","scoring","headers","attachments","actions"]` | server, domain |  | Applied by the web app only. |
| <a id="properties.remotelocation.visibility"></a>[`properties.remoteLocation.visibility`](#properties.remoteLocation.visibility) | one of `full`, `masked-host`, `path-only`, `hidden` | `"masked-host"` | server, domain |  | Applied by the web app only. |
| [`properties.headers.raw`](#properties.headers.raw) | on or off | `true` | server, domain |  | Applied by the web app only. |
| [`properties.scoring.show`](#properties.scoring.show) | on or off | `true` | server, domain |  | Applied by the web app only. |
| [`properties.folder.overrides.allowed`](#properties.folder.overrides.allowed) | list of up to 32 strings, each up to 24 characters | built-in list of 13 entries | server, domain |  | Applied by the web app only. Only the web app enforces the list; the server does not read it. |
| [`properties.folder.notes.enabled`](#properties.folder.notes.enabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="properties.folder.notes.maxlength"></a>[`properties.folder.notes.maxLength`](#properties.folder.notes.maxLength) | integer, 100 to 2000 | `2000` | server, domain |  | Applied by the web app only. The server accepts folder notes of up to 2000 characters whatever this value is; the web app applies the value. |
| <a id="properties.folder.sizecompute"></a>[`properties.folder.sizeCompute`](#properties.folder.sizeCompute) | one of `off`, `on-open`, `background` | `"on-open"` | server, domain |  | Applied by the server and the web app. |
| <a id="properties.offlineclear.enabled"></a>[`properties.offlineClear.enabled`](#properties.offlineClear.enabled) | on or off | `true` | server, domain |  | Applied by the web app only. |
| [`export.folder.enabled`](#export.folder.enabled) | on or off | `true` | server, domain |  | Applied by the server and the web app. |
| [`export.folder.format`](#export.folder.format) | one of `zip-eml`, `zip-mbox`, `both` | `"both"` | server, domain |  | Applied by the server and the web app. |
| <a id="export.folder.maxbytes"></a>[`export.folder.maxBytes`](#export.folder.maxBytes) | integer, 1,048,576 to 107,374,182,400 | `2147483648` | server, domain |  | Applied by the server and the web app. |
| <a id="export.folder.maxmessages"></a>[`export.folder.maxMessages`](#export.folder.maxMessages) | integer, 1 to 1,000,000 | `100000` | server, domain |  | Applied by the server and the web app. The server caps a folder export at 65,000 messages (the ZIP entry limit), below the default and the range maximum. |
| <a id="export.folder.includesubfolders"></a>[`export.folder.includeSubfolders`](#export.folder.includeSubfolders) | on or off | `true` | server, domain, user |  | Applied by the server and the web app. |
| [`export.message.download.enabled`](#export.message.download.enabled) | on or off | `true` | server, domain |  | Applied by the server and the web app. |
| [`export.dialog.enabled`](#export.dialog.enabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`export.formats`](#export.formats) | list of up to 12 strings, each up to 8 characters | `["eml","mbox","txt","md","msg","docx","csv","json","pdf"]` | server, domain |  | Applied by the server and the web app. |
| <a id="export.defaultformat"></a>[`export.defaultFormat`](#export.defaultFormat) | one of `eml`, `mbox`, `txt`, `md`, `msg`, `docx`, `csv`, `json`, `pdf` | `"eml"` | server, domain, user |  | Applied by the web app only. |
| <a id="export.defaultscope"></a>[`export.defaultScope`](#export.defaultScope) | one of `message`, `conversation`, `selection`, `folder` | `"message"` | server, domain, user |  | Applied by the web app only. |
| <a id="properties.message.permanentdelete"></a>[`properties.message.permanentDelete`](#properties.message.permanentDelete) | one of `allow`, `confirm-twice`, `deny` | `"allow"` | server, domain |  | Applied by the server and the web app. |
| [`properties.shortcut.enabled`](#properties.shortcut.enabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`properties.shortcut.key`](#properties.shortcut.key) | text, up to 32 characters | `"Alt+Enter"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.accountunreadbadge"></a>[`mail.accountUnreadBadge`](#mail.accountUnreadBadge) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.brandavatars"></a>[`mail.brandAvatars`](#mail.brandAvatars) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.brandavatars.requireauth"></a>[`mail.brandAvatars.requireAuth`](#mail.brandAvatars.requireAuth) | one of `never`, `known-failure`, `dmarc-or-dkim`, `dmarc`, `always` | `"known-failure"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.unifiedaccount.accounts"></a>[`mail.unifiedAccount.accounts`](#mail.unifiedAccount.accounts) | list of up to 32 strings, each up to 128 characters | `["*"]` | server, domain, user |  | Applied by the server and the web app. |
| <a id="mail.unifiedaccount.folders"></a>[`mail.unifiedAccount.folders`](#mail.unifiedAccount.folders) | list of up to 512 strings, each up to 512 characters | `["*"]` | server, domain, user |  | Applied by the server and the web app. |
| <a id="mail.unifiedaccount.allowedaccounts"></a>[`mail.unifiedAccount.allowedAccounts`](#mail.unifiedAccount.allowedAccounts) | list of up to 32 strings, each up to 128 characters | `["*"]` | server, domain, one user (administrator only) |  | Applied by the server and the web app. |
| <a id="mail.unifiedaccount.allowedfolders"></a>[`mail.unifiedAccount.allowedFolders`](#mail.unifiedAccount.allowedFolders) | list of up to 512 strings, each up to 512 characters | `["*"]` | server, domain, one user (administrator only) |  | Applied by the server and the web app. |
| <a id="mail.unifiedaccount.openfirst"></a>[`mail.unifiedAccount.openFirst`](#mail.unifiedAccount.openFirst) | on or off | `false` | server, domain, user |  | Applied by the server and the web app. |
| <a id="mail.unifiedaccount.name"></a>[`mail.unifiedAccount.name`](#mail.unifiedAccount.name) | text, up to 128 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.unifiedaccount.avatar"></a>[`mail.unifiedAccount.avatar`](#mail.unifiedAccount.avatar) | text, up to 512 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.unifiedaccount.groups"></a>[`mail.unifiedAccount.groups`](#mail.unifiedAccount.groups) | text, up to 65536 characters | `"[]"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.unifiedaccount.primarygroup"></a>[`mail.unifiedAccount.primaryGroup`](#mail.unifiedAccount.primaryGroup) | text, up to 64 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.messageliststyle"></a>[`mail.messageListStyle`](#mail.messageListStyle) | one of `cards`, `table` | `"cards"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.messagelistorder"></a>[`mail.messageListOrder`](#mail.messageListOrder) | one of `newest`, `oldest`, `sender`, `sender-desc`, `subject`, `subject-desc`, `sent-newest`, `sent-oldest`, `importance`, `importance-asc`, `size`, `size-asc` | `"newest"` | server, domain, user |  | Applied by the web app only. |
| [`mail.conversations.allowed`](#mail.conversations.allowed) | on or off | `true` | server, domain |  | Applied by the web app only. |
| [`mail.conversations.enabled`](#mail.conversations.enabled) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.messagelistgroup"></a>[`mail.messageListGroup`](#mail.messageListGroup) | one of `none`, `received`, `sent`, `sender`, `subject`, `importance`, `size` | `"none"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.list.pagesize"></a>[`mail.list.pageSize`](#mail.list.pageSize) | integer, 20 to 200 | `50` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.search.defaultscope"></a>[`mail.search.defaultScope`](#mail.search.defaultScope) | one of `current`, `all` | `"current"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.messagelistpreview"></a>[`mail.messageListPreview`](#mail.messageListPreview) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.aftermove"></a>[`mail.afterMove`](#mail.afterMove) | one of `keep`, `next`, `previous`, `close` | `"keep"` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.afterdelete"></a>[`mail.afterDelete`](#mail.afterDelete) | one of `next`, `previous`, `close` | `"next"` | server, domain, user |  | Applied by the web app only. |
| <a id="receipts.scheduleallowed"></a>[`receipts.scheduleAllowed`](#receipts.scheduleAllowed) | on or off | `false` | server, domain |  | Applied by the server. |
| <a id="receipts.dsnallowed"></a>[`receipts.dsnAllowed`](#receipts.dsnAllowed) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server and the web app. |
| <a id="mail.readreceipts"></a>[`mail.readReceipts`](#mail.readReceipts) | one of `ask`, `never`, `always`, `contactsOnly`, `orgOnly`, `orgAlwaysAskOthers` | `"ask"` | server, domain, user |  | Applied by the server. |
| <a id="mail.opentracking"></a>[`mail.openTracking`](#mail.openTracking) | on or off | `false` | server, domain, user |  | Applied by the server and the web app. |
| <a id="outbox.maxattempts"></a>[`outbox.maxAttempts`](#outbox.maxAttempts) | integer, 1 to 50 | `8` | server |  | Applied by the server: a submission fails after this many attempts. |
| <a id="maskedemail.domain"></a>[`maskedEmail.domain`](#maskedEmail.domain) | domain name, up to 253 characters; may be unset | `null` | server | `MW_MASKED_EMAIL_DOMAIN` (pin) | Applied by the server. `MW_MASKED_EMAIL_DOMAIN`, when set, wins. |
| <a id="abuse.reportaddress"></a>[`abuse.reportAddress`](#abuse.reportAddress) | email address, up to 254 characters; may be unset | `null` | server, domain | `MW_ABUSE_ADDRESS` (pin) | Applied by the server. `MW_ABUSE_ADDRESS`, when set, wins. |
| <a id="dlp.adminaddress"></a>[`dlp.adminAddress`](#dlp.adminAddress) | email address, up to 254 characters; may be unset | `null` | server | `MW_DLP_ADMIN` (pin) | Applied by the server. `MW_DLP_ADMIN`, when set, wins. |
| [`mail.badge.headers`](#mail.badge.headers) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="compose.layout.defaultfont"></a>[`compose.layout.defaultFont`](#compose.layout.defaultFont) | font profile, up to 200 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="compose.layout.replyfont"></a>[`compose.layout.replyFont`](#compose.layout.replyFont) | font profile, up to 200 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="compose.layout.plaintextfont"></a>[`compose.layout.plainTextFont`](#compose.layout.plainTextFont) | font profile, up to 200 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="compose.replyto.show"></a>[`compose.replyTo.show`](#compose.replyTo.show) | one of `auto`, `always`, `never` | `"auto"` | server, domain, user |  | Applied by the web app only. |
| <a id="compose.replyto.allowoverride"></a>[`compose.replyTo.allowOverride`](#compose.replyTo.allowOverride) | on or off | `true` | server, domain |  | Applied by the server and the web app. |
| <a id="compose.sentfolder.mode"></a>[`compose.sentFolder.mode`](#compose.sentFolder.mode) | one of `default`, `fixed`, `byRecipient`, `byIdentity`, `bySubjectRule` | `"default"` | server, domain, user |  | Applied by the web app only. |
| <a id="compose.sentfolder.fixedid"></a>[`compose.sentFolder.fixedId`](#compose.sentFolder.fixedId) | text, up to 200 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="compose.sentfolder.peridentity"></a>[`compose.sentFolder.perIdentity`](#compose.sentFolder.perIdentity) | list of up to 50 strings, each up to 300 characters | `[]` | server, domain, user |  | Applied by the web app only. |
| <a id="compose.sentfolder.rules"></a>[`compose.sentFolder.rules`](#compose.sentFolder.rules) | list of up to 50 strings, each up to 300 characters | `[]` | server, domain, user |  | Applied by the web app only. |
| <a id="compose.sentfolder.skipcopy"></a>[`compose.sentFolder.skipCopy`](#compose.sentFolder.skipCopy) | on or off | `false` | server, domain, user |  | Applied by the server and the web app. |
| <a id="compose.headers.allowautosubmitted"></a>[`compose.headers.allowAutoSubmitted`](#compose.headers.allowAutoSubmitted) | on or off | `false` | server, domain |  | Applied by the server and the web app. |
| <a id="compose.headers.allowthreadingedit"></a>[`compose.headers.allowThreadingEdit`](#compose.headers.allowThreadingEdit) | on or off | `false` | server, domain |  | Applied by the server and the web app. |
| <a id="compose.headers.allowcustom"></a>[`compose.headers.allowCustom`](#compose.headers.allowCustom) | on or off | `false` | server, domain |  | Applied by the server and the web app. |
| <a id="compose.headers.allowreturnreceiptto"></a>[`compose.headers.allowReturnReceiptTo`](#compose.headers.allowReturnReceiptTo) | on or off | `false` | server, domain |  | Applied by the server and the web app. |
| [`compose.headers.forced`](#compose.headers.forced) | list of up to 20 strings, each up to 300 characters | `[]` | server, domain |  | Applied by the server and the web app. |
| <a id="mail.expiry.hideexpired"></a>[`mail.expiry.hideExpired`](#mail.expiry.hideExpired) | one of `off`, `dim`, `archive-suggestion`, `hide` | `"off"` | server, domain, user |  | Applied by the web app only. |

### Reader keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="reader.attachmentsdensity"></a>[`reader.attachmentsDensity`](#reader.attachmentsDensity) | one of `compact`, `comfortable`, `list` | `"compact"` | server, domain, user |  | Applied by the web app only. |
| <a id="reader.attachmentactionstyle"></a>[`reader.attachmentActionStyle`](#reader.attachmentActionStyle) | one of `icons`, `labels`, `icons-labels` | `"icons"` | server, domain, user |  | Applied by the web app only. |
| <a id="reader.attachmentthumbnails"></a>[`reader.attachmentThumbnails`](#reader.attachmentThumbnails) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="reader.filepreviews"></a>[`reader.filePreviews`](#reader.filePreviews) | object (see the file preview section) | built-in object: previews and image conversion on, 64 MiB limit | server, domain, user |  | Applied by the server and the web app. |
| <a id="mail.attachmentwarnings"></a>[`mail.attachmentWarnings`](#mail.attachmentWarnings) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.attachmentwarningsrequired"></a>[`mail.attachmentWarningsRequired`](#mail.attachmentWarningsRequired) | on or off | `false` | server, domain, one user (administrator only) |  | Applied by the web app only. |
| <a id="mail.attachmentwarningtypes"></a>[`mail.attachmentWarningTypes`](#mail.attachmentWarningTypes) | list of up to 5 strings, each up to 32 characters | `["executable","macro","disguisedName","typeMismatch","activeDocument"]` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.importance`](#mail.badge.importance) | one of `always`, `notable`, `never` | `"notable"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.follow-up`](#mail.badge.follow-up) | one of `always`, `notable`, `never` | `"notable"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.snooze`](#mail.badge.snooze) | one of `always`, `notable`, `never` | `"notable"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.receipts`](#mail.badge.receipts) | one of `always`, `notable`, `never` | `"always"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.delivery`](#mail.badge.delivery) | one of `always`, `notable`, `never` | `"always"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.dates`](#mail.badge.dates) | one of `always`, `notable`, `never` | `"always"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.sensitivity`](#mail.badge.sensitivity) | one of `always`, `notable`, `never` | `"always"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.reply-by`](#mail.badge.reply-by) | one of `always`, `notable`, `never` | `"always"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.expires`](#mail.badge.expires) | one of `always`, `notable`, `never` | `"always"` | server, domain, user |  | Applied by the web app only. |
| [`mail.badge.supersedes`](#mail.badge.supersedes) | one of `always`, `notable`, `never` | `"always"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.reply`](#reader.actions.reply) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.reply-all`](#reader.actions.reply-all) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.forward`](#reader.actions.forward) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.edit-draft`](#reader.actions.edit-draft) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.view-draft`](#reader.actions.view-draft) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.open-draft`](#reader.actions.open-draft) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.delete`](#reader.actions.delete) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.archive`](#reader.actions.archive) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.move`](#reader.actions.move) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.conversation`](#reader.actions.conversation) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.links`](#reader.actions.links) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.read`](#reader.actions.read) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.flag`](#reader.actions.flag) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.pin`](#reader.actions.pin) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.spam`](#reader.actions.spam) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.security`](#reader.actions.security) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.headers`](#reader.actions.headers) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.delete-sender`](#reader.actions.delete-sender) | one of `toolbar`, `menu`, `hidden` | `"hidden"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.attachments`](#reader.actions.attachments) | one of `toolbar`, `menu`, `hidden` | `"menu"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.create-task`](#reader.actions.create-task) | one of `toolbar`, `menu`, `hidden` | `"menu"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.finish-followup`](#reader.actions.finish-followup) | one of `toolbar`, `menu`, `hidden` | `"menu"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.sweep`](#reader.actions.sweep) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.print`](#reader.actions.print) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.export`](#reader.actions.export) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.properties`](#reader.actions.properties) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.zoom`](#reader.actions.zoom) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.search`](#reader.actions.search) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.colors`](#reader.actions.colors) | one of `toolbar`, `menu`, `hidden` | `"toolbar"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.save-sender`](#reader.actions.save-sender) | one of `toolbar`, `menu`, `hidden` | `"menu"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.save-contacts`](#reader.actions.save-contacts) | one of `toolbar`, `menu`, `hidden` | `"menu"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.focus-focused`](#reader.actions.focus-focused) | one of `toolbar`, `menu`, `hidden` | `"menu"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.focus-other`](#reader.actions.focus-other) | one of `toolbar`, `menu`, `hidden` | `"menu"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.not-spam`](#reader.actions.not-spam) | one of `toolbar`, `menu`, `hidden` | `"menu"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.view-source`](#reader.actions.view-source) | one of `toolbar`, `menu`, `hidden` | `"menu"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.create-filter`](#reader.actions.create-filter) | one of `toolbar`, `menu`, `hidden` | `"menu"` | server, domain, user |  | Applied by the web app only. |
| [`reader.actions.block-sender`](#reader.actions.block-sender) | one of `toolbar`, `menu`, `hidden` | `"menu"` | server, domain, user |  | Applied by the web app only. |
| <a id="reader.actionstyle"></a>[`reader.actionStyle`](#reader.actionStyle) | one of `icons`, `labels` | `"icons"` | server, domain, user |  | Applied by the web app only. |
| <a id="reader.colormode"></a>[`reader.colorMode`](#reader.colorMode) | one of `auto`, `original`, `adaptive`, `invert` | `"auto"` | server, domain, user |  | Applied by the web app only. |
| <a id="reader.fontsize"></a>[`reader.fontSize`](#reader.fontSize) | integer, 12 to 24 | `14` | server, domain, user |  | Applied by the web app only. |
| <a id="reader.lineheight"></a>[`reader.lineHeight`](#reader.lineHeight) | number, 1.2 to 2.2 | `1.6` | server, domain, user |  | Applied by the web app only. |
| <a id="reader.contentwidth"></a>[`reader.contentWidth`](#reader.contentWidth) | one of `comfortable`, `wide`, `full` | `"full"` | server, domain, user |  | Applied by the web app only. |
| [`reader.loading`](#reader.loading) | one of `skeleton`, `indicator`, `none` | `"skeleton"` | server, domain, user |  | Applied by the web app only. |
| <a id="reader.loadingdelayms"></a>[`reader.loadingDelayMs`](#reader.loadingDelayMs) | integer, 0 to 1000 | `120` | server, domain, user |  | Applied by the web app only. Until the setting has loaded, the reader uses its own fallback of 150 ms. |
| [`reader.zoom`](#reader.zoom) | integer, 50 to 500 | `100` | server, domain, user |  | Applied by the web app only. |
| <a id="reader.autohideheader"></a>[`reader.autoHideHeader`](#reader.autoHideHeader) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="reader.scrollhideheader"></a>[`reader.scrollHideHeader`](#reader.scrollHideHeader) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="reader.scrollhideattachments"></a>[`reader.scrollHideAttachments`](#reader.scrollHideAttachments) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="reader.scrollhideremoteimages"></a>[`reader.scrollHideRemoteImages`](#reader.scrollHideRemoteImages) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="reader.scrollhidelinkedfiles"></a>[`reader.scrollHideLinkedFiles`](#reader.scrollHideLinkedFiles) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="reader.attachmentscollapsed"></a>[`reader.attachmentsCollapsed`](#reader.attachmentsCollapsed) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="attachments.bar.searchandtable"></a>[`attachments.bar.searchAndTable`](#attachments.bar.searchAndTable) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="attachments.bar.clicktotoggle"></a>[`attachments.bar.clickToToggle`](#attachments.bar.clickToToggle) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="attachments.bar.showdownloadbuttons"></a>[`attachments.bar.showDownloadButtons`](#attachments.bar.showDownloadButtons) | one of `always`, `hover`, `never` | `"hover"` | server, domain, user |  | Applied by the web app only. |
| <a id="attachments.bar.downloadall"></a>[`attachments.bar.downloadAll`](#attachments.bar.downloadAll) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="attachments.bar.zipinlineimages"></a>[`attachments.bar.zipInlineImages`](#attachments.bar.zipInlineImages) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="attachments.bar.tooltip.showname"></a>[`attachments.bar.tooltip.showName`](#attachments.bar.tooltip.showName) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="attachments.bar.tooltip.showsize"></a>[`attachments.bar.tooltip.showSize`](#attachments.bar.tooltip.showSize) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="attachments.bar.tooltip.showtype"></a>[`attachments.bar.tooltip.showType`](#attachments.bar.tooltip.showType) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="reader.attachmentsatend"></a>[`reader.attachmentsAtEnd`](#reader.attachmentsAtEnd) | on or off | `false` | server, domain, user |  | Applied by the web app only. |

### Linked mailboxes keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="accounts.linkingenabled"></a>[`accounts.linkingEnabled`](#accounts.linkingEnabled) | on or off | `false` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="accounts.uselinked"></a>[`accounts.useLinked`](#accounts.useLinked) | on or off | `true` | server, domain, user |  | Applied by the server. |
| <a id="accounts.linked.directlogin"></a>[`accounts.linked.directLogin`](#accounts.linked.directLogin) | on or off | `true` | server, domain, user |  | Applied by the server. |
| <a id="accounts.linked.allowuserloginpolicy"></a>[`accounts.linked.allowUserLoginPolicy`](#accounts.linked.allowUserLoginPolicy) | on or off | `false` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="accounts.maxlinked"></a>[`accounts.maxLinked`](#accounts.maxLinked) | integer, 1 to 16 | `5` | server |  | Applied by the server. |
| <a id="accounts.storelinkedcredentials"></a>[`accounts.storeLinkedCredentials`](#accounts.storeLinkedCredentials) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="accounts.preloadlinked"></a>[`accounts.preloadLinked`](#accounts.preloadLinked) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="accounts.showconnectionstatus"></a>[`accounts.showConnectionStatus`](#accounts.showConnectionStatus) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="accounts.showfoldercountsonhover"></a>[`accounts.showFolderCountsOnHover`](#accounts.showFolderCountsOnHover) | on or off | `false` | server, domain, user |  | Applied by the web app only. |

### Folders keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| [`views.notifications.visibility`](#views.notifications.visibility) | one of `visible`, `hidden`, `notable` | `"visible"` | server, domain, user |  | Applied by the web app only. |
| [`views.notifications.name`](#views.notifications.name) | text, up to 128 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="views.notifications.showcount"></a>[`views.notifications.showCount`](#views.notifications.showCount) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`views.calendar.visibility`](#views.calendar.visibility) | one of `visible`, `hidden`, `notable` | `"visible"` | server, domain, user |  | Applied by the web app only. |
| [`views.calendar.name`](#views.calendar.name) | text, up to 128 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="views.calendar.showcount"></a>[`views.calendar.showCount`](#views.calendar.showCount) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`views.tasks.visibility`](#views.tasks.visibility) | one of `visible`, `hidden`, `notable` | `"visible"` | server, domain, user |  | Applied by the web app only. |
| [`views.tasks.name`](#views.tasks.name) | text, up to 128 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="views.tasks.showcount"></a>[`views.tasks.showCount`](#views.tasks.showCount) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`views.notes.visibility`](#views.notes.visibility) | one of `visible`, `hidden`, `notable` | `"visible"` | server, domain, user |  | Applied by the web app only. |
| [`views.notes.name`](#views.notes.name) | text, up to 128 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="views.notes.showcount"></a>[`views.notes.showCount`](#views.notes.showCount) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`views.contacts.visibility`](#views.contacts.visibility) | one of `visible`, `hidden`, `notable` | `"visible"` | server, domain, user |  | Applied by the web app only. |
| [`views.contacts.name`](#views.contacts.name) | text, up to 128 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="views.contacts.showcount"></a>[`views.contacts.showCount`](#views.contacts.showCount) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`views.keys.visibility`](#views.keys.visibility) | one of `visible`, `hidden`, `notable` | `"visible"` | server, domain, user |  | Applied by the web app only. |
| [`views.keys.name`](#views.keys.name) | text, up to 128 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="views.keys.showcount"></a>[`views.keys.showCount`](#views.keys.showCount) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`views.attachments.visibility`](#views.attachments.visibility) | one of `visible`, `hidden`, `notable` | `"visible"` | server, domain, user |  | Applied by the web app only. |
| [`views.attachments.name`](#views.attachments.name) | text, up to 128 characters | `""` | server, domain, user |  | Applied by the web app. |
| <a id="views.attachments.showcount"></a>[`views.attachments.showCount`](#views.attachments.showCount) | on or off | `true` | server, domain, user |  | Applied by the web app. |
| [`views.outbox.visibility`](#views.outbox.visibility) | one of `visible`, `hidden`, `notable` | `"visible"` | server, domain, user |  | Applied by the web app only. |
| [`views.outbox.name`](#views.outbox.name) | text, up to 128 characters | `""` | server, domain, user |  | Applied by the web app. |
| <a id="views.outbox.showcount"></a>[`views.outbox.showCount`](#views.outbox.showCount) | on or off | `true` | server, domain, user |  | Applied by the web app. |
| [`views.templates.visibility`](#views.templates.visibility) | one of `visible`, `hidden`, `notable` | `"visible"` | server, domain, user |  | Applied by the web app only. |
| [`views.templates.name`](#views.templates.name) | text, up to 128 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="views.templates.showcount"></a>[`views.templates.showCount`](#views.templates.showCount) | on or off | `true` | server, domain, user |  | Applied by the web app. |
| <a id="accounts.settings.inheritgroups"></a>[`accounts.settings.inheritGroups`](#accounts.settings.inheritGroups) | list of up to 8 strings, each up to 16 characters | `[]` | server, domain, user |  | Applied by the server. |
| <a id="mail.unifiedaccount"></a>[`mail.unifiedAccount`](#mail.unifiedAccount) | on or off | `false` | server, domain, user |  | Applied by the server and the web app. |
| <a id="mail.unifiedinbox"></a>[`mail.unifiedInbox`](#mail.unifiedInbox) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="mail.crossaccounttransfer"></a>[`mail.crossAccountTransfer`](#mail.crossAccountTransfer) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="folders.hideempty"></a>[`folders.hideEmpty`](#folders.hideEmpty) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| [`folders.colour`](#folders.colour) | six-digit hex colour such as `#336699`, or empty to use the theme | `""` | server, domain, user |  | Applied by the web app only. |
| [`folders.reorder.enabled`](#folders.reorder.enabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="folders.reorder.allownesting"></a>[`folders.reorder.allowNesting`](#folders.reorder.allowNesting) | on or off | `true` | server, domain |  | Applied by the web app only. |
| <a id="folders.reorder.allowservermove"></a>[`folders.reorder.allowServerMove`](#folders.reorder.allowServerMove) | on or off | `true` | server, domain |  | Applied by the web app only. |
| <a id="folders.reorder.allowsystemfolders"></a>[`folders.reorder.allowSystemFolders`](#folders.reorder.allowSystemFolders) | on or off | `false` | server, domain |  | Applied by the web app only. |
| <a id="folders.reorder.maxdepth"></a>[`folders.reorder.maxDepth`](#folders.reorder.maxDepth) | integer, 1 to 16 | `8` | server, domain |  | Applied by the web app only. |
| [`folders.order.locked`](#folders.order.locked) | on or off | `false` | server, domain |  | Applied by the web app only. |
| [`folders.pinned.admin`](#folders.pinned.admin) | list of up to 50 strings, each up to 256 characters | `[]` | server, domain |  | Applied by the web app only. |
| <a id="folders.pinned.hidefromtree"></a>[`folders.pinned.hideFromTree`](#folders.pinned.hideFromTree) | on or off | `false` | server, domain |  | Applied by the web app only. |
| [`folders.order.default`](#folders.order.default) | list of up to 100 strings, each up to 256 characters | `[]` | server, domain |  | Applied by the web app only. |
| <a id="folders.newfolderplacement"></a>[`folders.newFolderPlacement`](#folders.newFolderPlacement) | one of `end`, `alphabetical` | `"end"` | server, domain, user |  | Applied by the web app only. |

### Privacy, retention and compliance keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="privacy.stripmailerheaders"></a>[`privacy.stripMailerHeaders`](#privacy.stripMailerHeaders) | on or off | `true` | server, domain, user |  | Applied by the server. |
| <a id="privacy.remoteimagedownloads"></a>[`privacy.remoteImageDownloads`](#privacy.remoteImageDownloads) | on or off | `false` | server, domain, user |  | Applied by the server and the web app. |
| <a id="privacy.remoteimagestoast"></a>[`privacy.remoteImagesToast`](#privacy.remoteImagesToast) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="privacy.sessions.showlinkedorigin"></a>[`privacy.sessions.showLinkedOrigin`](#privacy.sessions.showLinkedOrigin) | one of `full`, `masked-local-part`, `hidden` | `"full"` | server, domain, user |  | Applied by the server. |
| <a id="mail.reader.alloworiginalhtml"></a>[`mail.reader.allowOriginalHtml`](#mail.reader.allowOriginalHtml) | on or off | `false` | server, domain, user |  | Applied by the server and the web app. |
| <a id="privacy.remotecontent"></a>[`privacy.remoteContent`](#privacy.remoteContent) | one of `block`, `ask`, `proxy`, `direct` | `"ask"` | server, domain, user |  | Applied by the server and the web app. |
| [`privacy.trackers`](#privacy.trackers) | on or off | `true` | server, domain, user |  | Applied by the server and the web app. |
| <a id="privacy.trackeroverrideallowed"></a>[`privacy.trackerOverrideAllowed`](#privacy.trackerOverrideAllowed) | on or off | `true` | server, domain, user |  | Applied by the server and the web app. |
| <a id="privacy.cleanlinks"></a>[`privacy.cleanLinks`](#privacy.cleanLinks) | on or off | `true` | server, domain, user |  | Applied by the server and the web app. |
| <a id="images.trustedhosts"></a>[`images.trustedHosts`](#images.trustedHosts) | list of up to 100 strings, each up to 253 characters | `[]` | server, domain, user |  | Applied by the server and the web app. |
| <a id="images.blockedhosts"></a>[`images.blockedHosts`](#images.blockedHosts) | list of up to 100 strings, each up to 253 characters | `[]` | server, domain, user |  | Applied by the server and the web app. |
| <a id="links.trusteddomains"></a>[`links.trustedDomains`](#links.trustedDomains) | list of up to 100 strings, each up to 253 characters | `[]` | server, domain, user |  | Applied by the web app only. |
| <a id="links.trustedsenders"></a>[`links.trustedSenders`](#links.trustedSenders) | list of up to 100 strings, each up to 254 characters | `[]` | server, domain, user |  | Applied by the web app only. |
| <a id="links.trustedsenderdomains"></a>[`links.trustedSenderDomains`](#links.trustedSenderDomains) | list of up to 100 strings, each up to 253 characters | `[]` | server, domain, user |  | Applied by the web app only. Not covered by the `cap.links.trusted` switch on the server. |
| <a id="links.trustedsubdomains"></a>[`links.trustedSubdomains`](#links.trustedSubdomains) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="privacy.maxbytes"></a>[`privacy.maxBytes`](#privacy.maxBytes) | integer, 65,536 to 8,388,608 | `8388608` | server |  | Applied by the server. |
| <a id="privacy.imageconcurrencymode"></a>[`privacy.imageConcurrencyMode`](#privacy.imageConcurrencyMode) | one of `auto`, `conservative`, `balanced`, `throughput`, `manual` | `"auto"` | server |  | Applied by the server. |
| <a id="privacy.maxconcurrentglobal"></a>[`privacy.maxConcurrentGlobal`](#privacy.maxConcurrentGlobal) | integer, 1 to 256 | `128` | server |  | Applied by the server. |
| <a id="privacy.maxconcurrentpipeline"></a>[`privacy.maxConcurrentPipeline`](#privacy.maxConcurrentPipeline) | integer, 1 to 256 | `128` | server |  | Applied by the server. |
| <a id="privacy.maxconcurrentdecodes"></a>[`privacy.maxConcurrentDecodes`](#privacy.maxConcurrentDecodes) | integer, 1 to 16 | `10` | server |  | Applied by the server. |
| <a id="privacy.maxqueuedrequests"></a>[`privacy.maxQueuedRequests`](#privacy.maxQueuedRequests) | integer, 16 to 16,384 | `2048` | server |  | Applied by the server. |
| <a id="privacy.negativecachettlsecs"></a>[`privacy.negativeCacheTtlSecs`](#privacy.negativeCacheTtlSecs) | integer, 0 to 300 | `10` | server |  | Applied by the server. |
| <a id="privacy.imageretryattempts"></a>[`privacy.imageRetryAttempts`](#privacy.imageRetryAttempts) | integer, 0 to 8 | `3` | server, domain, user |  | Applied by the server and the web app. |
| <a id="privacy.imageretrydelayms"></a>[`privacy.imageRetryDelayMs`](#privacy.imageRetryDelayMs) | integer, 500 to 60,000 | `5000` | server, domain, user |  | Applied by the server and the web app. |
| <a id="privacy.fetchconnecttimeoutms"></a>[`privacy.fetchConnectTimeoutMs`](#privacy.fetchConnectTimeoutMs) | integer, 500 to 30,000 | `5000` | server |  | Applied by the server. |
| <a id="privacy.fetchheaderstimeoutms"></a>[`privacy.fetchHeadersTimeoutMs`](#privacy.fetchHeadersTimeoutMs) | integer, 500 to 60,000 | `10000` | server |  | Applied by the server. |
| <a id="privacy.fetchidletimeoutms"></a>[`privacy.fetchIdleTimeoutMs`](#privacy.fetchIdleTimeoutMs) | integer, 500 to 60,000 | `10000` | server |  | Applied by the server. |
| <a id="privacy.fetchtotaltimeoutms"></a>[`privacy.fetchTotalTimeoutMs`](#privacy.fetchTotalTimeoutMs) | integer, 1000 to 120,000 | `20000` | server |  | Applied by the server. |
| <a id="privacy.imagedecodetimeoutms"></a>[`privacy.imageDecodeTimeoutMs`](#privacy.imageDecodeTimeoutMs) | integer, 1000 to 60,000 | `20000` | server |  | Applied by the server. |
| <a id="privacy.fetchqueuetimeoutms"></a>[`privacy.fetchQueueTimeoutMs`](#privacy.fetchQueueTimeoutMs) | integer, 1000 to 180,000 | `60000` | server |  | Applied by the server. |
| <a id="privacy.maxredirects"></a>[`privacy.maxRedirects`](#privacy.maxRedirects) | integer, 0 to 10 | `3` | server |  | Applied by the server. |
| <a id="privacy.maxconcurrentpermessage"></a>[`privacy.maxConcurrentPerMessage`](#privacy.maxConcurrentPerMessage) | integer, 1 to 128 | `30` | server |  | Applied by the server. |
| <a id="privacy.maxconcurrentperaccount"></a>[`privacy.maxConcurrentPerAccount`](#privacy.maxConcurrentPerAccount) | integer, 1 to 256 | `128` | server |  | Applied by the server. |
| <a id="privacy.allowdirect"></a>[`privacy.allowDirect`](#privacy.allowDirect) | on or off | `false` | server |  | Applied by the server. |
| [`cap.remote_content.direct`](#cap.remote_content.direct) | on or off | `false` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`offline.enabled`](#offline.enabled) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="privacy.opentracking.retentiondays"></a>[`privacy.openTracking.retentionDays`](#privacy.openTracking.retentionDays) | integer, 1 to 400 | `365` | server |  | Applied by the server. |
| <a id="privacy.opentracking.unboundttlhours"></a>[`privacy.openTracking.unboundTtlHours`](#privacy.openTracking.unboundTtlHours) | integer, 1 to 168 | `24` | server |  | Applied by the server. |
| <a id="retention.requestmetrics.detaildays"></a>[`retention.requestMetrics.detailDays`](#retention.requestMetrics.detailDays) | integer, 0 to 1095 | `30` | server |  | Applied by the server. |
| <a id="retention.metrics.minutebucketshours"></a>[`retention.metrics.minuteBucketsHours`](#retention.metrics.minuteBucketsHours) | integer, 1 to 8760 | `48` | server |  | Applied by the server. |
| <a id="retention.metrics.hourbucketsdays"></a>[`retention.metrics.hourBucketsDays`](#retention.metrics.hourBucketsDays) | integer, 1 to 3650 | `60` | server |  | Applied by the server. |
| <a id="retention.metrics.daybucketsdays"></a>[`retention.metrics.dayBucketsDays`](#retention.metrics.dayBucketsDays) | integer, 0 to 3650 | `1095` | server |  | Applied by the server. |
| <a id="retention.clienterrors.eventdays"></a>[`retention.clientErrors.eventDays`](#retention.clientErrors.eventDays) | integer, 1 to 3650 | `30` | server |  | Applied by the server. |
| <a id="retention.clienterrors.groupdays"></a>[`retention.clientErrors.groupDays`](#retention.clientErrors.groupDays) | integer, 1 to 3650 | `180` | server |  | Applied by the server. The effective value is never lower than `retention.clientErrors.eventDays`. |
| <a id="privacy.errorreports"></a>[`privacy.errorReports`](#privacy.errorReports) | one of `on`, `off` | `"on"` | server, domain, user |  | Applied by the server and the web app. |
| [`dsr.enabled`](#dsr.enabled) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.type.access`](#dsr.type.access) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.type.portability`](#dsr.type.portability) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.type.rectification`](#dsr.type.rectification) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.type.erasure`](#dsr.type.erasure) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.type.restriction`](#dsr.type.restriction) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.type.objection`](#dsr.type.objection) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.type.other`](#dsr.type.other) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.approval.export`](#dsr.approval.export) | one of `auto`, `admin` | `"auto"` | server, domain |  | Applied by the server. |
| [`dsr.approval.erasure`](#dsr.approval.erasure) | one of `auto`, `admin` | `"admin"` | server, domain |  | Applied by the server. |
| [`dsr.approval.other`](#dsr.approval.other) | one of `auto`, `admin` | `"admin"` | server, domain |  | Applied by the server. |
| [`dsr.reauth.required`](#dsr.reauth.required) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.confirmation.required`](#dsr.confirmation.required) | on or off | `true` | server, domain |  | Applied by the server. |
| <a id="dsr.admin.stepup"></a>[`dsr.admin.stepUp`](#dsr.admin.stepUp) | on or off | `true` | server, domain |  | Applied by the server. |
| <a id="dsr.identityverification.required"></a>[`dsr.identityVerification.required`](#dsr.identityVerification.required) | on or off | `false` | server, domain |  | Applied by the server. |
| <a id="dsr.erasure.gracedays"></a>[`dsr.erasure.graceDays`](#dsr.erasure.graceDays) | integer, 0 to 365 | `14` | server, domain |  | Applied by the server. |
| [`dsr.sla.days`](#dsr.sla.days) | integer, 1 to 90 | `30` | server, domain |  | Applied by the server. |
| <a id="dsr.sla.maxextensiondays"></a>[`dsr.sla.maxExtensionDays`](#dsr.sla.maxExtensionDays) | integer, 0 to 90 | `60` | server |  | Applied by the server. |
| <a id="dsr.sla.reminderdays"></a>[`dsr.sla.reminderDays`](#dsr.sla.reminderDays) | strictly increasing list of up to 5 integers, 1 to 90 | `[1,3,7]` | server |  | Applied by the server. Only the largest value is used, as a single "due soon" window; the individual values have no separate effect. |
| <a id="dsr.export.mailallowed"></a>[`dsr.export.mailAllowed`](#dsr.export.mailAllowed) | on or off | `false` | server, domain |  | Applied by the server. |
| <a id="dsr.export.mailformat"></a>[`dsr.export.mailFormat`](#dsr.export.mailFormat) | one of `mbox`, `eml` | `"mbox"` | server, domain |  | Applied by the server. |
| [`dsr.export.include.settings`](#dsr.export.include.settings) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.export.include.identities`](#dsr.export.include.identities) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.export.include.contacts`](#dsr.export.include.contacts) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.export.include.calendars`](#dsr.export.include.calendars) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.export.include.notes`](#dsr.export.include.notes) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.export.include.rules`](#dsr.export.include.rules) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.export.include.sessions`](#dsr.export.include.sessions) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.export.include.consent`](#dsr.export.include.consent) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.export.include.audit`](#dsr.export.include.audit) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.export.include.mailstate`](#dsr.export.include.mailstate) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.export.include.tasks`](#dsr.export.include.tasks) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.export.include.security`](#dsr.export.include.security) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.export.include.integrations`](#dsr.export.include.integrations) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.export.include.delegation`](#dsr.export.include.delegation) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.export.include.usage`](#dsr.export.include.usage) | on or off | `true` | server, domain |  | Applied by the server. |
| [`dsr.export.include.records`](#dsr.export.include.records) | on or off | `true` | server, domain |  | Applied by the server. |
| <a id="dsr.export.maxmegabytes"></a>[`dsr.export.maxMegabytes`](#dsr.export.maxMegabytes) | integer, 1 to 2000 | `500` | server |  | Applied by the server. |
| [`dsr.export.format`](#dsr.export.format) | one of `json`, `jsonCsv` | `"json"` | server, domain |  | Applied by the server. |
| [`dsr.export.encrypt`](#dsr.export.encrypt) | on or off | `false` | server, domain |  | Applied by the server. |
| <a id="dsr.download.linkminutes"></a>[`dsr.download.linkMinutes`](#dsr.download.linkMinutes) | integer, 5 to 10,080 | `1440` | server, domain |  | Applied by the server. |
| <a id="dsr.download.singleuse"></a>[`dsr.download.singleUse`](#dsr.download.singleUse) | on or off | `true` | server, domain |  | Applied by the server. |
| <a id="dsr.retention.completeddays"></a>[`dsr.retention.completedDays`](#dsr.retention.completedDays) | integer, 30 to 3650 | `1825` | server |  | Applied by the server. |
| [`incidents.auto.enabled`](#incidents.auto.enabled) | on or off | `true` | server |  | Applied by the server. |
| <a id="incidents.auto.failuresamples"></a>[`incidents.auto.failureSamples`](#incidents.auto.failureSamples) | integer, 2 to 30 | `3` | server |  | Applied by the server. |
| <a id="incidents.nis2.trustservice"></a>[`incidents.nis2.trustService`](#incidents.nis2.trustService) | on or off | `false` | server |  | Applied by the server. |
| [`incidents.notify.email`](#incidents.notify.email) | on or off | `false` | server |  | Applied by the server. |
| <a id="incidents.notify.operatoraddresses"></a>[`incidents.notify.operatorAddresses`](#incidents.notify.operatorAddresses) | list of up to 20 strings, each up to 254 characters | `[]` | server |  | Applied by the server. |
| <a id="incidents.auto.resolvetransient"></a>[`incidents.auto.resolveTransient`](#incidents.auto.resolveTransient) | on or off | `true` | server |  | Applied by the server. |
| <a id="incidents.auto.transientminutes"></a>[`incidents.auto.transientMinutes`](#incidents.auto.transientMinutes) | integer, 1 to 1440 | `15` | server |  | Applied by the server. |
| <a id="incidents.auto.recoverysamples"></a>[`incidents.auto.recoverySamples`](#incidents.auto.recoverySamples) | integer, 2 to 100 | `2` | server |  | Applied by the server. |
| [`incidents.retention.days`](#incidents.retention.days) | integer, 1 to 3650 | `2555` | server |  | Applied by the server. If the value cannot be read, the server falls back to 1095 days, not the default. |
| <a id="retention.compliancemail.days"></a>[`retention.complianceMail.days`](#retention.complianceMail.days) | integer, 1 to 3650 | `730` | server |  | Applied by the server. If the value cannot be read, the server falls back to 30 days, not the default. |
| [`compliance.mail.enabled`](#compliance.mail.enabled) | on or off | `false` | server |  | Applied by the server. |
| [`compliance.mail.protocol`](#compliance.mail.protocol) | one of `smtp`, `jmap` | `"smtp"` | server |  | Applied by the server. |
| <a id="compliance.mail.jmapsessionurl"></a>[`compliance.mail.jmapSessionUrl`](#compliance.mail.jmapSessionUrl) | https:// URL, up to 2048 characters; may be unset | `null` | server |  | Applied by the server. |
| [`compliance.mail.host`](#compliance.mail.host) | text, up to 253 characters | `""` | server |  | Applied by the server. |
| [`compliance.mail.port`](#compliance.mail.port) | integer, 1 to 65,535 | `587` | server |  | Applied by the server. |
| [`compliance.mail.security`](#compliance.mail.security) | one of `starttls`, `implicit` | `"starttls"` | server |  | Applied by the server. |
| [`compliance.mail.from`](#compliance.mail.from) | text, up to 254 characters | `""` | server |  | Applied by the server. |
| [`compliance.mail.username`](#compliance.mail.username) | text, up to 254 characters | `""` | server |  | Applied by the server. |
| <a id="compliance.mail.requireproxy"></a>[`compliance.mail.requireProxy`](#compliance.mail.requireProxy) | on or off | `true` | server |  | Applied by the server. |
| <a id="compliance.mail.allowprivate"></a>[`compliance.mail.allowPrivate`](#compliance.mail.allowPrivate) | on or off | `false` | server |  | Applied by the server. |
| <a id="dsr.notify.emailadmins"></a>[`dsr.notify.emailAdmins`](#dsr.notify.emailAdmins) | on or off | `false` | server |  | Applied by the server. |
| <a id="dsr.notify.operatoraddresses"></a>[`dsr.notify.operatorAddresses`](#dsr.notify.operatorAddresses) | list of up to 20 strings, each up to 254 characters | `[]` | server |  | Applied by the server. |
| <a id="dsr.notify.emailrequester"></a>[`dsr.notify.emailRequester`](#dsr.notify.emailRequester) | on or off | `false` | server |  | Applied by the server. |
| [`breach.notify.email`](#breach.notify.email) | on or off | `false` | server |  | Applied by the server. |
| [`breach.subjects.email`](#breach.subjects.email) | on or off | `false` | server |  | Applied by the server. |
| [`dsr.notify.admins`](#dsr.notify.admins) | on or off | `true` | server |  | Applied by the server. |
| [`dsr.notify.requester`](#dsr.notify.requester) | on or off | `true` | server, domain, user |  | Applied by the server. |
| [`dsr.contact.name`](#dsr.contact.name) | text, up to 200 characters; may be unset | `null` | server, domain |  | Applied by the server and the web app. |
| [`dsr.contact.email`](#dsr.contact.email) | email address, up to 254 characters; may be unset | `null` | server, domain |  | Applied by the server and the web app. |
| [`dsr.contact.url`](#dsr.contact.url) | https:// URL, up to 2048 characters; may be unset | `null` | server, domain |  | Applied by the server and the web app. |
| <a id="policy.publicpages"></a>[`policy.publicPages`](#policy.publicPages) | on or off | `true` | server, domain |  | Applied by the server and the web app. |
| <a id="policy.autoversion"></a>[`policy.autoVersion`](#policy.autoVersion) | on or off | `true` | server, domain |  | Applied by the server. |
| <a id="policy.reconsentonchange"></a>[`policy.reconsentOnChange`](#policy.reconsentOnChange) | on or off | `false` | server, domain |  | Applied by the server. |
| [`policy.controller.name`](#policy.controller.name) | text, up to 300 characters; may be unset | `null` | server, domain |  | Applied by the server. |
| [`policy.controller.address`](#policy.controller.address) | text, up to 500 characters; may be unset | `null` | server, domain |  | Applied by the server. |
| <a id="policy.legalbases"></a>[`policy.legalBases`](#policy.legalBases) | text, up to 1000 characters; may be unset | `null` | server, domain |  | Applied by the server. |
| [`policy.hosting.provider`](#policy.hosting.provider) | text, up to 500 characters; may be unset | `null` | server, domain |  | Applied by the server. |
| [`policy.hosting.transfers`](#policy.hosting.transfers) | text, up to 1000 characters; may be unset | `null` | server, domain |  | Applied by the server. |
| <a id="policy.supervisoryauthority"></a>[`policy.supervisoryAuthority`](#policy.supervisoryAuthority) | text, up to 500 characters; may be unset | `null` | server, domain |  | Applied by the server. |
| [`dpia.suggest`](#dpia.suggest) | on or off | `true` | server |  | Applied by the server. |
| <a id="dpia.reviewmonths"></a>[`dpia.reviewMonths`](#dpia.reviewMonths) | integer, 1 to 60 | `12` | server |  | Applied by the server. |
| <a id="dpia.reminderdays"></a>[`dpia.reminderDays`](#dpia.reminderDays) | integer, 0 to 365 | `30` | server |  | Applied by the server. |
| <a id="dsr.onbehalf.allowed"></a>[`dsr.onBehalf.allowed`](#dsr.onBehalf.allowed) | on or off | `true` | server, domain |  | Applied by the server. |
| <a id="dsr.ratelimit.perday"></a>[`dsr.rateLimit.perDay`](#dsr.rateLimit.perDay) | integer, 1 to 100 | `5` | server, domain |  | Applied by the server. |
| <a id="dsr.legalhold.subjects"></a>[`dsr.legalHold.subjects`](#dsr.legalHold.subjects) | list of up to 500 strings, each up to 254 characters | `[]` | server |  | Applied by the server. |
| [`scrub.enabled`](#scrub.enabled) | on or off | `true` | server |  | Applied by the server. |
| <a id="scrub.pseudonymalgorithm"></a>[`scrub.pseudonymAlgorithm`](#scrub.pseudonymAlgorithm) | one of `hmac-sha256-16`, `hmac-sha256-32` | `"hmac-sha256-16"` | server |  | Applied by the server. |
| <a id="scrub.includelogs"></a>[`scrub.includeLogs`](#scrub.includeLogs) | on or off | `true` | server |  | Applied by the server. |
| <a id="scrub.autorunonerasure"></a>[`scrub.autoRunOnErasure`](#scrub.autoRunOnErasure) | on or off | `false` | server |  | Applied by the server. |
| <a id="scrub.keyretentiondays"></a>[`scrub.keyRetentionDays`](#scrub.keyRetentionDays) | integer, 0 to 3650 | `0` | server |  | Applied by the server. |
| <a id="backup.propagateerasure"></a>[`backup.propagateErasure`](#backup.propagateErasure) | on or off | `true` | server |  | Applied by the server. |
| <a id="backup.tombstoneretentiondays"></a>[`backup.tombstoneRetentionDays`](#backup.tombstoneRetentionDays) | integer, 0 to 36,500 | `3650` | server |  | Applied by the server. |
| [`dsr.text.intro`](#dsr.text.intro) | object mapping an interface language code to text of up to 2000 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| [`dsr.text.confirmation`](#dsr.text.confirmation) | object mapping an interface language code to text of up to 2000 characters | `{}` | server, domain |  | Applied by the server. |
| [`dsr.text.completion`](#dsr.text.completion) | object mapping an interface language code to text of up to 2000 characters | `{}` | server, domain |  | Applied by the server. |
| [`breach.enabled`](#breach.enabled) | on or off | `true` | server, domain |  | Applied by the server. |
| <a id="breach.noticehours"></a>[`breach.noticeHours`](#breach.noticeHours) | integer, 1 to 720 | `72` | server, domain |  | Applied by the server. |
| [`breach.reminders.hours`](#breach.reminders.hours) | strictly increasing list of up to 6 integers, 1 to 720 | `[6,24,48]` | server, domain |  | Applied by the server. |
| <a id="breach.reminders.overduerepeathours"></a>[`breach.reminders.overdueRepeatHours`](#breach.reminders.overdueRepeatHours) | integer, 0 to 168 | `24` | server, domain |  | Applied by the server. |
| [`breach.authority.name`](#breach.authority.name) | text, up to 200 characters; may be unset | `null` | server, domain |  | Applied by the server. |
| [`breach.authority.url`](#breach.authority.url) | https:// URL, up to 2048 characters; may be unset | `null` | server, domain |  | Applied by the server. |
| [`breach.authority.contact`](#breach.authority.contact) | text, up to 500 characters; may be unset | `null` | server, domain |  | Applied by the server. |
| [`breach.dpo.name`](#breach.dpo.name) | text, up to 200 characters; may be unset | `null` | server, domain |  | Applied by the server. |
| [`breach.dpo.email`](#breach.dpo.email) | email address, up to 254 characters; may be unset | `null` | server, domain |  | Applied by the server. |
| [`breach.dpo.phone`](#breach.dpo.phone) | text, up to 60 characters; may be unset | `null` | server, domain |  | Applied by the server. |
| [`breach.template.subject`](#breach.template.subject) | object mapping an interface language code to text of up to 300 characters | `{}` | server, domain |  | Applied by the server. |
| [`breach.template.body`](#breach.template.body) | object mapping an interface language code to text of up to 8000 characters | `{}` | server, domain |  | Applied by the server. |
| [`breach.notify.audit`](#breach.notify.audit) | on or off | `true` | server, domain |  | Applied by the server. |
| <a id="breach.notify.webhookurls"></a>[`breach.notify.webhookUrls`](#breach.notify.webhookUrls) | list of up to 10 strings, each up to 2048 characters | `[]` | server |  | Applied by the server. |
| <a id="breach.notify.operatoraddresses"></a>[`breach.notify.operatorAddresses`](#breach.notify.operatorAddresses) | list of up to 20 strings, each up to 254 characters | `[]` | server |  | Applied by the server. |
| <a id="breach.subjects.inapp"></a>[`breach.subjects.inApp`](#breach.subjects.inApp) | on or off | `true` | server, domain |  | Applied by the server. |
| [`breach.subjects.inbox`](#breach.subjects.inbox) | on or off | `true` | server, domain |  | Applied by the server. |
| [`breach.subjects.webhook`](#breach.subjects.webhook) | on or off | `false` | server, domain |  | Applied by the server. |
| [`breach.retention.years`](#breach.retention.years) | integer, 1 to 50 | `10` | server |  | Applied by the server. |
| [`breach.auto.enabled`](#breach.auto.enabled) | on or off | `false` | server |  | Applied by the server. |
| <a id="breach.auto.startclock"></a>[`breach.auto.startClock`](#breach.auto.startClock) | one of `onConfirm`, `onDetect` | `"onConfirm"` | server |  | Applied by the server. |
| [`breach.auto.assignee`](#breach.auto.assignee) | text, up to 120 characters; may be unset | `null` | server |  | Applied by the server. |
| <a id="breach.auto.escalateafterhours"></a>[`breach.auto.escalateAfterHours`](#breach.auto.escalateAfterHours) | integer, 0 to 168 | `4` | server |  | Applied by the server. Only incidents created automatically are escalated; incidents opened by hand never are. |
| <a id="breach.auto.escalateto"></a>[`breach.auto.escalateTo`](#breach.auto.escalateTo) | text, up to 120 characters; may be unset | `null` | server |  | Applied by the server. |
| <a id="breach.auto.windowminutes"></a>[`breach.auto.windowMinutes`](#breach.auto.windowMinutes) | integer, 1 to 1440 | `60` | server |  | Applied by the server. |
| [`breach.auto.theft.threshold`](#breach.auto.theft.threshold) | integer, 0 to 1000 | `0` | server |  | Applied by the server. |
| <a id="breach.auto.credentialstuffing.threshold"></a>[`breach.auto.credentialStuffing.threshold`](#breach.auto.credentialStuffing.threshold) | integer, 0 to 1000 | `0` | server |  | Applied by the server. |
| <a id="breach.auto.massforward.threshold"></a>[`breach.auto.massForward.threshold`](#breach.auto.massForward.threshold) | integer, 0 to 1000 | `0` | server |  | Applied by the server. |
| <a id="breach.auto.roleescalation.threshold"></a>[`breach.auto.roleEscalation.threshold`](#breach.auto.roleEscalation.threshold) | integer, 0 to 1000 | `0` | server |  | Applied by the server. |
| <a id="breach.auto.exportvolume.threshold"></a>[`breach.auto.exportVolume.threshold`](#breach.auto.exportVolume.threshold) | integer, 0 to 1000 | `0` | server |  | Applied by the server. |
| <a id="breach.auto.auditchain.threshold"></a>[`breach.auto.auditChain.threshold`](#breach.auto.auditChain.threshold) | integer, 0 to 1000 | `0` | server |  | Applied by the server. |
| <a id="breach.auto.backupanomaly.threshold"></a>[`breach.auto.backupAnomaly.threshold`](#breach.auto.backupAnomaly.threshold) | integer, 0 to 1000 | `0` | server |  | Applied by the server. |
| <a id="breach.auto.dsrexport.threshold"></a>[`breach.auto.dsrExport.threshold`](#breach.auto.dsrExport.threshold) | integer, 0 to 1000 | `0` | server |  | Applied by the server. |
| [`restriction.enabled`](#restriction.enabled) | on or off | `true` | server, domain |  | Applied by the server. |
| <a id="restriction.autoapplyonapproval"></a>[`restriction.autoApplyOnApproval`](#restriction.autoApplyOnApproval) | on or off | `true` | server, domain |  | Applied by the server. |
| <a id="restriction.defaultexpirydays"></a>[`restriction.defaultExpiryDays`](#restriction.defaultExpiryDays) | integer, 0 to 3650 | `0` | server, domain |  | Applied by the server. |
| <a id="restriction.notifyuser"></a>[`restriction.notifyUser`](#restriction.notifyUser) | on or off | `true` | server, domain |  | Applied by the server. |
| [`restriction.scope.indexing`](#restriction.scope.indexing) | on or off | `true` | server, domain |  | Applied by the server. |
| [`restriction.scope.assistant`](#restriction.scope.assistant) | on or off | `true` | server, domain |  | Applied by the server. |
| [`restriction.scope.analytics`](#restriction.scope.analytics) | on or off | `true` | server, domain |  | Applied by the server. |
| [`restriction.scope.classification`](#restriction.scope.classification) | on or off | `true` | server, domain |  | Applied by the server. |
| [`restriction.scope.push`](#restriction.scope.push) | on or off | `true` | server, domain |  | Applied by the server. |
| <a id="restriction.scope.thirdparty"></a>[`restriction.scope.thirdParty`](#restriction.scope.thirdParty) | on or off | `true` | server, domain |  | Applied by the server. |
| [`consent.enabled`](#consent.enabled) | on or off | `true` | server, domain |  | Applied by the server and the web app. |
| <a id="consent.receipts.retentiondays"></a>[`consent.receipts.retentionDays`](#consent.receipts.retentionDays) | integer, 0 to 3650 | `1825` | server |  | Applied by the server. |
| [`consent.art22.notice`](#consent.art22.notice) | on or off | `true` | server, domain |  | Applied by the server and the web app. |
| [`consent.analytics.basis`](#consent.analytics.basis) | one of `consent`, `legitimateInterest`, `contract`, `legalObligation` | `"consent"` | server, domain |  | Applied by the server and the web app. |
| [`consent.analytics.text`](#consent.analytics.text) | object mapping an interface language code to text of up to 2000 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| <a id="consent.analyticstag.basis"></a>[`consent.analyticsTag.basis`](#consent.analyticsTag.basis) | one of `consent`, `legitimateInterest`, `contract`, `legalObligation` | `"consent"` | server, domain |  | Applied by the server and the web app. |
| <a id="consent.analyticstag.text"></a>[`consent.analyticsTag.text`](#consent.analyticsTag.text) | object mapping an interface language code to text of up to 2000 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| [`consent.assistant.basis`](#consent.assistant.basis) | one of `consent`, `legitimateInterest`, `contract`, `legalObligation` | `"contract"` | server, domain |  | Applied by the server and the web app. |
| [`consent.assistant.version`](#consent.assistant.version) | integer, 1 to 1,000,000 | `1` | server, domain |  | Applied by the server. |
| [`consent.assistant.text`](#consent.assistant.text) | object mapping an interface language code to text of up to 2000 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| [`consent.push.basis`](#consent.push.basis) | one of `consent`, `legitimateInterest`, `contract`, `legalObligation` | `"contract"` | server, domain |  | Applied by the server and the web app. |
| [`consent.push.version`](#consent.push.version) | integer, 1 to 1,000,000 | `1` | server, domain |  | Applied by the server. |
| [`consent.push.text`](#consent.push.text) | object mapping an interface language code to text of up to 2000 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| <a id="consent.opentracking.basis"></a>[`consent.openTracking.basis`](#consent.openTracking.basis) | one of `consent`, `legitimateInterest`, `contract`, `legalObligation` | `"contract"` | server, domain |  | Applied by the server and the web app. |
| <a id="consent.opentracking.version"></a>[`consent.openTracking.version`](#consent.openTracking.version) | integer, 1 to 1,000,000 | `1` | server, domain |  | Applied by the server. |
| <a id="consent.opentracking.text"></a>[`consent.openTracking.text`](#consent.openTracking.text) | object mapping an interface language code to text of up to 2000 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| <a id="consent.remotecontent.basis"></a>[`consent.remoteContent.basis`](#consent.remoteContent.basis) | one of `consent`, `legitimateInterest`, `contract`, `legalObligation` | `"consent"` | server, domain |  | Applied by the server and the web app. |
| <a id="consent.remotecontent.text"></a>[`consent.remoteContent.text`](#consent.remoteContent.text) | object mapping an interface language code to text of up to 2000 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| [`consent.integrations.basis`](#consent.integrations.basis) | one of `consent`, `legitimateInterest`, `contract`, `legalObligation` | `"contract"` | server, domain |  | Applied by the server and the web app. |
| [`consent.integrations.version`](#consent.integrations.version) | integer, 1 to 1,000,000 | `1` | server, domain |  | Applied by the server. |
| [`consent.integrations.text`](#consent.integrations.text) | object mapping an interface language code to text of up to 2000 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| [`consent.telemetry.basis`](#consent.telemetry.basis) | one of `consent`, `legitimateInterest`, `contract`, `legalObligation` | `"legitimateInterest"` | server, domain |  | Applied by the server and the web app. |
| [`consent.telemetry.text`](#consent.telemetry.text) | object mapping an interface language code to text of up to 2000 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| <a id="retention.sessions.idledays"></a>[`retention.sessions.idleDays`](#retention.sessions.idleDays) | integer, 0 to 3650 | `1095` | server |  | Applied by the server. |
| [`retention.sweeper.enabled`](#retention.sweeper.enabled) | on or off | `true` | server |  | Applied by the server. |
| <a id="retention.sweeper.batchrows"></a>[`retention.sweeper.batchRows`](#retention.sweeper.batchRows) | integer, 50 to 10,000 | `500` | server |  | Applied by the server. |
| <a id="retention.sweeper.maxbatches"></a>[`retention.sweeper.maxBatches`](#retention.sweeper.maxBatches) | integer, 1 to 1000 | `20` | server |  | Applied by the server. |
| <a id="retention.sweeper.jitterminutes"></a>[`retention.sweeper.jitterMinutes`](#retention.sweeper.jitterMinutes) | integer, 0 to 240 | `30` | server |  | Applied by the server. |
| [`maintenance.database.enabled`](#maintenance.database.enabled) | on or off | `true` | server |  | Applied by the server. |
| <a id="maintenance.database.orphanbodies"></a>[`maintenance.database.orphanBodies`](#maintenance.database.orphanBodies) | on or off | `true` | server |  | Applied by the server. |
| <a id="maintenance.database.expireCachedBodies"></a><a id="maintenance.database.expirecachedbodies"></a>`maintenance.database.expireCachedBodies` | on or off | `true` | server |  | Applied by the server. |
| <a id="maintenance.database.cachedBodyRetentionDays"></a><a id="maintenance.database.cachedbodyretentiondays"></a>`maintenance.database.cachedBodyRetentionDays` | integer, 1 to 3650 | `60` | server |  | Applied by the server. |
| <a id="maintenance.database.changeLogRetentionDays"></a><a id="maintenance.database.changelogretentiondays"></a>`maintenance.database.changeLogRetentionDays` | integer, 0 to 3650 | `60` | server |  | Applied by the server. |
| <a id="maintenance.database.changeLogBatchRows"></a><a id="maintenance.database.changelogbatchrows"></a>`maintenance.database.changeLogBatchRows` | integer, 1 to 10,000 | `1000` | server |  | Applied by the server. |
| <a id="maintenance.database.incrementalvacuum"></a>[`maintenance.database.incrementalVacuum`](#maintenance.database.incrementalVacuum) | on or off | `true` | server |  | Applied by the server. |
| <a id="maintenance.database.intervalseconds"></a>[`maintenance.database.intervalSeconds`](#maintenance.database.intervalSeconds) | integer, 15 to 86,400 | `60` | server |  | Applied by the server. |
| <a id="maintenance.database.batchrows"></a>[`maintenance.database.batchRows`](#maintenance.database.batchRows) | integer, 1 to 512 | `64` | server |  | Applied by the server. |
| <a id="maintenance.database.batchmib"></a>[`maintenance.database.batchMiB`](#maintenance.database.batchMiB) | integer, 1 to 256 | `16` | server |  | Applied by the server. |
| <a id="maintenance.database.gracehours"></a>[`maintenance.database.graceHours`](#maintenance.database.graceHours) | integer, 1 to 720 | `24` | server |  | Applied by the server. |
| <a id="maintenance.database.batchpages"></a>[`maintenance.database.batchPages`](#maintenance.database.batchPages) | integer, 8 to 16,384 | `1024` | server |  | Applied by the server. |
| <a id="maintenance.database.maxrunms"></a>[`maintenance.database.maxRunMs`](#maintenance.database.maxRunMs) | integer, 25 to 2000 | `250` | server |  | Applied by the server. |
| <a id="maintenance.database.minfreemib"></a>[`maintenance.database.minFreeMiB`](#maintenance.database.minFreeMiB) | integer, 0 to 65,536 | `16` | server |  | Applied by the server. |
| <a id="maintenance.database.maxwalmib"></a>[`maintenance.database.maxWalMiB`](#maintenance.database.maxWalMiB) | integer, 1 to 1024 | `32` | server |  | Applied by the server. |
| <a id="retention.sweeper.vacuumafterrows"></a>[`retention.sweeper.vacuumAfterRows`](#retention.sweeper.vacuumAfterRows) | integer, 0 to 100,000,000 | `100000` | server |  | Applied by the server. |
| <a id="retention.passwordchangeaudit.days"></a>[`retention.passwordChangeAudit.days`](#retention.passwordChangeAudit.days) | integer, 0 to 3650 | `365` | server |  | Applied by the server. |
| <a id="retention.ssologinaudit.days"></a>[`retention.ssoLoginAudit.days`](#retention.ssoLoginAudit.days) | integer, 0 to 3650 | `365` | server |  | Applied by the server. |
| <a id="retention.dlpaudit.days"></a>[`retention.dlpAudit.days`](#retention.dlpAudit.days) | integer, 0 to 3650 | `1825` | server |  | Applied by the server. |
| <a id="retention.assistaudit.days"></a>[`retention.assistAudit.days`](#retention.assistAudit.days) | integer, 0 to 3650 | `730` | server |  | Applied by the server. |
| <a id="retention.alertevents.days"></a>[`retention.alertEvents.days`](#retention.alertEvents.days) | integer, 0 to 3650 | `1095` | server |  | Applied by the server. |
| <a id="retention.jobruns.days"></a>[`retention.jobRuns.days`](#retention.jobRuns.days) | integer, 0 to 3650 | `90` | server |  | Applied by the server. |
| [`retention.outbox.days`](#retention.outbox.days) | integer, 0 to 3650 | `30` | server |  | Applied by the server. |
| <a id="retention.expiredcredentials.gracedays"></a>[`retention.expiredCredentials.graceDays`](#retention.expiredCredentials.graceDays) | integer, 0 to 365 | `1` | server |  | Applied by the server. Remembered devices and image links use `retention.rememberedDevices.graceDays` and `retention.imageHandles.graceDays` instead. |
| <a id="retention.remembereddevices.gracedays"></a>[`retention.rememberedDevices.graceDays`](#retention.rememberedDevices.graceDays) | integer, 0 to 3650 | `365` | server |  | Applied by the server. |
| <a id="retention.sourcefailures.gracedays"></a>[`retention.sourceFailures.graceDays`](#retention.sourceFailures.graceDays) | integer, 0 to 3650 | `365` | server |  | Applied by the server. |
| <a id="retention.imagehandles.gracedays"></a>[`retention.imageHandles.graceDays`](#retention.imageHandles.graceDays) | integer, 0 to 3650 | `365` | server |  | Applied by the server. |
| <a id="retention.ipaddresses.days"></a>[`retention.ipAddresses.days`](#retention.ipAddresses.days) | integer, 0 to 3650 | `1095` | server |  | Applied by the server. |
| <a id="retention.ipaddresses.mode"></a>[`retention.ipAddresses.mode`](#retention.ipAddresses.mode) | one of `truncate`, `hash` | `"truncate"` | server |  | Applied by the server. |
| [`retention.user.enabled`](#retention.user.enabled) | on or off | `true` | server, domain |  | Applied by the server. |
| <a id="retention.user.mindays"></a>[`retention.user.minDays`](#retention.user.minDays) | integer, 1 to 3650 | `7` | server, domain |  | Applied by the server. |
| <a id="retention.user.maxdays"></a>[`retention.user.maxDays`](#retention.user.maxDays) | integer, 0 to 3650 | `0` | server, domain |  | Applied by the server. |
| <a id="retention.user.maxrules"></a>[`retention.user.maxRules`](#retention.user.maxRules) | integer, 1 to 500 | `50` | server, domain |  | Applied by the server. |
| <a id="retention.user.allowpermanentdelete"></a>[`retention.user.allowPermanentDelete`](#retention.user.allowPermanentDelete) | on or off | `false` | server, domain |  | Applied by the server. |
| <a id="retention.user.undodays"></a>[`retention.user.undoDays`](#retention.user.undoDays) | integer, 0 to 365 | `7` | server, domain |  | Applied by the server. |
| [`retention.user.mandatory`](#retention.user.mandatory) | list of up to 20 strings, each up to 64 characters | `[]` | server, domain |  | Applied by the server. |
| <a id="retention.user.protectedfolders"></a>[`retention.user.protectedFolders`](#retention.user.protectedFolders) | list of up to 30 strings, each up to 128 characters | `["drafts"]` | server, domain |  | Applied by the server. |
| [`retention.user.templates`](#retention.user.templates) | list of up to 30 strings, each up to 64 characters | `["newsletters30","receipts365","notifications14","trash30","junk30","read-archive180"]` | server, domain |  | Applied by the server. |
| <a id="retention.user.runforrestricted"></a>[`retention.user.runForRestricted`](#retention.user.runForRestricted) | on or off | `false` | server |  | Applied by the server. |
| <a id="retention.user.intervalhours"></a>[`retention.user.intervalHours`](#retention.user.intervalHours) | integer, 1 to 168 | `24` | server |  | Applied by the server. |
| <a id="retention.user.batchmessages"></a>[`retention.user.batchMessages`](#retention.user.batchMessages) | integer, 10 to 1000 | `200` | server |  | Applied by the server. |
| <a id="retention.user.maxperrun"></a>[`retention.user.maxPerRun`](#retention.user.maxPerRun) | integer, 10 to 100,000 | `5000` | server |  | Applied by the server. |
| <a id="retention.user.pausems"></a>[`retention.user.pauseMs`](#retention.user.pauseMs) | integer, 0 to 5000 | `100` | server |  | Applied by the server. |
| <a id="retention.user.allowstripattachments"></a>[`retention.user.allowStripAttachments`](#retention.user.allowStripAttachments) | on or off | `false` | server, domain |  | Applied by the server. |
| <a id="retention.user.strip.minagedays"></a>[`retention.user.strip.minAgeDays`](#retention.user.strip.minAgeDays) | integer, 7 to 3650 | `90` | server, domain |  | Applied by the server. |
| <a id="retention.user.strip.minattachmentkb"></a>[`retention.user.strip.minAttachmentKb`](#retention.user.strip.minAttachmentKb) | integer, 1 to 102,400 | `100` | server, domain |  | Applied by the server. |
| <a id="retention.user.strip.keepinlineimages"></a>[`retention.user.strip.keepInlineImages`](#retention.user.strip.keepInlineImages) | on or off | `true` | server, domain |  | Applied by the server. |
| <a id="retention.user.strip.undodays"></a>[`retention.user.strip.undoDays`](#retention.user.strip.undoDays) | integer, -1 to 365 | `-1` | server, domain |  | Applied by the server. |
| [`retention.user.calendar.enabled`](#retention.user.calendar.enabled) | on or off | `false` | server, domain |  | Applied by the server. |
| <a id="retention.user.calendar.mindays"></a>[`retention.user.calendar.minDays`](#retention.user.calendar.minDays) | integer, 1 to 3650 | `30` | server, domain |  | Applied by the server. |
| <a id="retention.user.calendar.maxdays"></a>[`retention.user.calendar.maxDays`](#retention.user.calendar.maxDays) | integer, 1 to 3650 | `3650` | server, domain |  | Applied by the server. |
| [`retention.user.notes.enabled`](#retention.user.notes.enabled) | on or off | `false` | server, domain |  | Applied by the server. |
| <a id="retention.user.notes.mindays"></a>[`retention.user.notes.minDays`](#retention.user.notes.minDays) | integer, 1 to 3650 | `30` | server, domain |  | Applied by the server. |
| <a id="retention.user.notes.maxdays"></a>[`retention.user.notes.maxDays`](#retention.user.notes.maxDays) | integer, 1 to 3650 | `3650` | server, domain |  | Applied by the server. |
| [`retention.class.short.days`](#retention.class.short.days) | integer, 1 to 3650 | `365` | server |  | Applied by the server. |
| [`retention.class.medium.days`](#retention.class.medium.days) | integer, 1 to 3650 | `1095` | server |  | Applied by the server. |
| [`retention.class.long.days`](#retention.class.long.days) | integer, 0 to 3650 | `2555` | server |  | Applied by the server. |
| [`retention.class.enforce`](#retention.class.enforce) | on or off | `false` | server |  | Applied by the server. |
| [`retention.archive.enabled`](#retention.archive.enabled) | on or off | `false` | server |  | Applied by the server. |
| [`retention.archive.directory`](#retention.archive.directory) | text, up to 500 characters | `"archive"` | server |  | Applied by the server. |
| <a id="retention.archive.batchrows"></a>[`retention.archive.batchRows`](#retention.archive.batchRows) | integer, 50 to 10,000 | `1000` | server |  | Applied by the server. |
| <a id="retention.archive.maxsegments"></a>[`retention.archive.maxSegments`](#retention.archive.maxSegments) | integer, 1 to 1000 | `10` | server |  | Applied by the server. |
| <a id="retention.archive.keygeneration"></a>[`retention.archive.keyGeneration`](#retention.archive.keyGeneration) | integer, 1 to 1,000,000 | `1` | server |  | Applied by the server. |
| <a id="retention.archive.verifydays"></a>[`retention.archive.verifyDays`](#retention.archive.verifyDays) | integer, 1 to 365 | `7` | server |  | Applied by the server. |
| <a id="retention.archive.legalhold"></a>[`retention.archive.legalHold`](#retention.archive.legalHold) | on or off | `false` | server |  | Applied by the server. |
| [`cookies.enabled`](#cookies.enabled) | on or off | `false` | server, domain |  | Applied by the server and the web app. |
| [`cookies.mode`](#cookies.mode) | one of `optIn`, `optOut`, `noticeOnly` | `"optIn"` | server, domain |  | Applied by the server and the web app. |
| <a id="cookies.regionmode"></a>[`cookies.regionMode`](#cookies.regionMode) | one of `optIn`, `optOut`, `noticeOnly`, `same` | `"optIn"` | server, domain |  | Applied by the server. |
| <a id="cookies.strictregions"></a>[`cookies.strictRegions`](#cookies.strictRegions) | list of up to 80 strings, each up to 8 characters | built-in list of 32 entries | server, domain |  | Applied by the server. |
| <a id="cookies.regionheader"></a>[`cookies.regionHeader`](#cookies.regionHeader) | text, up to 64 characters | `"X-Country-Code"` | server, domain |  | Applied by the server. |
| <a id="cookies.unknownregion"></a>[`cookies.unknownRegion`](#cookies.unknownRegion) | one of `strict`, `normal` | `"strict"` | server, domain |  | Applied by the server. |
| [`cookies.functional.enabled`](#cookies.functional.enabled) | on or off | `true` | server, domain |  | Applied by the server and the web app. |
| [`cookies.functional.default`](#cookies.functional.default) | on or off | `true` | server, domain |  | Applied by the server and the web app. |
| [`cookies.analytics.enabled`](#cookies.analytics.enabled) | on or off | `false` | server, domain |  | Applied by the server and the web app. |
| [`cookies.analytics.default`](#cookies.analytics.default) | on or off | `false` | server, domain |  | Applied by the server and the web app. |
| [`cookies.marketing.enabled`](#cookies.marketing.enabled) | on or off | `false` | server, domain |  | Applied by the server and the web app. |
| [`cookies.marketing.default`](#cookies.marketing.default) | on or off | `false` | server, domain |  | Applied by the server and the web app. |
| [`cookies.layout`](#cookies.layout) | one of `banner`, `card`, `modal` | `"banner"` | server, domain |  | Applied by the web app only. |
| [`cookies.position`](#cookies.position) | one of `bottom`, `top`, `start`, `end`, `center` | `"bottom"` | server, domain |  | Applied by the web app only. |
| <a id="cookies.rejectprominent"></a>[`cookies.rejectProminent`](#cookies.rejectProminent) | on or off | `true` | server, domain |  | Applied by the web app only. |
| <a id="cookies.policyurl"></a>[`cookies.policyUrl`](#cookies.policyUrl) | https:// URL, up to 500 characters; may be unset | `null` | server, domain |  | Applied by the web app only. |
| <a id="cookies.privacyurl"></a>[`cookies.privacyUrl`](#cookies.privacyUrl) | https:// URL, up to 500 characters; may be unset | `null` | server, domain |  | Applied by the web app only. |
| <a id="cookies.policyversion"></a>[`cookies.policyVersion`](#cookies.policyVersion) | integer, 1 to 1,000,000 | `1` | server, domain |  | Applied by the server and the web app. |
| <a id="cookies.lifetimedays"></a>[`cookies.lifetimeDays`](#cookies.lifetimeDays) | integer, 1 to 730 | `365` | server, domain |  | Applied by the web app only. If the configuration omits it, the web app uses 180 days. |
| <a id="cookies.repromptonversion"></a>[`cookies.repromptOnVersion`](#cookies.repromptOnVersion) | on or off | `true` | server, domain |  | Applied by the web app only. |
| <a id="cookies.honourgpc"></a>[`cookies.honourGpc`](#cookies.honourGpc) | on or off | `true` | server, domain |  | Applied by the web app only. |
| <a id="cookies.honourdnt"></a>[`cookies.honourDnt`](#cookies.honourDnt) | on or off | `false` | server, domain |  | Applied by the web app only. |
| <a id="cookies.logconsent"></a>[`cookies.logConsent`](#cookies.logConsent) | on or off | `true` | server, domain |  | Applied by the server. |
| <a id="cookies.logretentiondays"></a>[`cookies.logRetentionDays`](#cookies.logRetentionDays) | integer, 0 to 3650 | `0` | server, domain |  | Applied by the server. |
| <a id="cookies.scanintervalhours"></a>[`cookies.scanIntervalHours`](#cookies.scanIntervalHours) | integer, 0 to 720 | `24` | server, domain |  | Applied by the web app only. |
| [`cookies.unclassified`](#cookies.unclassified) | one of `report`, `functional`, `analytics`, `marketing` | `"report"` | server, domain |  | Applied by the web app only. |
| [`cookies.text.title`](#cookies.text.title) | object mapping an interface language code to text of up to 1000 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| [`cookies.text.body`](#cookies.text.body) | object mapping an interface language code to text of up to 1000 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| [`cookies.label.necessary`](#cookies.label.necessary) | object mapping an interface language code to text of up to 120 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| [`cookies.description.necessary`](#cookies.description.necessary) | object mapping an interface language code to text of up to 600 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| [`cookies.label.functional`](#cookies.label.functional) | object mapping an interface language code to text of up to 120 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| [`cookies.description.functional`](#cookies.description.functional) | object mapping an interface language code to text of up to 600 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| [`cookies.label.analytics`](#cookies.label.analytics) | object mapping an interface language code to text of up to 120 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| [`cookies.description.analytics`](#cookies.description.analytics) | object mapping an interface language code to text of up to 600 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| [`cookies.label.marketing`](#cookies.label.marketing) | object mapping an interface language code to text of up to 120 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| [`cookies.description.marketing`](#cookies.description.marketing) | object mapping an interface language code to text of up to 600 characters | `{}` | server, domain |  | Applied by the server and the web app. |
| <a id="encryption.rotationdays"></a>[`encryption.rotationDays`](#encryption.rotationDays) | integer, 0 to 3650 | `365` | server |  | Applied by the server. |
| [`encryption.warnings.enabled`](#encryption.warnings.enabled) | on or off | `true` | server |  | Applied by the server. |

### Appearance keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="appearance.customcssenabled"></a>[`appearance.customCssEnabled`](#appearance.customCssEnabled) | on or off | `false` | server |  | Applied by the server. |
| <a id="appearance.customjsenabled"></a>[`appearance.customJsEnabled`](#appearance.customJsEnabled) | on or off | `false` | server |  | Applied by the server. |
| [`appearance.theme`](#appearance.theme) | lower-case letters, digits and hyphens, up to 64 characters (may be empty) | `"dark"` | server, domain, user |  | Applied by the server and the web app. |
| [`appearance.accent`](#appearance.accent) | lower-case letters, digits and hyphens, up to 32 characters (may be empty) | `""` | server, domain, user |  | Applied by the server and the web app. |
| <a id="appearance.badgecolor"></a>[`appearance.badgeColor`](#appearance.badgeColor) | one of `default`, `accent`, `accent-lighter`, `accent-darker`, `red`, `orange`, `yellow`, `green`, `teal`, `blue`, `indigo`, `violet`, `magenta`, `graphite`, `gold`, `brown`, `beige`, `taupe`, `silver`, `stone` | `"default"` | server, domain, user |  | Applied by the server and the web app. |
| [`appearance.density`](#appearance.density) | one of `compact`, `cozy`, `relaxed` | `"cozy"` | server, domain, user |  | Applied by the server and the web app. |
| [`appearance.font`](#appearance.font) | one of `default`, `system`, `serif`, `mono`, `inter`, `roboto`, `open-sans`, `jost`, `manrope` | `"default"` | server, domain, user |  | Applied by the server and the web app. |
| <a id="appearance.fontsize"></a>[`appearance.fontSize`](#appearance.fontSize) | integer, 12 to 24 | `14` | server, domain, user |  | Applied by the web app only. |
| <a id="appearance.fontweight"></a>[`appearance.fontWeight`](#appearance.fontWeight) | one of `300`, `400`, `500`, `600` | `"400"` | server, domain, user |  | Applied by the web app only. |
| <a id="appearance.fontcolor"></a>[`appearance.fontColor`](#appearance.fontColor) | text, up to 7 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="appearance.lowcontrast"></a>[`appearance.lowContrast`](#appearance.lowContrast) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| [`appearance.leetspeak`](#appearance.leetspeak) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="appearance.brandname"></a>[`appearance.brandName`](#appearance.brandName) | text, up to 64 characters | `"Mailwoman"` | server |  | Applied by the server and the web app. |
| <a id="login.showdomainhint"></a>[`login.showDomainHint`](#login.showDomainHint) | on or off | `false` | server |  | Applied by the server and the web app. |
| <a id="login.remembersignins"></a>[`login.rememberSignins`](#login.rememberSignins) | on or off | `true` | server |  | Applied by the web app only. |
| <a id="login.showrememberedhint"></a>[`login.showRememberedHint`](#login.showRememberedHint) | on or off | `false` | server |  | Applied by the web app only. |
| <a id="login.showaccounthelpnotice"></a>[`login.showAccountHelpNotice`](#login.showAccountHelpNotice) | on or off | `false` | server, domain |  | Applied by the web app only. |
| [`login.notice`](#login.notice) | text, up to 500 characters; may be unset | `null` | server |  | Applied by the server and the web app. |

### Integrations keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="nextcloud.syncintervalsecs"></a>[`nextcloud.syncIntervalSecs`](#nextcloud.syncIntervalSecs) | integer, 0 to 86,400 | `300` | server, domain, user |  | Applied by the server. |
| [`packages.allowed`](#packages.allowed) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.integration.nextcloud`](#cap.integration.nextcloud) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.integration.google`](#cap.integration.google) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.integration.microsoft`](#cap.integration.microsoft) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.integration.*`](#cap.integration) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.ui_plugin.*`](#cap.ui_plugin) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |

### Capabilities keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| [`cap.ai_assistant`](#cap.ai_assistant) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.plugins`](#cap.plugins) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.pim.calendar`](#cap.pim.calendar) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server and the web app. |
| [`cap.pim.contacts`](#cap.pim.contacts) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server and the web app. |
| [`cap.pim.tasks`](#cap.pim.tasks) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server and the web app. |
| [`cap.pim.notes`](#cap.pim.notes) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server and the web app. |
| [`cap.export`](#cap.export) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.import`](#cap.import) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.api_keys`](#cap.api_keys) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`security.apiKeys.maxLifetimeDays`](#security.apiKeys.maxLifetimeDays) | whole number from 0 to 3,650 | `0` | server, domain, one user (administrator only) |  | Enforced for new API and MCP keys. |
| [`cap.oauth_apps`](#cap.oauth_apps) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.rules`](#cap.rules) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.rules.forward`](#cap.rules.forward) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.remote_images`](#cap.remote_images) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.compose.rich_text`](#cap.compose.rich_text) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.compose.attachments`](#cap.compose.attachments) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.compose.share_links`](#cap.compose.share_links) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.compose.scheduled_send`](#cap.compose.scheduled_send) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.compose.read_receipts`](#cap.compose.read_receipts) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.compose.open_tracking`](#cap.compose.open_tracking) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server and the web app. |
| [`cap.reading.original_html`](#cap.reading.original_html) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server and the web app. |
| [`cap.reading.delete_sender`](#cap.reading.delete_sender) | on or off | `false` | server, domain |  | Applied by the web app only. |
| [`cap.signatures`](#cap.signatures) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.identities`](#cap.identities) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.keys`](#cap.keys) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.links.trusted`](#cap.links.trusted) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. The server enforces it on three `links.*` settings only; `links.trustedSenderDomains` is not covered. |
| [`cap.zoom`](#cap.zoom) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.mail.focused_inbox`](#cap.mail.focused_inbox) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.views.events`](#cap.views.events) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.views.attachments`](#cap.views.attachments) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the web app only. |
| [`cap.search.operators`](#cap.search.operators) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.saved_searches`](#cap.saved_searches) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.vacation`](#cap.vacation) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.labels`](#cap.labels) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.snooze`](#cap.snooze) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.follow_up`](#cap.follow_up) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.masked`](#cap.masked) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.directory`](#cap.directory) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.mcp`](#cap.mcp) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.appearance.custom`](#cap.appearance.custom) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.appearance.custom_code`](#cap.appearance.custom_code) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.avatars`](#cap.avatars) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.shortcuts`](#cap.shortcuts) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.analytics`](#cap.analytics) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.apps.native`](#cap.apps.native) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`access.protocols`](#access.protocols) | list of up to 3 strings, each up to 8 characters | `["imap","pop3","ews"]` | server, domain, one user (administrator only) |  | Applied by the server. |

### Remote content and images keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="privacy.cachebytes"></a>[`privacy.cacheBytes`](#privacy.cacheBytes) | integer, 0 to 1,073,741,824 | `33554432` | server |  | Applied by the server. Used only when `privacy.imageCacheMode` is `manual`; in `auto` mode the floor and ceiling keys apply. |
| <a id="privacy.ratepermin"></a>[`privacy.ratePerMin`](#privacy.ratePerMin) | integer, 10 to 60,000 | `1200` | server |  | Applied by the server. The message-part and remote-file routes use it in `auto` rate mode as well as in `manual` mode. |
| <a id="privacy.rateburst"></a>[`privacy.rateBurst`](#privacy.rateBurst) | integer, 1 to 12,000 | `1024` | server |  | Applied by the server. The message-part and remote-file routes use it in `auto` rate mode as well as in `manual` mode. |
| <a id="privacy.imageratemode"></a>[`privacy.imageRateMode`](#privacy.imageRateMode) | one of `auto`, `manual` | `"auto"` | server |  | Applied by the server. |
| <a id="privacy.imagerateburstfloor"></a>[`privacy.imageRateBurstFloor`](#privacy.imageRateBurstFloor) | integer, 1 to 12,000 | `64` | server |  | Applied by the server. |
| <a id="privacy.imagerateburstceiling"></a>[`privacy.imageRateBurstCeiling`](#privacy.imageRateBurstCeiling) | integer, 1 to 12,000 | `2048` | server |  | Applied by the server. |
| <a id="privacy.imageraterefillfloor"></a>[`privacy.imageRateRefillFloor`](#privacy.imageRateRefillFloor) | integer, 10 to 60,000 | `300` | server |  | Applied by the server. |
| <a id="privacy.imageraterefillceiling"></a>[`privacy.imageRateRefillCeiling`](#privacy.imageRateRefillCeiling) | integer, 10 to 60,000 | `6000` | server |  | Applied by the server. |
| <a id="privacy.imagecachemode"></a>[`privacy.imageCacheMode`](#privacy.imageCacheMode) | one of `auto`, `manual` | `"auto"` | server |  | Applied by the server. |
| <a id="privacy.imagecachebytesfloor"></a>[`privacy.imageCacheBytesFloor`](#privacy.imageCacheBytesFloor) | integer, 0 to 1,073,741,824 | `16777216` | server |  | Applied by the server. |
| <a id="privacy.imagecachebytesceiling"></a>[`privacy.imageCacheBytesCeiling`](#privacy.imageCacheBytesCeiling) | integer, 0 to 1,073,741,824 | `268435456` | server |  | Applied by the server. |
| <a id="privacy.cacheentries"></a>[`privacy.cacheEntries`](#privacy.cacheEntries) | integer, 16 to 65,536 | `4096` | server |  | Applied by the server. |
| <a id="privacy.cacheentrybytes"></a>[`privacy.cacheEntryBytes`](#privacy.cacheEntryBytes) | integer, 65,536 to 16,777,216 | `4194304` | server |  | Applied by the server. |
| <a id="privacy.imagecachettlfloorsecs"></a>[`privacy.imageCacheTtlFloorSecs`](#privacy.imageCacheTtlFloorSecs) | integer, 0 to 86,400 | `300` | server |  | Applied by the server. |
| <a id="privacy.imagecachettlceilingsecs"></a>[`privacy.imageCacheTtlCeilingSecs`](#privacy.imageCacheTtlCeilingSecs) | integer, 0 to 86,400 | `21600` | server |  | Applied by the server. |
| <a id="privacy.cachettlsecs"></a>[`privacy.cacheTtlSecs`](#privacy.cacheTtlSecs) | integer, 0 to 86,400 | `3600` | server |  | Applied by the server. Used only when `privacy.imageCacheMode` is `manual`; in `auto` mode the floor and ceiling keys apply. |
| <a id="privacy.imagerammaxmib"></a>[`privacy.imageRamMaxMiB`](#privacy.imageRamMaxMiB) | integer, 0 to 1,048,576 | `0` | server |  | Applied by the server. |
| <a id="privacy.imagediskenabled"></a>[`privacy.imageDiskEnabled`](#privacy.imageDiskEnabled) | on or off | `false` | server |  | Applied by the server. |
| <a id="privacy.imagediskpath"></a>[`privacy.imageDiskPath`](#privacy.imageDiskPath) | text, up to 512 characters | `""` | server |  | Applied by the server. |
| <a id="privacy.imagediskmode"></a>[`privacy.imageDiskMode`](#privacy.imageDiskMode) | one of `auto`, `manual` | `"auto"` | server |  | Applied by the server. |
| <a id="privacy.imagediskmaxmib"></a>[`privacy.imageDiskMaxMiB`](#privacy.imageDiskMaxMiB) | integer, 1 to 1,048,576 | `512` | server |  | Applied by the server. |
| <a id="privacy.imagediskfloormib"></a>[`privacy.imageDiskFloorMiB`](#privacy.imageDiskFloorMiB) | integer, 0 to 1,048,576 | `64` | server |  | Applied by the server. |
| <a id="privacy.imagediskceilingmib"></a>[`privacy.imageDiskCeilingMiB`](#privacy.imageDiskCeilingMiB) | integer, 0 to 1,048,576 | `4096` | server |  | Applied by the server. |
| <a id="privacy.imagediskentries"></a>[`privacy.imageDiskEntries`](#privacy.imageDiskEntries) | integer, 16 to 1,048,576 | `16384` | server |  | Applied by the server. |
| <a id="privacy.imagediskentrybytes"></a>[`privacy.imageDiskEntryBytes`](#privacy.imageDiskEntryBytes) | integer, 65,536 to 67,108,864 | `8388608` | server |  | Applied by the server. |
| <a id="privacy.imagediskminhits"></a>[`privacy.imageDiskMinHits`](#privacy.imageDiskMinHits) | integer, 0 to 100 | `1` | server |  | Applied by the server. |
| <a id="privacy.imagediskwritequeuemib"></a>[`privacy.imageDiskWriteQueueMiB`](#privacy.imageDiskWriteQueueMiB) | integer, 1 to 256 | `8` | server |  | Applied by the server. |
| <a id="privacy.imagettlstepsecs"></a>[`privacy.imageTtlStepSecs`](#privacy.imageTtlStepSecs) | integer, 0 to 86,400 | `600` | server |  | Applied by the server. |
| <a id="privacy.imagettlmaxsecs"></a>[`privacy.imageTtlMaxSecs`](#privacy.imageTtlMaxSecs) | integer, 60 to 2,592,000 | `86400` | server |  | Applied by the server. |
| <a id="privacy.imagemaxagesecs"></a>[`privacy.imageMaxAgeSecs`](#privacy.imageMaxAgeSecs) | integer, 3600 to 7,776,000 | `604800` | server |  | Applied by the server. |
| <a id="privacy.imagescorehalflifesecs"></a>[`privacy.imageScoreHalfLifeSecs`](#privacy.imageScoreHalfLifeSecs) | integer, 60 to 604,800 | `3600` | server |  | Applied by the server. |
| <a id="privacy.imagescoredemotemilli"></a>[`privacy.imageScoreDemoteMilli`](#privacy.imageScoreDemoteMilli) | integer, 0 to 10,000 | `300` | server |  | Applied by the server. |
| <a id="privacy.imagescorehysteresispercent"></a>[`privacy.imageScoreHysteresisPercent`](#privacy.imageScoreHysteresisPercent) | integer, 0 to 500 | `50` | server |  | Applied by the server. |
| <a id="privacy.imagecontextopenpercent"></a>[`privacy.imageContextOpenPercent`](#privacy.imageContextOpenPercent) | integer, 100 to 1000 | `200` | server |  | Applied by the server. |
| <a id="privacy.imagecontextrecentpercent"></a>[`privacy.imageContextRecentPercent`](#privacy.imageContextRecentPercent) | integer, 100 to 1000 | `150` | server |  | Applied by the server. |
| <a id="privacy.imageaccountsharepercent"></a>[`privacy.imageAccountSharePercent`](#privacy.imageAccountSharePercent) | integer, 1 to 100 | `50` | server |  | Applied by the server. |
| <a id="privacy.imagesweepsecs"></a>[`privacy.imageSweepSecs`](#privacy.imageSweepSecs) | integer, 5 to 3600 | `30` | server |  | Applied by the server. |
| <a id="privacy.imagesnapshotsecs"></a>[`privacy.imageSnapshotSecs`](#privacy.imageSnapshotSecs) | integer, 0 to 86,400 | `300` | server |  | Applied by the server. |
| <a id="privacy.imagesweepbatch"></a>[`privacy.imageSweepBatch`](#privacy.imageSweepBatch) | integer, 16 to 8192 | `256` | server |  | Applied by the server. |
| <a id="privacy.imagecachestalesecs"></a>[`privacy.imageCacheStaleSecs`](#privacy.imageCacheStaleSecs) | integer, 0 to 86,400 | `3600` | server |  | Applied by the server. |
| <a id="privacy.imagecachemaxstalesecs"></a>[`privacy.imageCacheMaxStaleSecs`](#privacy.imageCacheMaxStaleSecs) | integer, 0 to 604,800 | `86400` | server |  | Applied by the server. |
| <a id="privacy.imageresizeenabled"></a>[`privacy.imageResizeEnabled`](#privacy.imageResizeEnabled) | on or off | `false` | server |  | Applied by the server. |
| <a id="privacy.imageresizemaxwidth"></a>[`privacy.imageResizeMaxWidth`](#privacy.imageResizeMaxWidth) | integer, 320 to 1600 | `1600` | server |  | Applied by the server and the web app. |
| <a id="privacy.imageresizemaxpixels"></a>[`privacy.imageResizeMaxPixels`](#privacy.imageResizeMaxPixels) | integer, 100,000 to 64,000,000 | `4000000` | server |  | Applied by the server. |
| <a id="privacy.imagelatencytracking"></a>[`privacy.imageLatencyTracking`](#privacy.imageLatencyTracking) | on or off | `true` | server |  | Applied by the server. |

### Sign-in keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="session.maxconcurrent"></a>[`session.maxConcurrent`](#session.maxConcurrent) | integer, 1 to 100 | `10` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="session.idlesecs"></a>[`session.idleSecs`](#session.idleSecs) | integer, 60 to 604,800 | `604800` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="session.absolutesecs"></a>[`session.absoluteSecs`](#session.absoluteSecs) | integer, 0 to 1,296,000 | `0` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="session.persistacrossrestarts"></a>[`session.persistAcrossRestarts`](#session.persistAcrossRestarts) | on or off | `true` | server |  | Applied by the server. |
| <a id="session.lastactivityflushseconds"></a>[`session.lastActivityFlushSeconds`](#session.lastActivityFlushSeconds) | integer, 0 to 300 | `15` | server |  | Applied by the server. |
| <a id="twofa.rememberdays"></a>[`twofa.rememberDays`](#twofa.rememberDays) | integer, 0 to 90 | `0` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="twofa.passkeysenabled"></a>[`twofa.passkeysEnabled`](#twofa.passkeysEnabled) | on or off | `true` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`twofa.required`](#twofa.required) | on or off | `false` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="twofa.passkeyattachment"></a>[`twofa.passkeyAttachment`](#twofa.passkeyAttachment) | one of `any`, `platform`, `cross-platform` | `"any"` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="twofa.passkeyuserverification"></a>[`twofa.passkeyUserVerification`](#twofa.passkeyUserVerification) | one of `required`, `preferred`, `discouraged` | `"preferred"` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="twofa.passkeyresidentkey"></a>[`twofa.passkeyResidentKey`](#twofa.passkeyResidentKey) | one of `required`, `preferred`, `discouraged` | `"discouraged"` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="twofa.passkeylegacy"></a>[`twofa.passkeyLegacy`](#twofa.passkeyLegacy) | one of `allow`, `refuse` | `"allow"` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="twofa.lastfactorremoval"></a>[`twofa.lastFactorRemoval`](#twofa.lastFactorRemoval) | one of `allow`, `block` | `"allow"` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="signin.antibotmode"></a>[`signin.antiBotMode`](#signin.antiBotMode) | one of `off`, `mailbox`, `admin`, `all` | `"off"` | server |  | Applied by the server. |
| <a id="signin.antibotdifficulty"></a>[`signin.antiBotDifficulty`](#signin.antiBotDifficulty) | integer, 100 to 20,000 | `2000` | server |  | Applied by the server. |
| <a id="signin.antibotexpirysecs"></a>[`signin.antiBotExpirySecs`](#signin.antiBotExpirySecs) | integer, 60 to 600 | `180` | server |  | Applied by the server. |
| <a id="signin.retrycooldownsecs"></a>[`signin.retryCooldownSecs`](#signin.retryCooldownSecs) | integer, 0 to 300 | `3` | server |  | Applied by the server and the web app. |
| <a id="signin.newusers"></a>[`signin.newUsers`](#signin.newUsers) | one of `open`, `preprovisioned`, `provisioned`, `closed` | `"open"` | server, domain |  | Applied by the server. Written only on its own console page (`/signin-policy`); the general settings route refuses it. |
| <a id="signin.newusers.mail"></a>[`signin.newUsers.mail`](#signin.newUsers.mail) | one of `inherit`, `open`, `preprovisioned`, `provisioned`, `closed` | `"inherit"` | server, domain |  | Applied by the server. Written only on its own console page (`/signin-policy`); the general settings route refuses it. |
| <a id="signin.newusers.sso"></a>[`signin.newUsers.sso`](#signin.newUsers.sso) | one of `inherit`, `open`, `preprovisioned`, `provisioned`, `closed` | `"inherit"` | server, domain |  | Applied by the server. Written only on its own console page (`/signin-policy`); the general settings route refuses it. |
| <a id="signin.newusers.linked"></a>[`signin.newUsers.linked`](#signin.newUsers.linked) | one of `inherit`, `open`, `preprovisioned`, `provisioned`, `closed` | `"inherit"` | server, domain |  | Applied by the server. Written only on its own console page (`/signin-policy`); the general settings route refuses it. |
| <a id="signin.newusers.linked.imap"></a>[`signin.newUsers.linked.imap`](#signin.newUsers.linked.imap) | one of `inherit`, `open`, `preprovisioned`, `provisioned`, `closed` | `"inherit"` | server, domain |  | Applied by the server. Written only on its own console page (`/signin-policy`); the general settings route refuses it. |
| <a id="signin.newusers.linked.pop3"></a>[`signin.newUsers.linked.pop3`](#signin.newUsers.linked.pop3) | one of `inherit`, `open`, `preprovisioned`, `provisioned`, `closed` | `"inherit"` | server, domain |  | Applied by the server. Written only on its own console page (`/signin-policy`); the general settings route refuses it. |
| <a id="signin.newusers.linked.ews"></a>[`signin.newUsers.linked.ews`](#signin.newUsers.linked.ews) | one of `inherit`, `open`, `preprovisioned`, `provisioned`, `closed` | `"inherit"` | server, domain |  | Applied by the server. Written only on its own console page (`/signin-policy`); the general settings route refuses it. |
| <a id="signin.preprovision.ttldays"></a>[`signin.preprovision.ttlDays`](#signin.preprovision.ttlDays) | integer, 1 to 3650 | `30` | server |  | Applied by the server. Written only on its own console page (`/signin-policy`); the general settings route refuses it. |
| <a id="signin.preprovision.maxttldays"></a>[`signin.preprovision.maxTtlDays`](#signin.preprovision.maxTtlDays) | integer, 1 to 3650 | `90` | server |  | Applied by the server. Written only on its own console page (`/signin-policy`); the general settings route refuses it. |
| <a id="signin.preprovision.domainwide"></a>[`signin.preprovision.domainWide`](#signin.preprovision.domainWide) | on or off | `false` | server |  | Applied by the server. Written only on its own console page (`/signin-policy`); the general settings route refuses it. |
| <a id="signin.preprovision.retentiondays"></a>[`signin.preprovision.retentionDays`](#signin.preprovision.retentionDays) | integer, 0 to 365 | `30` | server |  | Applied by the server. Written only on its own console page (`/signin-policy`); the general settings route refuses it. |
| <a id="signin.domainmode"></a>[`signin.domainMode`](#signin.domainMode) | one of `any`, `listed` | `"any"` | server |  | Applied by the server. Written only on its own console page (`/signin-policy`); the general settings route refuses it. |
| <a id="signin.refusaldetail"></a>[`signin.refusalDetail`](#signin.refusalDetail) | one of `explain`, `uniform` | `"explain"` | server |  | Applied by the server and the web app. Written only on its own console page (`/signin-policy`); the general settings route refuses it. |
| <a id="signin.ldapbindprecheck"></a>[`signin.ldapBindPrecheck`](#signin.ldapBindPrecheck) | on or off | `false` | server | `MW_LDAP_BIND_AUTH` (pin) | Applied by the server. `MW_LDAP_BIND_AUTH`, when set, wins. |
| <a id="twofa.pendingttlsecs"></a>[`twofa.pendingTtlSecs`](#twofa.pendingTtlSecs) | integer, 60 to 900 | `300` | server |  | Applied by the server. Some sign-in paths still use a fixed 300 seconds. |
| <a id="twofa.maxattempts"></a>[`twofa.maxAttempts`](#twofa.maxAttempts) | integer, 3 to 10 | `5` | server |  | Applied by the server. Some sign-in paths still use a fixed limit of 5 attempts. |

### Database maintenance keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="server.shutdowngraceseconds"></a>[`server.shutdownGraceSeconds`](#server.shutdownGraceSeconds) | integer, 1 to 120 | `30` | server |  | Applied by the server. |
| <a id="server.http.maxconnections"></a>[`server.http.maxConnections`](#server.http.maxConnections) | integer, 16 to 65536, or null (Auto) | `null` | server | `MW_HTTP_MAX_CONNECTIONS` | Applied by the server. |
| <a id="server.http.maxrequests"></a>[`server.http.maxRequests`](#server.http.maxRequests) | integer, 1 to 16384, or null (Auto) | `null` | server | `MW_HTTP_MAX_REQUESTS` | Applied by the server. |
| <a id="server.http.http2maxstreams"></a>[`server.http.http2MaxStreams`](#server.http.http2MaxStreams) | integer, 1 to 128, or null (Auto) | `null` | server | `MW_HTTP2_MAX_STREAMS` | Applied by the server. |
| <a id="server.http.requestqueuems"></a>[`server.http.requestQueueMs`](#server.http.requestQueueMs) | integer, 0 to 2000 | `200` | server | `MW_HTTP_REQUEST_QUEUE_MS` | Applied by the server. |
| <a id="server.http.requestqueuemax"></a>[`server.http.requestQueueMax`](#server.http.requestQueueMax) | integer, 1 to 65536, or null (Auto) | `null` | server | `MW_HTTP_REQUEST_QUEUE_MAX` | Applied by the server. |
| <a id="server.http.adaptiveconcurrency"></a>[`server.http.adaptiveConcurrency`](#server.http.adaptiveConcurrency) | boolean | `false` | server | `MW_HTTP_ADAPTIVE_CONCURRENCY` | Applied by the server. |
| <a id="server.http.adaptivefloor"></a>[`server.http.adaptiveFloor`](#server.http.adaptiveFloor) | integer, 1 to 16384, or null (Auto) | `null` | server |  | Applied by the server. |
| <a id="server.http.raiseopenfilelimit"></a>[`server.http.raiseOpenFileLimit`](#server.http.raiseOpenFileLimit) | boolean | `true` | server | `MW_HTTP_RAISE_OPEN_FILES` | Applied by the server. |
| <a id="performance.preparedmail"></a>[`performance.preparedMail`](#performance.preparedMail) | object (see Prepared mail metadata cache) | `{"enabled":false,"budgetMiB":64,"maxEntries":256,"maxAccounts":128,"idleSeconds":30}` | server |  | Applied by the server. |
| <a id="search.ramcache.totalmib"></a>[`search.ramCache.totalMiB`](#search.ramCache.totalMiB) | integer, 0 to 4096 MiB | `256` | server |  | Applied by the server. |
| <a id="search.ramcache.accountmib"></a>[`search.ramCache.accountMiB`](#search.ramCache.accountMiB) | integer, 0 to 1024 MiB | `0` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="search.ramcache.idleseconds"></a>[`search.ramCache.idleSeconds`](#search.ramCache.idleSeconds) | integer, 15 to 3600 seconds | `300` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="search.ramcache.minqueries"></a>[`search.ramCache.minQueries`](#search.ramCache.minQueries) | integer, 2 to 32 | `2` | server, domain, one user (administrator only) |  | Applied by the server. |

### Sieve keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="sieve.maxscriptbytes"></a>[`sieve.maxScriptBytes`](#sieve.maxScriptBytes) | integer, 1 to 1,048,576 | `65536` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="sieve.maxscripts"></a>[`sieve.maxScripts`](#sieve.maxScripts) | integer, 1 to 100 | `5` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="sieve.maxredirects"></a>[`sieve.maxRedirects`](#sieve.maxRedirects) | integer, 0 to 100 | `4` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="sieve.vacationallowed"></a>[`sieve.vacationAllowed`](#sieve.vacationAllowed) | on or off | `false` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="sieve.allowedextensions"></a>[`sieve.allowedExtensions`](#sieve.allowedExtensions) | list of up to 128 strings, each up to 64 characters; may be unset | `null` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.sieve.raw_edit`](#cap.sieve.raw_edit) | on or off | `false` | server, domain, one user (administrator only) |  | Applied by the server. |
| [`cap.sieve.forward_external`](#cap.sieve.forward_external) | on or off | `false` | server, domain, one user (administrator only) |  | Applied by the server. |

### Date and time keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| [`time.region`](#time.region) | text, up to 4 characters | `"auto"` | server, domain, user |  | Applied by the web app only. |
| <a id="time.dateformat"></a>[`time.dateFormat`](#time.dateFormat) | text, up to 120 characters | `"auto"` | server, domain, user |  | Applied by the web app only. |
| <a id="time.timeformat"></a>[`time.timeFormat`](#time.timeFormat) | text, up to 120 characters | `"auto"` | server, domain, user |  | Applied by the web app only. |
| <a id="time.hourcycle"></a>[`time.hourCycle`](#time.hourCycle) | one of `auto`, `12`, `24` | `"auto"` | server, domain, user |  | Applied by the web app only. |
| <a id="time.firstdayofweek"></a>[`time.firstDayOfWeek`](#time.firstDayOfWeek) | one of `auto`, `0`, `1`, `2`, `3`, `4`, `5`, `6` | `"auto"` | server, domain, user |  | Applied by the web app only. |
| <a id="time.displayzone"></a>[`time.displayZone`](#time.displayZone) | text, up to 64 characters | `"local"` | server, domain, user |  | Applied by the web app only. |
| <a id="time.comparisonzone"></a>[`time.comparisonZone`](#time.comparisonZone) | text, up to 64 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="time.showhelpers"></a>[`time.showHelpers`](#time.showHelpers) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`ui.language`](#ui.language) | `browser` or one of the interface languages (`en`, `de`, `fr`, `es`, `pt-BR`, `pt-PT`, `nl`, `it`, `pl`, `ru`, `uk`, `zh`, `ja`, `ar`) | `"browser"` | server, domain, user |  | Applied by the server and the web app. |

### Keyboard shortcuts keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="shortcuts.activationtoast"></a>[`shortcuts.activationToast`](#shortcuts.activationToast) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| [`shortcuts.enabled`](#shortcuts.enabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`shortcuts.compose`](#shortcuts.compose) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| [`shortcuts.archive`](#shortcuts.archive) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| [`shortcuts.reply`](#shortcuts.reply) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| <a id="shortcuts.replyall"></a>[`shortcuts.replyAll`](#shortcuts.replyAll) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| [`shortcuts.forward`](#shortcuts.forward) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| [`shortcuts.next`](#shortcuts.next) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| [`shortcuts.previous`](#shortcuts.previous) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| [`shortcuts.search`](#shortcuts.search) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| [`shortcuts.refresh`](#shortcuts.refresh) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| [`shortcuts.settings`](#shortcuts.settings) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| [`shortcuts.trash`](#shortcuts.trash) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| <a id="shortcuts.markread"></a>[`shortcuts.markRead`](#shortcuts.markRead) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| <a id="shortcuts.markunread"></a>[`shortcuts.markUnread`](#shortcuts.markUnread) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| [`shortcuts.spam`](#shortcuts.spam) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| <a id="shortcuts.zoomin"></a>[`shortcuts.zoomIn`](#shortcuts.zoomIn) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| <a id="shortcuts.zoomout"></a>[`shortcuts.zoomOut`](#shortcuts.zoomOut) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| <a id="shortcuts.zoomreset"></a>[`shortcuts.zoomReset`](#shortcuts.zoomReset) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |
| <a id="shortcuts.openintab"></a>[`shortcuts.openInTab`](#shortcuts.openInTab) | text, up to 64 characters | `"inherit"` | server, domain, user |  | Applied by the web app only. |

### Contacts keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="contacts.avatarmode"></a>[`contacts.avatarMode`](#contacts.avatarMode) | one of `off`, `initials`, `contacts` | `"initials"` | server, domain, user |  | Applied by the server and the web app. |
| <a id="contacts.sendericons"></a>[`contacts.senderIcons`](#contacts.senderIcons) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="contacts.favoritesfirst"></a>[`contacts.favoritesFirst`](#contacts.favoritesFirst) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="contacts.savefrommessage.enabled"></a>[`contacts.saveFromMessage.enabled`](#contacts.saveFromMessage.enabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="contacts.savefrommessage.defaultscope"></a>[`contacts.saveFromMessage.defaultScope`](#contacts.saveFromMessage.defaultScope) | one of `sender`, `sender+replyto`, `all` | `"sender"` | server, domain, user |  | Applied by the web app only. |
| <a id="contacts.savefrommessage.skipautomated"></a>[`contacts.saveFromMessage.skipAutomated`](#contacts.saveFromMessage.skipAutomated) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="contacts.savefrommessage.addnote"></a>[`contacts.saveFromMessage.addNote`](#contacts.saveFromMessage.addNote) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="contacts.savefrommessage.defaultbook"></a>[`contacts.saveFromMessage.defaultBook`](#contacts.saveFromMessage.defaultBook) | text, up to 128 characters | `"default"` | server, domain, user |  | Applied by the web app only. |
| <a id="contacts.savesender.enabled"></a>[`contacts.saveSender.enabled`](#contacts.saveSender.enabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="contacts.savesender.usereplyto"></a>[`contacts.saveSender.useReplyTo`](#contacts.saveSender.useReplyTo) | on or off | `false` | server, domain, user |  | Applied by the web app only. |

### Interface keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="web.i18n.retainedlocales"></a>[`web.i18n.retainedLocales`](#web.i18n.retainedLocales) | integer, 2 to 8 | `3` | server |  | Applied by the server and the web app. |
| <a id="web.i18n.concurrentloads"></a>[`web.i18n.concurrentLoads`](#web.i18n.concurrentLoads) | integer, 1 to 8 | `4` | server |  | Applied by the server and the web app. |
| <a id="web.assets.cache.compression.enabled"></a>`web.assets.cache.compression.enabled` | on or off | `true` | server |  | Applied by the server. |
| <a id="web.assets.cache.compression.brotli"></a>`web.assets.cache.compression.brotli` | on or off | `true` | server |  | Applied by the server. |
| <a id="web.assets.cache.compression.minBytes"></a><a id="web.assets.cache.compression.minbytes"></a>`web.assets.cache.compression.minBytes` | integer, 256 to 65,536 | `1024` | server |  | Applied by the server. |
| [`web.assets.cache.enabled`](#web.assets.cache.enabled) | on or off | `true` | server |  | Applied by the server. |
| <a id="web.assets.cache.budgetmib"></a>[`web.assets.cache.budgetMiB`](#web.assets.cache.budgetMiB) | integer, 8 to 512 | `128` | server |  | Applied by the server. |
| <a id="web.assets.cache.maxfilemib"></a>[`web.assets.cache.maxFileMiB`](#web.assets.cache.maxFileMiB) | integer, 1 to 16 | `8` | server |  | Applied by the server. |
| <a id="web.assets.cache.maxentries"></a>[`web.assets.cache.maxEntries`](#web.assets.cache.maxEntries) | integer, 16 to 4096 | `4096` | server |  | Applied by the server. |
| <a id="web.assets.cache.revalidateseconds"></a>[`web.assets.cache.revalidateSeconds`](#web.assets.cache.revalidateSeconds) | integer, 1 to 60 | `1` | server |  | Applied by the server. |
| [`web.assets.cache.preload`](#web.assets.cache.preload) | one of `off`, `shell`, `core`, `app` | `"app"` | server |  | Applied by the server. |
| [`web.prefetch.enabled`](#web.prefetch.enabled) | on or off | `true` | server |  | Applied by the server and the web app. |
| <a id="web.prefetch.idledelayms"></a>[`web.prefetch.idleDelayMs`](#web.prefetch.idleDelayMs) | integer, 0 to 30,000 | `2500` | server |  | Applied by the server and the web app. |
| <a id="ui.notifynewversion"></a>[`ui.notifyNewVersion`](#ui.notifyNewVersion) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="ui.undohistorysize"></a>[`ui.undoHistorySize`](#ui.undoHistorySize) | integer, 0 to 200 | `50` | server, domain, user |  | Applied by the web app only. |
| <a id="ui.undohistorymax"></a>[`ui.undoHistoryMax`](#ui.undoHistoryMax) | integer, 0 to 200 | `200` | server |  | Applied by the web app only. |
| <a id="ui.bar.mailtopbar"></a>[`ui.bar.mailTopBar`](#ui.bar.mailTopBar) | one of `pinned`, `auto` | `"pinned"` | server, domain, user |  | Applied by the web app only. |
| <a id="ui.bar.workspacetabs"></a>[`ui.bar.workspaceTabs`](#ui.bar.workspaceTabs) | one of `pinned`, `auto` | `"pinned"` | server, domain, user |  | Applied by the web app only. |
| <a id="ui.bar.mailribbon"></a>[`ui.bar.mailRibbon`](#ui.bar.mailRibbon) | one of `pinned`, `auto` | `"pinned"` | server, domain, user |  | Applied by the web app only. |
| <a id="ui.bar.composerribbon"></a>[`ui.bar.composerRibbon`](#ui.bar.composerRibbon) | one of `pinned`, `auto` | `"pinned"` | server, domain, user |  | Applied by the web app only. |
| [`compose.feature.*`](#compose.feature) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="compose.styles.maxcustom"></a>[`compose.styles.maxCustom`](#compose.styles.maxCustom) | integer, 0 to 100 | `20` | server, domain, user |  | Applied by the web app only. |
| <a id="compose.styles.defaultset"></a>[`compose.styles.defaultSet`](#compose.styles.defaultSet) | one of `default`, `modern`, `classic`, `compact` | `"default"` | server, domain, user |  | Applied by the web app only. |
| [`compose.styles.custom`](#compose.styles.custom) | text, up to 20000 characters | `""` | server, domain, user |  | Applied by the web app only. |
| <a id="compose.insert.maxinlineimagemb"></a>[`compose.insert.maxInlineImageMB`](#compose.insert.maxInlineImageMB) | integer, 1 to 50 | `10` | server, domain, user |  | Applied by the web app only. |
| <a id="compose.insert.imageresizedefault"></a>[`compose.insert.imageResizeDefault`](#compose.insert.imageResizeDefault) | one of `original`, `large`, `medium` | `"large"` | server, domain, user |  | Applied by the web app only. |

### Offline cache keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="web.offline.precachemode"></a>[`web.offline.precacheMode`](#web.offline.precacheMode) | one of `app`, `all`, `core` | `"app"` | server |  | Applied by the server and the web app. |
| <a id="web.offline.precacheconcurrency"></a>[`web.offline.precacheConcurrency`](#web.offline.precacheConcurrency) | integer, 1 to 4 | `4` | server |  | Applied by the server and the web app. |
| <a id="web.offline.respectsavedata"></a>[`web.offline.respectSaveData`](#web.offline.respectSaveData) | on or off | `true` | server |  | Applied by the server and the web app. |
| <a id="sync.headerswindow"></a>[`sync.headersWindow`](#sync.headersWindow) | one of `30`, `90`, `365`, `all` | `"90"` | server, domain, user |  | Applied by the web app only. |
| [`sync.bodies`](#sync.bodies) | one of `on-demand`, `prefetch` | `"on-demand"` | server, domain, user |  | Applied by the web app only. |
| [`sync.attachments`](#sync.attachments) | one of `on-demand`, `inline`, `all` | `"on-demand"` | server, domain, user |  | Applied by the web app only. |
| [`offline.eviction`](#offline.eviction) | one of `lru`, `oldest`, `manual` | `"lru"` | server, domain, user |  | Applied by the web app only. |
| <a id="offline.persistentstorageallowed"></a>[`offline.persistentStorageAllowed`](#offline.persistentStorageAllowed) | on or off | `true` | server, domain |  | Applied by the server and the web app. |
| <a id="offline.requestpersistence"></a>[`offline.requestPersistence`](#offline.requestPersistence) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="offline.retentiondays"></a>[`offline.retentionDays`](#offline.retentionDays) | integer, 0 to 3650 | `30` | server, domain, user |  | Applied by the web app only. The web app accepts values up to 36500, above the range this setting validates. |
| <a id="offline.budgetmb"></a>[`offline.budgetMb`](#offline.budgetMb) | integer, 0 to 100,000 | `250` | server, domain, user |  | Applied by the web app only. |

### Notifications keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="notifications.pushallowed"></a>[`notifications.pushAllowed`](#notifications.pushAllowed) | on or off | `true` | server, domain |  | Applied by the server. |
| [`realtime.actions.enabled`](#realtime.actions.enabled) | on or off | `true` | server, domain |  | Applied by the server and the web app. |
| <a id="realtime.actions.preferwebsocket"></a>[`realtime.actions.preferWebSocket`](#realtime.actions.preferWebSocket) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="notifications.incoming.onlymatchingrules"></a>[`notifications.incoming.onlyMatchingRules`](#notifications.incoming.onlyMatchingRules) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| [`notifications.incoming.toast`](#notifications.incoming.toast) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`notifications.incoming.native`](#notifications.incoming.native) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`notifications.incoming.tab`](#notifications.incoming.tab) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| [`notifications.incoming.highlight`](#notifications.incoming.highlight) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`notifications.incoming.foreground`](#notifications.incoming.foreground) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="notifications.incoming.includejunk"></a>[`notifications.incoming.includeJunk`](#notifications.incoming.includeJunk) | on or off | `false` | server, domain, user |  | Applied by the web app only. |
| <a id="notifications.incoming.durationseconds"></a>[`notifications.incoming.durationSeconds`](#notifications.incoming.durationSeconds) | integer, 2 to 120 | `15` | server, domain, user |  | Applied by the web app only. |
| [`notifications.incoming.scope`](#notifications.incoming.scope) | one of `received`, `inbox`, `selected` | `"received"` | server, domain, user |  | Applied by the web app only. |
| [`notifications.events.queued`](#notifications.events.queued) | one of `none`, `toast`, `native`, `both` | `"toast"` | server, domain, user |  | Applied by the web app only. |
| [`notifications.events.sent`](#notifications.events.sent) | one of `none`, `toast`, `native`, `both` | `"toast"` | server, domain, user |  | Applied by the web app only. |
| [`notifications.events.failed`](#notifications.events.failed) | one of `none`, `toast`, `native`, `both` | `"toast"` | server, domain, user |  | Applied by the web app only. |
| [`notifications.events.security`](#notifications.events.security) | one of `none`, `toast`, `native`, `both` | `"toast"` | server, domain, user |  | Applied by the web app only. |
| [`notifications.events.update`](#notifications.events.update) | one of `none`, `toast`, `native`, `both` | `"toast"` | server, domain, user |  | Applied by the web app only. |
| [`notifications.toasts.enabled`](#notifications.toasts.enabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`notifications.toasts.success`](#notifications.toasts.success) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`notifications.toasts.info`](#notifications.toasts.info) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`notifications.toasts.warning`](#notifications.toasts.warning) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`notifications.toasts.error`](#notifications.toasts.error) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="notifications.toasts.durationseconds"></a>[`notifications.toasts.durationSeconds`](#notifications.toasts.durationSeconds) | integer, 1 to 60 | `5` | server, domain, user |  | Applied by the web app only. |
| [`notifications.toasts.limit`](#notifications.toasts.limit) | integer, 1 to 8 | `3` | server, domain, user |  | Applied by the web app only. |
| [`notifications.toasts.swipe`](#notifications.toasts.swipe) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`notifications.incoming.folders`](#notifications.incoming.folders) | list of up to 256 strings, each up to 512 characters | `[]` | server, domain, user |  | Applied by the web app only. |
| <a id="notifications.incoming.mutedfolders"></a>[`notifications.incoming.mutedFolders`](#notifications.incoming.mutedFolders) | list of up to 256 strings, each up to 512 characters | `[]` | server, domain, user |  | Applied by the web app only. |
| <a id="notifications.askpermission"></a>[`notifications.askPermission`](#notifications.askPermission) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`notifications.view.enabled`](#notifications.view.enabled) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| <a id="notifications.view.showinsidebar"></a>[`notifications.view.showInSidebar`](#notifications.view.showInSidebar) | on or off | `true` | server, domain, user |  | Applied by the web app only. |
| [`notifications.enabled`](#notifications.enabled) | on or off | `false` | server, domain, user |  | Applied by the server and the web app. |
| <a id="push.vapidcontact"></a>[`push.vapidContact`](#push.vapidContact) | `mailto:` address or https:// URL, up to 320 characters; may be unset | `null` | server | `MW_VAPID_CONTACT` (pin) | **No effect when saved.** Only `MW_VAPID_CONTACT` is read. |
| <a id="push.quiethours"></a>[`push.quietHours`](#push.quietHours) | object `{"start": 0-23, "end": 0-23}` in UTC hours; may be unset | `null` | server |  | Applied by the server. |

### AI assistant keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| [`assistant.enabled`](#assistant.enabled) | on or off | `true` | server, domain, user |  | Applied by the server: off refuses assistant requests. |
| [`assist.profile`](#assist.profile) | lower-case letters, digits and hyphens, up to 64 characters (may be empty) | `""` | server, domain, one user (administrator only) |  | Applied by the server. |
| <a id="assistant.ratelimitpermin"></a>[`assistant.rateLimitPerMin`](#assistant.rateLimitPerMin) | integer, 0 to 10,000 | `0` | server | `MW_ASSIST_RATE_LIMIT_PER_MIN` (pin) | Applied by the server, read at start; 0 means no limit. `MW_ASSIST_RATE_LIMIT_PER_MIN`, when set, wins. |

### Upstream mail server keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| [`upstream.default`](#upstream.default) | HTTP(S) JMAP URL or IMAP/POP3 mail transport URL, up to 2048 characters; may be unset | `null` | server | `MW_UPSTREAM_DEFAULT` (fallback) | Applied by the server. |
| <a id="upstream.proxytimeoutsecs"></a>[`upstream.proxyTimeoutSecs`](#upstream.proxyTimeoutSecs) | integer, 30 to 900 | `300` | server |  | Applied by the server to each request to the upstream mail server. |

### Security keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| [`security.spray.enabled`](#security.spray.enabled) | on or off | `true` | server |  | Applied by the server. |
| <a id="security.spray.windowsecs"></a>[`security.spray.windowSecs`](#security.spray.windowSecs) | integer, 60 to 86,400 | `900` | server |  | Applied by the server. |
| <a id="security.spray.challengeat"></a>[`security.spray.challengeAt`](#security.spray.challengeAt) | integer, 2 to 1000 | `10` | server |  | Applied by the server. |
| <a id="security.spray.paceat"></a>[`security.spray.paceAt`](#security.spray.paceAt) | integer, 2 to 1000 | `15` | server |  | Applied by the server. |
| <a id="security.spray.lockat"></a>[`security.spray.lockAt`](#security.spray.lockAt) | integer, 2 to 1000 | `25` | server |  | Applied by the server. |
| <a id="security.spray.pacesecs"></a>[`security.spray.paceSecs`](#security.spray.paceSecs) | integer, 1 to 300 | `10` | server |  | Applied by the server. |
| <a id="security.spray.locksecs"></a>[`security.spray.lockSecs`](#security.spray.lockSecs) | integer, 30 to 86,400 | `900` | server |  | Applied by the server. |
| <a id="security.spray.knownmultiplier"></a>[`security.spray.knownMultiplier`](#security.spray.knownMultiplier) | integer, 1 to 20 | `3` | server |  | Applied by the server. |
| [`security.spray.capacity`](#security.spray.capacity) | integer, 100 to 200,000 | `20000` | server |  | Applied by the server. |
| [`security.spike.enabled`](#security.spike.enabled) | on or off | `true` | server |  | Applied by the server. |
| <a id="security.spike.multiplierpercent"></a>[`security.spike.multiplierPercent`](#security.spike.multiplierPercent) | integer, 150 to 2000 | `400` | server |  | Applied by the server. |
| <a id="security.spike.minfailurespermin"></a>[`security.spike.minFailuresPerMin`](#security.spike.minFailuresPerMin) | integer, 1 to 10,000 | `20` | server |  | Applied by the server. |
| <a id="security.spike.minsources"></a>[`security.spike.minSources`](#security.spike.minSources) | integer, 2 to 10,000 | `10` | server |  | Applied by the server. |
| <a id="security.spike.minusernames"></a>[`security.spike.minUsernames`](#security.spike.minUsernames) | integer, 2 to 10,000 | `30` | server |  | Applied by the server. |
| <a id="security.spike.signalsrequired"></a>[`security.spike.signalsRequired`](#security.spike.signalsRequired) | integer, 1 to 4 | `2` | server |  | Applied by the server. |
| <a id="security.spike.warmuphours"></a>[`security.spike.warmupHours`](#security.spike.warmupHours) | integer, 1 to 720 | `48` | server |  | Applied by the server. |
| <a id="security.spike.adapthours"></a>[`security.spike.adaptHours`](#security.spike.adaptHours) | integer, 6 to 2160 | `168` | server |  | Applied by the server. |
| <a id="security.spike.durationsecs"></a>[`security.spike.durationSecs`](#security.spike.durationSecs) | integer, 60 to 86,400 | `1800` | server |  | Applied by the server. |
| <a id="security.spike.forcechallenge"></a>[`security.spike.forceChallenge`](#security.spike.forceChallenge) | on or off | `true` | server |  | Applied by the server. |
| <a id="security.spike.pacefactorpercent"></a>[`security.spike.paceFactorPercent`](#security.spike.paceFactorPercent) | integer, 100 to 1000 | `300` | server |  | Applied by the server. |
| <a id="security.sessionbinding.enabled"></a>[`security.sessionBinding.enabled`](#security.sessionBinding.enabled) | on or off | `true` | server |  | Applied by the server. |
| <a id="security.sessionbinding.attributes"></a>[`security.sessionBinding.attributes`](#security.sessionBinding.attributes) | list of up to 8 strings, each up to 16 characters | `["browser","os","hints","country"]` | server |  | Applied by the server. |
| <a id="security.sessionbinding.strictness"></a>[`security.sessionBinding.strictness`](#security.sessionBinding.strictness) | one of `tolerant`, `strict` | `"tolerant"` | server |  | Applied by the server. |
| <a id="security.sessionbinding.webmailaction"></a>[`security.sessionBinding.webmailAction`](#security.sessionBinding.webmailAction) | one of `off`, `detect`, `step-up`, `revoke` | `"step-up"` | server |  | Applied by the server. |
| <a id="security.sessionbinding.adminaction"></a>[`security.sessionBinding.adminAction`](#security.sessionBinding.adminAction) | one of `off`, `detect`, `step-up`, `revoke` | `"revoke"` | server |  | Applied by the server. |
| [`security.theft.enabled`](#security.theft.enabled) | on or off | `true` | server |  | Applied by the server. |
| <a id="security.theft.rotationgracesecs"></a>[`security.theft.rotationGraceSecs`](#security.theft.rotationGraceSecs) | integer, 0 to 600 | `30` | server |  | Applied by the server. |
| <a id="security.theft.mintravelsecs"></a>[`security.theft.minTravelSecs`](#security.theft.minTravelSecs) | integer, 60 to 172,800 | `3600` | server |  | Applied by the server. |
| <a id="security.theft.concurrentuse"></a>[`security.theft.concurrentUse`](#security.theft.concurrentUse) | one of `off`, `country`, `network` | `"country"` | server |  | Applied by the server. |
| <a id="security.theft.webmailaction"></a>[`security.theft.webmailAction`](#security.theft.webmailAction) | one of `alert`, `step-up`, `revoke` | `"step-up"` | server |  | Applied by the server. |
| <a id="security.theft.adminaction"></a>[`security.theft.adminAction`](#security.theft.adminAction) | one of `alert`, `step-up`, `revoke` | `"revoke"` | server |  | Applied by the server. |
| <a id="security.theft.retentiondays"></a>[`security.theft.retentionDays`](#security.theft.retentionDays) | integer, 1 to 3650 | `365` | server |  | Applied by the server. |
| <a id="security.alerts.countrychange"></a>[`security.alerts.countryChange`](#security.alerts.countryChange) | on or off | `true` | server, domain, user |  | Applied by the server and the web app. |
| <a id="security.alerts.countrychangeenabled"></a>[`security.alerts.countryChangeEnabled`](#security.alerts.countryChangeEnabled) | on or off | `true` | server |  | Applied by the server. |
| <a id="security.alerts.countrychangecooldownsecs"></a>[`security.alerts.countryChangeCooldownSecs`](#security.alerts.countryChangeCooldownSecs) | integer, 0 to 86,400 | `300` | server |  | Applied by the server. |
| <a id="security.alerts.countrychangeusermute"></a>[`security.alerts.countryChangeUserMute`](#security.alerts.countryChangeUserMute) | on or off | `false` | server |  | Applied by the server. |
| [`security.alerts.channels`](#security.alerts.channels) | one of `app`, `email`, `both` | `"both"` | server, domain, user |  | Applied by the server and the web app. |
| <a id="security.alerts.emailenabled"></a>[`security.alerts.emailEnabled`](#security.alerts.emailEnabled) | on or off | `true` | server |  | Applied by the server. |
| [`security.alerts.sensitivity`](#security.alerts.sensitivity) | one of `low`, `normal`, `high` | `"normal"` | server, domain, user |  | Applied by the server and the web app. |
| <a id="security.alerts.noticeretentiondays"></a>[`security.alerts.noticeRetentionDays`](#security.alerts.noticeRetentionDays) | integer, 1 to 3650 | `730` | server |  | Applied by the server. |
| <a id="security.protection.ratemode"></a>[`security.protection.rateMode`](#security.protection.rateMode) | one of `off`, `observe`, `enforce` | `"off"` | server |  | Applied by the server. |
| <a id="security.protection.probepathmode"></a>[`security.protection.probePathMode`](#security.protection.probePathMode) | one of `off`, `observe`, `enforce` | `"enforce"` | server |  | Applied by the server. |
| <a id="security.protection.adaptivemode"></a>[`security.protection.adaptiveMode`](#security.protection.adaptiveMode) | one of `off`, `observe`, `enforce` | `"off"` | server |  | Applied by the server. |
| <a id="security.protection.clientrequests"></a>[`security.protection.clientRequests`](#security.protection.clientRequests) | integer, 0 to 1,000,000 | `600` | server |  | Applied by the server. |
| <a id="security.protection.accountrequests"></a>[`security.protection.accountRequests`](#security.protection.accountRequests) | integer, 0 to 1,000,000 | `1800` | server |  | Applied by the server. |
| <a id="security.protection.adminrequests"></a>[`security.protection.adminRequests`](#security.protection.adminRequests) | integer, 0 to 1,000,000 | `1200` | server |  | Applied by the server. |
| <a id="security.protection.ratewindowsecs"></a>[`security.protection.rateWindowSecs`](#security.protection.rateWindowSecs) | integer, 1 to 3600 | `60` | server |  | Applied by the server. |
| <a id="security.protection.adaptiveclients"></a>[`security.protection.adaptiveClients`](#security.protection.adaptiveClients) | on or off | `true` | server |  | Applied by the server. |
| <a id="security.protection.adaptiveaccounts"></a>[`security.protection.adaptiveAccounts`](#security.protection.adaptiveAccounts) | on or off | `true` | server |  | Applied by the server. |
| <a id="security.protection.adaptiveadmins"></a>[`security.protection.adaptiveAdmins`](#security.protection.adaptiveAdmins) | on or off | `true` | server |  | Applied by the server. |
| <a id="security.protection.shortwindowsecs"></a>[`security.protection.shortWindowSecs`](#security.protection.shortWindowSecs) | integer, 60 to 3600 | `300` | server |  | Applied by the server. |
| <a id="security.protection.shortminimumsamples"></a>[`security.protection.shortMinimumSamples`](#security.protection.shortMinimumSamples) | integer, 1 to 1,000,000 | `30` | server |  | Applied by the server. |
| <a id="security.protection.shortabsoluteanomalies"></a>[`security.protection.shortAbsoluteAnomalies`](#security.protection.shortAbsoluteAnomalies) | integer, 0 to 1,000,000 | `20` | server |  | Applied by the server. |
| <a id="security.protection.shortratiopercent"></a>[`security.protection.shortRatioPercent`](#security.protection.shortRatioPercent) | integer, 0 to 100 | `50` | server |  | Applied by the server. |
| <a id="security.protection.longwindowsecs"></a>[`security.protection.longWindowSecs`](#security.protection.longWindowSecs) | integer, 3600 to 2,592,000 | `604800` | server |  | Applied by the server. |
| <a id="security.protection.longminimumsamples"></a>[`security.protection.longMinimumSamples`](#security.protection.longMinimumSamples) | integer, 1 to 1,000,000 | `100` | server |  | Applied by the server. |
| <a id="security.protection.longabsoluteanomalies"></a>[`security.protection.longAbsoluteAnomalies`](#security.protection.longAbsoluteAnomalies) | integer, 0 to 1,000,000 | `100` | server |  | Applied by the server. |
| <a id="security.protection.longratiopercent"></a>[`security.protection.longRatioPercent`](#security.protection.longRatioPercent) | integer, 0 to 100 | `25` | server |  | Applied by the server. |
| <a id="security.protection.normalcapperbucket"></a>[`security.protection.normalCapPerBucket`](#security.protection.normalCapPerBucket) | integer, 1 to 1,000,000 | `1000` | server |  | Applied by the server. |
| [`security.protection.signals`](#security.protection.signals) | list of up to 6 strings, each up to 32 characters | `["malformed","oversized","credential-rejected"]` | server |  | Applied by the server. |
| <a id="security.protection.throttlesecs"></a>[`security.protection.throttleSecs`](#security.protection.throttleSecs) | integer, 1 to 300 | `3` | server |  | Applied by the server. |
| <a id="security.protection.blocksecs"></a>[`security.protection.blockSecs`](#security.protection.blockSecs) | integer, 1 to 86,400 | `300` | server |  | Applied by the server. |
| <a id="security.protection.decaysecs"></a>[`security.protection.decaySecs`](#security.protection.decaySecs) | integer, 3600 to 2,592,000 | `86400` | server |  | Applied by the server. |
| <a id="security.protection.exemptclients"></a>[`security.protection.exemptClients`](#security.protection.exemptClients) | list of up to 100 strings, each up to 64 characters | `[]` | server |  | Applied by the server. |
| <a id="security.protection.exemptaccounts"></a>[`security.protection.exemptAccounts`](#security.protection.exemptAccounts) | list of up to 100 strings, each up to 512 characters | `[]` | server |  | Applied by the server. |
| <a id="security.protection.exemptadmins"></a>[`security.protection.exemptAdmins`](#security.protection.exemptAdmins) | list of up to 100 strings, each up to 512 characters | `[]` | server |  | Applied by the server. |
| <a id="security.protection.storagefailure"></a>[`security.protection.storageFailure`](#security.protection.storageFailure) | one of `closed`, `open` | `"closed"` | server |  | Applied by the server. |
| <a id="security.protection.useragentmode"></a>[`security.protection.userAgentMode`](#security.protection.userAgentMode) | one of `off`, `observe`, `enforce` | `"enforce"` | server |  | Applied by the server. |
| <a id="security.protection.useragentblockbots"></a>[`security.protection.userAgentBlockBots`](#security.protection.userAgentBlockBots) | on or off | `true` | server |  | Applied by the server. |
| <a id="security.protection.useragentcategories"></a>[`security.protection.userAgentCategories`](#security.protection.userAgentCategories) | list of up to 7 strings, each up to 32 characters | `["missing","uncommon","automation","search","ai-training","ai-search","ai-user"]` | server |  | Applied by the server. |
| <a id="security.protection.useragentweakrequests"></a>[`security.protection.userAgentWeakRequests`](#security.protection.userAgentWeakRequests) | integer, 1 to 1,000,000 | `600` | server |  | Applied by the server. |
| <a id="security.protection.useragentcrawlerrequests"></a>[`security.protection.userAgentCrawlerRequests`](#security.protection.userAgentCrawlerRequests) | integer, 1 to 1,000,000 | `300` | server |  | Applied by the server. |
| <a id="security.protection.useragentwindowsecs"></a>[`security.protection.userAgentWindowSecs`](#security.protection.userAgentWindowSecs) | integer, 1 to 3600 | `60` | server |  | Applied by the server. |
| <a id="security.protection.useragentmaxaction"></a>[`security.protection.userAgentMaxAction`](#security.protection.userAgentMaxAction) | one of `throttle`, `block` | `"throttle"` | server |  | Applied by the server. |
| <a id="security.protection.useragentscope"></a>[`security.protection.userAgentScope`](#security.protection.userAgentScope) | one of `anonymous`, `all` | `"anonymous"` | server |  | Applied by the server. |
| <a id="security.protection.useragentadaptive"></a>[`security.protection.userAgentAdaptive`](#security.protection.userAgentAdaptive) | on or off | `true` | server |  | Applied by the server. |
| <a id="security.protection.useragentpatterns"></a>[`security.protection.userAgentPatterns`](#security.protection.userAgentPatterns) | list of up to 32 strings, each up to 256 characters | `[]` | server |  | Applied by the server. |
| <a id="security.protection.useragentexceptions"></a>[`security.protection.userAgentExceptions`](#security.protection.userAgentExceptions) | list of up to 32 strings, each up to 256 characters | `[]` | server |  | Applied by the server. |
| <a id="security.protocol.framingmode"></a>[`security.protocol.framingMode`](#security.protocol.framingMode) | one of `off`, `detect`, `enforce` | `"enforce"` | server |  | Applied by the server. |
| <a id="security.protocol.hostmode"></a>[`security.protocol.hostMode`](#security.protocol.hostMode) | one of `off`, `detect`, `enforce` | `"enforce"` | server |  | Applied by the server. |
| <a id="security.protocol.hostpinningmode"></a>[`security.protocol.hostPinningMode`](#security.protocol.hostPinningMode) | one of `off`, `detect`, `enforce` | `"detect"` | server |  | Applied by the server. |
| <a id="security.protocol.pathcontrolmode"></a>[`security.protocol.pathControlMode`](#security.protocol.pathControlMode) | one of `off`, `detect`, `enforce` | `"enforce"` | server |  | Applied by the server. |
| <a id="security.protocol.targetmode"></a>[`security.protocol.targetMode`](#security.protocol.targetMode) | one of `off`, `detect`, `enforce` | `"detect"` | server |  | Applied by the server. |
| <a id="security.protocol.pathlengthmode"></a>[`security.protocol.pathLengthMode`](#security.protocol.pathLengthMode) | one of `off`, `detect`, `enforce` | `"detect"` | server |  | Applied by the server. |
| <a id="security.protocol.methodmode"></a>[`security.protocol.methodMode`](#security.protocol.methodMode) | one of `off`, `detect`, `enforce` | `"detect"` | server |  | Applied by the server. |
| <a id="security.protocol.duplicateheadersmode"></a>[`security.protocol.duplicateHeadersMode`](#security.protocol.duplicateHeadersMode) | one of `off`, `detect`, `enforce` | `"detect"` | server |  | Applied by the server. |
| <a id="security.protocol.forwardedmode"></a>[`security.protocol.forwardedMode`](#security.protocol.forwardedMode) | one of `off`, `detect`, `enforce` | `"detect"` | server |  | Applied by the server. |
| <a id="security.protocol.headerhygienemode"></a>[`security.protocol.headerHygieneMode`](#security.protocol.headerHygieneMode) | one of `off`, `detect`, `enforce` | `"detect"` | server |  | Applied by the server. |
| <a id="security.protocol.bodymode"></a>[`security.protocol.bodyMode`](#security.protocol.bodyMode) | one of `off`, `detect`, `enforce` | `"detect"` | server |  | Applied by the server. |
| <a id="security.protocol.maxpathbytes"></a>[`security.protocol.maxPathBytes`](#security.protocol.maxPathBytes) | integer, 256 to 65,536 | `4096` | server |  | Applied by the server. |
| <a id="security.protocol.maxquerybytes"></a>[`security.protocol.maxQueryBytes`](#security.protocol.maxQueryBytes) | integer, 256 to 262,144 | `8192` | server |  | Applied by the server. |
| <a id="security.protocol.maxheadercount"></a>[`security.protocol.maxHeaderCount`](#security.protocol.maxHeaderCount) | integer, 16 to 256 | `64` | server |  | Applied by the server. |
| <a id="security.protocol.maxheadervaluebytes"></a>[`security.protocol.maxHeaderValueBytes`](#security.protocol.maxHeaderValueBytes) | integer, 256 to 65,536 | `8192` | server |  | Applied by the server. |
| <a id="security.protocol.maxcookiebytes"></a>[`security.protocol.maxCookieBytes`](#security.protocol.maxCookieBytes) | integer, 512 to 65,536 | `16384` | server |  | Applied by the server. |
| <a id="security.protocol.maxbodybytes"></a>[`security.protocol.maxBodyBytes`](#security.protocol.maxBodyBytes) | integer, 1,048,576 to 1,099,511,627,776 | `134217728` | server |  | Applied by the server. |
| <a id="security.protocol.allowedmethods"></a>[`security.protocol.allowedMethods`](#security.protocol.allowedMethods) | list of up to 32 strings, each up to 16 characters | built-in list of 16 entries | server |  | Applied by the server. |
| <a id="security.protocol.allowedhosts"></a>[`security.protocol.allowedHosts`](#security.protocol.allowedHosts) | list of up to 50 strings, each up to 255 characters | `[]` | server |  | Applied by the server. |
| <a id="security.protocol.exemptprefixes"></a>[`security.protocol.exemptPrefixes`](#security.protocol.exemptPrefixes) | list of up to 20 strings, each up to 200 characters | `[]` | server |  | Applied by the server. |
| [`security.health.mode`](#security.health.mode) | one of `internal-only`, `allowlist`, `open` | `"internal-only"` | server |  | Applied by the server. |
| [`security.health.networks`](#security.health.networks) | list of up to 50 strings, each up to 64 characters | `[]` | server |  | Applied by the server. |
| <a id="security.adminprobe.enabled"></a>[`security.adminProbe.enabled`](#security.adminProbe.enabled) | on or off | `true` | server | `MW_ADMIN_PROBE_ENABLED` (pin) | Applied by the server. Written only on its own console page (`/security/admin-probe`); the general settings route refuses it. |
| <a id="security.adminprobe.graceallowance"></a>[`security.adminProbe.graceAllowance`](#security.adminProbe.graceAllowance) | integer, 0 to 1000 | `10` | server |  | Applied by the server. A value of `0` behaves like `1`: the grace counter drains by at least one point per window. Written only on its own console page (`/security/admin-probe`); the general settings route refuses it. |
| <a id="security.adminprobe.windowsecs"></a>[`security.adminProbe.windowSecs`](#security.adminProbe.windowSecs) | integer, 60 to 86,400 | `600` | server |  | Applied by the server. Written only on its own console page (`/security/admin-probe`); the general settings route refuses it. |
| <a id="security.adminprobe.blockafter"></a>[`security.adminProbe.blockAfter`](#security.adminProbe.blockAfter) | integer, 1 to 1000 | `10` | server |  | Applied by the server. Written only on its own console page (`/security/admin-probe`); the general settings route refuses it. |
| <a id="security.adminprobe.tarpitdelayms"></a>[`security.adminProbe.tarpitDelayMs`](#security.adminProbe.tarpitDelayMs) | integer, 0 to 10,000 | `1500` | server |  | Applied by the server. Written only on its own console page (`/security/admin-probe`); the general settings route refuses it. |
| <a id="security.adminprobe.blocksecs"></a>[`security.adminProbe.blockSecs`](#security.adminProbe.blockSecs) | integer, 60 to 604,800 | `900` | server |  | Applied by the server. Written only on its own console page (`/security/admin-probe`); the general settings route refuses it. |
| <a id="security.adminprobe.maxblocksecs"></a>[`security.adminProbe.maxBlockSecs`](#security.adminProbe.maxBlockSecs) | integer, 60 to 2,592,000 | `86400` | server |  | Applied by the server. Written only on its own console page (`/security/admin-probe`); the general settings route refuses it. |
| <a id="security.adminprobe.repeatwindowsecs"></a>[`security.adminProbe.repeatWindowSecs`](#security.adminProbe.repeatWindowSecs) | integer, 0 to 2,592,000 | `86400` | server |  | Applied by the server. Written only on its own console page (`/security/admin-probe`); the general settings route refuses it. |
| <a id="security.adminprobe.blockstatus"></a>[`security.adminProbe.blockStatus`](#security.adminProbe.blockStatus) | one of `429`, `403` | `"429"` | server |  | Applied by the server. Written only on its own console page (`/security/admin-probe`); the general settings route refuses it. |
| <a id="security.adminprobe.signals"></a>[`security.adminProbe.signals`](#security.adminProbe.signals) | list of up to 4 strings, each up to 32 characters | `["probe-path","slug-guess","admin-signin-failed","admin-unauthenticated"]` | server |  | Applied by the server. Written only on its own console page (`/security/admin-probe`); the general settings route refuses it. |
| <a id="security.adminprobe.probepaths"></a>[`security.adminProbe.probePaths`](#security.adminProbe.probePaths) | list of up to 512 strings, each up to 128 characters | built-in list of paths | server |  | Applied by the server. Written only on its own console page (`/security/admin-probe`); the general settings route refuses it. |
| <a id="security.adminprobe.allowlist"></a>[`security.adminProbe.allowlist`](#security.adminProbe.allowlist) | list of up to 100 strings, each up to 64 characters | `[]` | server |  | Applied by the server. Written only on its own console page (`/security/admin-probe`); the general settings route refuses it. |
| <a id="security.adminprobe.auditip"></a>[`security.adminProbe.auditIp`](#security.adminProbe.auditIp) | one of `masked`, `full` | `"masked"` | server |  | Applied by the server. Written only on its own console page (`/security/admin-probe`); the general settings route refuses it. |
| <a id="security.adminprobe.fail2banlog"></a>[`security.adminProbe.fail2banLog`](#security.adminProbe.fail2banLog) | on or off | `true` | server |  | Applied by the server. Written only on its own console page (`/security/admin-probe`); the general settings route refuses it. |
| [`security.trust.enabled`](#security.trust.enabled) | on or off | `true` | server |  | Applied by the server. |
| <a id="security.trust.knownttldays"></a>[`security.trust.knownTtlDays`](#security.trust.knownTtlDays) | integer, 1 to 365 | `30` | server |  | Applied by the server. |
| <a id="security.trust.knowncapacity"></a>[`security.trust.knownCapacity`](#security.trust.knownCapacity) | integer, 100 to 100,000 | `10000` | server |  | Applied by the server. |
| [`security.trust.persist`](#security.trust.persist) | on or off | `true` | server |  | Applied by the server. |
| <a id="security.trust.persistintervalsecs"></a>[`security.trust.persistIntervalSecs`](#security.trust.persistIntervalSecs) | integer, 30 to 3600 | `300` | server |  | Applied by the server. |
| <a id="security.trust.unknownpercent"></a>[`security.trust.unknownPercent`](#security.trust.unknownPercent) | integer, 10 to 100 | `100` | server |  | Applied by the server. |
| <a id="security.trust.knownpercent"></a>[`security.trust.knownPercent`](#security.trust.knownPercent) | integer, 100 to 1000 | `200` | server |  | Applied by the server. |
| <a id="security.trust.uamissing"></a>[`security.trust.uaMissing`](#security.trust.uaMissing) | one of `allow`, `limit`, `block` | `"limit"` | server |  | Applied by the server. |
| <a id="security.trust.uauncommon"></a>[`security.trust.uaUncommon`](#security.trust.uaUncommon) | one of `allow`, `limit`, `block` | `"limit"` | server |  | Applied by the server. |
| <a id="security.trust.uaautomation"></a>[`security.trust.uaAutomation`](#security.trust.uaAutomation) | one of `allow`, `limit`, `block` | `"limit"` | server |  | Applied by the server. |
| <a id="security.trust.uasearch"></a>[`security.trust.uaSearch`](#security.trust.uaSearch) | one of `allow`, `limit`, `block` | `"limit"` | server |  | Applied by the server. |
| <a id="security.trust.uaaitraining"></a>[`security.trust.uaAiTraining`](#security.trust.uaAiTraining) | one of `allow`, `limit`, `block` | `"block"` | server |  | Applied by the server. |
| <a id="security.trust.uaaisearch"></a>[`security.trust.uaAiSearch`](#security.trust.uaAiSearch) | one of `allow`, `limit`, `block` | `"block"` | server |  | Applied by the server. |
| <a id="security.trust.uaaiuser"></a>[`security.trust.uaAiUser`](#security.trust.uaAiUser) | one of `allow`, `limit`, `block` | `"block"` | server |  | Applied by the server. |
| <a id="security.trust.uacustom"></a>[`security.trust.uaCustom`](#security.trust.uaCustom) | one of `allow`, `limit`, `block` | `"limit"` | server |  | Applied by the server. |
| <a id="security.trust.admingeoenabled"></a>[`security.trust.adminGeoEnabled`](#security.trust.adminGeoEnabled) | on or off | `true` | server | `MW_ADMIN_GEO_ENABLED` (pin) | Applied by the server. |
| <a id="security.trust.admingeocountries"></a>[`security.trust.adminGeoCountries`](#security.trust.adminGeoCountries) | list of up to 249 strings, each up to 2 characters | `[]` | server |  | Applied by the server. |
| <a id="security.trust.admingeolookupfailure"></a>[`security.trust.adminGeoLookupFailure`](#security.trust.adminGeoLookupFailure) | one of `allow`, `unknown` | `"allow"` | server |  | Applied by the server. |
| <a id="security.trust.admingeothreshold"></a>[`security.trust.adminGeoThreshold`](#security.trust.adminGeoThreshold) | integer, 1 to 100 | `3` | server |  | Applied by the server. |
| <a id="security.trust.admingeowindowsecs"></a>[`security.trust.adminGeoWindowSecs`](#security.trust.adminGeoWindowSecs) | integer, 60 to 86,400 | `600` | server |  | Applied by the server. |
| <a id="security.trust.admingeoblockonfirst"></a>[`security.trust.adminGeoBlockOnFirst`](#security.trust.adminGeoBlockOnFirst) | on or off | `false` | server |  | Applied by the server. |
| <a id="security.trust.admingeoblocksecs"></a>[`security.trust.adminGeoBlockSecs`](#security.trust.adminGeoBlockSecs) | integer, 60 to 2,592,000 | `3600` | server |  | Applied by the server. |
| <a id="security.trust.admingeosecondblocksecs"></a>[`security.trust.adminGeoSecondBlockSecs`](#security.trust.adminGeoSecondBlockSecs) | integer, 60 to 2,592,000 | `86400` | server |  | Applied by the server. |
| <a id="security.trust.admingeomaxblocksecs"></a>[`security.trust.adminGeoMaxBlockSecs`](#security.trust.adminGeoMaxBlockSecs) | integer, 60 to 2,592,000 | `604800` | server |  | Applied by the server. |
| <a id="security.trust.admingeorepeatdays"></a>[`security.trust.adminGeoRepeatDays`](#security.trust.adminGeoRepeatDays) | integer, 1 to 365 | `30` | server |  | Applied by the server. |
| <a id="security.signin.accountgeomode"></a>[`security.signin.accountGeoMode`](#security.signin.accountGeoMode) | one of `off`, `block-unusual-countries`, `block-foreign-countries` | `"off"` | server, domain, user |  | Applied by the server. |
| <a id="security.signin.accountgeoallowcountries"></a>[`security.signin.accountGeoAllowCountries`](#security.signin.accountGeoAllowCountries) | list of up to 50 strings, each up to 2 characters | `[]` | server, domain, user |  | Applied by the server. |
| <a id="security.signin.accountgeoallowips"></a>[`security.signin.accountGeoAllowIps`](#security.signin.accountGeoAllowIps) | list of up to 50 strings, each up to 64 characters | `[]` | server, domain, user |  | Applied by the server. |
| <a id="security.signin.accountgeoglobalallowcountries"></a>[`security.signin.accountGeoGlobalAllowCountries`](#security.signin.accountGeoGlobalAllowCountries) | list of up to 100 strings, each up to 2 characters | `[]` | server |  | Applied by the server. |
| <a id="security.signin.accountgeoglobalallowips"></a>[`security.signin.accountGeoGlobalAllowIps`](#security.signin.accountGeoGlobalAllowIps) | list of up to 100 strings, each up to 64 characters | `[]` | server |  | Applied by the server. |
| <a id="security.signin.accountgeolookupfailure"></a>[`security.signin.accountGeoLookupFailure`](#security.signin.accountGeoLookupFailure) | one of `allow`, `deny` | `"allow"` | server |  | Applied by the server. |
| <a id="security.signin.accountgeohistorydays"></a>[`security.signin.accountGeoHistoryDays`](#security.signin.accountGeoHistoryDays) | integer, 30 to 3650 | `365` | server |  | Applied by the server. |
| <a id="security.geo.nodatabase"></a>[`security.geo.noDatabase`](#security.geo.noDatabase) | one of `allow`, `treat-as-unknown`, `block` | `"allow"` | server |  | Applied by the server. |
| <a id="security.geo.notfound"></a>[`security.geo.notFound`](#security.geo.notFound) | one of `allow`, `treat-as-unknown`, `block` | `"allow"` | server |  | Applied by the server. |
| <a id="security.signin.geonodatabase"></a>[`security.signin.geoNoDatabase`](#security.signin.geoNoDatabase) | one of `allow`, `block` | `"block"` | server |  | Applied by the server. |
| <a id="security.geo.sessionlookupfailure"></a>[`security.geo.sessionLookupFailure`](#security.geo.sessionLookupFailure) | one of `ignore`, `alert` | `"ignore"` | server |  | Applied by the server. The alert is sent at most once per day per session, not once per session. |
| <a id="security.signin.geoenforcesessions"></a>[`security.signin.geoEnforceSessions`](#security.signin.geoEnforceSessions) | on or off | `false` | server |  | Applied by the server. |
| <a id="security.signin.geoscope"></a>[`security.signin.geoScope`](#security.signin.geoScope) | one of `off`, `mailbox`, `admin`, `all` | `"off"` | server |  | Applied by the server. |
| <a id="security.signin.geomode"></a>[`security.signin.geoMode`](#security.signin.geoMode) | one of `allow`, `deny` | `"allow"` | server |  | Applied by the server. |
| <a id="security.signin.geocountries"></a>[`security.signin.geoCountries`](#security.signin.geoCountries) | list of up to 249 strings, each up to 2 characters | `[]` | server |  | Applied by the server. |
| <a id="security.signin.geounknown"></a>[`security.signin.geoUnknown`](#security.signin.geoUnknown) | one of `allow`, `deny` | `"deny"` | server |  | Applied by the server. |
| <a id="security.signin.mailboxfailurelimit"></a>[`security.signin.mailboxFailureLimit`](#security.signin.mailboxFailureLimit) | integer, 1 to 100 | `10` | server |  | Applied by the server. |
| <a id="security.signin.adminfailurelimit"></a>[`security.signin.adminFailureLimit`](#security.signin.adminFailureLimit) | integer, 1 to 100 | `5` | server |  | Applied by the server. |
| <a id="security.signin.failurewindowsecs"></a>[`security.signin.failureWindowSecs`](#security.signin.failureWindowSecs) | integer, 30 to 86,400 | `900` | server |  | Applied by the server. |
| <a id="security.signin.locksecs"></a>[`security.signin.lockSecs`](#security.signin.lockSecs) | integer, 30 to 86,400 | `900` | server |  | Applied by the server. |
| <a id="ratelimit.diagnosticsburst"></a>[`rateLimit.diagnosticsBurst`](#rateLimit.diagnosticsBurst) | integer, 1 to 100 | `10` | server |  | Applied by the server. Written only on its own console page (`/rate-limits`); the general settings route refuses it. |
| <a id="ratelimit.diagnosticsperminute"></a>[`rateLimit.diagnosticsPerMinute`](#rateLimit.diagnosticsPerMinute) | integer, 1 to 600 | `10` | server |  | Applied by the server. Written only on its own console page (`/rate-limits`); the general settings route refuses it. |
| <a id="ratelimit.queuems"></a>[`ratelimit.queueMs`](#ratelimit.queueMs) | integer, 0 to 30,000 | `3000` | server, domain |  | Applied by the server. |
| <a id="ratelimit.jmap.peraccountconcurrent"></a>[`ratelimit.jmap.perAccountConcurrent`](#ratelimit.jmap.perAccountConcurrent) | integer, 4 to 64 | `8` | server, domain |  | Applied by the server. |
| <a id="ratelimit.jmap.globalconcurrent"></a>[`ratelimit.jmap.globalConcurrent`](#ratelimit.jmap.globalConcurrent) | integer, 4 to 16384, or null (Auto) | `null` | server |  | Applied by the server. |
| [`ratelimit.session.burst`](#ratelimit.session.burst) | integer, 1 to 1000 | `60` | server, domain |  | Applied by the server. |
| <a id="ratelimit.session.perminute"></a>[`ratelimit.session.perMinute`](#ratelimit.session.perMinute) | integer, 1 to 600 | `30` | server, domain |  | Applied by the server. |
| [`ratelimit.anon.burst`](#ratelimit.anon.burst) | integer, 1 to 1000 | `60` | server |  | Applied by the server. |
| <a id="ratelimit.anon.perminute"></a>[`ratelimit.anon.perMinute`](#ratelimit.anon.perMinute) | integer, 1 to 600 | `30` | server |  | Applied by the server. |
| <a id="ratelimit.trustedmultiplier"></a>[`ratelimit.trustedMultiplier`](#ratelimit.trustedMultiplier) | integer, 100 to 1000 | `150` | server |  | Applied by the server. |

### Admin console sessions keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="admin.allowlastsuperadminloss"></a>[`admin.allowLastSuperadminLoss`](#admin.allowLastSuperadminLoss) | on or off | `false` | server |  | Applied by the server. |
| <a id="admin.session.idlesecs"></a>[`admin.session.idleSecs`](#admin.session.idleSecs) | integer, 300 to 86,400 | `1800` | server |  | Applied by the server. The server caps the effective value at 7200 seconds. |
| <a id="admin.session.absolutesecs"></a>[`admin.session.absoluteSecs`](#admin.session.absoluteSecs) | integer, 3600 to 604,800 | `43200` | server |  | Applied by the server. The server caps the effective value at 86400 seconds. |
| <a id="admin.session.rotatesecs"></a>[`admin.session.rotateSecs`](#admin.session.rotateSecs) | integer, 0 to 86,400 | `900` | server |  | Applied by the server. Values from 1 to 59 are raised to 60 seconds. |

### Passwords keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="passwd.policy.minlength"></a>[`passwd.policy.minLength`](#passwd.policy.minLength) | integer, 8 to 128 | `12` | server, domain |  | Applied when a password is changed, in the web app and by `mailwoman password`. |
| <a id="passwd.policy.requireupper"></a>[`passwd.policy.requireUpper`](#passwd.policy.requireUpper) | on or off | `false` | server, domain |  | Applied when a password is changed, in the web app and by `mailwoman password`. |
| <a id="passwd.policy.requirelower"></a>[`passwd.policy.requireLower`](#passwd.policy.requireLower) | on or off | `false` | server, domain |  | Applied when a password is changed, in the web app and by `mailwoman password`. |
| <a id="passwd.policy.requiredigit"></a>[`passwd.policy.requireDigit`](#passwd.policy.requireDigit) | on or off | `false` | server, domain |  | Applied when a password is changed, in the web app and by `mailwoman password`. |
| <a id="passwd.policy.requiresymbol"></a>[`passwd.policy.requireSymbol`](#passwd.policy.requireSymbol) | on or off | `false` | server, domain |  | Applied when a password is changed, in the web app and by `mailwoman password`. |

### Attachments keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="attachments.previewallowed"></a>[`attachments.previewAllowed`](#attachments.previewAllowed) | on or off | `true` | server, domain |  | Applied by the server. |
| <a id="attachments.downloadallowed"></a>[`attachments.downloadAllowed`](#attachments.downloadAllowed) | on or off | `true` | server, domain |  | Applied by the server. |
| <a id="attachments.maxbytes"></a>[`attachments.maxBytes`](#attachments.maxBytes) | integer, 0 to 1,125,899,906,842,624 | `0` | server, domain |  | Applied by the server. |
| <a id="attachments.allowedextensions"></a>[`attachments.allowedExtensions`](#attachments.allowedExtensions) | list of up to 100 file extensions, each up to 127 characters | `[]` | server, domain |  | Applied by the server. |
| <a id="attachments.allowedmimetypes"></a>[`attachments.allowedMimeTypes`](#attachments.allowedMimeTypes) | list of up to 100 MIME types (`type/subtype` or `type/*`), each up to 127 characters | `[]` | server, domain |  | Applied by the server. |
| <a id="attachments.blockedextensions"></a>[`attachments.blockedExtensions`](#attachments.blockedExtensions) | list of up to 100 file extensions, each up to 127 characters | `[]` | server, domain |  | Applied by the server. |
| <a id="attachments.blockedmimetypes"></a>[`attachments.blockedMimeTypes`](#attachments.blockedMimeTypes) | list of up to 100 MIME types (`type/subtype` or `type/*`), each up to 127 characters | `[]` | server, domain |  | Applied by the server. |
| <a id="attachments.warnextensions"></a>[`attachments.warnExtensions`](#attachments.warnExtensions) | list of up to 100 file extensions, each up to 127 characters | `[]` | server, domain |  | Applied by the server. |
| <a id="attachments.warnmimetypes"></a>[`attachments.warnMimeTypes`](#attachments.warnMimeTypes) | list of up to 100 MIME types (`type/subtype` or `type/*`), each up to 127 characters | `[]` | server, domain |  | Applied by the server. |

### Limits and quotas keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| [`limit.attachment_bytes`](#limit.attachment_bytes) | integer, 0 to 1,125,899,906,842,624 | `50000000` | server, domain, one user (administrator only); per-user values are stored per address |  | Applied by the server. |
| [`limit.send_per_hour`](#limit.send_per_hour) | integer, 0 to 1,000,000 | `0` | server, domain, one user (administrator only); per-user values are stored per address |  | Applied by the server: message submissions per clock hour; one over the limit is answered with 429. |
| [`limit.recipients_per_message`](#limit.recipients_per_message) | integer, 0 to 1,000,000 | `0` | server, domain, one user (administrator only); per-user values are stored per address |  | Applied by the server. |
| [`limit.storage_bytes`](#limit.storage_bytes) | integer, 0 to 1,125,899,906,842,624 | `0` | server, domain, one user (administrator only); per-user values are stored per address |  | Applied in engine mode at upload (cached messages plus uploads). Not applied in proxy mode. |
| [`limit.send_per_day`](#limit.send_per_day) | integer, 0 to 1,000,000 | `0` | server, domain, one user (administrator only); per-user values are stored per address |  | Applied by the server: message submissions per UTC day; one over the limit is answered with 429. |
| [`limit.ai_calls_per_day`](#limit.ai_calls_per_day) | integer, 0 to 1,000,000 | `0` | server, domain, one user (administrator only); per-user values are stored per address |  | Applied by the server: assistant requests per UTC day. |
| [`limit.linked_mailboxes`](#limit.linked_mailboxes) | integer, 0 to 16 | `0` | server, domain, one user (administrator only); per-user values are stored per address |  | Applied by the server. |
| <a id="quota.warnthresholds"></a>[`quota.warnThresholds`](#quota.warnThresholds) | strictly increasing list of up to 5 integers, 1 to 100 | `[80,95]` | server, domain; per-user values are stored per address |  | Applied by the web app only. |
| <a id="quota.warnenabled"></a>[`quota.warnEnabled`](#quota.warnEnabled) | on or off | `true` | server, domain; per-user values are stored per address |  | Applied by the web app only. |
| <a id="usage.retentiondays"></a>[`usage.retentionDays`](#usage.retentionDays) | integer, 31 to 3650 | `730` | server |  | Applied by the server: the retention sweeper deletes older usage counters. |

### Plugins keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="plugins.kv.maxkeybytes"></a>[`plugins.kv.maxKeyBytes`](#plugins.kv.maxKeyBytes) | integer, 1 to 1024 | `256` | server | `MW_PLUGIN_KV_MAX_KEY_BYTES` (pin) | Applied by the server. The environment variable, when set, wins. |
| <a id="plugins.kv.maxvaluebytes"></a>[`plugins.kv.maxValueBytes`](#plugins.kv.maxValueBytes) | integer, 1 to 262,144 | `65536` | server | `MW_PLUGIN_KV_MAX_VALUE_BYTES` (pin) | Applied by the server. The environment variable, when set, wins. |
| <a id="plugins.kv.maxtotalbytes"></a>[`plugins.kv.maxTotalBytes`](#plugins.kv.maxTotalBytes) | integer, 1 to 20,971,520 | `5242880` | server | `MW_PLUGIN_KV_MAX_TOTAL_BYTES` (pin) | Applied by the server. The environment variable, when set, wins. |
| <a id="plugins.kv.maxkeys"></a>[`plugins.kv.maxKeys`](#plugins.kv.maxKeys) | integer, 1 to 4000 | `1000` | server | `MW_PLUGIN_KV_MAX_KEYS` (pin) | Applied by the server. The environment variable, when set, wins. |

### Import keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="import.maxmessages"></a>[`import.maxMessages`](#import.maxMessages) | integer, 1 to 80,000 | `20000` | server, domain |  | Applied by the server to imports. |
| <a id="import.maxmessagebytes"></a>[`import.maxMessageBytes`](#import.maxMessageBytes) | integer, 1 to 67,108,864 | `67108864` | server, domain |  | Applied by the server to imports, at most 64 MiB (the request size limit). |

### Webhooks keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="webhooks.maxattempts"></a>[`webhooks.maxAttempts`](#webhooks.maxAttempts) | integer, 1 to 10 | `3` | server |  | Applied by the server when a webhook is delivered. |
| <a id="webhooks.timeoutsecs"></a>[`webhooks.timeoutSecs`](#webhooks.timeoutSecs) | integer, 1 to 60 | `10` | server |  | Applied by the server when a webhook is delivered. |

### Live updates keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="realtime.rechecksecs"></a>[`realtime.recheckSecs`](#realtime.recheckSecs) | integer, 5 to 300 | `30` | server | `MW_REALTIME_RECHECK_SECS` (pin) | **No effect when saved.** Only `MW_REALTIME_RECHECK_SECS` is read; with it unset the live-update connection re-checks every 30 seconds. |

### Observability keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="metrics.defaultrangeseconds"></a>[`metrics.defaultRangeSeconds`](#metrics.defaultRangeSeconds) | integer, 60 to 34,560,000 | `3600` | server |  | Applied by the server. |
| <a id="metrics.maxrangeseconds"></a>[`metrics.maxRangeSeconds`](#metrics.maxRangeSeconds) | integer, 3600 to 34,560,000 | `2592000` | server |  | Applied by the server. |
| <a id="metrics.rollupdays"></a>[`metrics.rollupDays`](#metrics.rollupDays) | integer, 1 to 1095 | `1095` | server |  | Applied by the server. |
| [`metrics.persist.enabled`](#metrics.persist.enabled) | on or off | `true` | server |  | Applied by the server. |
| <a id="metrics.persist.flushseconds"></a>[`metrics.persist.flushSeconds`](#metrics.persist.flushSeconds) | integer, 5 to 3600 | `60` | server |  | Applied by the server. |
| [`metrics.dimensions.enabled`](#metrics.dimensions.enabled) | on or off | `true` | server |  | Applied by the server. |
| <a id="observability.clienttiming.enabled"></a>[`observability.clientTiming.enabled`](#observability.clientTiming.enabled) | on or off | `true` | server |  | Applied by the server. |
| <a id="observability.clienttiming.sampleratepercent"></a>[`observability.clientTiming.sampleRatePercent`](#observability.clientTiming.sampleRatePercent) | integer, 1 to 100 | `100` | server |  | Applied by the server and the web app. |
| <a id="database.pool"></a>`database.pool` | object (see Database connection pool) | built-in object | server | `MW_DB_POOL` (pin) | Applied by the server. |
| <a id="observability.database.growthalerts"></a>[`observability.database.growthAlerts`](#observability.database.growthAlerts) | on or off | `true` | server |  | Applied by the server. |
| <a id="observability.database.growthmibperminute"></a>[`observability.database.growthMiBPerMinute`](#observability.database.growthMiBPerMinute) | integer, 1 to 1,048,576 | `64` | server |  | Applied by the server. |
| <a id="observability.clienttiming.minsamples"></a>[`observability.clientTiming.minSamples`](#observability.clientTiming.minSamples) | integer, 1 to 100,000 | `1` | server |  | Applied by the server. |
| <a id="observability.clienttiming.folderloads"></a>[`observability.clientTiming.folderLoads`](#observability.clientTiming.folderLoads) | on or off | `true` | server, domain, user |  | Applied by the server and the web app. |
| <a id="observability.clienttiming.messageloads"></a>[`observability.clientTiming.messageLoads`](#observability.clientTiming.messageLoads) | on or off | `true` | server, domain, user |  | Applied by the server and the web app. |
| [`observability.client.enabled`](#observability.client.enabled) | on or off | `true` | server |  | Applied by the server and the web app. |
| <a id="observability.client.samplerate"></a>[`observability.client.sampleRate`](#observability.client.sampleRate) | number, 0 to 1 | `1` | server |  | Applied by the server and the web app. |
| <a id="observability.client.maxpersession"></a>[`observability.client.maxPerSession`](#observability.client.maxPerSession) | integer, 1 to 1000 | `20` | server |  | Applied by the server and the web app. |
| <a id="observability.client.includeaccounthash"></a>[`observability.client.includeAccountHash`](#observability.client.includeAccountHash) | on or off | `false` | server |  | Applied by the server. |
| <a id="observability.client.captureconsole"></a>[`observability.client.captureConsole`](#observability.client.captureConsole) | on or off | `false` | server |  | Applied by the server and the web app. |
| <a id="observability.client.capturecsp"></a>[`observability.client.captureCsp`](#observability.client.captureCsp) | on or off | `true` | server |  | Applied by the server and the web app. |
| <a id="observability.client.sourcemaps"></a>[`observability.client.sourceMaps`](#observability.client.sourceMaps) | on or off | `true` | server |  | Applied by the server. |
| [`observability.client.forward`](#observability.client.forward) | on or off | `false` | server |  | Applied by the server. |
| <a id="logs.auth.retentiondays"></a>[`logs.auth.retentionDays`](#logs.auth.retentionDays) | integer, 1 to 1095 | `1095` | server |  | Applied by the server. |
| <a id="logs.auth.maxentries"></a>[`logs.auth.maxEntries`](#logs.auth.maxEntries) | integer, 1000 to 100,000 | `50000` | server |  | Applied by the server. |
| [`logging.file.enabled`](#logging.file.enabled) | on or off | `false` | server |  | Applied by the server. |
| [`logging.file.directory`](#logging.file.directory) | text, up to 500 characters | `"logs"` | server |  | Applied by the server. |
| <a id="logging.file.maxsizemb"></a>[`logging.file.maxSizeMb`](#logging.file.maxSizeMb) | integer, 1 to 4096 | `50` | server |  | Applied by the server. |
| <a id="logging.file.rotatehours"></a>[`logging.file.rotateHours`](#logging.file.rotateHours) | integer, 0 to 8760 | `24` | server |  | Applied by the server. |
| <a id="logging.file.maxagedays"></a>[`logging.file.maxAgeDays`](#logging.file.maxAgeDays) | integer, 1 to 3650 | `365` | server |  | Applied by the server. Until the first policy refresh after start, the server uses 14 days. |
| <a id="logging.file.maxfiles"></a>[`logging.file.maxFiles`](#logging.file.maxFiles) | integer, 1 to 1000 | `14` | server |  | Applied by the server. |
| <a id="logging.file.maxtotalmb"></a>[`logging.file.maxTotalMb`](#logging.file.maxTotalMb) | integer, 1 to 102,400 | `500` | server |  | Applied by the server. |
| [`logging.file.compress`](#logging.file.compress) | on or off | `true` | server |  | Applied by the server. |
| [`logging.level`](#logging.level) | one of `error`, `warn`, `info`, `debug`, `trace` | `"info"` | server |  | Applied by the server. |
| <a id="logging.componentlevels"></a>[`logging.componentLevels`](#logging.componentLevels) | list of up to 50 strings, each up to 80 characters | `[]` | server |  | Applied by the server. |
| [`logging.redaction.addresses`](#logging.redaction.addresses) | one of `full`, `truncated`, `hashed`, `none` | `"full"` | server |  | Applied by the server. |
| [`logging.redaction.ips`](#logging.redaction.ips) | one of `full`, `truncated`, `hashed`, `none` | `"full"` | server |  | Applied by the server. |
| [`logging.redaction.tokens`](#logging.redaction.tokens) | on or off | `true` | server |  | Applied by the server. |

### Outbound requests keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|

### Updates keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|

### Backups keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|

### About keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="about.securitycontact"></a>[`about.securityContact`](#about.securityContact) | `mailto:` address or https:// URL, up to 320 characters; may be unset | `null` | server |  | Applied by the server: served in `/.well-known/security.txt`, which answers 404 while no contact is set. |
| <a id="about.securitypolicyurl"></a>[`about.securityPolicyUrl`](#about.securityPolicyUrl) | https:// URL, up to 2048 characters; may be unset | `null` | server |  | Applied by the server: served in `/.well-known/security.txt`. |

### Configuration keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|

### Jobs keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|

### Health checks keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="health.diskfreeminpercent"></a>[`health.diskFreeMinPercent`](#health.diskFreeMinPercent) | integer, 1 to 50 | `5` | server |  | Applied by the server: `/readyz` answers 503 when a data directory has less free space. |

### Diagnostics keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="diagnostics.retentiondays"></a>[`diagnostics.retentionDays`](#diagnostics.retentionDays) | integer, 1 to 365 | `180` | server |  | Applied by the server. |

### Users keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="dataexport.linkhours"></a>[`dataExport.linkHours`](#dataExport.linkHours) | integer, 1 to 168 | `24` | server |  | Applied by the server. |

### Server text keys

| Key | Type | Default | Set at | Environment | Effect |
|---|---|---|---|---|---|
| <a id="servertext"></a>[`serverText.*`](#serverText) | object mapping an interface language code to text of up to 4000 characters | `{}` | server, domain |  | Applied to account notices: `serverText.alert-<kind>-subject`, `-description` and `-guidance` override the bundled text for their domain. Other ids are not looked up. |

<a id="web.prefetch.modules"></a>
### Unopened application modules

`web.prefetch.modules` defaults to `false`. Settings, Compose, rich-text editing, Calendar and Contacts are loaded when used instead of being imported automatically shortly after opening the inbox. Set it to `true` to restore broad idle module prewarming. `web.prefetch.enabled` remains the master speculation control; reader catalog and mail-header prefetch retain their existing behavior. Full service-worker offline caching is configured separately.


## Folder view defaults and policies

<a id="mail.messageListPreviewLines"></a>
`mail.messageListPreviewLines` supports global, domain and user defaults and administrator locks.

<a id="mail.messageListColumns"></a>
`mail.messageListColumns` supports global, domain and user defaults and administrator locks.

<a id="mail.messageListFilter"></a>
`mail.messageListFilter` supports global, domain and user defaults and administrator locks.

<a id="mail.messageListFilterQuery"></a>
`mail.messageListFilterQuery` supports global, domain and user defaults and administrator locks.

<a id="mail.messageListFont"></a>
`mail.messageListFont` supports global, domain and user defaults and administrator locks.

<a id="mail.messageListFontSize"></a>
`mail.messageListFontSize` supports global, domain and user defaults and administrator locks.

<a id="mail.messageListRowSpacing"></a>
`mail.messageListRowSpacing` supports global, domain and user defaults and administrator locks.

<a id="mail.messageListHighlight"></a>
`mail.messageListHighlight` supports global, domain and user defaults and administrator locks.

<a id="mail.readingPane"></a>
`mail.readingPane` supports global, domain and user defaults and administrator locks.

<a id="mail.messageListWidth"></a>
`mail.messageListWidth` supports global, domain and user defaults and administrator locks.

<a id="mail.messageListHeight"></a>
`mail.messageListHeight` supports global, domain and user defaults and administrator locks.

<a id="folders.userSectionCollapsible"></a>
`folders.userSectionCollapsible` supports global, domain and user defaults and administrator locks.

<a id="mail.messageListColumnWidth.sender"></a>
`mail.messageListColumnWidth.sender` supports global, domain and user defaults and administrator locks.

<a id="mail.messageListColumnWidth.subject"></a>
`mail.messageListColumnWidth.subject` supports global, domain and user defaults and administrator locks.

<a id="mail.messageListColumnWidth.received"></a>
`mail.messageListColumnWidth.received` supports global, domain and user defaults and administrator locks.

<a id="mail.messageListColumnWidth.sent"></a>
`mail.messageListColumnWidth.sent` supports global, domain and user defaults and administrator locks.

<a id="mail.messageListColumnWidth.to"></a>
`mail.messageListColumnWidth.to` supports global, domain and user defaults and administrator locks.

<a id="mail.messageListColumnWidth.size"></a>
`mail.messageListColumnWidth.size` supports global, domain and user defaults and administrator locks.

<a id="mail.messageListColumnWidth.importance"></a>
`mail.messageListColumnWidth.importance` supports global, domain and user defaults and administrator locks.

Remove `view` from `properties.folder.overrides.allowed` to disable folder-specific view overrides. Existing saved values are retained but ignored. Preview counts are bounded to 0–5; column widths to 64–800 pixels; font sizes to 11–24 pixels. Automatic archiving uses the existing `retention.user.*` policy and scheduled job, with account retention settings and per-folder archive defaults.

## Personal assistant instructions, tools and prompt rules

These settings use server, domain and user scope with administrator defaults and locks. They remain below the configured provider, capability grants, consent and data-sharing ceilings. See [AI assistant policies](/admin/ai-assistant#user-assistant-policies-and-reviewed-tools) for behavior and limits. Mutations require human review; prompt triggers never apply them automatically.

| Key | Type and default | Behavior |
| --- | --- | --- |
| <a id="assistant.instructions"></a>`assistant.instructions` | Text, up to 8,000 characters; empty | Personal answer and workflow instructions. |
| <a id="assistant.archiveInstructions"></a>`assistant.archiveInstructions` | Text, up to 8,000 characters; empty | General instructions for the AI context Smart Archive strategy. |
| <a id="assistant.includeMessageContext"></a>`assistant.includeMessageContext` | Boolean; `true` | Allow selected subjects, senders and previews as assistant context. This workspace does not share bodies or attachments. |
| <a id="assistant.contextLimit"></a>`assistant.contextLimit` | Integer 1–50; `10` | Maximum message previews per request. |
| <a id="assistant.historyLimit"></a>`assistant.historyLimit` | Integer 0–30; `12` | Previous turns from the same single account/folder boundary; zero disables history. |
| <a id="assistant.allowSearch"></a>`assistant.allowSearch` | Boolean; `true` | Offer reviewed search, opening messages and listing folders. |
| <a id="assistant.allowArchive"></a>`assistant.allowArchive` | Boolean; `false` | Offer reviewed archive actions and AI context Smart Archive. AI suggestions always require destination review. |
| <a id="assistant.allowSettings"></a>`assistant.allowSettings` | Boolean; `false` | Permit reviewed changes to allowlisted reading, appearance and Smart Archive keys. Cannot change assistant grants or security policy. |
| <a id="assistant.allowIndexing"></a>`assistant.allowIndexing` | Boolean; `false` | Permit own-account index status and rebuild in engine mode, enforced on the server. |
| <a id="assistant.allowTriggers"></a>`assistant.allowTriggers` | Boolean; `false` | Permit enabled manual and incoming-mail prompt triggers while the assistant workspace is open. |
| <a id="assistant.archiveRules"></a>`assistant.archiveRules` | List, up to 32 rules; `[]` | Unique IDs, explicit enablement, all/sender/domain matching, a bounded pattern and up to 4,000 characters of instructions. Matching enabled rules apply in order. |
| <a id="assistant.triggers"></a>`assistant.triggers` | List, up to 20 rules; `[]` | Unique IDs, enablement, name, manual/incoming event, prompt and cooldown of 1–10,080 minutes. Editors create disabled rules. Busy arrivals are skipped; there is no server-side schedule. |

Assistant workspace sidebar preferences use the same user and administrator policy model. Provider and capability availability remain a ceiling.

| Key | Default | Behavior |
| --- | --- | --- |
| <a id="views.assistant.visibility"></a>`views.assistant.visibility` | `visible` | Choose visible, hidden or only when notable. |
| <a id="views.assistant.name"></a>`views.assistant.name` | Empty | Custom sidebar name; empty uses the translated default. |
| <a id="views.assistant.showCount"></a>`views.assistant.showCount` | `true` | Show the notable-item count beside the name. |

## Assistant chat and agent policies

All limits below are application quotas, independent of provider plan limits. Five-hour windows are fixed epoch windows; weekly budgets reset Monday at 00:00 UTC. Tokens include input and output; active requests reserve a conservative maximum before dispatch. Successful provider-reported usage refunds unused reservations. Missing usage and abandoned streams retain conservative reservations.

| Key | Default | Scope | Behavior |
| --- | --- | --- | --- |
| <a id="assistant.limits"></a>`assistant.limits` | Unlimited request/token windows; 16,000 maximum output tokens | Server, domain, administrator-selected user | Requests/minute, requests/five hours, requests/week, tokens/five hours, tokens/week, maximum output. Both user and assigned profile budgets must admit each request. |
| <a id="assistant.streaming"></a>`assistant.streaming` | `true` | Server, domain, user | Chat/agent preference, subject to effective administrator policy. |
| <a id="assistant.chatHistory"></a>`assistant.chatHistory` | `true` | Server, domain, user | Chat/agent preference, subject to effective administrator policy. |
| <a id="assistant.chatHistoryDays"></a>`assistant.chatHistoryDays` | `30` | Server, domain, user | Chat/agent preference, subject to effective administrator policy. |
| <a id="assistant.maxChatTabs"></a>`assistant.maxChatTabs` | `8` | Server, domain, user | Chat/agent preference, subject to effective administrator policy. |
| <a id="assistant.allowDictation"></a>`assistant.allowDictation` | `true` | Server, domain, user | Chat/agent preference, subject to effective administrator policy. |
| <a id="assistant.allowFloating"></a>`assistant.allowFloating` | `true` | Server, domain, user | Chat/agent preference, subject to effective administrator policy. |
| <a id="assistant.agentMode"></a>`assistant.agentMode` | `true` | Server, domain, user | Agent execution preference; selected chat configurations and administrator locks can disable it. |
| <a id="assistant.agentGoals"></a>`assistant.agentGoals` | `true` | Server, domain, user | Continue an active goal through bounded model/tool turns, subject to existing permissions. |
| <a id="assistant.agentPersistence"></a>`assistant.agentPersistence` | `true` | Server, domain, user | Save goals and tasks in account-scoped encrypted browser storage; restored work requires Resume. |
| <a id="assistant.activitySummaries"></a>`assistant.activitySummaries` | `true` | Server, domain, user | Show task progress and host-recorded activity summaries; private reasoning is never exposed. |
| <a id="assistant.allowTaskTools"></a>`assistant.allowTaskTools` | `true` | Server, domain, user | Enable local todo planning, dependency chains, updates and goal status without granting mail rights. |
| <a id="assistant.agentGoalMaxTurns"></a>`assistant.agentGoalMaxTurns` | `20` | Server, domain, user | Model turns per goal, from 1 to 100; the separate action-step limit also applies. |
| <a id="assistant.agentGoalMaxRetries"></a>`assistant.agentGoalMaxRetries` | `1` | Server, domain, user | Transient-failure retries per goal, from 0 to 3. |
| <a id="assistant.agentGoalRetentionDays"></a>`assistant.agentGoalRetentionDays` | `30` | Server, domain, user | Encrypted goal retention, from 1 to 3,650 days. |
| <a id="assistant.configurations"></a>`assistant.configurations` | `[]` | Server, domain, user | Up to 20 custom named modes, personalities, instructions and requested tool policies. Tool requests intersect the effective grants; they cannot grant rights or reassign the provider. |
| <a id="assistant.activeConfiguration"></a>`assistant.activeConfiguration` | `preset:triage` | Server, domain, user | Select Chat, Triage, Drafting, Research, Organizing or a custom configuration. Unknown IDs fall back to Triage. |
| <a id="assistant.skipConfirmations"></a>`assistant.skipConfirmations` | `false` | Server, domain, user | Chat/agent preference, subject to effective administrator policy. |
| <a id="assistant.allowBypass"></a>`assistant.allowBypass` | `false` | Server, domain, administrator-selected user | Administrator ceiling; ordinary access rights always apply. |
| <a id="assistant.allowDestructive"></a>`assistant.allowDestructive` | `false` | Server, domain, administrator-selected user | Administrator ceiling; ordinary access rights always apply. |
| <a id="assistant.allowDelete"></a>`assistant.allowDelete` | `false` | Server, domain, user | Chat/agent preference, subject to effective administrator policy. |
| <a id="assistant.allowOrganize"></a>`assistant.allowOrganize` | `false` | Server, domain, user | Chat/agent preference, subject to effective administrator policy. |
| <a id="assistant.allowUnsubscribe"></a>`assistant.allowUnsubscribe` | `false` | Server, domain, user | Chat/agent preference, subject to effective administrator policy. |
| <a id="assistant.agentMaxSteps"></a>`assistant.agentMaxSteps` | `5` | Server, domain, user | Chat/agent preference, subject to effective administrator policy. |

<a id="assistant.allowDraft"></a>**`assistant.allowDraft`** — default `true`; server, domain and user scope. Subject to effective capability and mailbox rights.

<a id="assistant.allowOutbox"></a>**`assistant.allowOutbox`** — default `true`; server, domain and user scope. Subject to effective capability and mailbox rights.

<a id="assistant.allowReadBody"></a>**`assistant.allowReadBody`** — default `false`; server, domain and user scope. Subject to effective capability and mailbox rights.

<a id="assistant.autoTranslateMessages"></a>**`assistant.autoTranslateMessages`** defaults to `false` and supports server, domain and user policy. The user must opt in under **AI assistant → Chat and privacy**. When the assistant and message text sharing are enabled, opening a message sends its subject and text to the configured provider for translation into the app language. Administrators can lock this setting off. Manual translation remains available from the viewer’s **More actions** menu under the same sharing permissions.

## Message lists and action preferences

These settings support global, domain and user defaults with administrator locks. Cached headers remain bound to the authenticated mailbox and storage authority; body persistence is configured separately and remains opt-in.

| Key | Type and default | Behavior |
| --- | --- | --- |
| <a id="mail.cache.persistLists"></a>`mail.cache.persistLists` | Boolean; `true` | Persist encrypted browser message-list header records for faster reopening. |
| <a id="mail.cache.listRetentionSeconds"></a>`mail.cache.listRetentionSeconds` | Integer 3,600–94,608,000; `2592000` | Retain message-list records for thirty days by default, up to three years. |
| <a id="mail.cache.deltaUpdates"></a>`mail.cache.deltaUpdates` | Boolean; `true` | Reconcile cached lists with deltas, falling back to a complete query when necessary. |
| <a id="ui.contextMenus"></a>`ui.contextMenus` | Ordered list, up to 256 entries; `[]` | Sparse `show:family/item` and `hide:family/item` overrides. Existing authorization and feature checks always apply. |
| <a id="mail.bulkActions"></a>`mail.bulkActions` | Ordered list, up to 19 entries | Place commands in `quick:` or `more:`; omitted commands are hidden. Whole-folder presets are omitted by default. |
| <a id="mail.selectAllMode"></a>`mail.selectAllMode` | Enum; `context` | Route Ctrl+A to context, list, message body or native browser selection. Editable fields retain native text selection. |
| <a id="mail.selectAllPreferHovered"></a>`mail.selectAllPreferHovered` | Boolean; `true` | Prefer the hovered mail surface in context mode. |

## Smart Archive history and explicit rules

| Key | Type and default | Behavior |
| --- | --- | --- |
| <a id="mail.smartArchive.rules"></a>`mail.smartArchive.rules` | Ordered rules, up to 100; `[]` | First matching enabled literal sender/domain/subject/complete-body rule wins. Each rule binds its account and storage authority and can archive or skip. Remembering requires explicit user choice. |
| <a id="mail.smartArchive.historyDays"></a>`mail.smartArchive.historyDays` | Integer 0–36,500; `0` | History age per eligible folder; zero includes every date. The existing history limit defaults to 1,000 records per folder and accepts 10–100,000. Incomplete scans require review. |

See [interface action preferences](/admin/interface-action-preferences) for context menu paths, action layouts and Smart Archive history and review behavior.
