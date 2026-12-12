# Unsigned portable Mailwoman preview

The server archive includes `mailwoman`, the `mw-render` preview worker, the
real webmail/admin frontend in `web/`, and `mailwoman-admin`. The smaller admin
archive contains only the remote client and does not need a local Mailwoman
server or database. The archives have SHA-256 files; these check integrity, not
publisher identity. There is no installer, notarization, or auto-update.

## Run a server

From the extracted archive, on a machine matching the OS and architecture:

```sh
MW_RENDER_JAIL=strict ./mailwoman serve --bind 127.0.0.1:8080 --web-dir ./web
```

On Windows PowerShell, use `$env:MW_RENDER_JAIL = 'strict'` and
`.\mailwoman.exe serve --bind 127.0.0.1:8080 --web-dir .\web`.
Configure your database, upstream mail service and TLS reverse proxy as described
in the deployment docs before accepting traffic. Keep the executable and
`mw-render` together. Linux is the platform with kernel-isolated rendering.
On Windows and macOS, keep strict mode set: rendering that requires isolation
is unavailable rather than falling back to an unsandboxed worker. Do not
treat the three platforms as equivalent for attachment preview support.

`mailwoman admin` continues to provide local server-side maintenance and
bootstrap tasks. It is not the remote client.

## Connect from another machine

Use the full admin URL including the configured admin and deployment path, with
an HTTPS certificate trusted by the client. The client uses existing admin
credentials, existing admin permissions, and the server's authentication policy.
It supports password login with optional TOTP, not passkeys, SSO or interactive
sign-in challenges; use the browser console for those and for administrative
writes. The client reads your password and then (only if required) the TOTP
from stdin, refuses an echoing terminal as input, and keeps the session only in
memory until it signs out. Never put credentials on the command line.

For example, in Bash (omit entering the second value if TOTP is not enabled):

```bash
read -rs -p 'Admin password: ' mw_pw; printf '\n'
read -rs -p 'TOTP (if enabled): ' mw_otp; printf '\n'
printf '%s\n%s\n' "$mw_pw" "$mw_otp" |
  ./mailwoman-admin --admin-url https://mail.example/control --username operator \
    --credentials-stdin whoami
unset mw_pw mw_otp
```

Available reads: `whoami`, `capabilities`, `users`, `domains`, `audit`.
Output is JSON and may contain private administrative data. Use a least-privilege
admin account and avoid storing output where others can read it.
