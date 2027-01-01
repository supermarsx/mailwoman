#![forbid(unsafe_code)]
//! HTML email sanitizer per SPEC §7.2.
//!
//! Pipeline:
//! - Real HTML5 parsing via ammonia/html5ever — never regex.
//! - `<script>`, `<object>`, `<embed>`, `<form>`, `<iframe>`, `<svg>`, `<math>`
//!   removed (content of `<script>`/`<style>` dropped from the body flow).
//! - All event-handler attributes stripped (they are not on the allowlist).
//! - URL schemes restricted to http/https/mailto/cid; `javascript:` and
//!   `data:` URLs are neutralized by the scheme allowlist.
//! - Remote images are OFF by default: any `<img src>` that is not a `cid:`
//!   reference has its `src` removed (SPEC §7.2 remote-content policy).
//! - When a remote image is stripped, its host is recorded and a hidden block
//!   marker (`data-mw-blocked-host`, plus `data-mw-tracker` when the host is a
//!   known tracker) is appended to the body (t16 S9). The strip default is
//!   unchanged — the marker only *reports* what was already blocked, so the web
//!   reader can surface "N trackers blocked" without an extra round-trip. The
//!   marker never carries a loadable URL.
//!
//! CSS rewrite (SPEC §7.2 item 3), instead of stripping CSS wholesale:
//! - Inline `style="…"` and `<style>…</style>` blocks are parsed with a real
//!   CSS parser (`cssparser`), never regex.
//! - Declarations are filtered against a property allowlist; unknown/vendor
//!   properties are dropped.
//! - `position:fixed` / `position:sticky` are dropped (overlay/clickjacking).
//! - `@import` (and every at-rule other than `@media`/`@supports`) is dropped.
//! - External `url(…)` is dropped; only internal `cid:` references survive.
//! - `expression(…)` / `javascript:` values are dropped.
//! - `z-index` is clamped to [`MAX_Z_INDEX`].
//! - `<style>` selectors are namespaced under the message container
//!   ([`CONTAINER_CLASS`]) so a message's stylesheet cannot leak out of the
//!   rendered body; the sanitized output is wrapped in a
//!   `<div class="mw-email-body">` when it carries a scoped stylesheet.
//!
//! Remote content (t32 e31a, [`remote`]): [`sanitize_email_html_with`] takes
//! [`SanitizeOptions`]. [`SanitizeOptions::STRIP`] is the behaviour above and what
//! [`sanitize_email_html`] does. [`SanitizeOptions::READER`] keeps each remote
//! image reference (`<img src>`, `srcset`, the `background` attribute and CSS
//! `url()` in image properties) as an unloadable `mw-rc:<n>` placeholder with a
//! hidden marker carrying the original URL, blocks trackers, and removes tracking
//! parameters from links.

pub mod appearance;
mod document_layout;
pub mod mentions;
mod reader;
mod tidy;
pub use reader::{sanitize_email_html_reader, sanitize_email_html_reader_safe};

use std::borrow::Cow;
use std::cell::Cell;
use std::collections::{HashMap, HashSet};
use std::sync::{Arc, Mutex};

use cssparser::{
    AtRuleParser, BasicParseErrorKind, CowRcStr, DeclarationParser, ParseError, Parser,
    ParserInput, ParserState, QualifiedRuleParser, RuleBodyItemParser, RuleBodyParser,
    StyleSheetParser, ToCss, Token,
};

// The wasm-bindgen surface (plan §1.3): sanitize decrypted E2EE HTML in the browser
// crypto worker, never on the server. Gated on the wasm32 target so the native build
// never links wasm-bindgen and the engine consumers (mw-render/mw-export/mw-server)
// stay unchanged; the sanitize policy below is target-agnostic (ammonia + cssparser
// are pure-Rust + wasm-compatible). e8b builds it to wasm via `scripts/build-wasm.*`
// into `apps/web/src/wasm/mw-sanitize`.
#[cfg(target_arch = "wasm32")]
mod wasm;

/// Placeholders, trackers and link cleaning (t32 e31a).
pub mod remote;

/// What happens to a remote (non-`cid:`) image reference.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RemoteImages {
    /// Removed; the host is reported in a hidden marker. Nothing about the URL is
    /// kept in the output.
    Strip,
    /// Replaced by an unloadable `mw-rc:<n>` placeholder, with the original URL in
    /// a hidden marker for the reader to have signed (see [`remote`]).
    Placeholder,
}

/// How [`sanitize_email_html_with`] treats remote content. The script, handler,
/// scheme and CSS rules do not change with these.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct SanitizeOptions {
    /// Remote images.
    pub remote_images: RemoteImages,
    /// With [`RemoteImages::Placeholder`]: a tracker by URL (listed host or beacon
    /// shape) is stripped instead of kept as a placeholder. Trackers by declared
    /// size are always marked. No effect with [`RemoteImages::Strip`], which keeps
    /// nothing loadable.
    pub block_trackers: bool,
    /// Remove the tracking parameters in `data/tracking_params.txt` from http(s)
    /// links, and record each original in a hidden marker.
    pub clean_links: bool,
}

impl SanitizeOptions {
    /// The behaviour of [`sanitize_email_html`] since before 26.20.
    pub const STRIP: SanitizeOptions = SanitizeOptions {
        remote_images: RemoteImages::Strip,
        block_trackers: true,
        clean_links: false,
    };

    /// The reader's defaults on a new install (plan R): remote images as
    /// placeholders, trackers blocked, links cleaned.
    pub const READER: SanitizeOptions = SanitizeOptions {
        remote_images: RemoteImages::Placeholder,
        block_trackers: true,
        clean_links: true,
    };
}

/// Class applied to the wrapper `<div>` that scopes a message's stylesheet.
/// `<style>` selectors are rewritten to sit under `.mw-email-body …`.
pub const CONTAINER_CLASS: &str = "mw-email-body";

/// Upper bound enforced on any `z-index` declaration. The rendered body already
/// lives in a sandboxed, opaque-origin iframe, so this is defense-in-depth
/// against overlay tricks within the message itself.
pub const MAX_Z_INDEX: i64 = 1000;

/// A remote resource the sanitizer stripped from a message body: the host it would
/// have loaded from, and whether that host was classified as a tracker. Surfaced to
/// the body as a hidden block marker so the web reader can report it (t16 S9).
#[derive(Debug, Clone, PartialEq, Eq)]
struct BlockedResource {
    host: String,
    tracker: bool,
}

/// A remote image kept as placeholder `mw-rc:<index>`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RemoteImageReference {
    pub url: String,
    pub tracker: bool,
}

/// References obtained from the sanitizer's own parse, never from input markers.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct RemoteReferences {
    pub images: Vec<RemoteImageReference>,
    pub links: Vec<String>,
}

/// What one sanitize run records while ammonia walks the document. The attribute
/// filter cannot add attributes or elements, so what it removes or rewrites is
/// reported afterwards as hidden markers built from this.
#[derive(Debug)]
struct Recorded {
    opts: SanitizeOptions,
    blocked: Vec<BlockedResource>,
    refs: Vec<RemoteImageReference>,
    /// `(original, cleaned)` for each link whose tracking parameters were removed.
    links: Vec<(String, String)>,
    link_urls: Vec<String>,
    /// Only declaration lists whose parse emitted no resource records.
    inline_styles: HashMap<String, String>,
}

impl Recorded {
    fn new(opts: SanitizeOptions) -> Recorded {
        Recorded {
            opts,
            blocked: Vec::new(),
            refs: Vec::new(),
            links: Vec::new(),
            link_urls: Vec::new(),
            inline_styles: HashMap::new(),
        }
    }

    fn inline_style(&mut self, value: &str) -> String {
        // Email templates often repeat the same few declarations on every row.
        // Bound both individual entries and the memory retained for this message.
        const MAX_ENTRIES: usize = 128;
        const MAX_ENTRY_BYTES: usize = 512;
        if value.len() > MAX_ENTRY_BYTES {
            return sanitize_declaration_list_with(value, Some(self));
        }
        if let Some(style) = self.inline_styles.get(value) {
            return style.clone();
        }
        let before = (self.refs.len(), self.blocked.len());
        let style = sanitize_declaration_list_with(value, Some(self));
        if before == (self.refs.len(), self.blocked.len())
            && self.inline_styles.len() < MAX_ENTRIES
            && style.len() <= MAX_ENTRY_BYTES
        {
            self.inline_styles.insert(value.to_owned(), style.clone());
        }
        style
    }

    /// The output for one remote image URL: a placeholder, or `None` (stripped,
    /// with the host reported) per the options.
    fn remote_image(&mut self, url: &str) -> Option<String> {
        let tracker = remote::is_tracker_url(url);
        if self.opts.remote_images == RemoteImages::Placeholder
            && remote::is_http_url(url)
            && !(tracker && self.opts.block_trackers)
        {
            self.refs.push(RemoteImageReference {
                url: url.trim().to_string(),
                tracker,
            });
            return Some(remote::placeholder(self.refs.len() - 1));
        }
        if let Some(host) = url_host(url) {
            // The pre-26.20 classification for the strip marker, so `STRIP` output
            // is unchanged; the reader mode uses the listed hosts and beacons.
            let tracker = match self.opts.remote_images {
                RemoteImages::Strip => is_tracker_host(&host),
                RemoteImages::Placeholder => tracker,
            };
            self.blocked.push(BlockedResource { host, tracker });
        }
        None
    }
}

