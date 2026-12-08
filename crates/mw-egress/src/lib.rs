//! Deny-by-default outbound egress: the SSRF address policy, one-shot DNS
//! resolution with a **pinned** connect, and the hardened per-hop fetch.
//!
//! # Why this is a crate (t22-e6)
//! This code was written for, and lived inside, `mw-server`'s image proxy
//! (`crate::image_proxy`, t16 26.16 DQ3, hardened again in 26.17/26.18/26.19). It
//! was `pub(crate)`, which is precisely why the *other* egress surfaces in this
//! workspace — autoconfig discovery, the VKS/WKD key lookups — could not reuse it:
//! they cannot depend on `mw-server`. Lifting it here is a **move, not a rewrite**;
//! the behaviour is unchanged and the tests that proved it moved with it.
//!
//! This crate depends on nothing else in the workspace, so any crate may use it.
//!
//! # The policy
//!   * scheme ∈ {`http`,`https`} only; URLs carrying credentials are refused;
//!   * DNS is resolved **once, by us**, and the fetch is PINNED to the resolved IP
//!     (reqwest `resolve`) so a name cannot rebind to a new address between our
//!     check and the connect (anti-DNS-rebinding). The client also sets `no_proxy`
//!     — an ambient `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY` would otherwise hand the
//!     HOSTNAME to a proxy that resolves it itself, bypassing the pin
//!     ([`harden_client`]);
//!   * every resolved address is checked against [`ip_allowed`] — loopback,
//!     private, link-local (incl. the `169.254.169.254` cloud-metadata address),
//!     CGNAT, unique-local/link-local IPv6, multicast, unspecified and reserved
//!     ranges are REFUSED; IPv4-mapped IPv6 is unwrapped and re-checked, and the
//!     transitional NAT64/6to4/Teredo/ISATAP embeddings are decoded and re-checked;
//!   * redirects are NOT auto-followed — each hop's `Location` is re-parsed and
//!     re-validated through the same gate (a redirect to a private target is
//!     refused);
//!   * hard caps bound response size and the per-request timeout;
//!   * the request originates here with a normalized `User-Agent` and no forwarded
//!     `Cookie`/`Referer`/`Authorization`.
//!
//! # What this crate does NOT do
//! It does not bound *how often* a caller fetches, it does not cache, and it does
//! not re-encode what it returns. Those belong to the caller (the image proxy keeps
//! its own concurrency limiter, per-account token bucket, content-hash cache and
//! wasm media jail). A new caller that fetches attacker-influenceable URLs is
//! responsible for its own rate bound.
//!
//! # The two entry points that carry the gate
//! [`fetch_remote_accepting`] (and [`fetch_url_hardened`], its string-error
//! wrapper) run the full loop: validate → resolve → pin → fetch → re-validate every
//! redirect. The lower-level pieces ([`Target`], [`fetch_hop`], [`harden_client`])
//! are public because a transport that tunnels this fetch through an operator
//! proxy has to re-enter the loop itself — **but constructing a [`Target`] by hand
//! bypasses [`validate_and_resolve`], so any caller that does so owns the
//! [`ip_allowed`] check.**

/// Operator-configured upstream egress proxies (t22-e11). The transport that
/// tunnels the fetch above through an HTTP `CONNECT` or SOCKS5 proxy **without ever
/// handing the proxy a hostname to resolve** — see the module docs for the threat
/// model, the residual it cannot close, and the deliberate origin/proxy asymmetry.
mod api;
mod plugin_http;
pub use api::{ApiMethod, AuthorizedApi};
pub use plugin_http::{PluginConnection, PluginHttp};
mod response_metadata;
mod tls_binding;
pub use response_metadata::{
    ActiveSyncHeaders, CacheHeaders, ResponseHead, ResponseMetadata, ResponseProgress,
};
pub mod proxy;

/// Traffic classes (t32 e31b): what an outbound request is for, which decides the
/// route that carries it and whether the internal allowlist applies.
pub mod class;

/// The audited internal-destination allowlist for the `webhooks` and `siem`
/// classes (t32 e31b, M11).
pub mod allow;

/// The egress plan: the operator's routes by scope and class plus the internal
/// allowlist, installed process-wide, and the class-aware send that consumes it
/// (t32 e31b).
pub mod plan;
/// Per-fetch time and redirect bounds (t56).
mod timeouts;
pub(crate) use timeouts::Timed;
pub use timeouts::{FetchTimeouts, TimeoutPhase, TimeoutReport};

pub use allow::{AllowDestination, AllowEntry, InternalAllowList};
pub use class::TrafficClass;
pub use plan::{EgressPlan, PlanRoute, Request, RouteScope};

use std::fmt;
use std::net::{IpAddr, Ipv4Addr, Ipv6Addr, SocketAddr};
use std::time::Duration;

use reqwest::header;

// ── fetch caps ───────────────────────────────────────────────────────────────

/// Max bytes accepted from an upstream response (post-transfer-decoding). A hard
/// backstop against decompression/size bombs, enforced while streaming; a caller
/// that decodes what it fetched caps decode separately.
pub const MAX_IMAGE_BYTES: usize = 8 * 1024 * 1024;
/// The hard ceiling for a bulk [`Download`] (t96): a whole data file such as a
/// country database, which is larger than any image. Only a request that declares
/// itself a download, for the [`TrafficClass::GeoipDatabase`] class, gets it.
pub const MAX_DOWNLOAD_BYTES: usize = 256 * 1024 * 1024;
/// Per-request upstream timeout (applies to each redirect hop independently).
pub const FETCH_TIMEOUT: Duration = Duration::from_secs(10);
/// Maximum redirect hops followed (each re-validated); more → refuse.
pub const MAX_REDIRECTS: usize = 4;
/// Normalized outbound User-Agent; the reader's real UA is never forwarded.
pub const PROXY_UA: &str = "Mailwoman-Image-Proxy";

// ── SSRF refusal taxonomy ──────────────────────────────────────────────────────

/// Why a fetch was refused. A caller that serves HTTP maps these to a client error
/// or bad-gateway — a request never reveals internal reachability beyond a coarse
/// status + reason.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Refusal {
    /// Malformed URL / non-http(s) scheme / credentials in URL / missing host.
    BadRequest(&'static str),
    /// The (only, or every resolved) target address is in a blocked range — the
    /// SSRF gate. Deliberately coarse: it does not distinguish "private" from
    /// "does not resolve".
    Blocked,
    /// Upstream too slow (per-hop timeout).
    Timeout,
    /// Upstream answered with a non-success status. Carries the code, because the
    /// distinction is user-visible for some callers and cannot be invented back
    /// later: `mw-crypto`'s VKS/WKD lookup renders **404 as "no key published for
    /// that lookup"** and anything else as "the keyserver failed". Collapsing both
    /// into [`Refusal::Upstream`] turned "this person has no published key" into
    /// "something is broken" — a regression in text a user reads, caused by a
    /// security improvement (t22-e9).
    ///
    /// **Who may see the code is deliberately asymmetric.** `mw-crypto` needs it;
    /// `mw-server::image_proxy` must **not** forward it, and its arm discards it, or
    /// an image request becomes a reachability oracle for internal URLs through the
    /// one endpoint designed to reveal nothing — quietly undoing
    /// [`Refusal::Blocked`]'s deliberate coarseness. That asymmetry is why the
    /// status rides on the variant instead of being decided in this crate.
    ///
    /// A caller that does not care can treat this exactly like
    /// [`Refusal::Upstream`]; [`Refusal::is_upstream_failure`] covers both.
    Status(u16),
    /// Upstream transport failure / too many redirects. **Not** a non-success
    /// status — that is [`Refusal::Status`].
    Upstream,
    /// Upstream body exceeded [`MAX_IMAGE_BYTES`].
    TooLarge,
}

impl Refusal {
    /// Whether this is "the far end did not give us the bytes" — a transport failure
    /// or a non-success status — as opposed to a refusal by our own policy.
    ///
    /// Exists so the [`Refusal::Status`] split does not force every caller that only
    /// wanted "upstream broke" to grow a second arm and get the split subtly wrong.
    pub fn is_upstream_failure(&self) -> bool {
        matches!(self, Refusal::Upstream | Refusal::Status(_))
    }

    /// The upstream HTTP status, when there was one.
    pub fn status(&self) -> Option<u16> {
        match self {
            Refusal::Status(code) => Some(*code),
            _ => None,
        }
    }
}

// ── IP egress policy (DQ3) ─────────────────────────────────────────────────────

/// Whether an address is a permitted egress target: only globally-routable unicast.
/// Deny-by-default — anything loopback/private/link-local/ULA/multicast/reserved/
/// unspecified (incl. the cloud-metadata `169.254.169.254`) is refused. IPv4-mapped
/// IPv6 is unwrapped so `::ffff:127.0.0.1` cannot smuggle a loopback target.
///
/// Public so a second egress surface (the ManageSieve caller) can reuse this
/// classification — while applying its own, deliberately narrower policy.
pub fn ip_allowed(ip: &IpAddr) -> bool {
    match ip {
        IpAddr::V4(v4) => ipv4_allowed(v4),
        IpAddr::V6(v6) => {
            // Handle the v6-native specials FIRST: `::1`/`::` fall inside the
            // IPv4-compatible `::/96` block, so unwrapping them via `to_ipv4()`
            // before this check would route loopback/unspecified through the
            // permissive IPv4 path.
            if v6.is_loopback() || v6.is_unspecified() || v6.is_multicast() {
                return false;
            }
            // Unwrap IPv4-mapped (`::ffff:a.b.c.d`) and the deprecated IPv4-compatible
            // (`::a.b.c.d`) embeddings and re-check as IPv4, so e.g.
            // `::ffff:127.0.0.1` / `::7f00:1` cannot smuggle a loopback target.
            if let Some(v4) = v6.to_ipv4() {
                return ipv4_allowed(&v4);
            }
            ipv6_allowed(v6)
        }
    }
}

/// The IPv4 half of [`ip_allowed`].
pub fn ipv4_allowed(ip: &Ipv4Addr) -> bool {
    if ip.is_loopback()          // 127.0.0.0/8
        || ip.is_private()       // 10/8, 172.16/12, 192.168/16
        || ip.is_link_local()    // 169.254/16 (incl. 169.254.169.254 metadata)
        || ip.is_unspecified()   // 0.0.0.0
        || ip.is_broadcast()     // 255.255.255.255
        || ip.is_multicast()     // 224/4
        || ip.is_documentation()
    // 192.0.2/24, 198.51.100/24, 203.0.113/24
    {
        return false;
    }
    let o = ip.octets();
    // CGNAT 100.64.0.0/10.
    if o[0] == 100 && (o[1] & 0xc0) == 0x40 {
        return false;
    }
    // Benchmarking 198.18.0.0/15.
    if o[0] == 198 && (o[1] & 0xfe) == 18 {
        return false;
    }
    // Reserved 240.0.0.0/4 (excludes the already-rejected 255.255.255.255).
    if o[0] >= 240 {
        return false;
    }
    // IETF protocol assignments 192.0.0.0/24 (incl. 192.0.0.0/29 etc).
    if o[0] == 192 && o[1] == 0 && o[2] == 0 {
        return false;
    }
    true
}

