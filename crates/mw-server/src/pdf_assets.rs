//! The PDF.js viewer's static library, embedded in the binary.
//!
//! The viewer document (`pdfjs/web/mailwoman.html`) has always been embedded, but
//! the files it loads (`bootstrap.mjs`, `mailwoman.css`, `web/viewer.css`, the
//! library, worker, cmaps, fonts, wasm...) used to come from `MW_WEB_DIR`. A stale
//! or incomplete deployed web folder then answered them with the JSON 404 body, and
//! the browser refused it under `nosniff` (`application/json` is not a script or a
//! stylesheet). Everything the viewer needs is now compiled in, so the document and
//! its assets can never be of different versions.
//!
//! `MW_WEB_DIR` may still supply a library file, but only when its
//! `pdfjs/manifest.json` is byte-identical to the embedded one (the version stamp:
//! upstream version plus every pinned file hash) and the file exists. Our own
//! files (`bootstrap.mjs`, `mailwoman.css`, the entry document) and the worker are
//! always the embedded copy: they are coupled to the embedded document's CSP.
//!
//! Access: these are public, immutable library files that contain no mail. They sit
//! behind the same edge layers as the app shell (source bans, client-access gate,
//! rate limits). The PDF bytes never come from here: the parent fetches them
//! through the authenticated attachment route and hands them to the frame.
use std::{
    borrow::Cow,
    collections::HashMap,
    io::Read,
    path::{Path, PathBuf},
    sync::{Mutex, OnceLock},
    time::{Duration, Instant, SystemTime},
};

use axum::{
    body::Body,
    http::{HeaderMap, HeaderValue, Method, StatusCode, header},
    response::{IntoResponse, Response},
};

use mw_web_assets::pdf as read_pdf_asset;

const WORKER: &str = "pdf.worker.mjs";
const MANIFEST: &str = "pdfjs/manifest.json";

/// Is this (prefix-relative) path one this module owns?
pub(crate) fn owns(path: &str) -> bool {
    path == WORKER || path.starts_with("pdfjs/")
}

/// The Content-Type each embedded file is served with. Explicit, never guessed:
/// under `nosniff` a script or stylesheet with another type is refused outright.
pub(crate) fn mime_for(path: &str) -> &'static str {
    let name = path.rsplit('/').next().unwrap_or(path);
    let Some((_, ext)) = name.rsplit_once('.') else {
        // LICENSE, LICENSE_FOXIT...
        return if name.starts_with("LICENSE") {
            "text/plain; charset=utf-8"
        } else {
            "application/octet-stream"
        };
    };
    match ext.to_ascii_lowercase().as_str() {
        "mjs" | "js" => "text/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "html" => "text/html; charset=utf-8",
        "json" => "application/json",
        "wasm" => "application/wasm",
        "svg" => "image/svg+xml",
        "gif" => "image/gif",
        "png" => "image/png",
        "ttf" => "font/ttf",
        "ftl" => "text/plain; charset=utf-8",
        // Binary CMaps, Type 1 fonts and ICC profiles are fetched as bytes.
        _ => "application/octet-stream",
    }
}

fn manifest_files(bytes: &[u8]) -> Option<Vec<String>> {
    let value: serde_json::Value = serde_json::from_slice(bytes).ok()?;
    Some(value.get("files")?.as_object()?.keys().cloned().collect())
}

/// Per-file override from `MW_WEB_DIR`, valid only for pinned upstream files and
/// only when the deployed manifest equals the embedded one.
fn deployed(dir: &Path, path: &str, pinned: &[String]) -> Option<Vec<u8>> {
    let rel = path.strip_prefix("pdfjs/")?;
    if !pinned.iter().any(|f| f == rel) || !manifest_matches(dir) {
        return None;
    }
    std::fs::read(dir.join(path)).ok()
}

type StampCache = Mutex<HashMap<PathBuf, (SystemTime, u64, Instant, bool)>>;

