//! Deep-link / `mailto:` commands (plan §2.1 "Deep links / mailto:"; §3 e1).
//!
//! Backs the capability-layer `registerMailtoHandler()` and the `onOpenUrl` bridge.
//! The bundle advertises `mailto:` and `mailwoman:` URL associations. When the OS hands the app a URL (a
//! `mailto:` link clicked elsewhere, or a `mailwoman:` deep link), the shell emits
//! the frontend event `mw://open-url` and keeps the URL until the frontend pulls it. The
//! `platform/tauri.ts`'s `onOpenUrl` listener turns into a composer/navigation.
//!
//! Commands registered by e7 (`tauri::generate_handler!`):
//!   * `mw_register_mailto_handler(app)` -> Result<(), String>
//!
//! URL delivery: `tauri-plugin-deep-link`'s `on_open_url` callback fires with the
//! URLs; e7 wires it (in the Tauri `setup`) to call [`emit_open_url`] per URL, the
//! single choke point for the `mw://open-url` event shape. Schemes handled are
//! pinned by [`HANDLED_SCHEMES`] and unit-tested here.

use std::collections::VecDeque;
use std::sync::Mutex;
use tauri::{Emitter, Manager, Runtime};
#[cfg(any(target_os = "linux", windows))]
use tauri_plugin_deep_link::DeepLinkExt;

/// Frontend event name the capability layer listens on for opened URLs.
pub const OPEN_URL_EVENT: &str = "mw://open-url";

/// The URL schemes the shell can handle. `mailto` is the standard mail association;
/// `mailwoman` is the app's own deep-link scheme (e.g. `mailwoman://thread/7`).
pub const HANDLED_SCHEMES: [&str; 2] = ["mailto", "mailwoman"];
const MAX_PENDING_URLS: usize = 32;
const MAX_URL_BYTES: usize = 64 * 1024;

#[derive(Default)]
pub struct OpenUrls(Mutex<VecDeque<String>>);

/// True when `url` is one the SPA should act on (a `mailto:`/`mailwoman:` link).
/// Used to filter the OS-delivered URLs before forwarding, so unrelated schemes
/// never reach the frontend.
pub fn is_handled_url(url: &str) -> bool {
    url.len() <= MAX_URL_BYTES
        && !url.chars().any(char::is_control)
        && url.split_once(':').is_some_and(|(prefix, _)| {
            HANDLED_SCHEMES
                .iter()
                .any(|scheme| prefix.eq_ignore_ascii_case(scheme))
        })
}

/// Emit an opened URL to the frontend. The single choke point for the
/// `mw://open-url` event: e7's `on_open_url` callback calls this for each handled
/// URL, and the capability layer's `onOpenUrl` receives the raw string.
pub fn emit_open_url<R: Runtime>(app: &tauri::AppHandle<R>, url: &str) -> Result<(), String> {
    if !is_handled_url(url)
        || (crate::windows_policy::current().disable_mailto_handling
            && url
                .split_once(':')
                .is_some_and(|(scheme, _)| scheme.eq_ignore_ascii_case("mailto")))
    {
        return Ok(());
    }
    let state = app.state::<OpenUrls>();
    let mut pending = state.0.lock().map_err(|_| "open URL queue unavailable")?;
    if pending.len() == MAX_PENDING_URLS {
        pending.pop_front();
    }
    pending.push_back(url.to_owned());
    drop(pending);
    app.emit(OPEN_URL_EVENT, url)
        .map_err(|e| format!("emit {OPEN_URL_EVENT}: {e}"))
}

pub fn capture_arguments<R: Runtime, S: AsRef<str>>(
    app: &tauri::AppHandle<R>,
    urls: impl IntoIterator<Item = S>,
) {
    for url in urls {
        let _ = emit_open_url(app, url.as_ref());
    }
}

/// Take links that arrived before the SPA was listening, or since the last signal.
#[tauri::command]
pub fn mw_take_open_urls(state: tauri::State<'_, OpenUrls>) -> Result<Vec<String>, String> {
    Ok(state
        .0
        .lock()
        .map_err(|_| "open URL queue unavailable")?
        .drain(..)
        .collect())
}

/// Register the app-owned scheme on platforms that support runtime registration.
/// Installed bundles advertise mailto through their platform's app chooser.
#[tauri::command]
pub async fn mw_register_mailto_handler<R: Runtime>(
    _app: tauri::AppHandle<R>,
) -> Result<(), String> {
    crate::windows_policy::require_allowed(
        crate::windows_policy::current().disable_mailto_handling,
    )?;
    #[cfg(any(target_os = "linux", windows))]
    _app.deep_link()
        .register("mailwoman")
        .map_err(|e| format!("register mailwoman deep-link scheme: {e}"))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn recognizes_handled_schemes_case_insensitively() {
        assert!(is_handled_url("mailto:ada@example.com"));
        assert!(is_handled_url("MAILTO:ada@example.com"));
        assert!(is_handled_url("mailwoman://thread/7"));
        assert!(is_handled_url("mailwoman:compose"));
    }

    #[test]
    fn rejects_unrelated_and_malformed_urls() {
        assert!(!is_handled_url("https://example.com"));
        assert!(!is_handled_url("file:///etc/passwd"));
        assert!(!is_handled_url("mailto")); // no colon
        assert!(!is_handled_url("mailtox:foo")); // scheme is a prefix but not delimited
        assert!(!is_handled_url("éé€foo:value"));
        assert!(!is_handled_url("mailto:ada@example.com\n"));
        assert!(!is_handled_url(&format!(
            "mailto:{}",
            "x".repeat(MAX_URL_BYTES)
        )));
        assert!(!is_handled_url(""));
    }
}