/// Sanitize untrusted HTML email content. Always returns owned, safe HTML.
/// Remote images are stripped ([`SanitizeOptions::STRIP`]).
pub fn sanitize_email_html(input: &str) -> String {
    sanitize_email_html_with(input, &SanitizeOptions::STRIP)
}

/// [`sanitize_email_html`] with the remote-content behaviour chosen by `opts`.
pub fn sanitize_email_html_with(input: &str, opts: &SanitizeOptions) -> String {
    sanitize_email_html_and_references(input, opts).0
}

/// Sanitize a signature template's HTML (t49): [`sanitize_email_html`], plus the
/// one image form a signature can carry. A signature has no attachments of its
/// own, so its images are embedded as `data:` URLs of a raster type, base64
/// encoded (`<img src="data:image/png;base64,...">`). Only an `<img src>` of
/// exactly that shape survives; a `data:` URL anywhere else (a link, `srcset`,
/// `background`, CSS), of another type (SVG, HTML) or not base64 is removed.
/// The web composer turns each embedded image into an inline `cid:` part of the
/// message before it is sent.
pub fn sanitize_signature_html(input: &str) -> String {
    sanitize_core(input, &SanitizeOptions::STRIP, true).0
}

/// A `data:` URL: the scheme, case-insensitive, with nothing before it.
fn is_data_url(value: &str) -> bool {
    value
        .trim_start()
        .get(..5)
        .is_some_and(|scheme| scheme.eq_ignore_ascii_case("data:"))
}

/// `data:image/(png|jpeg|gif|webp);base64,<base64>` exactly (lower case, no
/// whitespace, no parameters), as the web editor writes it.
fn is_embedded_image(value: &str) -> bool {
    let Some(payload) = ["png", "jpeg", "gif", "webp"]
        .iter()
        .find_map(|kind| value.strip_prefix(&format!("data:image/{kind};base64,")))
    else {
        return false;
    };
    let data = payload.trim_end_matches('=');
    !data.is_empty()
        && payload.len() - data.len() <= 2
        && data
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'+' || b == b'/')
}

/// Return the exact image/link references accepted by the same sanitizer pass.
/// Callers handling untrusted remote bodies must bound input bytes beforehand.
pub fn sanitize_email_html_and_references(
    input: &str,
    opts: &SanitizeOptions,
) -> (String, RemoteReferences) {
    sanitize_core(input, opts, false)
}

/// Largest input the sanitiser will process (bytes). Bigger bodies are shown as escaped
/// text (see [`over_limits`]); real mail bodies are far below this.
pub const MAX_INPUT_BYTES: usize = 8 * 1024 * 1024;
/// Deepest element nesting the sanitiser will process. Browsers cap their own parser at
/// 512; deeper input is hostile or machine-generated and would cost super-linear time
/// and stack in the parser and serialiser.
pub const MAX_NESTING_DEPTH: usize = 1024;

/// Elements whose end tag is optional: ignored by the cheap depth estimate, since an
/// unclosed `<p>` or `<li>` does not mean deeper nesting.
const OPTIONAL_END: &[&str] = &[
    "p", "li", "td", "th", "tr", "dt", "dd", "option", "optgroup", "thead", "tbody", "tfoot",
    "colgroup", "body", "html", "head", "rp", "rt",
];

/// Stop the document's nesting estimate at the first tag over the limit.
fn exceeds_nesting_limit(input: &str) -> bool {
    let b = input.as_bytes();
    let mut depth = 0usize;
    for (i, _) in input.match_indices('<') {
        let closing = b.get(i + 1) == Some(&b'/');
        let start = i + 1 + usize::from(closing);
        let mut end = start;
        while end < b.len() && b[end].is_ascii_alphanumeric() {
            end += 1;
        }
        if end > start && b[start].is_ascii_alphabetic() {
            let name = &input[start..end];
            let lower;
            let name = if name.bytes().any(|b| b.is_ascii_uppercase()) {
                lower = name.to_ascii_lowercase();
                lower.as_str()
            } else {
                name
            };
            if !OPTIONAL_END.contains(&name) && !tidy::is_void(name) {
                if closing {
                    depth = depth.saturating_sub(1);
                } else {
                    depth += 1;
                    if depth > MAX_NESTING_DEPTH {
                        return true;
                    }
                }
            }
        }
    }
    false
}

/// `Some(escaped-text fallback)` when `input` exceeds [`MAX_INPUT_BYTES`] or
/// [`MAX_NESTING_DEPTH`]: the first 1 MiB as plain escaped text in a marked `<pre>`
/// escaped, never parsed (a different marker from the reader quarantine, so no "safe alternative" is offered
/// for input that is still too big to sanitise).
pub(crate) fn over_limits(input: &str) -> Option<String> {
    let too_big = input.len() > MAX_INPUT_BYTES;
    if !too_big && !exceeds_nesting_limit(input) {
        return None;
    }
    let cut = input.floor_char_boundary(input.len().min(1024 * 1024));
    // No parse at all: pathological input is exactly what makes parsing slow.
    let text = escape_attr(&input[..cut]);
    Some(format!("<pre data-mw-body-truncated=\"true\">{text}</pre>"))
}

/// The sanitizer pass. `embedded` keeps raster `data:` images ([`sanitize_signature_html`]).
fn sanitize_core(
    input: &str,
    opts: &SanitizeOptions,
    embedded: bool,
) -> (String, RemoteReferences) {
    if let Some(fallback) = over_limits(input) {
        return (fallback, RemoteReferences::default());
    }
    sanitize_within_limits(input, opts, embedded)
}

/// Both entry paths check the size and nesting of this exact input before
/// reaching here. Reader quarantine inspects it between the check and clean.
fn sanitize_within_limits(
    input: &str,
    opts: &SanitizeOptions,
    embedded: bool,
) -> (String, RemoteReferences) {
    let placeholders = opts.remote_images == RemoteImages::Placeholder;
    thread_local! {
        static STRIP: Cell<Option<BodyCleaner>> = const { Cell::new(None) };
        static PLACEHOLDER: Cell<Option<BodyCleaner>> = const { Cell::new(None) };
        static SIGNATURE: Cell<Option<BodyCleaner>> = const { Cell::new(None) };
    }
    let policy = if embedded {
        &SIGNATURE
    } else if placeholders {
        &PLACEHOLDER
    } else {
        &STRIP
    };
    let (body, mut rec) = policy.with(|slot| {
        // The checked-out cleaner belongs to this call. A nested call would
        // get a separate one, and unwinding drops the checked-out instance.
        let cleaner = slot
            .take()
            .unwrap_or_else(|| body_cleaner(placeholders, embedded));
        *cleaner.recorded.lock().expect("sanitize record lock") = Recorded::new(*opts);
        let body = cleaner.builder.clean(input).to_string();
        let recorded = std::mem::replace(
            &mut *cleaner.recorded.lock().expect("sanitize record lock"),
            Recorded::new(SanitizeOptions::STRIP),
        );
        slot.set(Some(cleaner)); // only the allowlist and an empty recorder are retained
        (body, recorded)
    });
    finish_html(input, body, &mut rec)
}

struct BodyCleaner {
    builder: ammonia::Builder<'static>,
    recorded: Arc<Mutex<Recorded>>,
}