/// The IPv6 half of [`ip_allowed`] (IPv4-mapped/compat forms are unwrapped by
/// [`ip_allowed`] before this is reached).
pub fn ipv6_allowed(ip: &Ipv6Addr) -> bool {
    if ip.is_loopback() || ip.is_unspecified() || ip.is_multicast() {
        return false;
    }
    let seg = ip.segments();
    // Unique-local fc00::/7.
    if (seg[0] & 0xfe00) == 0xfc00 {
        return false;
    }
    // Link-local fe80::/10.
    if (seg[0] & 0xffc0) == 0xfe80 {
        return false;
    }
    // Documentation 2001:db8::/32.
    if seg[0] == 0x2001 && seg[1] == 0x0db8 {
        return false;
    }
    // NAT64 / 6to4 / Teredo / ISATAP carry one (or, for Teredo, two) routable IPv4
    // address(es) embedded in the v6 address; decode EACH and apply the IPv4 egress
    // policy, so a private/metadata v4 cannot be smuggled past the v6 gate as e.g.
    // `64:ff9b::7f00:1` (127.0.0.1) or a Teredo-mapped `169.254.169.254`. Refuse if
    // ANY embedded v4 is disallowed (fail-safe). (IPv4-mapped/compat `::ffff:a.b.c.d`
    // / `::a.b.c.d` are already unwrapped upstream by `ip_allowed` via
    // `Ipv6Addr::to_ipv4`.)
    for v4 in embedded_ipv4s(ip) {
        if !ipv4_allowed(&v4) {
            return false;
        }
    }
    true
}

/// Decode EVERY routable IPv4 address embedded in a transitional IPv6 address and
/// return them for a caller to re-apply the IPv4 egress policy to EACH. Covers:
///   * **NAT64** well-known prefix `64:ff9b::/96` — v4 in the last 32 bits;
///   * **6to4** `2002::/16` — v4 in bits 16..48;
///   * **Teredo** `2001:0000::/32` — the Teredo *server* v4 (bits 32..64, plain) AND
///     the mapped *client* v4 (bits 96..128, obfuscated by XOR with `0xffffffff`);
///   * **ISATAP** interface-ID `::0:5efe:a.b.c.d` / `::200:5efe:a.b.c.d` — v4 in the
///     last 32 bits (under any routing prefix; the link-local `fe80::5efe:*` form is
///     already refused by the `fe80::/10` check before this is reached).
///
/// The forms have distinct prefixes, so at most one matches (early return); Teredo
/// contributes two addresses. Returns an empty `Vec` for a non-transitional address.
///
/// **NAT64 network-specific prefixes (RFC 6052 NSP) are deliberately NOT decoded:**
/// the prefix length (/32…/96) and the v4 byte positions are site configuration, so
/// without the deployment's NSP an address cannot be known to be NAT64 or where its
/// embedded v4 sits — genuinely undecidable here. The well-known prefix is covered;
/// an NSP deployment supplies its own egress ACL. Public so the Sieve caller can
/// unwrap the same forms under its narrower policy.
pub fn embedded_ipv4s(ip: &Ipv6Addr) -> Vec<Ipv4Addr> {
    let seg = ip.segments();
    // NAT64 well-known prefix 64:ff9b::/96 — v4 is the last 32 bits.
    if seg[0] == 0x0064
        && seg[1] == 0xff9b
        && seg[2] == 0
        && seg[3] == 0
        && seg[4] == 0
        && seg[5] == 0
    {
        return vec![v4_from_segments(seg[6], seg[7])];
    }
    // 6to4 2002::/16 — v4 is bits 16..48 (segments 1 and 2).
    if seg[0] == 0x2002 {
        return vec![v4_from_segments(seg[1], seg[2])];
    }
    // Teredo 2001:0000::/32 — segs[2..4] = Teredo server v4 (plain); segs[6..8] =
    // mapped client v4, obfuscated by XOR with 0xffffffff. Re-check both.
    if seg[0] == 0x2001 && seg[1] == 0x0000 {
        return vec![
            v4_from_segments(seg[2], seg[3]),
            v4_from_segments(seg[6] ^ 0xffff, seg[7] ^ 0xffff),
        ];
    }
    // ISATAP interface identifier `…:{0000,0200}:5efe:a.b.c.d` — segs[4] ∈
    // {0x0000,0x0200}, segs[5] == 0x5efe, v4 = the last 32 bits. Any routing prefix.
    if seg[5] == 0x5efe && (seg[4] == 0x0000 || seg[4] == 0x0200) {
        return vec![v4_from_segments(seg[6], seg[7])];
    }
    Vec::new()
}

// ── the on-premises profile (t22-e11 for t22-e9) ───────────────────────────────

/// The **permissive** egress profile: private ranges are reachable, but loopback,
/// link-local (including the cloud-metadata address) and every transitional
/// embedding of those remain refused.
///
/// # Why this lives here rather than at each call site
/// A self-hosted deployment legitimately has `autoconfig.corp.internal` or its own
/// ManageSieve server on RFC1918, so those callers need an opt-in that
/// [`ip_allowed`] cannot express. The tempting shape is for each caller to author
/// its own predicate — and that is exactly the failure mode 26.18 spent a tag
/// closing. `mw-server::sieve_sync::sieve_egress_permitted` is already a hand-rolled
/// instance of this policy; an autoconfig copy would be the **third** place someone
/// has to remember when a new transitional embedding is added to [`embedded_ipv4s`].
///
/// Owning it in the crate that owns the decode makes the carve-out an **invariant**
/// rather than a promise repeated at every call site: `169.254.0.0/16`, `fe80::/10` and
/// the NAT64/6to4/Teredo/ISATAP decode paths stay denied **under the opt-in too**,
/// and they stay denied by construction because there is one implementation.
///
/// Callers pass the *name*: `validate_and_resolve_with(url, on_prem_allowed)`.
/// (Collapsing `sieve_egress_permitted` onto this is a 26.21 item, not t22's.)
pub fn on_prem_allowed(ip: &IpAddr) -> bool {
    // Fast path: anything the strict policy already permits is public unicast, which
    // is a subset of what this profile permits.
    if ip_allowed(ip) {
        return true;
    }
    // Otherwise the address is in some range the strict policy blocks (private,
    // loopback, link-local, CGNAT, …). Refuse ONLY loopback and link-local —
    // including `169.254.169.254` — and let the rest through.
    match ip {
        IpAddr::V4(v4) => on_prem_v4_allowed(v4),
        IpAddr::V6(v6) => {
            // AWS IMDS also has a unique-local IPv6 endpoint.
            if v6.segments() == [0xfd00, 0x0ec2, 0, 0, 0, 0, 0, 0x0254] {
                return false;
            }
            if v6.is_loopback() || v6.is_unspecified() || v6.is_multicast() {
                return false;
            }
            // Link-local fe80::/10 stays denied under the opt-in.
            if (v6.segments()[0] & 0xffc0) == 0xfe80 {
                return false;
            }
            // Unwrap IPv4-mapped/compat and apply the same narrow rule, so
            // `::ffff:169.254.169.254` cannot smuggle metadata past the opt-in.
            if let Some(v4) = v6.to_ipv4() {
                return on_prem_v4_allowed(&v4);
            }
            // Every transitional embedding is decoded by the SAME function the
            // strict policy uses, and ANY embedded loopback/link-local v4 refuses.
            // This is the clause that must not be re-authored per caller.
            for v4 in embedded_ipv4s(v6) {
                if !on_prem_v4_allowed(&v4) {
                    return false;
                }
            }
            true
        }
    }
}

/// The IPv4 rule shared by every arm of [`on_prem_allowed`], including the decoded
/// embeddings — one place, so the carve-out cannot drift between them.
fn on_prem_v4_allowed(v4: &Ipv4Addr) -> bool {
    !(v4.is_loopback() || v4.is_link_local() || v4.is_unspecified() || v4.is_multicast())
}

/// An exact, privileged operator-configured mail endpoint may explicitly opt in
/// to private LAN or same-host addresses. Metadata and reserved targets stay denied.
pub fn operator_mail_ip_allowed(ip: &IpAddr, allow_private: bool) -> bool {
    if ip_allowed(ip) {
        return true;
    }
    if !allow_private {
        return false;
    }
    if let IpAddr::V6(v6) = ip
        && let Some(v4) = v6.to_ipv4_mapped()
    {
        return operator_mail_ip_allowed(&IpAddr::V4(v4), true);
    }
    if ip.is_loopback() {
        return true;
    }
    on_prem_allowed(ip)
        && match ip {
            IpAddr::V4(v4) => v4.is_private(),
            IpAddr::V6(v6) => v6.is_unique_local(),
        }
}

/// Reassemble an IPv4 address from the two 16-bit v6 segments that carry it.
fn v4_from_segments(hi: u16, lo: u16) -> Ipv4Addr {
    Ipv4Addr::new(
        (hi >> 8) as u8,
        (hi & 0xff) as u8,
        (lo >> 8) as u8,
        (lo & 0xff) as u8,
    )
}

// ── validate + resolve (the SSRF gate) ─────────────────────────────────────────

/// A validated, IP-pinned fetch target.
///
/// The fields are public so a tunnelling transport can re-enter the fetch loop with
/// a target it built itself. **That bypasses [`validate_and_resolve`]**: a
/// hand-built `Target` has passed no gate, and whoever builds one owns the
/// [`ip_allowed`] check on [`Target::addr`]. The gated way to obtain one is
/// [`validate_and_resolve`].
#[derive(Debug)]
pub struct Target {
    /// The full URL to fetch (host unchanged so TLS SNI + Host match).
    pub url: reqwest::Url,
    /// The hostname (for the reqwest `resolve` pin).
    pub host: String,
    /// The single resolved, allowed socket address the fetch is pinned to.
    pub addr: SocketAddr,
}

/// Parse + validate a URL and resolve it to ONE allowed, pinned address. Refuses a
/// non-http(s) scheme, a URL with embedded credentials, a missing host, and any
/// target that resolves only to blocked ranges. DNS is resolved here exactly once;
/// the returned [`Target::addr`] is what the fetch connects to (anti-rebinding).
pub async fn validate_and_resolve(url: reqwest::Url) -> Result<Target, Refusal> {
    validate_and_resolve_with(url, ip_allowed).await
}

/// [`validate_and_resolve`] under a caller-chosen address policy.
///
/// The scheme, credential, host and port checks are **identical and not
/// parameterised** — only the address predicate varies, so an opt-in cannot
/// accidentally widen anything but the address range. Pass [`ip_allowed`] for the
/// strict profile or [`on_prem_allowed`] for the deployment opt-in; authoring a
/// predicate inline is possible but is the thing [`on_prem_allowed`]'s doc comment
/// argues against.
///
/// The fail-safe direction is preserved verbatim: DNS is resolved exactly once here
/// and the returned [`Target::addr`] is what the fetch connects to.
pub async fn validate_and_resolve_with(
    url: reqwest::Url,
    policy: fn(&IpAddr) -> bool,
) -> Result<Target, Refusal> {
    resolve_gated(url, &|_host: &str, _port: u16, ip: &IpAddr| policy(ip)).await
}

/// The address decision of the gate, given the URL's host and port as well as the
/// resolved address. [`validate_and_resolve_with`] passes a predicate over the
/// address alone; the class-aware path ([`plan`]) also needs the host and port to
/// match an internal-allowlist entry.
pub(crate) type AddressGate<'a> = dyn Fn(&str, u16, &IpAddr) -> bool + Send + Sync + 'a;

/// The body of [`validate_and_resolve_with`], with the address decision taken by
/// `gate`. Everything but that decision is identical for every caller.
pub(crate) async fn resolve_gated(
    url: reqwest::Url,
    gate: &AddressGate<'_>,
) -> Result<Target, Refusal> {
    resolve_gated_policy(url, gate, false).await
}

