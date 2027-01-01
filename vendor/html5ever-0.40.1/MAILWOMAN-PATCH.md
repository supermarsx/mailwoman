# html5ever 0.40.1

The source comes from the [crates.io release](https://crates.io/crates/html5ever/0.40.1)
at [upstream commit d7232d7](https://github.com/servo/html5ever/tree/d7232d746d3112f08926d169591576bd12fe2fdf/html5ever).
The crate archive has SHA-256 `456a1a377e608e555d22ddab27ac0114bc7a7b4199078108e34c2aeae6c9b130`.
The original MIT and Apache 2.0 licenses are included. Only library sources are
vendored. The normalized manifest omits example, test, benchmark and dev dependency entries.

Mailwoman changes only `src/serialize/mod.rs` in the library. When serializing
sanitized HTML, searching the whole remaining string for a delimiter at every
ampersand or UTF-8 C2 byte takes quadratic time. Cache the delimiter until
consumed so each scan covers each byte at most once. Escaping rules are unchanged.

Remove the Cargo patches when a release compatible with ammonia has a linear
serializer. Verify with the mw-sanitize escaping regression and mw-server's
`large_html_signature_respects_byte_limits_and_preserves_embedded_logos` test.