fn body_cleaner(placeholders: bool, embedded: bool) -> BodyCleaner {
    // S9 side-channel: the attribute filter runs inside ammonia's single parse and
    // cannot ADD attributes to an element, so it records each stripped remote
    // `<img src>` (and, in placeholder mode, each kept reference and cleaned link)
    // here. After cleaning we emit hidden markers from it. `Arc<Mutex<…>>` because
    // ammonia requires the filter be `Send + Sync + 'static`; there is no
    // cross-thread contention (the clean runs synchronously on this thread).
    let recorded = Arc::new(Mutex::new(Recorded::new(SanitizeOptions::STRIP)));
    let sink = Arc::clone(&recorded);

    let mut builder = ammonia::Builder::default();

    // `<script>` content is dropped entirely (tag + text). `<style>` is dropped
    // from the BODY flow here; its CSS is extracted and re-scoped separately
    // below so selectors can be namespaced under the message container.
    let mut clean_content: HashSet<&str> = HashSet::new();
    clean_content.insert("script");
    clean_content.insert("style");
    builder.clean_content_tags(clean_content);

    // Restrict URL schemes (kills javascript: and data:text/html).
    let mut schemes: HashSet<&str> = HashSet::new();
    schemes.insert("http");
    schemes.insert("https");
    schemes.insert("mailto");
    schemes.insert("tel");
    schemes.insert("cid");
    // Signatures: `data:` passes the scheme check so the filter below can keep
    // the embedded `<img src>` and drop every other `data:` value.
    if embedded {
        schemes.insert("data");
    }
    builder.url_schemes(schemes);

    // Deny unresolved relative URLs — emails have no trusted base. A custom
    // rejecting resolver lets the attribute filter first normalize the one
    // self-contained case we accept: scheme-relative anchor destinations.
    fn deny_unresolved_relative(_: &str) -> Option<Cow<'_, str>> {
        None
    }
    builder.url_relative(ammonia::UrlRelative::Custom(Box::new(
        deny_unresolved_relative,
    )));

    // Allow the presentational attributes CSS needs to target: `style` (inline,
    // sanitized in the filter below), plus `class`/`id` so namespaced `<style>`
    // selectors can match. All are inert inside the sandboxed body iframe.
    let mut generic: HashSet<&str> = HashSet::new();
    generic.insert("lang");
    generic.insert("title");
    generic.insert("style");
    generic.insert("class");
    generic.insert("id");
    generic.insert("dir");
    builder.generic_attributes(generic);

    // HTML mail still commonly uses presentational table/font attributes.
    // These affect layout only; URL-bearing attributes remain on the separate
    // remote-content path below, and events are never admitted.
    builder.add_tags(&["font"]);
    builder.add_tag_attributes("font", &["color", "face", "size"]);
    builder.add_tag_attributes(
        "table",
        &[
            "width",
            "height",
            "border",
            "cellpadding",
            "cellspacing",
            "bgcolor",
            "frame",
            "rules",
        ],
    );
    for tag in ["td", "th"] {
        builder.add_tag_attributes(tag, &["width", "height", "valign", "bgcolor", "nowrap"]);
    }
    for tag in ["thead", "tbody", "tfoot", "tr"] {
        builder.add_tag_attributes(tag, &["valign", "bgcolor"]);
    }
    for tag in ["col", "colgroup"] {
        builder.add_tag_attributes(tag, &["width", "valign"]);
    }
    builder.add_tag_attributes("img", &["border", "hspace", "vspace"]);
    if embedded {
        builder.add_tag_attributes("img", &["data-mw-filename"]);
    }

    // Placeholder mode also keeps `srcset` and the legacy `background` attribute,
    // rewritten below; neither is a URL attribute to ammonia, so the filter checks
    // their schemes itself. In strip mode they stay off the allowlist, so `STRIP`
    // output is unchanged.
    if placeholders {
        builder.add_tag_attributes("img", &["srcset"]);
        for tag in ["table", "td", "th", "tr"] {
            builder.add_tag_attributes(tag, &["background"]);
        }
    }

    // One attribute filter: remote image references (stripped or kept as
    // placeholders), link cleaning, and inline `style` through the CSS
    // declaration sanitizer.
    builder.attribute_filter(move |element, attribute, value| -> Option<Cow<str>> {
        let record = || sink.lock().expect("sanitize record lock");
        if attribute == "data-mw-filename" {
            let name = value.trim();
            return (embedded
                && element == "img"
                && !name.is_empty()
                && name.len() <= 512
                && !name
                    .chars()
                    .any(|character| character.is_control() || matches!(character, '/' | '\\')))
            .then_some(Cow::Borrowed(name));
        }
        if embedded && is_data_url(value) {
            return (element == "img" && attribute == "src" && is_embedded_image(value))
                .then_some(Cow::Borrowed(value));
        }
        if element == "img" && attribute == "src" && !value.starts_with("cid:") {
            // Remote image: stripped (with its host reported, S9) or replaced by a
            // placeholder, per the options.
            return record().remote_image(value).map(Cow::Owned);
        }
        if element == "img" && attribute == "srcset" {
            let candidates = remote::srcset_candidates(value)?;
            let mut rec = record();
            let mut out = Vec::with_capacity(candidates.len());
            for (url, descriptor) in candidates {
                let url = if url.starts_with("cid:") {
                    url
                } else if remote::is_http_url(&url) {
                    rec.remote_image(&url)?
                } else {
                    return None;
                };
                out.push(if descriptor.is_empty() {
                    url
                } else {
                    format!("{url} {descriptor}")
                });
            }
            return Some(Cow::Owned(out.join(", ")));
        }
        if attribute == "background" {
            if value.starts_with("cid:") {
                return Some(Cow::Borrowed(value));
            }
            if remote::is_http_url(value) {
                return record().remote_image(value).map(Cow::Owned);
            }
            return None;
        }
        if element == "a" && attribute == "href" {
            // Scheme-relative navigation is common in generated HTML mail.
            // Give only anchors an explicit HTTPS scheme: relative image/CSS
            // resources remain denied, and no sender-controlled base is used.
            let normalized = if value.trim().starts_with("//") {
                let candidate = format!("https:{}", value.trim());
                if candidate.chars().any(|c| c.is_control() || c == '\\')
                    || !ammonia::Url::parse(&candidate)
                        .is_ok_and(|url| url.scheme() == "https" && url.has_host())
                {
                    return None;
                }
                Some(candidate)
            } else {
                None
            };
            let href = normalized.as_deref().unwrap_or(value);
            let mut rec = record();
            if rec.opts.clean_links
                && let Some(cleaned) = remote::clean_link(href)
            {
                rec.links.push((value.to_string(), cleaned.clone()));
                if remote::is_http_url(&cleaned) {
                    rec.link_urls.push(cleaned.clone());
                }
                return Some(Cow::Owned(cleaned));
            }
            if remote::is_http_url(href) {
                rec.link_urls.push(href.to_string());
            }
            return Some(normalized.map_or(Cow::Borrowed(value), Cow::Owned));
        }
        if attribute == "style" {
            let sanitized = record().inline_style(value);
            if sanitized.is_empty() {
                return None;
            }
            return Some(Cow::Owned(sanitized));
        }
        Some(Cow::Borrowed(value))
    });

    // Links open nowhere implicitly; add rel hardening.
    builder.link_rel(Some("noopener noreferrer nofollow"));

    BodyCleaner { builder, recorded }
}

fn finish_html(input: &str, body: String, rec: &mut Recorded) -> (String, RemoteReferences) {
    let root_attributes = document_layout::container_attributes(input, rec);

    // Extract every `<style>` block from the original input, allowlist + scope
    // its CSS under the container, and prepend the result inside the wrapper.
    let scoped_css = extract_and_scope_styles(input, Some(rec));

    let body = tidy::tidy(&body, &scoped_css);
    if !rec.refs.is_empty() {
        // Trackers by declared size: an `<img>` whose placeholder is `mw-rc:<n>`
        // and whose width and height are declared at most 2×2.
        for n in declared_pixel_refs(&body) {
            if let Some(r) = rec.refs.get_mut(n) {
                r.tracker = true;
            }
        }
    }

    // S9: emit one hidden block marker per stripped remote image, carrying the host
    // (and a tracker flag) the web reader reports. Inert — a `<span hidden>` with no
    // loadable URL.
    let mut markers = String::new();
    for r in rec.blocked.iter() {
        markers.push_str("<span hidden data-mw-blocked-host=\"");
        markers.push_str(&escape_attr(&r.host));
        markers.push('"');
        if r.tracker {
            markers.push_str(" data-mw-tracker");
        }
        markers.push_str("></span>");
    }
    // One marker per placeholder: its number, the original URL (a `data-`
    // attribute, which nothing fetches) and its host, so the existing blocked
    // report counts it until the reader loads it.
    for (n, r) in rec.refs.iter().enumerate() {
        markers.push_str(&format!(
            "<span hidden data-mw-rc=\"{n}\" data-mw-rc-url=\""
        ));
        markers.push_str(&escape_attr(&r.url));
        markers.push('"');
        if let Some(host) = url_host(&r.url) {
            markers.push_str(" data-mw-blocked-host=\"");
            markers.push_str(&escape_attr(&host));
            markers.push('"');
        }
        if r.tracker {
            markers.push_str(" data-mw-tracker");
        }
        markers.push_str("></span>");
    }
    // One marker per cleaned link, so the reader can show the original on hover.
    for (original, cleaned) in rec.links.iter() {
        markers.push_str("<span hidden data-mw-link-cleaned=\"");
        markers.push_str(&escape_attr(cleaned));
        markers.push_str("\" data-mw-link-original=\"");
        markers.push_str(&escape_attr(original));
        markers.push_str("\"></span>");
    }

    let html = if scoped_css.is_empty() && markers.is_empty() && root_attributes.is_none() {
        body
    } else {
        let style = if scoped_css.is_empty() {
            String::new()
        } else {
            format!("<style>{scoped_css}</style>")
        };
        let attributes = root_attributes.unwrap_or_else(|| format!("class=\"{CONTAINER_CLASS}\""));
        format!("<div {attributes}>{style}{body}{markers}</div>")
    };
    let references = RemoteReferences {
        images: std::mem::take(&mut rec.refs),
        links: std::mem::take(&mut rec.link_urls),
    };
    (html, references)
}

/// Extract the lower-cased host from an absolute `http`/`https` URL (the only
/// remote schemes ammonia lets through to a stripped `<img src>`). Strips any
/// `user:pass@` userinfo and `:port`. Returns `None` for a URL with no host.
fn url_host(url: &str) -> Option<String> {
    // Drop the scheme (`http://` / `https://`); `//host…` protocol-relative refs are
    // denied upstream by `url_relative(Deny)`, so an absolute scheme is present.
    let after_scheme = url.split_once("://").map(|(_, rest)| rest)?;
    // Authority ends at the first `/`, `?`, or `#`.
    let authority = after_scheme
        .split(['/', '?', '#'])
        .next()
        .unwrap_or(after_scheme);
    // Drop any userinfo before an `@`.
    let host_port = authority.rsplit_once('@').map_or(authority, |(_, hp)| hp);
    // Drop a `:port` suffix. An IPv6 literal is bracketed (`[::1]`) — keep the
    // brackets' contents; there is no bare `:port` to trim inside them.
    let host = if let Some(stripped) = host_port.strip_prefix('[') {
        stripped.split(']').next().unwrap_or(stripped)
    } else {
        host_port.split(':').next().unwrap_or(host_port)
    };
    let host = host.trim().to_ascii_lowercase();
    (!host.is_empty()).then_some(host)
}