pub(crate) async fn resolve_gated_all(
    url: reqwest::Url,
    gate: &AddressGate<'_>,
) -> Result<Target, Refusal> {
    resolve_gated_policy(url, gate, true).await
}

async fn resolve_gated_policy(
    url: reqwest::Url,
    gate: &AddressGate<'_>,
    all: bool,
) -> Result<Target, Refusal> {
    match url.scheme() {
        "http" | "https" => {}
        _ => return Err(Refusal::BadRequest("only http/https URLs are proxied")),
    }
    // No credentials (DQ3).
    if !url.username().is_empty() || url.password().is_some() {
        return Err(Refusal::BadRequest("credentials in URL are not allowed"));
    }
    let host = url
        .host_str()
        .filter(|h| !h.is_empty())
        .ok_or(Refusal::BadRequest("URL has no host"))?
        .to_string();
    let port = url
        .port_or_known_default()
        .ok_or(Refusal::BadRequest("URL has no port"))?;

    // Resolve ONCE. Pin to the first allowed address; if none is allowed, refuse (a
    // rebinding answer of [public, private] never reaches the private one because we
    // pin to the allowed address).
    //
    // An IP literal never goes to the resolver. `host_str` keeps an IPv6 literal's
    // brackets (`[64:ff9b::808:808]`), which `lookup_host` does not parse as an
    // address and hands to getaddrinfo. Windows' getaddrinfo accepts the bracketed
    // form; glibc and macOS return "name not known". On those platforms every IPv6
    // literal was refused as `Blocked` before `policy` ever saw it — public ones
    // wrongly, and private ones for the wrong reason, so the NAT64/6to4/Teredo/ISATAP
    // decode was never what refused them on the production platform (t24-e10).
    let resolved: Vec<SocketAddr> = match literal_ip(&host) {
        Some(ip) => vec![SocketAddr::new(ip, port)],
        None => tokio::net::lookup_host((host.as_str(), port))
            .await
            .map_err(|_| Refusal::Blocked)?
            .collect(),
    };
    if all
        && resolved
            .iter()
            .any(|address| !gate(&host, port, &address.ip()))
    {
        return Err(Refusal::Blocked);
    }
    let addr = resolved
        .into_iter()
        .find(|a| gate(&host, port, &a.ip()))
        .ok_or(Refusal::Blocked)?;

    Ok(Target { url, host, addr })
}

/// The address a URL host names directly, if it is an IP literal: a dotted IPv4, or
/// an IPv6 in the brackets `Url::host_str` puts around it. `None` for a hostname.
fn literal_ip(host: &str) -> Option<IpAddr> {
    match host.strip_prefix('[').and_then(|h| h.strip_suffix(']')) {
        Some(v6) => v6.parse::<Ipv6Addr>().ok().map(IpAddr::V6),
        None => host.parse::<Ipv4Addr>().ok().map(IpAddr::V4),
    }
}

// ── the pinned single-hop fetch ────────────────────────────────────────────────

/// One hop's result: either a validated body, or a redirect to re-validate.
#[derive(Debug)]
pub enum Hop {
    /// The upstream body, already size-capped.
    Body(Vec<u8>),
    /// The raw `Location` header of a redirect, for the caller to re-validate.
    Redirect(String),
}

/// Apply the pinned-fetch hardening to a client builder: no auto-redirects, the
/// per-hop timeout, the `host → addr` pin, and **no proxy**.
///
/// `.no_proxy()` is what keeps the pin real. `reqwest::Client::builder()` reads
/// `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY` from the process environment by default,
/// and a proxied request is sent to the proxy **by name** (a plain `GET
/// http://host/…` line, or `CONNECT host:443`) — so the proxy performs its own DNS
/// resolution and the `.resolve()` pin above is never consulted. A name that
/// answers with an allowed address at gate time could then be re-resolved by the
/// third party to an internal one, which is precisely the rebinding case the pin
/// exists to close. Refusing every proxy restores it.
///
/// The trade is deliberate and fail-safe: a deployment behind a mandatory egress
/// proxy loses remote images and webcal/ICS import — a visible failure — rather
/// than silently losing the pin. A configured, gate-aware egress proxy is a
/// separate design question and is not answered here.
///
/// Split out of [`fetch_hop`] so a test can hand in a builder that already carries
/// a proxy and assert the hardening still wins (`no_proxy` clears explicitly-set
/// proxies as well as the environment reader).
pub fn harden_client(
    base: reqwest::ClientBuilder,
    host: &str,
    addr: SocketAddr,
) -> reqwest::ClientBuilder {
    base.redirect(reqwest::redirect::Policy::none())
        .timeout(FETCH_TIMEOUT)
        .resolve(host, addr)
        .no_proxy()
}

/// Fetch ONE hop from a pinned target with redirects disabled + size/timeout caps.
/// The reqwest client pins `host → addr`, so even though the URL still names `host`
/// (for TLS/SNI/Host correctness) the connection goes only to the address we
/// validated. No cookie store; no forwarded headers. `accept` is the `Accept`
/// header (the image proxy asks for `image/*`; other reusers pass their own).
pub async fn fetch_hop(target: &Target, accept: &str) -> Result<Hop, Refusal> {
    fetch_hop_as(target, accept, PROXY_UA).await
}

/// [`fetch_hop`] with a caller-chosen `User-Agent`.
///
/// The UA is per call because it is not cosmetic: mail providers key off it on their
/// autodiscovery endpoints, so announcing `Mailwoman-Image-Proxy` to an autoconfig
/// endpoint is wrong in a way that produces support reports nobody can reproduce
/// (t22-e9). It is still a **normalized, caller-declared constant** — the reader's
/// real UA is never forwarded, and no request data reaches this value.
pub async fn fetch_hop_as(target: &Target, accept: &str, user_agent: &str) -> Result<Hop, Refusal> {
    send_hop(
        target,
        &Outgoing {
            response_metadata: None,
            authorized_plugin: None,
            authorized_api: None,
            authorized_dav: None,
            web_push: None,
            accept,
            user_agent,
            body: None,
            response_limit: MAX_IMAGE_BYTES,
            download: None,
            conditional: None,
        },
    )
    .await
}

/// What one request sends, apart from its URL: the same fields on the direct path
/// ([`send_hop`]) and inside a proxy tunnel ([`proxy::http::exchange_with`]), so the
/// two cannot drift.
///
/// `body: None` is a `GET`; `Some` is a `POST` with that content type. Every value
/// is a caller-declared constant or caller-built payload; nothing is forwarded from
/// a reader's request (no cookie, referrer, authorization or browser UA).
#[derive(Clone, Copy)]
pub struct Outgoing<'a> {
    pub response_metadata: Option<&'a ResponseMetadata>,
    pub authorized_plugin: Option<PluginHttp<'a>>,
    pub authorized_api: Option<AuthorizedApi<'a>>,
    pub web_push: Option<WebPushHeaders<'a>>,
    /// Explicit credential-bearing DAV operation; redirects are always refused.
    pub authorized_dav: Option<AuthorizedDav<'a>>,
    /// Maximum response bytes; always bounded by the hard transport ceiling.
    pub response_limit: usize,
    /// The `Accept` header.
    pub accept: &'a str,
    /// The `User-Agent` header.
    pub user_agent: &'a str,
    /// The request body; `None` for `GET`.
    pub body: Option<OutBody<'a>>,
    /// A bulk file download (t96): its own size ceiling, redirect hosts and origin
    /// roots. `None` for every other request.
    pub download: Option<Download<'a>>,
    /// Validators of a copy the caller already holds, sent as `If-None-Match` and
    /// `If-Modified-Since` on a `GET`. A `304` then comes back as
    /// [`Refusal::Status`]`(304)` instead of the redirect refusal it would be
    /// otherwise. Only the direct path sends them; a proxied route answers in full.
    pub conditional: Option<Conditional<'a>>,
}

/// Validators for a conditional `GET`; see [`Outgoing::conditional`].
#[derive(Clone, Copy, Debug, Default)]
pub struct Conditional<'a> {
    pub etag: Option<&'a str>,
    pub last_modified: Option<&'a str>,
}

impl Conditional<'_> {
    /// Header values are printable ASCII and bounded, so a validator an origin sent
    /// cannot inject a header line into the next request.
    fn safe(value: &str) -> bool {
        value.len() <= 512 && value.bytes().all(|b| (0x20..0x7f).contains(&b))
    }
}

impl Outgoing<'_> {
    /// The transport ceiling for this request's body, which `response_limit` can
    /// only lower.
    pub(crate) fn hard_cap(&self) -> usize {
        if self.download.is_some() {
            MAX_DOWNLOAD_BYTES
        } else {
            MAX_IMAGE_BYTES
        }
    }

    /// The response cap in force: the caller's limit under the hard ceiling.
    pub(crate) fn body_cap(&self) -> usize {
        self.response_limit.min(self.hard_cap())
    }

    /// Whether a redirect from `start` (the URL the fetch began with) to `next`
    /// may be followed. Every redirect still re-enters the address gate; for a
    /// [`Download`] it must also stay on HTTPS and on the starting host or one
    /// of its listed redirect hosts.
    pub(crate) fn redirect_permitted(&self, start: &reqwest::Url, next: &reqwest::Url) -> bool {
        self.download
            .is_none_or(|download| download.redirect_permitted(start, next))
    }
}

/// A bulk file download (t96): a `GET` of one data file from a fixed provider or
/// an operator's mirror.
///
/// * the body ceiling is [`MAX_DOWNLOAD_BYTES`] instead of [`MAX_IMAGE_BYTES`];
/// * a redirect is followed only to `https` on the starting host or an exact,
///   listed host (a provider that serves files from a storage host names it), and
///   every hop still passes the address gate;
/// * `additional_roots` (DER) are trusted for origin TLS only, as for DAV: an
///   operator mirror behind a private CA. Never for a proxy.
#[derive(Clone, Copy, Debug, Default)]
pub struct Download<'a> {
    /// Hosts other than the starting one that a redirect may lead to.
    pub redirect_hosts: &'a [&'a str],
    /// Extra trusted root certificates (DER) for the origin.
    pub additional_roots: &'a [Vec<u8>],
}

impl Download<'_> {
    /// See [`Download`]. Credentials in a redirect target are refused.
    pub fn redirect_permitted(&self, start: &reqwest::Url, next: &reqwest::Url) -> bool {
        if next.scheme() != "https" || !next.username().is_empty() || next.password().is_some() {
            return false;
        }
        let (Some(from), Some(to)) = (start.host_str(), next.host_str()) else {
            return false;
        };
        (from.eq_ignore_ascii_case(to)
            && start.port_or_known_default() == next.port_or_known_default())
            || self.redirect_hosts.iter().any(|host| {
                host.eq_ignore_ascii_case(to) && next.port_or_known_default() == Some(443)
            })
    }

    pub(crate) fn validate(&self) -> Result<(), Refusal> {
        if self.additional_roots.len() > 8
            || self.additional_roots.iter().map(Vec::len).sum::<usize>() > 65536
            || self.redirect_hosts.len() > 16
        {
            return Err(Refusal::BadRequest("invalid download options"));
        }
        Ok(())
    }
}

/// Fixed Web Push headers. No cookies, Host override or arbitrary header names.
#[derive(Clone, Copy)]
pub struct WebPushHeaders<'a> {
    pub authorization: &'a str,
}
impl fmt::Debug for WebPushHeaders<'_> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("WebPushHeaders([redacted])")
    }
}
impl WebPushHeaders<'_> {
    pub fn validate(&self) -> Result<(), Refusal> {
        if !self.authorization.starts_with("vapid ")
            || self.authorization.len() > 8192
            || reqwest::header::HeaderValue::from_str(self.authorization).is_err()
        {
            return Err(Refusal::BadRequest("invalid Web Push authorization"));
        }
        Ok(())
    }
}