/// Is the deployed `pdfjs/manifest.json` identical to the embedded one? Cached by
/// (mtime, length) so a viewer load does not re-read it for every asset.
fn manifest_matches(dir: &Path) -> bool {
    static CACHE: OnceLock<StampCache> = OnceLock::new();
    let file = dir.join(MANIFEST);
    let Ok(meta) = std::fs::metadata(&file) else {
        return false;
    };
    let stamp = (
        meta.modified().unwrap_or(SystemTime::UNIX_EPOCH),
        meta.len(),
    );
    let cache = CACHE.get_or_init(Default::default);
    if let Ok(map) = cache.lock()
        && let Some((m, l, checked, ok)) = map.get(&file)
        && (*m, *l) == stamp
        && checked.elapsed() < Duration::from_secs(1)
    {
        return *ok;
    }
    let ok = read_pdf_asset(MANIFEST).is_some_and(|embedded| {
        let Ok(file) = std::fs::File::open(&file) else {
            return false;
        };
        let mut disk = Vec::new();
        file.take(embedded.len() as u64 + 1)
            .read_to_end(&mut disk)
            .is_ok()
            && disk == embedded.as_ref()
    });
    if let Ok(mut map) = cache.lock() {
        if map.len() >= 32
            && !map.contains_key(&file)
            && let Some(old) = map
                .iter()
                .min_by_key(|(_, value)| value.2)
                .map(|(key, _)| key.clone())
        {
            map.remove(&old);
        }
        map.insert(file, (stamp.0, stamp.1, Instant::now(), ok));
    }
    ok
}

fn miss(path: &str) -> Response {
    tracing::warn!(
        asset = path,
        "PDF viewer asset is not in the embedded set; this build is missing a file the viewer references"
    );
    let mut resp = (
        StatusCode::NOT_FOUND,
        format!(
            "PDF viewer asset not found: /{path}\nThis server build does not include that PDF.js file. Rebuild or redeploy the server image.\n"
        ),
    )
        .into_response();
    let h = resp.headers_mut();
    h.insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("text/plain; charset=utf-8"),
    );
    h.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    resp
}

/// Same pinned-source selection, executed only inside a bounded loader worker.
pub(crate) fn load_public(web_dir: Option<&Path>, path: &str) -> Option<Cow<'static, [u8]>> {
    let embedded = read_pdf_asset(path)?;
    if let Some(dir) = web_dir {
        let pinned = read_pdf_asset(MANIFEST)
            .and_then(|manifest| manifest_files(&manifest))
            .unwrap_or_default();
        if let Some(bytes) = deployed(dir, path, &pinned) {
            return Some(Cow::Owned(bytes));
        }
    }
    Some(embedded)
}
fn method_refusal() -> Response {
    (
        StatusCode::METHOD_NOT_ALLOWED,
        [
            (header::ALLOW, "GET, HEAD"),
            (header::CONTENT_TYPE, "text/plain; charset=utf-8"),
        ],
        "Method not allowed\n",
    )
        .into_response()
}
pub(crate) async fn response_cached(
    state: &crate::AppState,
    method: &Method,
    path: &str,
    headers: &HeaderMap,
) -> Response {
    if !matches!(*method, Method::GET | Method::HEAD) {
        return method_refusal();
    }
    match state
        .public_assets
        .get(
            crate::public_asset_cache::Source::Pdf,
            crate::public_asset_cache::Variant::Public,
            path,
        )
        .await
    {
        Ok(Some(asset)) => prepared_response(method, path, headers, &asset),
        Ok(None) => miss(path),
        Err(error) => error.response(),
    }
}
/// Compatibility oracle for existing PDF header/source tests; production uses
/// the asynchronous cache path above and the SAME prepared response builder.
#[cfg(test)]
pub(crate) fn response(
    web_dir: Option<&Path>,
    method: &Method,
    path: &str,
    headers: &HeaderMap,
) -> Response {
    if !matches!(*method, Method::GET | Method::HEAD) {
        return method_refusal();
    }
    let Some(bytes) = load_public(web_dir, path) else {
        return miss(path);
    };
    prepared_response(
        method,
        path,
        headers,
        &crate::public_asset_cache::Prepared::new(bytes),
    )
}
fn prepared_response(
    method: &Method,
    path: &str,
    headers: &HeaderMap,
    asset: &crate::public_asset_cache::Prepared,
) -> Response {
    let len = asset.bytes.len();
    let mut resp = super::asset_response_prepared(path, mime_for(path), asset, headers);
    // The URLs carry no version, so a shared long lifetime could pair a new document
    // with an old library after an upgrade. Always revalidate; the ETag makes it a 304.
    if resp.status().is_success() || resp.status() == StatusCode::NOT_MODIFIED {
        resp.headers_mut()
            .insert(header::CACHE_CONTROL, HeaderValue::from_static("no-cache"));
    }
    // The viewer document is sandboxed without `allow-same-origin`, so everything it
    // loads is a cross-origin request from the opaque origin `null`: module scripts,
    // the worker's import, fonts, wasm and `fetch` need CORS, and the stylesheet
    // (a no-cors request) needs a CORP that admits it. These are public library
    // files with no mail and no cookies, so a wildcard grants nothing.
    {
        let h = resp.headers_mut();
        h.insert(
            header::ACCESS_CONTROL_ALLOW_ORIGIN,
            HeaderValue::from_static("*"),
        );
        h.insert(
            "cross-origin-resource-policy",
            HeaderValue::from_static("cross-origin"),
        );
    }
    if *method == Method::HEAD {
        if resp.status() == StatusCode::OK && !resp.headers().contains_key(header::CONTENT_LENGTH) {
            resp.headers_mut()
                .insert(header::CONTENT_LENGTH, HeaderValue::from(len));
        }
        *resp.body_mut() = Body::empty();
    }
    resp
}