/// Best-effort classification of a remote-image host as an email tracker (open/read
/// pixel), used only to set the OPTIONAL `data-mw-tracker` marker. The honest
/// primary signal is the blocked COUNT (every stripped remote image); this subset
/// flag is heuristic, matching a curated set of known bulk-mail/analytics tracking
/// domains plus a small set of conventional tracking sub-domain labels. It never
/// gates loading — an image is blocked (or granted) regardless of this flag.
fn is_tracker_host(host: &str) -> bool {
    // Known tracker / bulk-mail-analytics domains (matched as a domain suffix so
    // `x.list-manage.com` counts). Not exhaustive; a reporting aid, not a blocklist.
    const TRACKER_SUFFIXES: &[&str] = &[
        "list-manage.com",
        "mailchimp.com",
        "sendgrid.net",
        "sendgrid.com",
        "mailgun.org",
        "mandrillapp.com",
        "sparkpostmail.com",
        "sendinblue.com",
        "sibautomation.com",
        "hubspot.com",
        "hubspotemail.net",
        "doubleclick.net",
        "google-analytics.com",
        "googletagmanager.com",
        "mixpanel.com",
        "segment.com",
        "branch.io",
        "mailtrack.io",
        "bananatag.com",
        "yesware.com",
        "streak.com",
        "getnotify.com",
        "convertkit-mail.com",
        "constantcontact.com",
        "rs6.net",
        "exct.net",
        "mktoresp.com",
        "pardot.com",
        "cmail19.com",
        "createsend.com",
    ];
    if TRACKER_SUFFIXES
        .iter()
        .any(|s| host == *s || host.ends_with(&format!(".{s}")))
    {
        return true;
    }
    // Conventional tracking sub-domain labels (`track.`, `click.`, `pixel.`, …).
    const TRACKER_LABELS: &[&str] = &[
        "track", "tracking", "trk", "click", "clicks", "pixel", "beacon", "open", "opens", "email",
        "mailstat", "mtrack",
    ];
    let first_label = host.split('.').next().unwrap_or(host);
    TRACKER_LABELS.contains(&first_label)
}

/// Minimal HTML attribute-value escaping for the block-marker host (already a
/// parsed, lower-cased host, but escaped defensively so a hostile label cannot break
/// out of the double-quoted attribute).
fn escape_attr(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for c in s.chars() {
        match c {
            '&' => out.push_str("&amp;"),
            '"' => out.push_str("&quot;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            _ => out.push(c),
        }
    }
    out
}

/// The placeholder numbers of `<img>` elements in sanitized `body` that are
/// declared at most 2×2 pixels, by `width`/`height` attributes or by `width`/
/// `height` in their inline style.
///
/// Read-only: it re-parses the sanitizer's own output with every element but
/// `<img>` removed and reads the attributes back, so each size is tied to its
/// placeholder number rather than to a position in the document.
fn declared_pixel_refs(body: &str) -> Vec<usize> {
    if !body.contains(remote::PLACEHOLDER_SCHEME) {
        return Vec::new();
    }
    let mut schemes: HashSet<&str> = HashSet::new();
    schemes.insert(remote::PLACEHOLDER_SCHEME);
    let imgs = ammonia::Builder::empty()
        .add_tags(&["img"])
        .add_tag_attributes("img", &["src", "width", "height", "style"])
        .url_schemes(schemes)
        .clean(body)
        .to_string();
    let mut out = Vec::new();
    let mut rest = imgs.as_str();
    while let Some(start) = rest.find("<img") {
        let tail = &rest[start..];
        let end = tail.find('>').unwrap_or(tail.len());
        let attrs = serialized_attrs(&tail[..end]);
        rest = &tail[end..];
        let get = |name: &str| {
            attrs
                .iter()
                .find(|(k, _)| k == name)
                .map(|(_, v)| v.as_str())
        };
        let Some(n) = get("src").and_then(remote::parse_placeholder) else {
            continue;
        };
        let style = get("style").unwrap_or("");
        let from_style = |prop: &str| {
            style.split(';').find_map(|d| {
                let (k, v) = d.split_once(':')?;
                (k.trim().eq_ignore_ascii_case(prop)).then(|| remote::attr_pixels(v))?
            })
        };
        let width = from_style("width").or_else(|| get("width").and_then(remote::attr_pixels));
        let height = from_style("height").or_else(|| get("height").and_then(remote::attr_pixels));
        if remote::is_pixel(width, height) {
            out.push(n);
        }
    }
    out
}

/// The `name="value"` pairs of one serialized start tag (html5ever's serializer
/// always double-quotes and escapes `&` and `"` in attribute values).
fn serialized_attrs(tag: &str) -> Vec<(String, String)> {
    let mut out = Vec::new();
    let mut rest = tag;
    while let Some(eq) = rest.find("=\"") {
        let name = rest[..eq]
            .rsplit(|c: char| c.is_whitespace())
            .next()
            .unwrap_or("")
            .to_ascii_lowercase();
        let after = &rest[eq + 2..];
        let Some(close) = after.find('"') else {
            break;
        };
        let value = after[..close]
            .replace("&quot;", "\"")
            .replace("&lt;", "<")
            .replace("&gt;", ">")
            .replace("&nbsp;", "\u{a0}")
            .replace("&amp;", "&");
        out.push((name, value));
        rest = &after[close + 1..];
    }
    out
}

/// Parse the input, isolate its `<style>` blocks, and return one scoped, filtered
/// stylesheet (or an empty string when there are none).
fn extract_and_scope_styles(input: &str, mut rec: Option<&mut Recorded>) -> String {
    // Cheap guard: no `<style` substring means no stylesheet to process.
    if !contains_ignore_ascii_case(input, "<style") {
        return String::new();
    }

    // Re-run the real HTML5 parser (ammonia) keeping ONLY `<style>` elements and
    // their raw text. Everything else (including `<script>`) is dropped, so the
    // result is a well-formed string whose only tags are `<style>…</style>` with
    // verbatim (raw-text, unescaped) CSS — safe to slice by tag boundary.
    let isolated = ammonia::Builder::empty()
        .add_tags(&["style"])
        .rm_clean_content_tags(&["style"])
        .clean(input)
        .to_string();

    let mut out = String::new();
    let mut rest = isolated.as_str();
    while let Some(open) = rest.find("<style") {
        let after_open = &rest[open..];
        let Some(gt) = after_open.find('>') else {
            break;
        };
        let content_start = open + gt + 1;
        let tail = &rest[content_start..];
        // Raw-text parsing guarantees `</style` cannot appear inside the CSS.
        let Some(close) = tail.find("</style") else {
            break;
        };
        let css = &tail[..close];
        out.push_str(&sanitize_stylesheet_with(
            css,
            CONTAINER_CLASS,
            rec.as_deref_mut(),
        ));
        let after_close = &tail[close..];
        let Some(cgt) = after_close.find('>') else {
            break;
        };
        rest = &tail[close + cgt + 1..];
    }
    out
}

fn contains_ignore_ascii_case(haystack: &str, needle: &str) -> bool {
    let needle = needle.as_bytes();
    if needle.is_empty() {
        return true;
    }
    haystack
        .as_bytes()
        .windows(needle.len())
        .any(|w| w.eq_ignore_ascii_case(needle))
}

// ── CSS property allowlist ───────────────────────────────────────────────────

/// Visual/layout CSS properties permitted in email. `position` is allowed so
/// `relative`/`absolute` survive; the `fixed`/`sticky` VALUES are rejected in
/// [`check_and_finish`]. `z-index` is allowed but clamped.
fn is_allowed_property(name: &str) -> bool {
    matches!(
        name,
        // color / background
        "color"
            | "opacity"
            | "background"
            | "background-color"
            | "background-image"
            | "background-position"
            | "background-repeat"
            | "background-size"
            | "background-clip"
            | "background-origin"
            | "background-attachment"
            // font / text
            | "font"
            | "font-family"
            | "font-size"
            | "font-style"
            | "font-weight"
            | "font-variant"
            | "font-variant-numeric"
            | "font-variant-caps"
            | "font-kerning"
            | "font-stretch"
            | "line-height"
            | "letter-spacing"
            | "word-spacing"
            | "text-align"
            | "text-align-last"
            | "text-decoration"
            | "text-decoration-color"
            | "text-decoration-line"
            | "text-decoration-style"
            | "text-decoration-thickness"
            | "text-underline-offset"
            | "text-size-adjust"
            | "text-transform"
            | "text-indent"
            | "text-shadow"
            | "text-overflow"
            | "white-space"
            | "word-break"
            | "word-wrap"
            | "overflow-wrap"
            | "direction"
            | "unicode-bidi"
            | "vertical-align"
            | "tab-size"
            | "quotes"
            | "content"
            // list
            | "list-style"
            | "list-style-type"
            | "list-style-position"
            | "list-style-image"
            // box model
            | "margin"
            | "margin-top"
            | "margin-right"
            | "margin-bottom"
            | "margin-left"
            | "margin-block"
            | "margin-block-start"
            | "margin-block-end"
            | "margin-inline"
            | "margin-inline-start"
            | "margin-inline-end"
            | "padding"
            | "padding-top"
            | "padding-right"
            | "padding-bottom"
            | "padding-left"
            | "padding-block"
            | "padding-block-start"
            | "padding-block-end"
            | "padding-inline"
            | "padding-inline-start"
            | "padding-inline-end"
            | "border"
            | "border-width"
            | "border-style"
            | "border-color"
            | "border-top"
            | "border-right"
            | "border-bottom"
            | "border-left"
            | "border-top-width"
            | "border-right-width"
            | "border-bottom-width"
            | "border-left-width"
            | "border-top-style"
            | "border-right-style"
            | "border-bottom-style"
            | "border-left-style"
            | "border-top-color"
            | "border-right-color"
            | "border-bottom-color"
            | "border-left-color"
            | "border-radius"
            | "border-top-left-radius"
            | "border-top-right-radius"
            | "border-bottom-left-radius"
            | "border-bottom-right-radius"
            | "border-collapse"
            | "border-spacing"
            | "box-sizing"
            | "box-shadow"
            | "outline"
            | "outline-color"
            | "outline-style"
            | "outline-width"
            | "outline-offset"
            // sizing / layout
            | "width"
            | "min-width"
            | "max-width"
            | "height"
            | "min-height"
            | "max-height"
            | "inline-size"
            | "min-inline-size"
            | "max-inline-size"
            | "block-size"
            | "min-block-size"
            | "max-block-size"
            | "display"
            | "visibility"
            | "overflow"
            | "overflow-x"
            | "overflow-y"
            | "float"
            | "clear"
            | "clip"
            | "object-fit"
            | "object-position"
            | "aspect-ratio"
            // positioning (values gated separately)
            | "position"
            | "top"
            | "right"
            | "bottom"
            | "left"
            | "z-index"
            // table
            | "caption-side"
            | "empty-cells"
            | "table-layout"
            // flex / grid
            | "flex"
            | "flex-direction"
            | "flex-wrap"
            | "flex-flow"
            | "flex-grow"
            | "flex-shrink"
            | "flex-basis"
            | "justify-content"
            | "justify-items"
            | "justify-self"
            | "align-items"
            | "align-self"
            | "align-content"
            | "order"
            | "gap"
            | "row-gap"
            | "column-gap"
            | "grid"
            | "grid-template"
            | "grid-template-columns"
            | "grid-template-rows"
            | "grid-template-areas"
            | "grid-auto-columns"
            | "grid-auto-rows"
            | "grid-auto-flow"
            | "grid-column"
            | "grid-row"
            | "grid-area"
            | "place-items"
            | "place-content"
            | "place-self"
            // misc visual
            | "cursor"
            | "transform"
            | "transform-origin"
            | "transition"
            | "transition-property"
            | "transition-duration"
            | "transition-timing-function"
            | "transition-delay"
    )
}

// ── declaration list parsing (inline styles + rule bodies) ───────────────────

/// A kept declaration is `Some((property, value))`; a dropped one is `None`.
type MaybeDecl = Option<(String, String)>;

/// Sanitizes one declaration list. `rec`, when present, receives remote image
/// URLs in placeholder mode (see [`check_and_finish`]).
struct DeclSanitizer<'r> {
    rec: Option<&'r mut Recorded>,
}