/// Deliberately restricted methods for account-owned DAV/OCS calls.
#[derive(Clone, Copy, Debug)]
pub enum DavMethod {
    Get,
    Propfind,
    MkCalendar,
    Mkcol,
    /// `MOVE` with a same-origin `Destination` (the last step of a chunked upload).
    Move,
    Put,
    Post,
    Report,
    Delete,
}
impl DavMethod {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Get => "GET",
            Self::Propfind => "PROPFIND",
            Self::MkCalendar => "MKCALENDAR",
            Self::Mkcol => "MKCOL",
            Self::Move => "MOVE",
            Self::Put => "PUT",
            Self::Post => "POST",
            Self::Report => "REPORT",
            Self::Delete => "DELETE",
        }
    }
}
/// No arbitrary headers, Host override, cookies or proxy credentials.
#[derive(Clone, Copy)]
pub struct AuthorizedDav<'a> {
    pub additional_roots: &'a [Vec<u8>],
    pub method: DavMethod,
    pub authorization: &'a str,
    pub depth: Option<u8>,
    pub ocs: bool,
    pub if_match: Option<&'a str>,
    pub if_none_match: Option<&'a str>,
    /// The `Destination` header (`MOVE`, chunked uploads). It must be an absolute
    /// URL on the request's own origin; see [`AuthorizedDav::validate_target`].
    pub destination: Option<&'a str>,
}
impl fmt::Debug for AuthorizedDav<'_> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("AuthorizedDav")
            .field("method", &self.method)
            .finish_non_exhaustive()
    }
}
impl AuthorizedDav<'_> {
    pub fn validate(&self) -> Result<(), Refusal> {
        if self.additional_roots.len() > 8
            || self.additional_roots.iter().map(Vec::len).sum::<usize>() > 65536
        {
            return Err(Refusal::BadRequest("DAV CA bundle too large"));
        }
        let mut roots = rustls::RootCertStore::empty();
        for cert in self.additional_roots {
            roots
                .add(rustls_pki_types::CertificateDer::from(cert.clone()))
                .map_err(|_| Refusal::BadRequest("invalid DAV CA"))?;
        }

        if !self.authorization.starts_with("Basic ")
            || self.authorization.len() > 16384
            || self.depth.is_some_and(|depth| depth > 1)
        {
            return Err(Refusal::BadRequest("invalid DAV authorization or depth"));
        }
        for value in [
            Some(self.authorization),
            self.if_match,
            self.if_none_match,
            self.destination,
        ]
        .into_iter()
        .flatten()
        {
            if value.len() > 16384 || reqwest::header::HeaderValue::from_str(value).is_err() {
                return Err(Refusal::BadRequest("invalid DAV header"));
            }
        }
        let carries = matches!(
            self.method,
            DavMethod::Move | DavMethod::Mkcol | DavMethod::Put
        );
        if (matches!(self.method, DavMethod::Move) && self.destination.is_none())
            || (!carries && self.destination.is_some())
        {
            return Err(Refusal::BadRequest("invalid DAV Destination use"));
        }
        Ok(())
    }
    /// A `Destination` stays on the request's origin, without credentials, query
    /// or fragment, so a credentialed `MOVE` cannot copy data to another host.
    pub fn validate_target(&self, url: &reqwest::Url) -> Result<(), Refusal> {
        let Some(destination) = self.destination else {
            return Ok(());
        };
        let parsed = reqwest::Url::parse(destination)
            .map_err(|_| Refusal::BadRequest("invalid DAV Destination"))?;
        if parsed.origin() != url.origin()
            || !parsed.username().is_empty()
            || parsed.password().is_some()
            || parsed.query().is_some()
            || parsed.fragment().is_some()
        {
            return Err(Refusal::BadRequest(
                "DAV Destination must stay on the origin",
            ));
        }
        Ok(())
    }
}

/// A `POST` body.
#[derive(Clone, Copy)]
pub struct OutBody<'a> {
    /// The `Content-Type` header.
    pub content_type: &'a str,
    /// The bytes sent.
    pub bytes: &'a [u8],
}

/// Hand-written so a body (a signed webhook payload, an unsubscribe token) never
/// reaches a log line through `{:?}`; only its type and length are shown.
impl fmt::Debug for Outgoing<'_> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("Outgoing")
            .field("accept", &self.accept)
            .field("user_agent", &self.user_agent)
            .field("body", &self.body)
            .finish()
    }
}

/// Only the content type and the length; see [`Outgoing`]'s `Debug`.
impl fmt::Debug for OutBody<'_> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{} ({} bytes)", self.content_type, self.bytes.len())
    }
}

/// [`fetch_hop_as`] for any [`Outgoing`]: the pinned, unredirected, size-capped
/// single hop, as a `GET` or a `POST`. A `POST` answered with a redirect returns
/// [`Hop::Redirect`] like a `GET`; the loop in [`plan`] refuses to follow it.
pub async fn send_hop(target: &Target, out: &Outgoing<'_>) -> Result<Hop, Refusal> {
    send_hop_typed(target, out).await.map(|(hop, _)| hop)
}

/// The `Content-Type` an origin declared, as its lower-cased media type without
/// parameters (`image/png` for `Image/PNG; charset=x`), or `None` when absent or
/// unreadable. Reported to callers that check it (the remote-content proxy refuses
/// a body whose declared type is not an allowed image type); never trusted for
/// anything else.
pub fn declared_media_type(value: Option<&str>) -> Option<String> {
    let essence = value?.split(';').next()?.trim().to_ascii_lowercase();
    (!essence.is_empty()).then_some(essence)
}

/// [`send_hop`], also returning the declared media type of a body
/// ([`declared_media_type`]); `None` for a redirect.
pub(crate) async fn send_hop_typed(
    target: &Target,
    out: &Outgoing<'_>,
) -> Result<(Hop, Option<String>), Refusal> {
    send_hop_timed(target, out, None).await
}

/// [`send_hop_typed`] under optional [`FetchTimeouts`] (t56). With `None` it is
/// exactly the legacy hop: one per-hop [`FETCH_TIMEOUT`] over everything. With
/// bounds, the connect (TCP + TLS), the wait for headers and every gap between
/// body chunks each have their own clock, and the hop's outer reqwest timeout is
/// the fetch's total. The pin, the redirect refusal and the size caps are the
/// same code either way.
pub(crate) async fn send_hop_timed(
    target: &Target,
    out: &Outgoing<'_>,
    timed: Option<Timed<'_>>,
) -> Result<(Hop, Option<String>), Refusal> {
    if let Some(plugin) = out
        .authorized_plugin
        .filter(|plugin| plugin.connection.is_some())
    {
        plugin.validate()?;
        let open = async {
            let tcp = tokio::net::TcpStream::connect(target.addr)
                .await
                .map_err(|_| proxy::ProxyRefusal::Origin(Refusal::Upstream))?;
            let conn = proxy::stream::ProxyConn::from(tcp);
            let pipe = if target.url.scheme() == "https" {
                proxy::stream::wrap_tls_with_roots(conn, &target.host, plugin.additional_roots)
                    .await?
            } else {
                proxy::stream::TunnelStream::Plain(conn)
            };
            let binding = pipe.tls_server_end_point()?;
            Ok((pipe, binding))
        };
        let scope = proxy::http::ConnectionScope::new(target, None, plugin.additional_roots);
        return tokio::time::timeout(
            timed.map_or(FETCH_TIMEOUT, |t| t.limits.total),
            proxy::http::exchange_connected(
                plugin.connection.unwrap(),
                scope,
                open,
                &target.url,
                out,
                timed,
            ),
        )
        .await
        .map_err(|_| Refusal::Timeout)?
        .map_err(Refusal::from);
    }
    let mut builder = reqwest::Client::builder();
    if let Some(plugin) = out.authorized_plugin {
        plugin.validate()?;
        for certificate in plugin.additional_roots {
            builder = builder.add_root_certificate(
                reqwest::Certificate::from_der(certificate)
                    .map_err(|_| Refusal::BadRequest("invalid plugin CA"))?,
            );
        }
    }
    if let Some(dav) = out.authorized_dav {
        dav.validate()?;
        for cert in dav.additional_roots {
            builder = builder.add_root_certificate(
                reqwest::Certificate::from_der(cert)
                    .map_err(|_| Refusal::BadRequest("invalid DAV CA"))?,
            );
        }
    }
    if let Some(download) = out.download {
        download.validate()?;
        for cert in download.additional_roots {
            builder = builder.add_root_certificate(
                reqwest::Certificate::from_der(cert)
                    .map_err(|_| Refusal::BadRequest("invalid download CA"))?,
            );
        }
    }
    let mut hardened = harden_client(builder, &target.host, target.addr);
    if let Some(t) = timed {
        hardened = hardened
            .connect_timeout(t.limits.connect)
            .timeout(t.limits.total);
    }
    let client = hardened.build().map_err(|_| Refusal::Upstream)?;

    let request = if let Some(plugin) = out.authorized_plugin {
        plugin.validate()?;
        if out.authorized_api.is_some() || out.authorized_dav.is_some() || out.web_push.is_some() {
            return Err(Refusal::BadRequest("mixed authorization refused"));
        }
        let mut request = client.request(
            reqwest::Method::from_bytes(plugin.method.as_bytes())
                .map_err(|_| Refusal::BadRequest("invalid plugin method"))?,
            target.url.clone(),
        );
        for (name, value) in plugin.headers {
            request = request.header(name, value);
        }
        if let Some(body) = out.body {
            request = request.body(body.bytes.to_vec());
        }
        request
    } else if let Some(api) = out.authorized_api {
        api.validate_target(&target.url)?;
        if out.authorized_dav.is_some() || out.web_push.is_some() {
            return Err(Refusal::BadRequest("mixed authorization refused"));
        }
        let mut request = client
            .request(
                reqwest::Method::from_bytes(api.method.as_str().as_bytes())
                    .map_err(|_| Refusal::BadRequest("invalid API method"))?,
                target.url.clone(),
            )
            .header("as-api-key", api.key);
        if let Some(body) = out.body {
            request = request
                .header(header::CONTENT_TYPE, body.content_type)
                .body(body.bytes.to_vec());
        }
        request
    } else if let Some(dav) = out.authorized_dav {
        dav.validate()?;
        dav.validate_target(&target.url)?;
        let mut request = client
            .request(
                reqwest::Method::from_bytes(dav.method.as_str().as_bytes())
                    .map_err(|_| Refusal::BadRequest("invalid DAV method"))?,
                target.url.clone(),
            )
            .header(header::AUTHORIZATION, dav.authorization);
        if let Some(depth) = dav.depth {
            request = request.header("Depth", depth.to_string());
        }
        if dav.ocs {
            request = request.header("OCS-APIRequest", "true");
        }
        if let Some(tag) = dav.if_none_match {
            request = request.header("If-None-Match", tag);
        }
        if let Some(tag) = dav.if_match {
            request = request.header(header::IF_MATCH, tag);
        }
        if let Some(destination) = dav.destination {
            request = request.header("Destination", destination);
        }
        if let Some(body) = out.body {
            request = request
                .header(header::CONTENT_TYPE, body.content_type)
                .body(body.bytes.to_vec());
        }
        request
    } else {
        match out.body {
            None => client.get(target.url.clone()),
            Some(b) => client
                .post(target.url.clone())
                .header(header::CONTENT_TYPE, b.content_type)
                .body(b.bytes.to_vec()),
        }
    };
    let request = if let Some(push) = out.web_push {
        push.validate()?;
        if out.body.is_none() || out.authorized_dav.is_some() || target.url.scheme() != "https" {
            return Err(Refusal::BadRequest("invalid Web Push request"));
        }
        request
            .header(header::AUTHORIZATION, push.authorization)
            .header("TTL", "2419200")
            .header(header::CONTENT_ENCODING, "aes128gcm")
    } else {
        request
    };
    let mut request = request;
    if let Some(conditional) = out.conditional.filter(|_| out.body.is_none()) {
        if let Some(tag) = conditional.etag.filter(|v| Conditional::safe(v)) {
            request = request.header(header::IF_NONE_MATCH, tag);
        }
        if let Some(since) = conditional.last_modified.filter(|v| Conditional::safe(v)) {
            request = request.header(header::IF_MODIFIED_SINCE, since);
        }
    }
    let sending = request
        .header(header::USER_AGENT, out.user_agent)
        .header(header::ACCEPT, out.accept)
        // Ask for no transfer compression — one less decompression-bomb surface.
        .header(header::ACCEPT_ENCODING, "identity")
        .send();
    let sent = match timed {
        None => sending.await,
        Some(t) => match tokio::time::timeout(t.limits.headers, sending).await {
            Ok(sent) => sent,
            Err(_) => return Err(t.fired(TimeoutPhase::Headers)),
        },
    };
    let resp = sent.map_err(|e| match timed {
        // reqwest's connect timeout covers the connector, TLS included.
        Some(t) if e.is_timeout() && e.is_connect() => t.fired(TimeoutPhase::Connect),
        Some(t) if e.is_timeout() => t.fired(TimeoutPhase::Total),
        None if e.is_timeout() => Refusal::Timeout,
        _ => Refusal::Upstream,
    })?;

    let status = resp.status();
    if let Some(metadata) = out.response_metadata {
        if let Some(plugin) = out.authorized_plugin {
            metadata.record_authentication(resp.headers());
            if plugin.method == "OPTIONS" {
                metadata.record_active_sync_options(resp.headers());
            }
        }
        metadata.record_redirect(
            resp.headers()
                .get(header::LOCATION)
                .and_then(|value| value.to_str().ok()),
        );
        metadata.record(
            status.as_u16(),
            resp.headers()
                .get(reqwest::header::ETAG)
                .and_then(|v| v.to_str().ok()),
        );
        let text = |name| resp.headers().get(name).and_then(|v| v.to_str().ok());
        metadata.record_cache_headers(text(header::LAST_MODIFIED), text(header::CACHE_CONTROL));
    }
    if status == reqwest::StatusCode::NOT_MODIFIED && out.conditional.is_some() {
        return Err(Refusal::Status(304));
    }
    if status.is_redirection() && out.authorized_plugin.is_none() {
        let loc = resp
            .headers()
            .get(header::LOCATION)
            .and_then(|v| v.to_str().ok())
            .ok_or(Refusal::Upstream)?
            .to_string();
        return Ok((Hop::Redirect(loc), None));
    }
    if !status.is_success() && out.authorized_plugin.is_none() {
        // The CODE is carried, not collapsed — see `Refusal::Status`. A caller that
        // does not care can use `Refusal::is_upstream_failure`.
        return Err(Refusal::Status(status.as_u16()));
    }
    // Early size refusal from Content-Length when present.
    if let Some(len) = resp.content_length()
        && len > out.body_cap() as u64
    {
        return Err(Refusal::TooLarge);
    }
    let media_type = declared_media_type(
        resp.headers()
            .get(header::CONTENT_TYPE)
            .and_then(|v| v.to_str().ok()),
    );
    let limit = out.body_cap();
    let body = match timed {
        None => read_capped(resp, limit, out.response_metadata).await?,
        Some(t) => read_capped_idle(resp, limit, t, out.response_metadata).await?,
    };
    Ok((Hop::Body(body), media_type))
}