/// The outcome of [`audit`].
pub(crate) struct Audit {
    /// `pass`, `warn` or `fail` (Diagnostics vocabulary).
    pub(crate) status: &'static str,
    pub(crate) summary: String,
}

/// Every file the viewer references: those named by the entry document and the
/// bootstrap, plus every pinned upstream file.
fn required() -> Vec<String> {
    let mut out: Vec<String> = vec![
        "pdfjs/web/mailwoman.html".into(),
        "pdfjs/bootstrap.mjs".into(),
        "pdfjs/polyfills.mjs".into(),
        "pdfjs/mailwoman.css".into(),
        "pdfjs/build/pdf.mjs".into(),
        "pdfjs/web/viewer.mjs".into(),
        MANIFEST.into(),
        WORKER.into(),
    ];
    if let Some(html) = read_pdf_asset("pdfjs/web/mailwoman.html")
        && let Ok(html) = std::str::from_utf8(&html)
    {
        out.extend(referenced(html));
    }
    if let Some(m) = read_pdf_asset(MANIFEST).and_then(|m| manifest_files(&m)) {
        out.extend(m.into_iter().map(|f| format!("pdfjs/{f}")));
    }
    out.sort();
    out.dedup();
    out
}

/// Local `src=`/`href=` targets of the entry document, as embedded-set paths
/// (resolved against `pdfjs/web/`).
pub(crate) fn referenced(html: &str) -> Vec<String> {
    let mut out = Vec::new();
    for attr in ["src=\"", "href=\""] {
        for part in html.split(attr).skip(1) {
            let Some(target) = part.split('"').next() else {
                continue;
            };
            if target.is_empty()
                || target.starts_with('#')
                || target.contains(':')
                || target.starts_with("//")
            {
                continue;
            }
            let mut segs: Vec<&str> = vec!["pdfjs", "web"];
            for s in target.split(['?', '#']).next().unwrap_or("").split('/') {
                match s {
                    "." | "" => {}
                    ".." => {
                        segs.pop();
                    }
                    s => segs.push(s),
                }
            }
            out.push(segs.join("/"));
        }
    }
    out
}