impl<'i> DeclarationParser<'i> for DeclSanitizer<'_> {
    type Declaration = MaybeDecl;
    type Error = ();

    fn parse_value<'t>(
        &mut self,
        name: CowRcStr<'i>,
        input: &mut Parser<'i, 't>,
        _start: &ParserState,
    ) -> Result<MaybeDecl, ParseError<'i, ()>> {
        let property = name.to_ascii_lowercase();
        if !is_allowed_property(&property) {
            // Consumed to the delimiter by the RuleBodyParser regardless.
            return Ok(None);
        }
        let mut value = String::new();
        if append_value_tokens(input, &mut value).is_err() {
            return Ok(None);
        }
        Ok(check_and_finish(
            property,
            value.trim().to_string(),
            self.rec.as_deref_mut(),
        ))
    }
}

// A declaration list rejects nested qualified/at rules (default impls do so).
impl<'i> AtRuleParser<'i> for DeclSanitizer<'_> {
    type Prelude = ();
    type AtRule = MaybeDecl;
    type Error = ();
}
impl<'i> QualifiedRuleParser<'i> for DeclSanitizer<'_> {
    type Prelude = ();
    type QualifiedRule = MaybeDecl;
    type Error = ();
}
impl<'i> RuleBodyItemParser<'i, MaybeDecl, ()> for DeclSanitizer<'_> {
    fn parse_declarations(&self) -> bool {
        true
    }
    fn parse_qualified(&self) -> bool {
        false
    }
}

/// Apply the value-level policy and produce the final declaration (or drop it).
///
/// An external `url(…)` drops the declaration, except in placeholder mode for the
/// properties that paint an image, where each http(s) URL becomes a placeholder
/// (see [`rewrite_image_urls`]).
fn check_and_finish(property: String, value: String, rec: Option<&mut Recorded>) -> MaybeDecl {
    if value.is_empty() {
        return None;
    }
    let low = value.to_ascii_lowercase();
    if low.contains("expression(") || low.contains("javascript:") {
        return None;
    }
    let value = if has_external_url(&low) {
        match rec {
            Some(r)
                if r.opts.remote_images == RemoteImages::Placeholder
                    && matches!(
                        property.as_str(),
                        "background" | "background-image" | "list-style" | "list-style-image"
                    ) =>
            {
                rewrite_image_urls(&value, r)?
            }
            _ => return None,
        }
    } else {
        value
    };
    let low = value.to_ascii_lowercase();
    if property == "position" {
        let first = low.split_whitespace().next().unwrap_or("");
        if first == "fixed" || first == "sticky" {
            return None;
        }
    }
    let value = if property == "z-index" {
        clamp_z_index(&value)
    } else {
        value
    };
    Some((property, value))
}

/// `value` with every http(s) `url(…)` replaced by `url(mw-rc:<n>)`, recording the
/// URL; a `cid:` argument is kept. `None` (drop the declaration) for any other
/// argument, or for a URL the options strip (a tracker with tracker protection on).
fn rewrite_image_urls(value: &str, rec: &mut Recorded) -> Option<String> {
    let low = value.to_ascii_lowercase();
    let mut out = String::with_capacity(value.len());
    let mut i = 0;
    while let Some(p) = low[i..].find("url(") {
        let start = i + p + 4;
        let end = low[start..].find(')').map(|e| start + e)?;
        let arg = value[start..end]
            .trim()
            .trim_matches(|c| c == '"' || c == '\'')
            .trim();
        out.push_str(&value[i..start]);
        if arg.to_ascii_lowercase().starts_with("cid:") {
            out.push_str(&value[start..end]);
        } else if remote::is_http_url(arg) {
            out.push_str(&rec.remote_image(arg)?);
        } else {
            return None;
        }
        out.push(')');
        i = end + 1;
    }
    out.push_str(&value[i..]);
    Some(out)
}

/// True if the (lowercased) value contains a `url(…)` whose target is not a
/// `cid:` reference — i.e. an external/remote/data resource.
fn has_external_url(low: &str) -> bool {
    let mut i = 0;
    while let Some(p) = low[i..].find("url(") {
        let start = i + p + 4;
        let end = low[start..].find(')').map_or(low.len(), |e| start + e);
        let arg = low[start..end]
            .trim()
            .trim_matches(|c| c == '"' || c == '\'')
            .trim();
        if !arg.starts_with("cid:") {
            return true;
        }
        i = end;
    }
    false
}

fn clamp_z_index(value: &str) -> String {
    let mut parts = value.split_whitespace();
    let first = parts.next().unwrap_or("");
    if let Ok(n) = first.parse::<i64>()
        && n > MAX_Z_INDEX
    {
        let rest: Vec<&str> = parts.collect();
        if rest.is_empty() {
            return MAX_Z_INDEX.to_string();
        }
        return format!("{} {}", MAX_Z_INDEX, rest.join(" "));
    }
    value.to_string()
}

/// Serialize a declaration value token-by-token (recursing into function and
/// bracket blocks), inserting minimal whitespace. Mirrors the value-reconstruct
/// approach ammonia uses for its own inline-style filter.
fn append_value_tokens<'i>(
    input: &mut Parser<'i, '_>,
    value: &mut String,
) -> Result<(), ParseError<'i, ()>> {
    let mut first = true;
    loop {
        let token = match input.next() {
            Ok(t) => t,
            Err(e) if matches!(e.kind, BasicParseErrorKind::EndOfInput) => return Ok(()),
            Err(e) => return Err(e.into()),
        };
        if matches!(token, Token::BadString(_) | Token::BadUrl(_)) {
            return Err(input.new_error(BasicParseErrorKind::EndOfInput));
        }
        let is_comma = matches!(token, Token::Comma);
        let closer = match token {
            Token::Function(_) | Token::ParenthesisBlock => Some(")"),
            Token::SquareBracketBlock => Some("]"),
            Token::CurlyBracketBlock => Some("}"),
            _ => None,
        };
        if !first && !is_comma {
            value.push(' ');
        }
        first = false;
        if token.to_css(value).is_err() {
            return Err(input.new_error(BasicParseErrorKind::EndOfInput));
        }
        if let Some(close) = closer {
            input.parse_nested_block(|nested| append_value_tokens(nested, value))?;
            value.push_str(close);
        }
    }
}