/// [`read_capped`] with a clock on every chunk: a body that stalls for longer
/// than the idle bound is refused as a timeout, however much time the total has
/// left. reqwest's own (total) timeout still applies underneath.
async fn read_capped_idle(
    mut resp: reqwest::Response,
    limit: usize,
    t: Timed<'_>,
    metadata: Option<&ResponseMetadata>,
) -> Result<Vec<u8>, Refusal> {
    let total = resp.content_length();
    if let Some(metadata) = metadata {
        metadata.record_progress(0, total);
    }
    let mut buf = Vec::new();
    loop {
        let chunk = match tokio::time::timeout(t.limits.idle, resp.chunk()).await {
            Err(_) => return Err(t.fired(TimeoutPhase::Idle)),
            Ok(Err(e)) if e.is_timeout() => return Err(t.fired(TimeoutPhase::Total)),
            Ok(Err(_)) => return Err(Refusal::Upstream),
            Ok(Ok(None)) => return Ok(buf),
            Ok(Ok(Some(chunk))) => chunk,
        };
        if buf.len() + chunk.len() > limit {
            return Err(Refusal::TooLarge);
        }
        buf.extend_from_slice(&chunk);
        if let Some(metadata) = metadata {
            metadata.record_progress(buf.len() as u64, total);
        }
    }
}

/// Stream a response body, refusing once it exceeds [`MAX_IMAGE_BYTES`]. Uses
/// `chunk()` (no `stream` feature needed) so the cap applies to decoded bytes.
async fn read_capped(
    mut resp: reqwest::Response,
    limit: usize,
    metadata: Option<&ResponseMetadata>,
) -> Result<Vec<u8>, Refusal> {
    let total = resp.content_length();
    if let Some(metadata) = metadata {
        metadata.record_progress(0, total);
    }
    let mut buf = Vec::new();
    while let Some(chunk) = resp.chunk().await.map_err(|_| Refusal::Upstream)? {
        if buf.len() + chunk.len() > limit {
            return Err(Refusal::TooLarge);
        }
        buf.extend_from_slice(&chunk);
        if let Some(metadata) = metadata {
            metadata.record_progress(buf.len() as u64, total);
        }
    }
    Ok(buf)
}

/// Fetch a remote image, following (and re-validating) redirects. Every hop —
/// including each redirect target — goes through [`validate_and_resolve`], so a
/// redirect to a private/metadata address is refused exactly like a direct one.
pub async fn fetch_remote(start: reqwest::Url) -> Result<Vec<u8>, Refusal> {
    fetch_remote_accepting(start, "image/*").await
}

/// [`fetch_remote`] with a caller-chosen `Accept` header. The SSRF gate
/// ([`validate_and_resolve`] per hop + redirect re-validation + the size/timeout
/// caps) is identical; only the advertised content preference differs.
pub async fn fetch_remote_accepting(start: reqwest::Url, accept: &str) -> Result<Vec<u8>, Refusal> {
    fetch_remote_with(start, accept, PROXY_UA, ip_allowed).await
}

/// [`fetch_remote_accepting`] under a caller-chosen `User-Agent` and address policy.
///
/// **The policy applies to every hop**, including each redirect target — an opt-in
/// does not become a one-hop exemption that a `Location` can escape, and a strict
/// caller cannot be redirected into a permissive resolution. Everything else (single
/// resolution, pinned connect, redirects disabled and re-validated, size and timeout
/// caps) is the same code as the strict path, because it *is* the strict path.
pub async fn fetch_remote_with(
    start: reqwest::Url,
    accept: &str,
    user_agent: &str,
    policy: fn(&IpAddr) -> bool,
) -> Result<Vec<u8>, Refusal> {
    let mut url = start;
    for _ in 0..=MAX_REDIRECTS {
        let target = validate_and_resolve_with(url.clone(), policy).await?;
        match fetch_hop_as(&target, accept, user_agent).await? {
            Hop::Body(bytes) => return Ok(bytes),
            Hop::Redirect(loc) => {
                // Resolve the Location against the current URL (handles relative
                // redirects) and loop — the new URL is re-validated next iteration.
                url = url.join(&loc).map_err(|_| Refusal::Upstream)?;
            }
        }
    }
    Err(Refusal::Upstream)
}

/// Reuse hook: fetch `url_str` through the exact same SSRF-hardened path the image
/// proxy uses — scheme/credential checks, DNS-pin, per-hop re-validation, and the
/// size/timeout caps — with a caller-chosen `Accept`. This exists so a second
/// attacker-influenceable fetch surface (a `webcal://` subscription URL) does NOT
/// hand-roll its own, weaker fetcher. There is no concurrency limiter here; a
/// caller bounds its own call rate.
pub async fn fetch_url_hardened(url_str: &str, accept: &str) -> Result<Vec<u8>, String> {
    fetch_url_hardened_with(url_str, accept, PROXY_UA, ip_allowed)
        .await
        .map_err(|r| match r {
            Refusal::BadRequest(m) => m.to_string(),
            Refusal::Blocked => "target address is not permitted".to_string(),
            Refusal::Timeout => "upstream timed out".to_string(),
            Refusal::Status(code) => format!("upstream fetch failed: HTTP {code}"),
            Refusal::Upstream => "upstream fetch failed".to_string(),
            Refusal::TooLarge => "upstream response too large".to_string(),
        })
}

/// [`fetch_url_hardened`] with a caller-chosen `User-Agent` and address policy,
/// returning the structured [`Refusal`] rather than a flattened string.
///
/// A caller that renders a *different* message per status — `mw-crypto`'s VKS/WKD
/// lookup turning `404` into "no key published for that lookup" — needs the
/// discriminant, not prose. The string-returning [`fetch_url_hardened`] stays for
/// callers that do not.
pub async fn fetch_url_hardened_with(
    url_str: &str,
    accept: &str,
    user_agent: &str,
    policy: fn(&IpAddr) -> bool,
) -> Result<Vec<u8>, Refusal> {
    let url = reqwest::Url::parse(url_str).map_err(|_| Refusal::BadRequest("malformed URL"))?;
    fetch_remote_with(url, accept, user_agent, policy).await
}

// ── the egress route: the ONE place a configured route is consumed ─────────────

/// The outcome of a fetch that either took the deployment's egress route or
/// deliberately did not.
///
/// # `traversed_proxy` is a fact, not an intention
/// It comes from [`proxy::ProxyFetch::traversed_proxy`], which the transport sets
/// from its own progress the moment a proxy accepts a tunnel — never from "a route
/// was configured". The transport carries it on the **error** paths too, so an
/// audit row written after a *failed* fetch is still true: it says the bytes did or
/// did not go through the proxy, which is the case an implementation would most
/// easily get wrong and the one an operator most needs to be right.
///
/// A caller writing an audit row must take the value from here. Deriving it from
/// `route.is_some()` would produce a row that is wrong in exactly the situation
/// audit rows exist for.
#[derive(Debug)]
pub struct RoutedFetch {
    /// Whether any hop's connection actually went through the proxy.
    pub traversed_proxy: bool,
    /// The media type the final response declared ([`declared_media_type`]), when
    /// the fetch returned a body through [`plan::send_with`] or the routed arm of
    /// [`fetch_remote_routed`]. `None` on a refusal, when the origin sent none, and
    /// on the direct arm of [`fetch_remote_routed`], which predates it.
    pub content_type: Option<String>,
    /// The fetched, size-capped body, or why the fetch was refused.
    pub outcome: Result<Vec<u8>, Refusal>,
}