/// Check the embedded set is complete and typed, and report whether a deployed
/// `MW_WEB_DIR` copy of the library is current. Cheap enough for a diagnostics run.
pub(crate) fn audit(web_dir: Option<&Path>) -> Audit {
    let pinned = read_pdf_asset(MANIFEST).and_then(|m| manifest_files(&m));
    let Some(pinned) = pinned else {
        return Audit {
            status: "fail",
            summary: "This build has no readable PDF.js version stamp".into(),
        };
    };
    let needed = required();
    let missing: Vec<&String> = needed
        .iter()
        .filter(|p| read_pdf_asset(p).is_none())
        .collect();
    if !missing.is_empty() {
        return Audit {
            status: "fail",
            summary: format!(
                "This build is missing {} file(s) the PDF viewer loads (first: {})",
                missing.len(),
                missing[0]
            ),
        };
    }
    let bad_type = needed.iter().find(|p| {
        let m = mime_for(p);
        (p.ends_with(".mjs") && !m.starts_with("text/javascript"))
            || (p.ends_with(".css") && !m.starts_with("text/css"))
            || (p.ends_with(".wasm") && m != "application/wasm")
    });
    if let Some(p) = bad_type {
        return Audit {
            status: "fail",
            summary: format!("The PDF viewer file {p} would be served with a wrong type"),
        };
    }
    if let Some(dir) = web_dir
        && holds_library_files(&dir.join("pdfjs"))
    {
        let complete = pinned.iter().all(|f| dir.join("pdfjs").join(f).is_file());
        if !manifest_matches(dir) || !complete {
            return Audit {
                status: "warn",
                summary: format!(
                    "The PDF viewer in the web folder is stale or incomplete and is ignored; the {} embedded files are served",
                    needed.len()
                ),
            };
        }
    }
    Audit {
        status: "pass",
        summary: format!(
            "All {} PDF viewer files are present, correctly typed and match this build",
            needed.len()
        ),
    }
}

/// Does a deployed `pdfjs/` folder hold library files? The Docker image ships only
/// the `.gz`/`.br` copies there (t141, 2026-12-08): the raw files are embedded,
/// and the server checks every precompressed copy against the embedded bytes
/// before it serves it. A folder of such copies alone is no deployed library.
fn holds_library_files(dir: &Path) -> bool {
    fn walk(dir: &Path, depth: usize) -> bool {
        let Ok(entries) = std::fs::read_dir(dir) else {
            return false;
        };
        entries.flatten().any(|entry| {
            let path = entry.path();
            match entry.file_type() {
                Ok(kind) if kind.is_dir() => depth < 16 && walk(&path, depth + 1),
                Ok(_) => !matches!(
                    path.extension().and_then(|e| e.to_str()),
                    Some("gz" | "br")
                ),
                Err(_) => true,
            }
        })
    }
    walk(dir, 0)
}