/// Sanitize a bare declaration list (an inline `style="…"` value).
#[cfg(test)]
fn sanitize_declaration_list(src: &str) -> String {
    sanitize_declaration_list_with(src, None)
}

/// [`sanitize_declaration_list`], recording remote image URLs into `rec`.
fn sanitize_declaration_list_with(src: &str, rec: Option<&mut Recorded>) -> String {
    let mut input = ParserInput::new(src);
    let mut parser = Parser::new(&mut input);
    let mut out = String::new();
    collect_declarations(&mut parser, &mut out, rec);
    out
}

/// Drive a [`RuleBodyParser`] over `parser`, appending kept declarations as
/// `prop:value` separated by `;`.
fn collect_declarations(parser: &mut Parser, out: &mut String, rec: Option<&mut Recorded>) {
    let mut sink = DeclSanitizer { rec };
    let iter = RuleBodyParser::new(parser, &mut sink);
    for item in iter {
        if let Ok(Some((prop, val))) = item {
            if !out.is_empty() {
                out.push(';');
            }
            out.push_str(&prop);
            out.push(':');
            out.push_str(&val);
        }
    }
}

// ── stylesheet parsing (`<style>` blocks) ────────────────────────────────────

struct StylesheetSanitizer<'a, 'r> {
    container: &'a str,
    rec: Option<&'r mut Recorded>,
}

impl<'i> QualifiedRuleParser<'i> for StylesheetSanitizer<'_, '_> {
    type Prelude = String;
    type QualifiedRule = String;
    type Error = ();

    fn parse_prelude<'t>(
        &mut self,
        input: &mut Parser<'i, 't>,
    ) -> Result<String, ParseError<'i, ()>> {
        let start = input.position();
        while input.next().is_ok() {}
        Ok(input.slice_from(start).to_string())
    }

    fn parse_block<'t>(
        &mut self,
        prelude: String,
        _start: &ParserState,
        input: &mut Parser<'i, 't>,
    ) -> Result<String, ParseError<'i, ()>> {
        let selectors = namespace_selectors(&prelude, self.container);
        if selectors.is_empty() {
            return Ok(String::new());
        }
        let mut decls = String::new();
        collect_declarations(input, &mut decls, self.rec.as_deref_mut());
        if decls.is_empty() {
            return Ok(String::new());
        }
        Ok(format!("{selectors}{{{decls}}}"))
    }
}

impl<'i> AtRuleParser<'i> for StylesheetSanitizer<'_, '_> {
    // (at-rule name, raw prelude text)
    type Prelude = (String, String);
    type AtRule = String;
    type Error = ();

    fn parse_prelude<'t>(
        &mut self,
        name: CowRcStr<'i>,
        input: &mut Parser<'i, 't>,
    ) -> Result<(String, String), ParseError<'i, ()>> {
        let lname = name.to_ascii_lowercase();
        // Only conditional group rules are kept (their bodies get namespaced).
        // Everything else — @import, @charset, @font-face, @keyframes, @page,
        // @namespace, … — is dropped by returning an error.
        if lname == "media" || lname == "supports" {
            let start = input.position();
            while input.next().is_ok() {}
            let raw = input.slice_from(start).to_string();
            Ok((lname, raw))
        } else {
            Err(input.new_error(BasicParseErrorKind::AtRuleInvalid(name)))
        }
    }

    fn parse_block<'t>(
        &mut self,
        prelude: (String, String),
        _start: &ParserState,
        input: &mut Parser<'i, 't>,
    ) -> Result<String, ParseError<'i, ()>> {
        let inner = namespace_rules(input, self.container, self.rec.as_deref_mut());
        if inner.is_empty() {
            return Ok(String::new());
        }
        let (name, raw) = prelude;
        let cond = raw.trim();
        if cond.is_empty() {
            Ok(format!("@{name}{{{inner}}}"))
        } else {
            Ok(format!("@{name} {cond}{{{inner}}}"))
        }
    }
}

/// Parse a rule list from `parser`, namespacing every qualified rule's selectors
/// under `container` and recursing into `@media`/`@supports`.
fn namespace_rules(parser: &mut Parser, container: &str, rec: Option<&mut Recorded>) -> String {
    let mut sink = StylesheetSanitizer { container, rec };
    let mut out = String::new();
    let iter = StyleSheetParser::new(parser, &mut sink);
    for result in iter {
        if let Ok(rule) = result
            && !rule.is_empty()
        {
            out.push_str(&rule);
        }
    }
    out
}

#[cfg(test)]
fn sanitize_stylesheet(src: &str, container: &str) -> String {
    sanitize_stylesheet_with(src, container, None)
}

/// Sanitize and scope one stylesheet, recording remote image URLs into `rec`.
fn sanitize_stylesheet_with(src: &str, container: &str, rec: Option<&mut Recorded>) -> String {
    let mut input = ParserInput::new(src);
    let mut parser = Parser::new(&mut input);
    namespace_rules(&mut parser, container, rec)
}

/// Rewrite a (possibly comma-separated) selector list so every selector is
/// scoped under `.{container}`. A leading `html`/`body`/`:root` maps onto the
/// container element itself; everything else becomes a descendant.
fn namespace_selectors(raw: &str, container: &str) -> String {
    let mut out = String::new();
    for sel in split_top_level_commas(raw) {
        let s = sel.trim();
        if s.is_empty() {
            continue;
        }
        let scoped = namespace_one(s, container);
        if !out.is_empty() {
            out.push(',');
        }
        out.push_str(&scoped);
    }
    out
}

fn namespace_one(selector: &str, container: &str) -> String {
    // Editing an already sanitized fragment must not scope its stylesheet a
    // second time. Only an exact container root or a descendant/child path is
    // reusable; a sibling of the container must still be scoped underneath it.
    let prefix = format!(".{container}");
    if let Some(after) = selector.strip_prefix(&prefix) {
        let mut input = ParserInput::new(after);
        let mut parser = Parser::new(&mut input);
        let first = parser.next().ok();
        if after.is_empty()
            || after.starts_with('>')
            || (after.starts_with(char::is_whitespace)
                && !matches!(first, Some(Token::Delim('+' | '~'))))
        {
            return selector.to_string();
        }
    }
    let lower = selector.to_ascii_lowercase();
    for kw in ["html", "body", ":root"] {
        if lower.starts_with(kw) {
            let after = &selector[kw.len()..];
            let boundary = after
                .chars()
                .next()
                .is_none_or(|c| !(c.is_ascii_alphanumeric() || c == '-' || c == '_' || c == '\\'));
            if boundary {
                // Full-document sheets commonly address `html body ...`. Both
                // roots are represented by our one scoped container, so do not
                // leave a nonexistent descendant <body> in that selector.
                if kw != "body" {
                    let mut input = ParserInput::new(after);
                    let mut parser = Parser::new(&mut input);
                    let mut token = parser.next().ok().cloned();
                    if matches!(token, Some(Token::Delim('>'))) {
                        token = parser.next().ok().cloned();
                    }
                    if matches!(token, Some(Token::Ident(ref name)) if name.eq_ignore_ascii_case("body"))
                    {
                        let start = parser.position();
                        while parser.next().is_ok() {}
                        return format!(".{container}{}", parser.slice_from(start));
                    }
                }
                return format!(".{container}{after}");
            }
        }
    }
    format!(".{container} {selector}")
}

/// Split on commas that are not nested inside `()`/`[]` or a string.
fn split_top_level_commas(s: &str) -> Vec<&str> {
    let mut parts = Vec::new();
    let mut depth: i32 = 0;
    let mut start = 0usize;
    let mut in_str: Option<char> = None;
    for (i, c) in s.char_indices() {
        match in_str {
            Some(q) => {
                if c == q {
                    in_str = None;
                }
            }
            None => match c {
                '"' | '\'' => in_str = Some(c),
                '(' | '[' => depth += 1,
                ')' | ']' => depth = depth.saturating_sub(1),
                ',' if depth == 0 => {
                    parts.push(&s[start..i]);
                    start = i + 1;
                }
                _ => {}
            },
        }
    }
    parts.push(&s[start..]);
    parts
}

#[cfg(test)]
mod tests {
    #[test]
    fn reused_policy_matches_a_fresh_policy_for_each_document() {
        use super::*;
        let fragment = r#"<table><tr><td style="color:red"><img src="https://cdn.example/a"><a href="https://example.org/?utm_source=x">link"#;
        let second = r#"<body style="margin:0"><img src="https://example.org/pixel.gif" width="1" height="1"><p>second"#;
        let custom = SanitizeOptions {
            block_trackers: false,
            clean_links: false,
            ..SanitizeOptions::READER
        };
        for (input, opts, embedded) in [
            (fragment, SanitizeOptions::READER, false),
            (second, custom, false),
            ("", SanitizeOptions::READER, false),
            (fragment, SanitizeOptions::STRIP, false),
            (second, SanitizeOptions::STRIP, true),
            (fragment, custom, false),
        ] {
            let fresh = body_cleaner(opts.remote_images == RemoteImages::Placeholder, embedded);
            *fresh.recorded.lock().unwrap() = Recorded::new(opts);
            let body = fresh.builder.clean(input).to_string();
            let expected = finish_html(input, body, &mut fresh.recorded.lock().unwrap());
            assert_eq!(sanitize_core(input, &opts, embedded), expected);
        }
    }