/// Fetch `start` over the deployment's egress route, or directly when there is
/// none. **This and [`plan::send_with`] (the class-aware path, t32 e31b) are the
/// only functions in the workspace that consume a configured route**, and both
/// have the single-exit routed arm described below.
///
/// # Fail-closed, and why there is no fallback arm
/// When `route` is `Some`, this function **never** reaches the direct path. Not on
/// a tunnel failure, not on a refused `CONNECT`, not on a rejected credential. The
/// tempting arm —
///
/// ```ignore
/// Err(_) => fetch_remote(start).await,   // "graceful degradation"
/// ```
///
/// — is a gate bypass twice over. An operator configures an egress route for
/// network policy, egress-IP control or reader anonymity, and a silent direct
/// fallback defeats all three at the moment they are least likely to notice. Worse,
/// [`proxy::fetch_via_proxy`] returns [`proxy::ProxyRefusal::Origin`] when the
/// **address policy** refused the target, so a single `Err(_)` arm collapses "the
/// SSRF gate said no" with "the proxy was down" and silently retries, directly, a
/// target the gate has already refused.
///
/// The property is structural rather than promised: the `Some` branch below has one
/// exit, and it is the transport's own result. `routed_fetch.rs` asserts it by
/// demonstration — a counting origin listener that a fallback would reach, and does
/// not.
///
/// # `policy` applies to the direct path; the routed path is STRICTER
/// Stated because a caller must not have to discover it. On the direct arm `policy`
/// is honoured exactly as [`fetch_remote_with`] honours it. On the routed arm it is
/// **not consulted**: [`proxy::fetch_via_proxy`] resolves through
/// [`validate_and_resolve`] and [`proxy::tunnel_fetch_hop`] re-applies
/// [`ip_allowed`] unconditionally on the target it is handed — deliberately, since
/// that check is what a hand-built [`Target`] would otherwise skip.
///
/// So a caller passing the permissive [`on_prem_allowed`] profile reaches **less**
/// through a configured route than without one: an internal `10.x` origin that the
/// opt-in permits directly is refused through the tunnel. That is a real behaviour
/// difference and it is in the fail-safe direction — narrower, never wider, and it
/// refuses visibly rather than fetching something else. Widening the routed path to
/// honour a policy means threading one through `proxy::fetch_via_proxy` and
/// deciding what `tunnel_fetch_hop`'s unconditional check becomes; that is a
/// transport change, not a wiring one. `the_routed_path_is_stricter_than_the_policy_asks`
/// pins the current answer so it cannot drift without a test going red.
///
/// # There is no `user_agent` parameter here
/// This function sends [`PROXY_UA`] on both arms. When it was written the tunnelled
/// exchange could only send [`PROXY_UA`], so a `user_agent` argument would have been
/// honoured on one arm and silently ignored on the other. Since t32 e31b the
/// tunnelled exchange takes the same [`Outgoing`] as the direct hop
/// (`proxy::http::exchange_with`); a caller that needs another `User-Agent`
/// through a route uses [`plan::send`] with [`plan::Request::user_agent`], which
/// sends it on both arms.
///
/// # Route selection is NOT a parameter of this function
/// `route` is chosen by the caller from deployment-wide operator configuration
/// (`mw_store::Store::active_egress_proxy`, which takes `&self` and nothing else).
/// Nothing request-derived may reach it: [`proxy::ProxyRoute`]'s host is exempt from
/// [`ip_allowed`] because an egress proxy on loopback or RFC1918 is the normal
/// deployment, and that carve-out is safe **only** while a route cannot be selected
/// by a destination or a header. If a caller ever needs to choose a route by
/// something about the request, that is the moment to escalate rather than to add
/// an argument.
///
/// The one selection that went through that escalation is [`plan`]'s (t32-ext R2,
/// reviewed in §15 e31b): a route is chosen by the traffic class — a constant at the
/// call site — and by the mail domain of the signed-in account, among routes an
/// operator saved. Neither input can name a host.
pub async fn fetch_remote_routed(
    start: reqwest::Url,
    accept: &str,
    policy: fn(&IpAddr) -> bool,
    route: Option<&proxy::ProxyRoute>,
) -> RoutedFetch {
    let Some(route) = route else {
        // No route configured: egress is direct, and nothing traversed a proxy.
        // `false` here is as much a measurement as the `Some` arm's value — it is
        // what makes an audit row saying "direct" trustworthy.
        return RoutedFetch {
            traversed_proxy: false,
            content_type: None,
            outcome: fetch_remote_with(start, accept, PROXY_UA, policy).await,
        };
    };
    // A route is configured. The result of the transport IS the result of the
    // fetch — success and failure alike. Adding a second exit here is the whole
    // bug this function exists to prevent.
    let fetched = proxy::fetch_via_proxy(start, route, accept).await;
    RoutedFetch {
        traversed_proxy: fetched.traversed_proxy,
        content_type: fetched.content_type,
        outcome: fetched.outcome.map_err(Refusal::from),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::Router;
    use axum::http::StatusCode;
    use axum::response::Response;
    use std::net::SocketAddr;

    #[test]
    fn a_download_redirect_stays_on_https_and_listed_hosts() {
        let u = |s: &str| reqwest::Url::parse(s).unwrap();
        let start = u("https://download.example/db.mmdb.gz");
        let none = Download::default();
        assert!(none.redirect_permitted(&start, &u("https://download.example/other")));
        assert!(none.redirect_permitted(&start, &u("https://DOWNLOAD.example/other")));
        assert!(!none.redirect_permitted(&start, &u("http://download.example/other")));
        assert!(!none.redirect_permitted(&start, &u("https://download.example:8443/x")));
        assert!(!none.redirect_permitted(&start, &u("https://evil.example/db")));
        assert!(!none.redirect_permitted(&start, &u("https://u:p@download.example/x")));
        let hosts = ["files.example"];
        let listed = Download {
            redirect_hosts: &hosts,
            additional_roots: &[],
        };
        assert!(listed.redirect_permitted(&start, &u("https://files.example/signed?x=1")));
        assert!(!listed.redirect_permitted(&start, &u("https://files.example:444/signed")));
        assert!(!listed.redirect_permitted(&start, &u("https://sub.files.example/signed")));
        // Only a download narrows redirects; every other request keeps its rules.
        let out = Outgoing {
            response_metadata: None,
            authorized_plugin: None,
            authorized_api: None,
            authorized_dav: None,
            web_push: None,
            response_limit: MAX_IMAGE_BYTES,
            accept: "*/*",
            user_agent: PROXY_UA,
            body: None,
            download: None,
            conditional: None,
        };
        assert!(out.redirect_permitted(&start, &u("https://evil.example/db")));
        assert_eq!(out.body_cap(), MAX_IMAGE_BYTES);
        let out = Outgoing {
            download: Some(none),
            response_limit: usize::MAX,
            ..out
        };
        assert!(!out.redirect_permitted(&start, &u("https://evil.example/db")));
        assert_eq!(out.body_cap(), MAX_DOWNLOAD_BYTES);
        assert!(crate::plan::Request::download(TrafficClass::Plugins, none).is_err());
        assert!(crate::plan::Request::download(TrafficClass::GeoipDatabase, none).is_ok());
    }

    #[test]
    fn the_declared_media_type_is_the_lower_cased_essence() {
        assert_eq!(
            declared_media_type(Some("Image/PNG; charset=x")).as_deref(),
            Some("image/png")
        );
        assert_eq!(
            declared_media_type(Some("image/svg+xml")).as_deref(),
            Some("image/svg+xml")
        );
        assert_eq!(declared_media_type(Some("  ")), None);
        assert_eq!(declared_media_type(Some(";a=b")), None);
        assert_eq!(declared_media_type(None), None);
    }

    // ── SSRF IP policy (the security core; pure, no network) ──────────────────

    #[test]
    fn blocks_loopback_private_linklocal_and_metadata() {
        for s in [
            "127.0.0.1",
            "127.5.6.7",
            "10.0.0.1",
            "172.16.0.1",
            "172.31.255.255",
            "192.168.1.1",
            "169.254.1.1",
            "169.254.169.254", // cloud metadata
            "0.0.0.0",
            "255.255.255.255",
            "224.0.0.1",  // multicast
            "100.64.0.1", // CGNAT
            "198.18.0.1", // benchmarking
            "240.0.0.1",  // reserved
            "192.0.2.1",  // documentation
        ] {
            let ip: IpAddr = s.parse().unwrap();
            assert!(!ip_allowed(&ip), "{s} must be blocked");
        }
    }

    #[test]
    fn blocks_ipv6_loopback_ula_linklocal_and_mapped() {
        for s in [
            "::1",                    // loopback
            "::",                     // unspecified
            "fc00::1",                // ULA
            "fd12:3456::1",           // ULA
            "fe80::1",                // link-local
            "ff02::1",                // multicast
            "::ffff:127.0.0.1",       // IPv4-mapped loopback (must unwrap + block)
            "::ffff:169.254.169.254", // IPv4-mapped metadata
            "2001:db8::1",            // documentation
        ] {
            let ip: IpAddr = s.parse().unwrap();
            assert!(!ip_allowed(&ip), "{s} must be blocked");
        }
    }

    #[test]
    fn blocks_nat64_and_6to4_embedded_private_ipv4() {
        // L3 (t17-e6): a private/metadata IPv4 smuggled inside a NAT64 (64:ff9b::/96)
        // or 6to4 (2002::/16) IPv6 address must be decoded and refused.
        for s in [
            "64:ff9b::7f00:1",    // NAT64 → 127.0.0.1 loopback
            "64:ff9b::a9fe:a9fe", // NAT64 → 169.254.169.254 metadata
            "64:ff9b::c0a8:101",  // NAT64 → 192.168.1.1 private
            "64:ff9b::a00:1",     // NAT64 → 10.0.0.1 private
            "2002:7f00:1::",      // 6to4  → 127.0.0.1 loopback
            "2002:a9fe:a9fe::",   // 6to4  → 169.254.169.254 metadata
            "2002:c0a8:101::",    // 6to4  → 192.168.1.1 private
        ] {
            let ip: IpAddr = s.parse().unwrap();
            assert!(
                !ip_allowed(&ip),
                "{s} must be blocked (embedded private v4)"
            );
        }
    }

    #[test]
    fn blocks_teredo_and_isatap_embedded_private_ipv4() {
        // R4 (t18): Teredo (2001:0000::/32) embeds a plain server v4 and an
        // XOR-obfuscated client v4; ISATAP embeds a v4 in the last 32 bits. A
        // private/metadata/loopback v4 in ANY embedded position must be refused.
        for s in [
            // Teredo, public server, client v4 = 127.0.0.1 (obfuscated 0x80fffffe).
            "2001:0:4136:e378:8000:ffff:80ff:fffe",
            // Teredo, public server, client v4 = 169.254.169.254 (0x56015601).
            "2001:0:4136:e378:8000:ffff:5601:5601",
            // Teredo, PRIVATE server v4 = 10.0.0.1, public client (8.8.8.8 → 0xf7f7f7f7).
            "2001:0:a00:1:8000:ffff:f7f7:f7f7",
            // ISATAP global-prefix IID wrapping 127.0.0.1 (seg[4]=0x0000).
            "2001:470::5efe:7f00:1",
            // ISATAP with the 0x0200 flag word wrapping 192.168.1.1.
            "2001:470:0:0:200:5efe:c0a8:101",
            // ISATAP wrapping the metadata address.
            "2001:470::5efe:a9fe:a9fe",
        ] {
            let ip: IpAddr = s.parse().unwrap();
            assert!(
                !ip_allowed(&ip),
                "{s} must be blocked (embedded private/metadata v4)"
            );
        }
    }

    #[test]
    fn allows_teredo_and_isatap_embedded_public_ipv4() {
        // Both embedded v4s public → allowed; the decode re-checks, it does not
        // blanket-refuse the transitional prefix.
        for s in [
            // Teredo: public server 65.54.227.120 + public client 8.8.8.8.
            "2001:0:4136:e378:8000:ffff:f7f7:f7f7",
            // ISATAP global-prefix IID wrapping 8.8.8.8.
            "2001:470::5efe:808:808",
            "2001:470:0:0:200:5efe:808:808",
        ] {
            let ip: IpAddr = s.parse().unwrap();
            assert!(
                ip_allowed(&ip),
                "{s} must be allowed (both embedded v4s public)"
            );
        }
    }

    #[test]
    fn allows_nat64_and_6to4_embedded_public_ipv4() {
        // A NAT64/6to4 address whose embedded IPv4 is public unicast stays allowed —
        // the decode re-checks the v4, it does not blanket-refuse the prefix.
        for s in [
            "64:ff9b::808:808", // NAT64 → 8.8.8.8
            "64:ff9b::101:101", // NAT64 → 1.1.1.1
            "2002:808:808::",   // 6to4  → 8.8.8.8
        ] {
            let ip: IpAddr = s.parse().unwrap();
            assert!(ip_allowed(&ip), "{s} must be allowed (embedded public v4)");
        }
    }

    #[test]
    fn allows_public_unicast() {
        for s in ["1.1.1.1", "8.8.8.8", "93.184.216.34", "2606:2800:220:1::1"] {
            let ip: IpAddr = s.parse().unwrap();
            assert!(ip_allowed(&ip), "{s} must be allowed");
        }
    }

    // ── the on-premises opt-in profile (t22-e11 for t22-e9) ───────────────────

    #[test]
    fn on_prem_reaches_private_ranges_that_strict_refuses() {
        // The whole point of the opt-in: a self-hosted `autoconfig.corp.internal`
        // or ManageSieve server on RFC1918 must be reachable. This is also the
        // NEGATIVE CONTROL for the refusal tests below — without it, a profile that
        // simply refused everything would pass them all.
        for s in [
            "10.0.0.1",
            "172.16.0.1",
            "192.168.1.1",
            "100.64.0.1",   // CGNAT
            "198.18.0.1",   // benchmarking
            "fc00::1",      // ULA
            "fd12:3456::1", // ULA
        ] {
            let ip: IpAddr = s.parse().unwrap();
            assert!(!ip_allowed(&ip), "{s} must be refused by the STRICT policy");
            assert!(
                on_prem_allowed(&ip),
                "{s} must be reachable under the opt-in"
            );
        }
    }

    #[test]
    fn on_prem_still_refuses_loopback_and_link_local() {
        // The carve-out that must survive the opt-in.
        for s in [
            "127.0.0.1",
            "127.5.6.7",
            "0.0.0.0",
            "169.254.1.1",
            "169.254.169.254", // cloud metadata
            "224.0.0.1",       // multicast
            "::1",
            "::",
            "fe80::1", // link-local
            "ff02::1", // multicast
            "::ffff:127.0.0.1",
            "::ffff:169.254.169.254", // IPv4-mapped metadata
        ] {
            let ip: IpAddr = s.parse().unwrap();
            assert!(
                !on_prem_allowed(&ip),
                "{s} must stay refused even under the on-prem opt-in"
            );
        }
    }

    #[test]
    fn on_prem_refuses_metadata_smuggled_through_every_transitional_embedding() {
        // This is the clause that would rot if each caller authored its own profile:
        // the opt-in widens the PRIVATE ranges, and a loopback/metadata address
        // smuggled inside NAT64/6to4/Teredo/ISATAP must still be refused. It holds
        // here because `on_prem_allowed` decodes with the same `embedded_ipv4s` the
        // strict policy uses and applies one shared IPv4 rule to every arm.
        for s in [
            "64:ff9b::7f00:1",                      // NAT64  → 127.0.0.1
            "64:ff9b::a9fe:a9fe",                   // NAT64  → 169.254.169.254
            "2002:7f00:1::",                        // 6to4   → 127.0.0.1
            "2002:a9fe:a9fe::",                     // 6to4   → 169.254.169.254
            "2001:0:4136:e378:8000:ffff:80ff:fffe", // Teredo → client 127.0.0.1
            "2001:0:4136:e378:8000:ffff:5601:5601", // Teredo → client 169.254.169.254
            "2001:470::5efe:7f00:1",                // ISATAP → 127.0.0.1
            "2001:470::5efe:a9fe:a9fe",             // ISATAP → 169.254.169.254
        ] {
            let ip: IpAddr = s.parse().unwrap();
            assert!(
                !on_prem_allowed(&ip),
                "{s} smuggles loopback/metadata past the opt-in"
            );
        }
        // Negative control: the SAME embeddings carrying a PRIVATE (not
        // loopback/link-local) v4 are permitted under the opt-in — so the test above
        // is measuring the loopback/link-local rule, not a blanket refusal of the
        // transitional prefixes.
        for s in [
            "64:ff9b::a00:1",  // NAT64 → 10.0.0.1
            "2002:c0a8:101::", // 6to4  → 192.168.1.1
        ] {
            let ip: IpAddr = s.parse().unwrap();
            assert!(!ip_allowed(&ip), "{s} must be refused by the STRICT policy");
            assert!(
                on_prem_allowed(&ip),
                "{s} carries a private, non-loopback v4 and must be reachable"
            );
        }
    }

    #[test]
    fn on_prem_permits_everything_strict_permits() {
        // The opt-in is a strict SUPERSET, so it can never refuse something the
        // strict profile allows — otherwise opting in would silently break a
        // public fetch.
        for s in [
            "1.1.1.1",
            "8.8.8.8",
            "93.184.216.34",
            "2606:2800:220:1::1",
            "64:ff9b::808:808",
            "2001:470::5efe:808:808",
        ] {
            let ip: IpAddr = s.parse().unwrap();
            assert!(ip_allowed(&ip));
            assert!(
                on_prem_allowed(&ip),
                "{s} must remain allowed under the opt-in"
            );
        }
    }

    // ── the policy-parameterised gate ─────────────────────────────────────────

    #[tokio::test]
    async fn the_policy_parameter_changes_the_answer_for_a_private_literal() {
        // Same URL, two profiles, two answers — which is what proves the parameter
        // is actually consulted rather than decorative.
        let url = reqwest::Url::parse("http://10.0.0.5/mail/config-v1.1.xml").unwrap();
        assert_eq!(
            validate_and_resolve_with(url.clone(), ip_allowed)
                .await
                .unwrap_err(),
            Refusal::Blocked
        );
        let target = validate_and_resolve_with(url, on_prem_allowed)
            .await
            .expect("the on-prem profile must reach RFC1918");
        assert_eq!(target.addr.ip().to_string(), "10.0.0.5");
    }

    #[tokio::test]
    async fn the_policy_parameter_cannot_widen_anything_but_the_address_range() {
        // Scheme, credentials and host are checked in the shared body and are NOT
        // parameterised, so the permissive profile refuses them exactly as the
        // strict one does. An opt-in that also relaxed these would be a much bigger
        // grant than the one that was asked for.
        for u in [
            "file:///etc/passwd",
            "ftp://10.0.0.5/x",
            "gopher://10.0.0.5/1",
        ] {
            let url = reqwest::Url::parse(u).unwrap();
            let err = validate_and_resolve_with(url, on_prem_allowed)
                .await
                .unwrap_err();
            assert!(matches!(err, Refusal::BadRequest(_)), "{u} → {err:?}");
        }
        let creds = reqwest::Url::parse("http://user:pw@10.0.0.5/x").unwrap();
        let err = validate_and_resolve_with(creds, on_prem_allowed)
            .await
            .unwrap_err();
        assert!(matches!(err, Refusal::BadRequest(_)), "{err:?}");
        // And metadata stays refused under the opt-in, end to end through the gate.
        let meta = reqwest::Url::parse("http://169.254.169.254/latest/meta-data/").unwrap();
        assert_eq!(
            validate_and_resolve_with(meta, on_prem_allowed)
                .await
                .unwrap_err(),
            Refusal::Blocked
        );
    }

    // ── URL/scheme gate ───────────────────────────────────────────────────────

    #[tokio::test]
    async fn refuses_non_http_schemes() {
        for u in ["file:///etc/passwd", "ftp://example.com/x", "gopher://x/1"] {
            let url = reqwest::Url::parse(u).unwrap();
            let err = validate_and_resolve(url).await.unwrap_err();
            assert!(matches!(err, Refusal::BadRequest(_)), "{u} → {err:?}");
        }
    }

    #[tokio::test]
    async fn refuses_credentials_in_url() {
        let url = reqwest::Url::parse("http://user:pw@example.com/x.png").unwrap();
        let err = validate_and_resolve(url).await.unwrap_err();
        assert!(matches!(err, Refusal::BadRequest(_)), "{err:?}");
    }

    #[tokio::test]
    async fn gate_blocks_literal_loopback_and_metadata_hosts() {
        // A literal private/metadata host resolves to itself without DNS and is
        // refused by the IP gate. This is the end-to-end SSRF refusal.
        for u in [
            "http://127.0.0.1/x.png",
            "http://169.254.169.254/latest/meta-data/",
            "http://[::1]/x.png",
            "http://10.0.0.5/x.png",
        ] {
            let url = reqwest::Url::parse(u).unwrap();
            let err = validate_and_resolve(url).await.unwrap_err();
            assert_eq!(err, Refusal::Blocked, "{u} must be blocked");
        }
    }

    #[tokio::test]
    async fn ipv6_literals_reach_the_policy_on_every_platform() {
        // t24-e10: a bracketed IPv6 literal used to go to getaddrinfo, which glibc and
        // macOS refuse, so on Linux every one of these was `Blocked` by a resolver
        // error before the predicate ran. A permit-all predicate proves the literal
        // now resolves to itself with no DNS, which is what makes the refusals below
        // the policy's own.
        for u in [
            "http://[64:ff9b::7f00:1]/x.png",
            "http://[2002:a9fe:a9fe::]/x",
            "http://[2001:0:4136:e378:8000:ffff:80ff:fffe]/x.png",
            "http://[2001:470::5efe:a9fe:a9fe]/x",
            "http://[::1]/x.png",
            "http://[2001:4860:4860::8888]:8443/x.png",
        ] {
            let url = reqwest::Url::parse(u).unwrap();
            let want: IpAddr = url
                .host_str()
                .unwrap()
                .trim_matches(['[', ']'])
                .parse()
                .unwrap();
            let port = url.port_or_known_default().unwrap();
            let t = validate_and_resolve_with(url, |_| true)
                .await
                .unwrap_or_else(|e| panic!("{u} must resolve without DNS: {e:?}"));
            assert_eq!(t.addr, SocketAddr::new(want, port), "{u}");
            // The pin host keeps the brackets the TLS/SNI consumers expect.
            assert!(t.host.starts_with('['), "{u} → host {}", t.host);
        }

        // Public embedded v4s are permitted by the strict gate...
        for u in [
            "http://[64:ff9b::808:808]/x.png",
            "http://[2002:808:808::]/x.png",
            "http://[2001:0:4136:e378:8000:ffff:f7f7:f7f7]/x.png",
            "http://[2001:470::5efe:808:808]/x.png",
            "http://[2001:4860:4860::8888]/x.png",
        ] {
            let url = reqwest::Url::parse(u).unwrap();
            assert!(
                validate_and_resolve(url).await.is_ok(),
                "{u} wraps a public address and must pass the gate"
            );
        }
        // ...and private/loopback/metadata ones are refused by it.
        for u in [
            "http://[64:ff9b::7f00:1]/x.png",
            "http://[64:ff9b::a9fe:a9fe]/latest/meta-data/",
            "http://[2002:c0a8:101::]/logo.png",
            "http://[2001:0:4136:e378:8000:ffff:80ff:fffe]/x.png",
            "http://[2001:0:a00:1:8000:ffff:f7f7:f7f7]/x.png",
            "http://[2001:470::5efe:a9fe:a9fe]/x",
            "http://[::ffff:127.0.0.1]/x.png",
            "http://[fd00::1]/x.png",
        ] {
            let url = reqwest::Url::parse(u).unwrap();
            assert_eq!(
                validate_and_resolve(url).await.unwrap_err(),
                Refusal::Blocked,
                "{u} must be blocked"
            );
        }
    }

    // ── fetch mechanics (size cap / timeout) against a LOCAL origin ────────────
    //
    // These call the low-level `fetch_hop` with a pinned loopback address DIRECTLY,
    // deliberately bypassing the SSRF gate (which — correctly — would refuse the
    // 127.0.0.1 test server). They exercise the streaming size cap + timeout, not
    // the gate (which the pure tests above cover).

    async fn spawn_origin(
        body: Vec<u8>,
        delay: Option<Duration>,
        status: StatusCode,
        location: Option<String>,
    ) -> SocketAddr {
        use axum::routing::get as aget;
        let handler = move || async move {
            if let Some(d) = delay {
                tokio::time::sleep(d).await;
            }
            let mut resp = Response::new(axum::body::Body::from(body));
            *resp.status_mut() = status;
            if let Some(loc) = location {
                resp.headers_mut()
                    .insert(axum::http::header::LOCATION, loc.parse().unwrap());
            }
            resp
        };
        let app: Router = Router::new().route("/img", aget(handler));
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        tokio::spawn(async move {
            axum::serve(listener, app).await.unwrap();
        });
        addr
    }

    fn target_for(addr: SocketAddr) -> Target {
        Target {
            url: reqwest::Url::parse(&format!("http://{addr}/img")).unwrap(),
            host: addr.ip().to_string(),
            addr,
        }
    }

    #[tokio::test]
    async fn fetch_hop_enforces_size_cap() {
        let big = vec![0u8; MAX_IMAGE_BYTES + 1];
        let addr = spawn_origin(big, None, StatusCode::OK, None).await;
        let err = fetch_hop(&target_for(addr), "image/*").await.unwrap_err();
        assert_eq!(err, Refusal::TooLarge);
    }

    #[tokio::test]
    async fn fetch_hop_returns_small_body() {
        let addr = spawn_origin(b"hello".to_vec(), None, StatusCode::OK, None).await;
        match fetch_hop(&target_for(addr), "image/*").await.unwrap() {
            Hop::Body(b) => assert_eq!(b, b"hello"),
            Hop::Redirect(_) => panic!("unexpected redirect"),
        }
    }

    #[tokio::test]
    async fn body_progress_is_visible_before_completion_and_preserves_cap() {
        use tokio::io::{AsyncReadExt, AsyncWriteExt};
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let (release, wait) = tokio::sync::oneshot::channel();
        let server = tokio::spawn(async move {
            let (mut stream, _) = listener.accept().await.unwrap();
            let mut request = Vec::new();
            while !request.ends_with(b"\r\n\r\n") {
                request.push(stream.read_u8().await.unwrap());
            }
            stream
                .write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nhe")
                .await
                .unwrap();
            wait.await.unwrap();
            stream.write_all(b"llo").await.unwrap();
        });
        let response = reqwest::get(format!("http://{addr}/")).await.unwrap();
        let metadata = ResponseMetadata::default();
        let watch = async {
            tokio::time::timeout(Duration::from_secs(2), async {
                while metadata.progress().is_none_or(|p| p.received_bytes != 2) {
                    tokio::task::yield_now().await;
                }
            })
            .await
            .unwrap();
            assert_eq!(metadata.progress().unwrap().total_bytes, Some(5));
            release.send(()).unwrap();
        };
        let (result, ()) = tokio::join!(read_capped(response, 4, Some(&metadata)), watch);
        assert_eq!(result.unwrap_err(), Refusal::TooLarge);
        assert_eq!(metadata.progress().unwrap().received_bytes, 2);
        server.await.unwrap();
    }

    #[tokio::test]
    async fn fetch_hop_surfaces_redirect_location() {
        let addr = spawn_origin(
            Vec::new(),
            None,
            StatusCode::FOUND,
            Some("http://127.0.0.1/next".into()),
        )
        .await;
        match fetch_hop(&target_for(addr), "image/*").await.unwrap() {
            Hop::Redirect(loc) => assert_eq!(loc, "http://127.0.0.1/next"),
            Hop::Body(_) => panic!("expected redirect"),
        }
    }

    #[tokio::test]
    async fn a_non_success_status_is_carried_not_collapsed() {
        // t22-e9: `mw-crypto` renders 404 as "no key published for that lookup" and
        // anything else as "the keyserver failed". That distinction only survives if
        // the CODE reaches the caller.
        for code in [
            StatusCode::NOT_FOUND,
            StatusCode::FORBIDDEN,
            StatusCode::INTERNAL_SERVER_ERROR,
            StatusCode::SERVICE_UNAVAILABLE,
        ] {
            let addr = spawn_origin(Vec::new(), None, code, None).await;
            let err = fetch_hop(&target_for(addr), "*/*").await.unwrap_err();
            assert_eq!(
                err,
                Refusal::Status(code.as_u16()),
                "the upstream status must reach the caller"
            );
            assert_eq!(err.status(), Some(code.as_u16()));
            // A caller that does not care still gets one predicate for both shapes.
            assert!(err.is_upstream_failure());
        }
        // The distinction is real: 404 and 500 are no longer the same value. Without
        // this the loop above would pass against a `Status(_)` that always carried
        // the same code.
        assert_ne!(Refusal::Status(404), Refusal::Status(500));
        // A transport failure is still `Upstream`, NOT a status — nothing invents a
        // code the origin never sent.
        assert!(Refusal::Upstream.is_upstream_failure());
        assert_eq!(Refusal::Upstream.status(), None);
        // And a POLICY refusal is neither: `is_upstream_failure` must not quietly
        // swallow the SSRF gate's own answer.
        assert_eq!(Refusal::Blocked.status(), None);
        assert!(!Refusal::Blocked.is_upstream_failure());
        assert!(!Refusal::BadRequest("x").is_upstream_failure());
        assert!(!Refusal::TooLarge.is_upstream_failure());
    }

    #[tokio::test]
    async fn the_user_agent_is_per_call_and_the_readers_own_is_never_forwarded() {
        use axum::routing::get as aget;
        use std::sync::Arc;
        use std::sync::Mutex;

        // An origin that reports back exactly what it received, so this asserts on
        // the header a server SAW rather than on the value we passed in.
        let seen: Arc<Mutex<Vec<String>>> = Arc::new(Mutex::new(Vec::new()));
        let sink = Arc::clone(&seen);
        let handler = move |headers: axum::http::HeaderMap| {
            let sink = Arc::clone(&sink);
            async move {
                let ua = headers
                    .get(axum::http::header::USER_AGENT)
                    .and_then(|v| v.to_str().ok())
                    .unwrap_or("<none>")
                    .to_string();
                sink.lock().unwrap().push(ua);
                "ok"
            }
        };
        let app: Router = Router::new().route("/img", aget(handler));
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        tokio::spawn(async move {
            let _ = axum::serve(listener, app).await;
        });

        // The default path is unchanged: still the normalized image-proxy UA.
        fetch_hop(&target_for(addr), "image/*").await.unwrap();
        // A caller that needs its own identity gets it (mail providers key off the
        // UA on autodiscovery endpoints, so announcing an image proxy there is
        // wrong).
        fetch_hop_as(&target_for(addr), "application/xml", "mailwoman-autoconfig")
            .await
            .unwrap();

        let seen = seen.lock().unwrap().clone();
        assert_eq!(
            seen,
            vec![PROXY_UA.to_string(), "mailwoman-autoconfig".to_string()]
        );
    }

    #[tokio::test]
    async fn redirect_to_private_target_is_refused_by_the_loop() {
        // A public-looking start that 302s to a private host: the redirect is
        // re-validated and refused. We drive this at the loop level by joining +
        // re-validating the Location, matching `fetch_remote`'s hop check.
        let loc = "http://169.254.169.254/latest/";
        let joined = reqwest::Url::parse("http://cdn.example/x")
            .unwrap()
            .join(loc)
            .unwrap();
        let err = validate_and_resolve(joined).await.unwrap_err();
        assert_eq!(err, Refusal::Blocked);
    }

    // ── the connect pin survives proxy configuration ──────────────────────────

    #[tokio::test]
    async fn hardened_client_ignores_a_configured_proxy_and_honours_the_pin() {
        use std::sync::Arc;
        use std::sync::atomic::{AtomicUsize, Ordering};

        // The pin's whole point is that the connection lands on the address WE
        // resolved. A proxy defeats it: the request is sent to the proxy carrying
        // the HOSTNAME, so the proxy resolves the name again and can be steered
        // somewhere we never validated. `harden_client` sets `no_proxy`, so no
        // proxy configuration — ambient or explicit — can take the request.
        //
        // The host is `pinned.invalid`: RFC 6761 reserves `.invalid` and it cannot
        // resolve in DNS anywhere. So this asserts more than "the fetch worked" —
        // only the pin can produce a connection to the origin at all.
        //
        // Driven through the BUILDER, not `HTTP_PROXY`: env vars are process-global
        // (and `set_var` is `unsafe` in this edition), so setting one here would
        // leak into every other client this binary builds, and the workspace's
        // `--test-threads=1` is the only thing that would stand between that and a
        // cross-test flake. `ClientBuilder::no_proxy` clears explicitly-set proxies
        // AND the environment reader (`auto_sys_proxy`), so an explicit proxy
        // exercises the same one call that closes the env-var path.
        let origin = spawn_origin(
            b"from-the-pinned-origin".to_vec(),
            None,
            StatusCode::OK,
            None,
        )
        .await;

        // A stand-in proxy that only counts connections and hangs up. If the
        // request goes here instead of to the pin, `hits` is non-zero.
        let observer = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let proxy_addr = observer.local_addr().unwrap();
        let hits = Arc::new(AtomicUsize::new(0));
        {
            let hits = Arc::clone(&hits);
            tokio::spawn(async move {
                while let Ok((stream, _)) = observer.accept().await {
                    hits.fetch_add(1, Ordering::SeqCst);
                    drop(stream);
                }
            });
        }

        let client = harden_client(
            reqwest::Client::builder()
                .proxy(reqwest::Proxy::all(format!("http://{proxy_addr}")).unwrap()),
            "pinned.invalid",
            origin,
        )
        .build()
        .unwrap();

        let resp = client
            .get("http://pinned.invalid/img")
            .send()
            .await
            .expect("the pinned address must be contacted, not the proxy");
        assert_eq!(resp.status(), StatusCode::OK);
        assert_eq!(
            resp.bytes().await.unwrap().as_ref(),
            b"from-the-pinned-origin"
        );
        assert_eq!(
            hits.load(Ordering::SeqCst),
            0,
            "the proxy must never receive the request — it would resolve the name itself"
        );
    }
}