/// Log the audit once at start-up.
pub(crate) fn log_startup_audit(web_dir: Option<&Path>) {
    let a = audit(web_dir);
    match a.status {
        "pass" => tracing::info!("{}", a.summary),
        "warn" => tracing::warn!(
            "{}. Redeploy the web build, or remove pdfjs/ from MW_WEB_DIR.",
            a.summary
        ),
        _ => tracing::error!("{}. Rebuild the server image.", a.summary),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_asset_the_entry_document_and_bootstrap_load_is_embedded_and_typed() {
        let html = std::fs::read_to_string(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../../apps/web/public/pdfjs/web/mailwoman.html"
        ))
        .unwrap();
        let refs = referenced(&html);
        for expected in [
            "pdfjs/bootstrap.mjs",
            "pdfjs/mailwoman.css",
            "pdfjs/web/viewer.css",
            "pdfjs/web/locale/locale.json",
        ] {
            assert!(
                refs.iter().any(|r| r == expected),
                "{expected} not referenced: {refs:?}"
            );
        }
        // Modules the bootstrap imports and the worker it names.
        let boot = std::fs::read_to_string(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../../apps/web/public/pdfjs/bootstrap.mjs"
        ))
        .unwrap();
        for import in [
            "./polyfills.mjs",
            "./build/pdf.mjs",
            "./web/viewer.mjs",
            "../pdf.worker.mjs",
        ] {
            assert!(boot.contains(import), "bootstrap no longer names {import}");
        }
        for path in refs.iter().chain(&required()) {
            assert!(
                read_pdf_asset(path).is_some(),
                "viewer references {path}, which is not vendored"
            );
        }
        let a = audit(None);
        assert_eq!(a.status, "pass", "{}", a.summary);
    }

    #[test]
    fn script_and_style_types_are_never_json_or_guessed() {
        assert_eq!(
            mime_for("pdfjs/bootstrap.mjs"),
            "text/javascript; charset=utf-8"
        );
        assert_eq!(mime_for("pdfjs/web/viewer.css"), "text/css; charset=utf-8");
        assert_eq!(mime_for("pdfjs/web/wasm/qcms_bg.wasm"), "application/wasm");
        assert_eq!(
            mime_for("pdfjs/web/cmaps/78-H.bcmap"),
            "application/octet-stream"
        );
        assert_eq!(
            mime_for("pdfjs/web/locale/en-US/viewer.ftl"),
            "text/plain; charset=utf-8"
        );
    }

    #[test]
    fn a_stale_deployed_manifest_is_ignored() {
        let dir = std::env::temp_dir().join(format!("mw-pdfjs-stale-{}", std::process::id()));
        std::fs::create_dir_all(dir.join("pdfjs")).unwrap();
        std::fs::write(dir.join(MANIFEST), "{\"version\":\"0.0.1\",\"files\":{}}").unwrap();
        assert!(!manifest_matches(&dir));
        let a = audit(Some(&dir));
        assert_eq!(a.status, "warn");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn a_deployed_folder_of_precompressed_copies_only_is_not_a_stale_library() {
        let dir = std::env::temp_dir().join(format!("mw-pdfjs-sidecars-{}", std::process::id()));
        std::fs::create_dir_all(dir.join("pdfjs/build")).unwrap();
        std::fs::write(dir.join("pdfjs/build/pdf.mjs.br"), b"x").unwrap();
        std::fs::write(dir.join("pdfjs/manifest.json.gz"), b"x").unwrap();
        let a = audit(Some(&dir));
        assert_eq!(a.status, "pass", "{}", a.summary);
        // One raw library file makes it a deployed (here incomplete) library again.
        std::fs::write(dir.join("pdfjs/build/pdf.mjs"), b"x").unwrap();
        assert_eq!(audit(Some(&dir)).status, "warn");
        let _ = std::fs::remove_dir_all(&dir);
    }
}

#[cfg(test)]
mod encoding_contract {
    use super::*;
    #[tokio::test]
    async fn compressed_library_head_keeps_selected_length_cors_and_revalidation() {
        let raw = b"export const pdfLibraryFixture='public';\n".repeat(256);
        let mut asset =
            crate::public_asset_cache::Prepared::new(std::borrow::Cow::Owned(raw.clone()));
        asset.compressible = true;
        asset.encodings =
            crate::public_asset_compression::prepare(&raw, true, 1024 * 1024, |_| None);
        let mut headers = HeaderMap::new();
        headers.insert(header::ACCEPT_ENCODING, HeaderValue::from_static("gzip"));
        let response = prepared_response(&Method::HEAD, "pdfjs/build/pdf.mjs", &headers, &asset);
        assert_eq!(response.status(), StatusCode::OK);
        assert_eq!(response.headers()[header::CONTENT_ENCODING], "gzip");
        assert_eq!(
            response.headers()[header::CONTENT_LENGTH],
            asset
                .encodings
                .gzip
                .as_ref()
                .unwrap()
                .bytes
                .len()
                .to_string()
        );
        assert_eq!(response.headers()[header::ACCESS_CONTROL_ALLOW_ORIGIN], "*");
        assert_eq!(response.headers()[header::CACHE_CONTROL], "no-cache");
        assert!(
            axum::body::to_bytes(response.into_body(), 1)
                .await
                .unwrap()
                .is_empty()
        );
        headers.insert(header::ACCEPT_ENCODING, HeaderValue::from_static("*;q=0"));
        let refused = prepared_response(&Method::GET, "pdfjs/build/pdf.mjs", &headers, &asset);
        assert_eq!(refused.status(), StatusCode::NOT_ACCEPTABLE);
        assert_eq!(refused.headers()[header::CACHE_CONTROL], "no-store");
    }
}