    #[test]
    fn repeated_styles_preserve_reference_order_and_blocked_markers() {
        use super::*;
        for opts in [SanitizeOptions::STRIP, SanitizeOptions::READER] {
            let mut cached = Recorded::new(opts);
            let mut direct = Recorded::new(opts);
            for _ in 0..3 {
                for value in [
                    "color:red; padding:3px",
                    "width:2px; broken",
                    r#"background-image:url("https://cdn.example/a.png")"#,
                    "background:url(https://list-manage.com/pixel.gif)",
                    "background-image:url(cid:inline)",
                ] {
                    assert_eq!(
                        cached.inline_style(value),
                        sanitize_declaration_list_with(value, Some(&mut direct))
                    );
                }
            }
            assert_eq!(cached.refs, direct.refs);
            assert_eq!(cached.blocked, direct.blocked);
            assert!(cached.inline_styles.contains_key("color:red; padding:3px"));
        }
    }

    // ── signatures (t49) ──────────────────────────────────────────────────────
    const PNG: &str = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

    #[test]
    fn dense_entities_escape_exactly_in_attributes_and_text() {
        // Ampersands, NBSP and other C2-prefixed characters share the
        // serializer's fast scan. Delimiters must reset it in both modes.
        let run = "&\u{a0}©".repeat(16_384);
        let escaped = "&amp;&nbsp;©".repeat(16_384);
        let input = format!(r#"<p title='{run}"{run}&lt;&gt;'>{run}"&gt;{run}&lt;</p>"#);
        let expected = format!(
            r#"<p title="{escaped}&quot;{escaped}&lt;&gt;">{escaped}"&gt;{escaped}&lt;</p>"#
        );
        assert!(super::sanitize_signature_html(&input) == expected);
    }

    #[test]
    fn signature_keeps_an_embedded_raster_image_exactly() {
        let html = format!(r#"<p>Regards <img src="{PNG}" alt="logo"></p>"#);
        assert_eq!(super::sanitize_signature_html(&html), html);
        // The message sanitizer is unchanged: no data: image.
        assert!(!super::sanitize_email_html(&html).contains("data:"));
    }

    #[test]
    fn signature_sanitizer_keeps_inert_image_filenames() {
        let html = format!(
            r#"<p data-mw-filename="other"><img src="{PNG}" data-mw-filename="Logo &amp; brand.png" alt="company"></p>"#
        );
        let signature = super::sanitize_signature_html(&html);
        assert!(signature.contains(r#"data-mw-filename="Logo &amp; brand.png""#));
        assert!(!signature.contains(r#"data-mw-filename="other""#));
        assert!(!super::sanitize_email_html(&html).contains("data-mw-filename"));
        let path = format!(r#"<img src="{PNG}" data-mw-filename="../brand.png">"#);
        assert!(!super::sanitize_signature_html(&path).contains("data-mw-filename"));
    }

    #[test]
    fn signature_drops_every_other_data_url() {
        for bad in [
            r#"<img src="data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Pjwvc2NyaXB0Pjwvc3ZnPg==">"#,
            r#"<img src="data:text/html;base64,PHNjcmlwdD4=">"#,
            r#"<img src="data:image/png,rawbytes">"#,
            r#"<img src=" data:image/png;base64,AAAA">"#,
            r#"<img src="DATA:image/png;base64,AAAA">"#,
            r#"<img src="data:image/png;base64,AA AA">"#,
            r#"<img src="data:image/png;base64,AAAA===">"#,
            r#"<a href="data:image/png;base64,AAAA">x</a>"#,
            r#"<img src="cid:x" srcset="data:image/png;base64,AAAA 2x">"#,
            r#"<table background="data:image/png;base64,AAAA"><tr><td>x</td></tr></table>"#,
            r#"<p style="background:url(data:image/png;base64,AAAA)">x</p>"#,
        ] {
            let out = super::sanitize_signature_html(bad);
            assert!(
                !out.to_ascii_lowercase().contains("data:"),
                "{bad} -> {out}"
            );
        }
    }

    #[test]
    fn signature_still_strips_scripts_handlers_and_remote_images() {
        let out = super::sanitize_signature_html(&format!(
            r#"<p onclick="x()">a<script>evil()</script><img src="https://t.example/p.gif"><img src="{PNG}" onerror="x()"></p>"#
        ));
        assert!(!out.contains("script") && !out.contains("onclick") && !out.contains("onerror"));
        assert!(!out.contains("t.example/p.gif"));
        assert!(out.contains(PNG));
    }

    use super::sanitize_email_html as clean;
    use super::{CONTAINER_CLASS, MAX_Z_INDEX, sanitize_declaration_list, sanitize_stylesheet};

    #[test]
    fn strips_script_tags_and_content() {
        let out = clean(r#"<p>hi</p><script>window.__pwned=1</script>"#);
        assert!(!out.contains("<script"), "{}", &out[..out.len().min(400)]);
        assert!(!out.contains("__pwned"));
        assert!(out.contains("<p>hi</p>"));
    }

    #[test]
    fn strips_event_handlers() {
        let out = clean(r#"<img src="cid:x" onerror="alert(1)"><div onclick="x()">a</div>"#);
        assert!(!out.contains("onerror"));
        assert!(!out.contains("onclick"));
        assert!(!out.contains("alert(1)"));
    }

    #[test]
    fn neutralizes_javascript_urls() {
        let out = clean(r#"<a href="javascript:alert(1)">x</a>"#);
        assert!(!out.contains("javascript:"));
    }

    #[test]
    fn neutralizes_data_html_urls() {
        let out = clean(r#"<a href="data:text/html,<script>1</script>">x</a>"#);
        assert!(!out.contains("data:"));
    }

    #[test]
    fn removes_forms_iframes_objects_embeds() {
        let out = clean(
            r#"<form action="https://evil.example/steal"><input name="pw"></form>
               <iframe src="https://evil.example"></iframe>
               <object data="x"></object><embed src="x">"#,
        );
        for needle in ["<form", "<iframe", "<object", "<embed", "evil.example"] {
            assert!(!out.contains(needle), "found {needle} in {out}");
        }
    }

    #[test]
    fn blocks_remote_images_keeps_cid() {
        let out = clean(r#"<img src="https://tracker.evil/p.gif"><img src="cid:inline1">"#);
        // The remote image is NOT loaded (no remote src survives)...
        assert!(!out.contains(r#"src="https://tracker.evil"#), "{out}");
        assert!(!out.contains("p.gif"), "{out}");
        // ...but the host is surfaced in a hidden, non-loadable block marker (S9).
        assert!(
            out.contains(r#"data-mw-blocked-host="tracker.evil""#),
            "{out}"
        );
        assert!(out.contains("cid:inline1"));
    }

    #[test]
    fn emits_block_marker_per_stripped_remote_image() {
        let out = clean(
            r#"<img src="https://a.example/1.gif"><img src="https://b.example/2.png"><img src="cid:x">"#,
        );
        // One marker per blocked remote image; the cid image is not counted.
        assert_eq!(out.matches("data-mw-blocked-host=").count(), 2, "{out}");
        assert!(out.contains(r#"data-mw-blocked-host="a.example""#), "{out}");
        assert!(out.contains(r#"data-mw-blocked-host="b.example""#), "{out}");
        // Markers are hidden + carry no loadable URL.
        assert!(out.contains("<span hidden data-mw-blocked-host="), "{out}");
    }

    #[test]
    fn marker_host_drops_userinfo_and_port() {
        let out = clean(r#"<img src="https://user:pw@Host.Example:8443/p.gif?u=1">"#);
        assert!(
            out.contains(r#"data-mw-blocked-host="host.example""#),
            "{out}"
        );
        // Credentials never appear in the output.
        assert!(!out.contains("user:pw"), "{out}");
        assert!(!out.contains("8443"), "{out}");
    }

    #[test]
    fn tracker_host_gets_tracker_marker() {
        // A known tracker domain suffix is flagged.
        let out = clean(r#"<img src="https://x.list-manage.com/track/open.php?u=1">"#);
        assert!(out.contains("data-mw-tracker"), "{out}");
        // A conventional `track.` sub-domain label is flagged.
        let out2 = clean(r#"<img src="https://track.shop.example/o.gif">"#);
        assert!(out2.contains("data-mw-tracker"), "{out2}");
        // A plain remote image is blocked but NOT flagged as a tracker.
        let out3 = clean(r#"<img src="https://cdn.shop.example/logo.png">"#);
        assert!(
            out3.contains(r#"data-mw-blocked-host="cdn.shop.example""#),
            "{out3}"
        );
        assert!(!out3.contains("data-mw-tracker"), "{out3}");
    }

    #[test]
    fn no_remote_image_means_no_marker_or_wrapper() {
        let out = clean(r#"<p>hi</p><img src="cid:inline">"#);
        assert!(!out.contains("data-mw-blocked-host"), "{out}");
        assert!(!out.contains(CONTAINER_CLASS), "{out}");
    }

    #[test]
    fn hardens_link_rel() {
        let out = clean(r#"<a href="https://example.org">x</a>"#);
        assert!(out.contains("noopener"));
        assert!(out.contains("noreferrer"));
    }

    #[test]
    fn survives_malformed_soup() {
        let bomb = "<div>".repeat(2000) + "<script>1</script>" + &"</div>".repeat(1999);
        let out = clean(&bomb);
        // Past the nesting limit the body is shown as escaped text in a <pre>, never as markup.
        assert!(!out.contains("<script"), "{}", &out[..out.len().min(400)]);
        assert!(out.contains("data-mw-body-truncated"));
    }

    // ── CSS rewrite (SPEC §7.2 item 3) ───────────────────────────────────────

    #[test]
    fn inline_style_keeps_benign_properties() {
        let out = clean(r#"<p style="color:red;font-weight:bold">hi</p>"#);
        assert!(out.contains("color:red"), "{out}");
        assert!(out.contains("font-weight:bold"), "{out}");
    }

    #[test]
    fn inline_style_drops_unknown_property() {
        // `-moz-binding` (XBL script vector) and other unknowns are dropped.
        let out = clean(r#"<p style="color:red;-moz-binding:url(cid:x)">hi</p>"#);
        assert!(out.contains("color:red"), "{out}");
        assert!(!out.contains("binding"), "{out}");
    }

    #[test]
    fn inline_style_drops_position_fixed_and_sticky() {
        let out = clean(r#"<div style="position:fixed;top:0;color:red">x</div>"#);
        assert!(!out.contains("fixed"), "{out}");
        // benign siblings survive
        assert!(out.contains("color:red"), "{out}");
        let out2 = clean(r#"<div style="position:sticky">x</div>"#);
        assert!(!out2.contains("sticky"), "{out2}");
        // relative/absolute are allowed through
        let out3 = clean(r#"<div style="position:relative">x</div>"#);
        assert!(out3.contains("position:relative"), "{out3}");
    }

    #[test]
    fn inline_style_drops_external_url_keeps_cid() {
        let ext = clean(r#"<div style="background:url(https://evil/x.png)">x</div>"#);
        assert!(!ext.contains("evil"), "{ext}");
        assert!(!ext.contains("url("), "{ext}");
        let cid = clean(r#"<div style="background:url(cid:img1) no-repeat">x</div>"#);
        assert!(cid.contains("cid:img1"), "{cid}");
    }

    #[test]
    fn inline_style_clamps_z_index() {
        let out = clean(r#"<div style="z-index:999999">x</div>"#);
        assert!(
            out.contains(&format!("z-index:{MAX_Z_INDEX}")),
            "expected clamp in {out}"
        );
        assert!(!out.contains("999999"), "{out}");
        // small values are untouched
        let ok = clean(r#"<div style="z-index:5">x</div>"#);
        assert!(ok.contains("z-index:5"), "{ok}");
    }

    #[test]
    fn inline_style_drops_ie_expression() {
        let out = clean(r#"<div style="width:expression(alert(1))">x</div>"#);
        assert!(!out.contains("expression"), "{out}");
        assert!(!out.contains("alert"), "{out}");
    }

    #[test]
    fn style_block_namespaced_and_wrapped() {
        let out = clean(r#"<style>p{color:red}</style><p>hi</p>"#);
        assert!(
            out.contains(&format!(".{CONTAINER_CLASS} p")),
            "expected namespaced selector in {out}"
        );
        assert!(out.contains("color:red"), "{out}");
        assert!(
            out.contains(&format!("class=\"{CONTAINER_CLASS}\"")),
            "expected wrapper in {out}"
        );
        // the class the selector targets survives on the element
        assert!(out.contains("<p>hi</p>"), "{out}");
    }

    #[test]
    fn existing_stylesheet_scope_is_stable_without_admitting_container_siblings() {
        let scoped = sanitize_stylesheet("body{color:red}td{padding:12px}", CONTAINER_CLASS);
        assert_eq!(sanitize_stylesheet(&scoped, CONTAINER_CLASS), scoped);
        for suffix in [" + p", " ~ p", " /**/+p", " /**/~p"] {
            let selector = format!(".{CONTAINER_CLASS}{suffix}");
            let sheet = sanitize_stylesheet(&format!("{selector}{{color:red}}"), CONTAINER_CLASS);
            assert!(
                sheet.starts_with(&format!(".{CONTAINER_CLASS} .{CONTAINER_CLASS}")),
                "{sheet}"
            );
        }
        assert_eq!(
            sanitize_stylesheet(
                &format!(".{CONTAINER_CLASS}>p{{color:red}}"),
                CONTAINER_CLASS
            ),
            format!(".{CONTAINER_CLASS}>p{{color:red}}")
        );
    }

    #[test]
    fn style_block_scopes_class_and_id_selectors() {
        let out = clean(r#"<style>.a{color:red}#b{color:blue}</style><p class="a" id="b">x</p>"#);
        assert!(out.contains(&format!(".{CONTAINER_CLASS} .a")), "{out}");
        assert!(out.contains(&format!(".{CONTAINER_CLASS} #b")), "{out}");
        // class/id are preserved on the element so the CSS can match
        assert!(out.contains(r#"class="a""#), "{out}");
        assert!(out.contains(r#"id="b""#), "{out}");
    }

    #[test]
    fn style_block_body_maps_to_container() {
        let scoped = sanitize_stylesheet("body{margin:0}", CONTAINER_CLASS);
        assert_eq!(scoped, format!(".{CONTAINER_CLASS}{{margin:0}}"));
        let scoped2 = sanitize_stylesheet("body p{color:red}", CONTAINER_CLASS);
        assert_eq!(scoped2, format!(".{CONTAINER_CLASS} p{{color:red}}"));
    }

    #[test]
    fn style_block_drops_import() {
        let out = clean(r#"<style>@import url(https://evil/x.css);p{color:red}</style><p>x</p>"#);
        assert!(!out.contains("@import"), "{out}");
        assert!(!out.contains("evil"), "{out}");
        assert!(out.contains("color:red"), "{out}");
    }

    #[test]
    fn style_block_drops_positioning_and_external_url() {
        let out = clean(
            r#"<style>.x{position:fixed;top:0}.y{background:url(http://evil/a.png)}</style><p>x</p>"#,
        );
        assert!(!out.contains("fixed"), "{out}");
        assert!(!out.contains("evil"), "{out}");
    }

    #[test]
    fn style_block_clamps_z_index() {
        let out = clean(r#"<style>.x{z-index:2147483647}</style><p>x</p>"#);
        assert!(out.contains(&format!("z-index:{MAX_Z_INDEX}")), "{out}");
        assert!(!out.contains("2147483647"), "{out}");
    }

    #[test]
    fn style_block_child_combinator_survives() {
        // Guards against HTML-escaping of `<style>` raw text corrupting CSS `>`.
        let scoped = sanitize_stylesheet("a > b{color:red}", CONTAINER_CLASS);
        assert!(scoped.contains('>'), "combinator lost: {scoped}");
        assert!(scoped.contains("color:red"), "{scoped}");
    }

    #[test]
    fn media_query_inner_selectors_namespaced() {
        let scoped = sanitize_stylesheet("@media (max-width:600px){p{color:red}}", CONTAINER_CLASS);
        assert!(scoped.starts_with("@media (max-width:600px){"), "{scoped}");
        assert!(
            scoped.contains(&format!(".{CONTAINER_CLASS} p")),
            "{scoped}"
        );
    }

    #[test]
    fn multi_selector_list_each_namespaced() {
        let scoped = sanitize_stylesheet("h1, .foo{color:red}", CONTAINER_CLASS);
        assert!(
            scoped.contains(&format!(".{CONTAINER_CLASS} h1")),
            "{scoped}"
        );
        assert!(
            scoped.contains(&format!(".{CONTAINER_CLASS} .foo")),
            "{scoped}"
        );
    }

    #[test]
    fn no_style_block_means_no_wrapper() {
        let out = clean(r#"<p style="color:red">hi</p>"#);
        assert!(!out.contains(CONTAINER_CLASS), "{out}");
        assert!(out.contains("color:red"), "{out}");
    }

    #[test]
    fn declaration_list_helper_filters() {
        let out = sanitize_declaration_list("color:red; position:fixed; font-size:12px");
        assert!(out.contains("color:red"));
        assert!(out.contains("font-size:12px"));
        assert!(!out.contains("fixed"));
    }

    #[test]
    fn font_shorthand_with_functions_preserved() {
        let out = sanitize_declaration_list("color:rgb(1, 2, 3); width:calc(100% - 10px)");
        assert!(out.contains("rgb("), "{out}");
        assert!(out.contains("calc("), "{out}");
    }
}

#[cfg(test)]
mod remote_reference_tests {
    use super::*;
    #[test]
    fn references_come_from_accepted_resources_not_forged_markers() {
        let source = r#"<img src="https://images.example/real.png?a=1&amp;b=2"><img src="https://images.example/pixel.png" width="1" height="1"><a href="https://files.example/report.pdf?utm_source=mail&amp;id=7">file</a><span data-mw-rc="0" data-mw-rc-url="https://attacker.example/fake.png"></span><a href="javascript:alert(1)">bad</a><img src="file:///private">"#;
        let (_, refs) = sanitize_email_html_and_references(
            source,
            &SanitizeOptions {
                remote_images: RemoteImages::Placeholder,
                block_trackers: false,
                clean_links: true,
            },
        );
        assert_eq!(refs.images.len(), 2);
        assert_eq!(
            refs.images[0].url,
            "https://images.example/real.png?a=1&b=2"
        );
        assert!(!refs.images[0].tracker);
        assert!(refs.images[1].tracker);
        assert_eq!(refs.links, ["https://files.example/report.pdf?id=7"]);
    }
}
