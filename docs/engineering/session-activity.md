# Foreground session activity

The mailbox reports genuine foreground interaction through the ordinary
authenticated action WebSocket when enabled and available. It retains the
existing HTTP fallback and the existing thirty-second interaction throttle.
Socket pings, reconnects, background requests and hidden tabs do not count as
foreground activity. Native bearer clients keep their HTTP authentication flow.

`POST /api/account/session/activity` derives the session from current server
authentication. It accepts no authoritative session ID or client timestamp.
Every action frame passes the same fresh session, linked-context, revocation,
idle, absolute-lifetime, Origin and CSRF checks as the original request handler.
For a selected linked mailbox it updates the owned parent, source and context
clocks through the existing linked authority operation.

A successful WebSocket response is `{ "ok": true, "cookieRefreshRequired": true }`.
It never carries `Set-Cookie`, changes the primary browser identity or retires
concurrent mailbox actions. A successful ordinary HTTP activity response still
sets the original mailbox and CSRF cookies, and additionally reports their
`cookieMaxAgeSecs`.

`POST /api/account/session/cookies` is a separate HTTP-only completion control.
It authenticates the current browser session and reads its persisted remaining
idle/absolute lifetime. It returns both existing cookies and `cookieMaxAgeSecs`,
without recording activity or extending either deadline. Bearer authentication
never receives browser cookies. Socket dispatch explicitly refuses this route.

The client initializes its cookie lease on a real foreground activity once per
authentication/action-socket generation. Later activity uses only the socket
until the last cookie lease has at most sixty seconds remaining. Cookie refresh
has no background timer; short administrator lifetimes can require more frequent
completion while the user is active. Account changes invalidate the lease and
abort pending completion. An uncertain sent action is never replayed through HTTP.

Existing account-scoped `Session` state notifications include genuine
`last_activity` changes. They exclude background request `last_seen` changes,
so refreshing the session list cannot trigger its own refresh loop.
