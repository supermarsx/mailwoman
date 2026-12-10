# Linked mailbox request routing

When a linked mailbox is open, `apiFetch` uses the selected mailbox for
mailbox-scoped requests and the sign-in account for primary-scoped requests.
The shared contract is `apps/web/src/api/linked-scope.json`. The client reads it
in `linkedAccountRouting.ts`, and the server includes it in
`crates/mw-server/src/linked_accounts/scope.rs`.

| Scope | Routing | Examples |
| --- | --- | --- |
| `mailbox` | `apiFetch` attaches `x-mailwoman-link` for the selected linked mailbox. The handler resolves the linked session. | JMAP, drafts, identities and signatures, retention rules, list unsubscribe |
| `primary` | The request uses the sign-in session without a link selector. | Linked account management, sign-out, analytics consent |
| `public` | The request carries no selector and the endpoint requires no session. | Public configuration, sign-in challenge |
| `signed` | The URL token authorizes the request. | Signed remote-content URLs |
| Unlisted | The client throws `LinkedContextUnsupportedError` before sending an app-server request in linked context. | Password changes, session management, zero-access pairing |

The server accepts a link selector only on `mailbox` routes. It returns 403
`linkedContextUnsupported` for a selector on another route, and 400
`invalidLinkedContext` for malformed or duplicate selectors. A rule matches
an exact path or a prefix followed by an exact count of non-empty segments.
An optional `suffix` requires the final segment to equal that value. In the
client, a `mailbox` rule takes precedence when scopes overlap. The manifest's
`refused` list documents intentional exclusions and grants no access.

## Downloads and explicit mailbox targets

For a browser navigation to an unsigned, cookie-authenticated GET resource,
build the URL with `linkedResourceUrl`. It adds `?mwLink=` only for
same-server routes marked `resource: true`, such as attachment downloads and
folder ZIP exports. For downloads through `apiFetch`, the client checks that
the query selector matches the intended mailbox and converts it to the
header. The server rejects a query selector paired with a selector header or
an Authorization header. Page-held `blob:` and `data:` URLs use local bytes
and bypass app-server routing.

Use the default selected context for ordinary operations. `mailboxContext`
is reserved for discovery probes (`/api/me`, `/jmap/session`, and
`/.well-known/jmap`). `mailboxTarget` addresses a verified mailbox without
changing the visible selection. That option has a separate method-and-path
allowlist in `http.ts` and sends the captured account ID and storage
authority. The client discards in-flight responses when their mailbox context
or captured authority changes.

## Updating the contract

1. Choose the scope in `linked-scope.json`. For a mailbox route, resolve
   server authority through `authed` or a handler helper that uses it. Derive
   the account from that authority and validate any account IDs supplied by
   the client.
2. Add path-matching cases in `linked-scope.cases.json`, including nearby
   paths that should remain out of scope. Both the TypeScript and Rust
   matcher tests read these cases.
3. Exercise the request through the client and the server. In `apps/web`,
   run `pnpm test src/api/linkedAccountRouting.test.ts src/api/http.linked.test.ts`
   for classification and transport. For server isolation, start with
   `cargo test -p mw-server --test t87_linked_scope -- --test-threads=1`.
   The server suite checks linked versus primary behavior and verifies that a
   JMAP request cannot name another account.
