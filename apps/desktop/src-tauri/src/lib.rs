//! Mailwoman desktop shell (Tauri v2 · plan §3 e7 — MOUNT/WIRE).
//!
//! THIN client (SPEC §16 / plan §0): this crate embeds the hash-verified
//! `apps/web/dist` SPA (the byte-identical bundle `mw-server` serves via
//! `rust-embed`) and adds OS integration only — **no protocol logic and no forked
//! UI**. The shell loads the same SPA a browser would, verifies the bundle's
//! integrity (§7.4), injects the frozen `globalThis.__MW_CONFIG__` handshake, and
//! points the SPA at the Mailwoman server the app was built or provisioned for
//! (`serverconfig`, t32) over the identical JMAP surface. The native capability layer
//! (`apps/web/src/platform/tauri.ts`) reaches the OS through the `mw_*` commands
//! registered below.
//!
//! e7 (this file) consolidates the Batch-B modules into a running app:
//!   * e1 — notifications / keychain / deep-link / biometric / badge / drag-out
//!     (`badge`, `biometric`, `deeplink`, `dragout`, `keychain`, `notifications`),
//!   * t32 — the server address: baked in at build time or from an administrator's
//!     provisioning file, never entered by the user (`serverconfig`),
//!   * e3 — self-contained local-`mw-server` spawn (`selfcontained`),
//!   * e4 — screen-capture protection (`capture`),
//!   * e7 — desktop push honest-degrade (`push`) + the bundle-hash gate + the
//!     `invoke_handler` registration + the `setup` event bridges + the `__MW_CONFIG__`
//!     injection + the quit-time server shutdown.

pub mod background;
pub mod badge;
pub mod biometric;
pub mod capture;
pub mod deeplink;
pub mod dragout;
pub mod keychain;
pub mod notifications;
pub mod open_files;
pub mod push;
pub mod selfcontained;
pub mod serverconfig;
mod windows_policy;

use serde::Deserialize;
use serde_json::json;
use sha2::{Digest, Sha256};
use tauri::{Manager, RunEvent, WebviewUrl, WebviewWindowBuilder};
#[cfg(target_os = "macos")]
use tauri_plugin_deep_link::DeepLinkExt;

/// The product name: `MW_SHELL_PRODUCT_NAME` at build time (`scripts/build-shells.*`,
/// branding), else "Mailwoman". The window title and the error box caption.
const PRODUCT_NAME: &str = match option_env!("MW_SHELL_PRODUCT_NAME") {
    Some(name) => name,
    None => "Mailwoman",
};

/// The frozen JS handshake (§2.1/§2.5): the shell injects `globalThis.__MW_CONFIG__`
/// before the SPA executes so the capability layer (`platform/index.ts`) knows it is
/// running natively, where its server is, and that the native capability consumers
/// are active. `serverUrl` is the address from `serverconfig` (provisioning file,
/// else the build), or `null` when there is none and the SPA says the app has not
/// been set up (t32). `platform.updater` says whether this build has an update feed
/// (`updater_configured`); the SPA reports it with the version in
/// `X-Mailwoman-Client` (`api/transport.ts`). camelCase matches the existing
/// `__MW_CONFIG__` precedent (`viewers/max-security.ts`).
fn bootstrap_config_script(
    server_url: Option<&str>,
    updater: bool,
    policy: &windows_policy::Policy,
) -> String {
    let cfg = json!({
        "platform": {
            "kind": "desktop",
            "os": std::env::consts::OS,
            "version": env!("CARGO_PKG_VERSION"),
            "updater": updater,
        },
        "serverUrl": server_url,
        "native": true,
        "windowsPolicy": if cfg!(windows) { Some(policy) } else { None },
        // Turn on the passive native consumers (notifications/badge/deep-link/push)
        // in the SPA (`platform/capabilities.ts`). In a Tauri shell `isTauri()`
        // already enables them; this is belt-and-suspenders so the contract is
        // explicit and a non-Tauri embedding of the same bundle stays byte-identical.
        "capabilities": true,
    });
    // Assign early so import-time reads (e.g. `readAdminFloor()`) see it.
    format!(
        "globalThis.__MW_CONFIG__ = Object.assign(globalThis.__MW_CONFIG__ || {{}}, {cfg}); if (globalThis.__MW_CONFIG__.windowsPolicy) Object.freeze(globalThis.__MW_CONFIG__.windowsPolicy);"
    )
}

/// Whether this build has an update feed (t32-cfg §4.18). The committed
/// `tauri.conf.json` has no `plugins.updater` block; `scripts/build-shells.*` adds
/// one, with the deployment's minisign public key and feed URL, only when both
/// `MW_SHELL_UPDATER_PUBKEY` and `MW_SHELL_UPDATER_URL` are set. Without a key and a
/// feed the updater plugin is not registered: it cannot start without a key, and
/// there is nothing to check against.
fn updater_configured(updater: Option<&serde_json::Value>) -> bool {
    let Some(updater) = updater else {
        return false;
    };
    let has_key = updater
        .get("pubkey")
        .and_then(|k| k.as_str())
        .is_some_and(|k| !k.trim().is_empty());
    let has_feed = updater
        .get("endpoints")
        .and_then(|e| e.as_array())
        .is_some_and(|e| !e.is_empty());
    has_key && has_feed
}

/// The build-emitted UI-bundle manifest (`scripts/emit-bundle-hash.mjs`, §7.4 /
/// §2.2). Compiled into the binary via `include_str!` so it cannot be swapped after
/// build; `files` maps each dist-relative path to its SHA-256.
#[derive(Debug, Deserialize)]
struct BundleManifest {
    #[serde(rename = "bundleHash")]
    bundle_hash: String,
    #[serde(rename = "fileCount")]
    file_count: usize,
    files: std::collections::BTreeMap<String, String>,
}

/// The manifest for THIS build's embedded SPA. `include_str!` resolves at compile
/// time against `apps/desktop/src-tauri/bundle-hash.json` — the same file
/// `emit-bundle-hash.mjs` writes from the dist that `frontendDist` embeds, so a
/// correctly-sequenced build (web build → emit-bundle-hash → tauri build) compiles
/// the manifest and the assets from one consistent dist.
const BUNDLE_MANIFEST_JSON: &str = include_str!("../bundle-hash.json");

fn sha256_hex(bytes: &[u8]) -> String {
    let mut h = Sha256::new();
    h.update(bytes);
    let digest = h.finalize();
    let mut s = String::with_capacity(digest.len() * 2);
    for b in digest {
        s.push_str(&format!("{b:02x}"));
    }
    s
}

/// Verify every file the manifest records against the bytes the shell will actually
/// load (`fetch(rel)` returns the embedded asset's ORIGINAL bytes — the caller passes
/// the Tauri asset resolver, which brotli-decompresses so the hash matches the dist
/// file `emit-bundle-hash.mjs` hashed). Per-file comparison is order-independent, so
/// it is robust to the emitter's OS-specific sort order while still catching any
/// tampered or missing SPA asset (§7.4 / risk #9). Returns the count verified, or the
/// first offending path.
fn verify_bundle_files<F>(manifest: &BundleManifest, fetch: F) -> Result<usize, String>
where
    F: Fn(&str) -> Option<Vec<u8>>,
{
    let mut checked = 0usize;
    for (rel, expected_hash) in &manifest.files {
        let bytes =
            fetch(rel).ok_or_else(|| format!("UI-bundle asset missing from shell: {rel}"))?;
        let got = sha256_hex(&bytes);
        if &got != expected_hash {
            return Err(format!(
                "UI-bundle asset hash mismatch for {rel} (expected {}…, got {}…)",
                &expected_hash[..16.min(expected_hash.len())],
                &got[..16.min(got.len())],
            ));
        }
        checked += 1;
    }
    Ok(checked)
}

/// UI-bundle integrity gate (§7.4 / §2.2 / risk #9). Reads the compiled-in manifest
/// and re-hashes every embedded SPA asset via the Tauri asset resolver; a mismatch or
/// a missing asset **aborts launch** before the shell points at any server (tamper
/// gate). Returns `Ok(())` to proceed, or `Err(reason)` to block.
fn verify_bundle_integrity<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> Result<(), String> {
    let manifest: BundleManifest = serde_json::from_str(BUNDLE_MANIFEST_JSON)
        .map_err(|e| format!("bundle-hash.json is unreadable ({e}) — build is inconsistent"))?;

    let resolver = app.asset_resolver();
    let fetch = |rel: &str| -> Option<Vec<u8>> {
        // The resolver keys assets with a leading slash; fall back to the bare path.
        resolver
            .get(format!("/{rel}"))
            .or_else(|| resolver.get(rel.to_string()))
            .map(|a| a.bytes)
    };

    let checked = verify_bundle_files(&manifest, fetch)?;
    eprintln!(
        "[mailwoman] UI-bundle integrity OK: {checked}/{} files match (bundleHash {}…)",
        manifest.file_count,
        &manifest.bundle_hash[..16.min(manifest.bundle_hash.len())]
    );
    Ok(())
}

/// Report a failure the shell cannot start past, and exit. A release build has no
/// console (`windows_subsystem = "windows"`), so on Windows the message is also
/// shown in a message box. Used instead of returning an error from `setup`: Tauri
/// panics on that error inside the event loop, and on Windows the process then
/// stays alive with no window (t30-e6 finding, WebView2 missing).
fn fatal(message: &str) -> ! {
    eprintln!("[mailwoman] FATAL: {message}");
    #[cfg(windows)]
    if !background::is_background() {
        win_message_box(message);
    }
    std::process::exit(1);
}

/// A blocking error box (`MessageBoxW`, user32 — linked by every Windows GUI
/// program, Tauri included), so no crate is needed for it.
#[cfg(windows)]
fn win_message_box(message: &str) {
    #[link(name = "user32")]
    unsafe extern "system" {
        fn MessageBoxW(hwnd: isize, text: *const u16, caption: *const u16, kind: u32) -> i32;
    }
    const MB_OK: u32 = 0x0000_0000;
    const MB_ICONERROR: u32 = 0x0000_0010;
    let wide = |s: &str| {
        s.encode_utf16()
            .chain(std::iter::once(0))
            .collect::<Vec<u16>>()
    };
    let text = wide(message);
    let caption = wide(PRODUCT_NAME);
    // SAFETY: both pointers are NUL-terminated UTF-16 buffers that outlive the
    // call; a null owner window is allowed.
    unsafe {
        MessageBoxW(0, text.as_ptr(), caption.as_ptr(), MB_OK | MB_ICONERROR);
    }
}

/// The message for a host without a usable WebView runtime, or `None` when there
/// is one. Windows needs the WebView2 Runtime; Tauri cannot open a window without
/// it.
fn webview_missing() -> Option<String> {
    match tauri::webview_version() {
        Ok(_) => None,
        Err(e) => Some(format!(
            "Mailwoman needs the Microsoft Edge WebView2 Runtime, which was not found ({e}). \
             Install it from https://developer.microsoft.com/microsoft-edge/webview2/ and start Mailwoman again."
        )),
    }
}

/// Remove the service workers stored in the WebView2 profile before the first
/// window loads (t31-e7 finding). A worker answers the shell's start-up
/// navigation before any SPA code runs, and its fetches leave the WebView: on
/// Windows `http://tauri.localhost` is then answered by whatever listens on
/// loopback port 80, and that page gets the shell's IPC. The SPA no longer
/// registers a worker in a shell (`apps/web/src/sw/register.ts`); this removes one
/// an earlier build registered. Nothing else in the profile (storage, cookies) is
/// touched. The profile is `<app local data>/EBWebView/Default`, the WebView2 user
/// data folder Tauri uses by default. This process has no webview yet; another
/// Mailwoman window that is still open holds the folder's `lockfile`, and then the
/// folder is left alone (that instance removed the workers when it started).
fn remove_stored_service_workers(local_data: &std::path::Path) -> Result<bool, String> {
    let user_data = local_data.join("EBWebView");
    if user_data.join("lockfile").exists() {
        return Err("the WebView2 profile is in use by another Mailwoman window".into());
    }
    let dir = user_data.join("Default").join("Service Worker");
    match std::fs::remove_dir_all(&dir) {
        Ok(()) => Ok(true),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(false),
        Err(e) => Err(format!("{}: {e}", dir.display())),
    }
}

/// Build and run the desktop shell.
pub fn run() {
    let policy = windows_policy::current();
    if policy.disable_background_replay && background::is_background() {
        return;
    }
    if let Some(message) = webview_missing() {
        fatal(&message);
    }
    let context = tauri::generate_context!();
    let updater =
        !policy.disable_updater && updater_configured(context.config().plugins.0.get("updater"));
    let mut builder = tauri::Builder::default();
    if !background::is_background() {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, args, cwd| {
            if args
                .iter()
                .any(|argument| argument == "--background-replay")
            {
                return;
            }
            deeplink::capture_arguments(app, args.iter().skip(1).map(String::as_str));
            open_files::capture_arguments(
                app,
                args.iter().skip(1).map(std::ffi::OsStr::new),
                std::path::Path::new(&cwd),
            );
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }));
    }
    builder = builder
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_deep_link::init());
    if !policy.disable_native_notifications {
        builder = builder.plugin(tauri_plugin_notification::init());
    }
    if updater {
        builder = builder.plugin(tauri_plugin_updater::Builder::new().build());
    }
    let app = builder
        // Self-contained mode's child-process manager (e3), reachable from the
        // `mw_*_local_server` commands and the quit handler.
        .manage(selfcontained::LocalServer::new())
        .manage(open_files::OpenFiles::default())
        .manage(deeplink::OpenUrls::default())
        .invoke_handler(tauri::generate_handler![
            // e1 — OS keychain (session bearer + secure store).
            keychain::mw_keychain_set,
            keychain::mw_keychain_get,
            keychain::mw_keychain_delete,
            // e1 — native notifications + badge.
            notifications::mw_notify,
            badge::mw_set_badge_count,
            // e1 — deep-link / default-mailto.
            deeplink::mw_register_mailto_handler,
            open_files::mw_share_take_pending,
            deeplink::mw_take_open_urls,
            // e1 — biometric app-lock (Windows Hello / honest fallback).
            biometric::mw_biometric_available,
            biometric::mw_biometric_authenticate,
            // e1 — drag-out attachments.
            dragout::mw_dragout_start,
            // e4 — screen-capture protection.
            capture::mw_set_capture_protection,
            // e3 — self-contained local mw-server lifecycle.
            selfcontained::mw_self_contained_status,
            selfcontained::mw_start_local_server,
            selfcontained::mw_stop_local_server,
            // e7 — desktop push (honest degrade; Web Push subscribes in the WebView).
            push::mw_push_subscribe,
            push::mw_push_unsubscribe,
            background::mw_background_replay_schedule,
            background::mw_background_replay_complete,
        ])
        .setup(move |app| {
            // §7.4 tamper gate BEFORE any window loads the SPA or points at a server.
            if let Err(reason) = verify_bundle_integrity(app.handle()) {
                fatal(&format!("UI-bundle integrity check failed: {reason}"));
            }

            // Before the first webview exists (t31-e7): no stored service worker may
            // answer the start-up navigation.
            if cfg!(windows) {
                match app.path().app_local_data_dir() {
                    Ok(dir) => match remove_stored_service_workers(&dir) {
                        Ok(true) => eprintln!("[mailwoman] removed stored service workers"),
                        Ok(false) => {}
                        Err(e) => eprintln!("[mailwoman] service workers not removed: {e}"),
                    },
                    Err(e) => eprintln!("[mailwoman] service workers not removed: {e}"),
                }
            }

            // Deep-link bridge (e1): forward OS-delivered mailto:/mailwoman: URLs to
            // the SPA's `onOpenUrl` via the `mw://open-url` event. Filtered so only
            // handled schemes reach the frontend.
            let background = background::is_background();
            if !background {
                deeplink::capture_arguments(
                    app.handle(),
                    std::env::args_os()
                        .skip(1)
                        .filter_map(|arg| arg.into_string().ok()),
                );
                open_files::capture_arguments(
                    app.handle(),
                    std::env::args_os().skip(1),
                    &std::env::current_dir().unwrap_or_default(),
                );
                #[cfg(target_os = "macos")]
                {
                    let handle = app.handle().clone();
                    app.deep_link().on_open_url(move |event| {
                        for url in event.urls() {
                            let _ = deeplink::emit_open_url(&handle, url.as_str());
                        }
                    });
                    if let Ok(Some(urls)) = app.deep_link().get_current() {
                        for url in urls {
                            let _ = deeplink::emit_open_url(app.handle(), url.as_str());
                        }
                    }
                }
            }

            // Read once at start: a provisioning file changed while the app runs
            // applies at the next start.
            let server = serverconfig::server_url();
            #[cfg(target_os = "macos")]
            if background {
                app.set_activation_policy(tauri::ActivationPolicy::Prohibited);
            }
            let script = if background {
                format!(
                    "{}globalThis.__MW_CONFIG__.backgroundReplay=true;",
                    bootstrap_config_script(server.url.as_deref(), updater, policy)
                )
            } else {
                bootstrap_config_script(server.url.as_deref(), updater, policy)
            };

            // The main window is created in code (not tauri.conf.json) so the
            // `__MW_CONFIG__` handshake runs as an initialization script BEFORE the
            // SPA loads. Machine policy can require capture protection before
            // the first frame; the native setter also honors that requirement.
            if let Err(e) =
                WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                    .title(PRODUCT_NAME)
                    .inner_size(1200.0, 800.0)
                    .min_inner_size(720.0, 560.0)
                    .content_protected(policy.require_screen_capture_protection)
                    .visible(!background)
                    .focused(!background)
                    .initialization_script(script)
                    .build()
            {
                fatal(&format!("the main window could not be opened: {e}"));
            }
            if background {
                let handle = app.handle().clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(140));
                    handle.exit(0);
                });
            }
            Ok(())
        })
        .build(context)
        .unwrap_or_else(|e| fatal(&format!("the desktop shell could not start: {e}")));

    app.run(|app_handle, event| {
        #[cfg(target_os = "macos")]
        if let RunEvent::Opened { urls } = &event {
            open_files::capture_paths(
                app_handle,
                urls.iter().filter_map(|url| url.to_file_path().ok()),
            );
        }
        // On quit, kill any self-contained `mw-server` sibling so it never orphans.
        if let RunEvent::ExitRequested { .. } = event {
            let _ = app_handle.state::<selfcontained::LocalServer>().stop();
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bootstrap_script_declares_desktop_native_config() {
        let s = bootstrap_config_script(None, false, &windows_policy::Policy::default());
        assert!(s.contains("__MW_CONFIG__"));
        assert!(s.contains("\"kind\":\"desktop\""));
        assert!(s.contains("\"native\":true"));
        assert!(s.contains("\"capabilities\":true"));
        assert!(s.contains(&format!("\"version\":\"{}\"", env!("CARGO_PKG_VERSION"))));
        assert!(s.contains("\"updater\":false"));
        // No configured server: the SPA shows that the app is not set up.
        assert!(s.contains("\"serverUrl\":null"));
        let s = bootstrap_config_script(
            Some("https://mail.example.org"),
            true,
            &windows_policy::Policy::default(),
        );
        assert!(s.contains("\"serverUrl\":\"https://mail.example.org\""));
        assert!(s.contains("\"updater\":true"));
    }

    #[test]
    fn the_updater_needs_a_key_and_a_feed() {
        assert!(!updater_configured(None));
        let feed = "https://updates.example.org/{{target}}/{{arch}}/{{current_version}}";
        assert!(updater_configured(Some(&json!({
            "pubkey": "dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWdu",
            "endpoints": [feed],
        }))));
        for incomplete in [
            json!({ "endpoints": [feed] }),
            json!({ "pubkey": "", "endpoints": [feed] }),
            json!({ "pubkey": "dW50cnVzdGVk" }),
            json!({ "pubkey": "dW50cnVzdGVk", "endpoints": [] }),
            json!({ "active": false }),
        ] {
            assert!(!updater_configured(Some(&incomplete)), "{incomplete}");
        }
    }

    #[test]
    fn the_build_overlay_block_is_what_the_plugin_reads() {
        // The shape scripts/shells/config-overlay.mjs writes for a build with both
        // MW_SHELL_UPDATER_* inputs: the plugin must accept it, or the registered
        // plugin would stop the app at start.
        let block = json!({
            "pubkey": "dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWdu",
            "endpoints": ["https://updates.example.org/mail/{{target}}/{{arch}}/{{current_version}}"],
            "windows": { "installMode": "passive" },
        });
        assert!(updater_configured(Some(&block)));
        let cfg: tauri_plugin_updater::Config = serde_json::from_value(block).unwrap();
        assert_eq!(cfg.endpoints.len(), 1);
        // Without a key the plugin cannot start, which is why it is registered
        // only when `updater_configured` says so.
        let no_key = json!({ "endpoints": ["https://updates.example.org/x"] });
        assert!(serde_json::from_value::<tauri_plugin_updater::Config>(no_key).is_err());
        assert!(serde_json::from_value::<tauri_plugin_updater::Config>(json!(null)).is_err());
    }

    #[test]
    fn the_committed_config_has_no_update_feed() {
        // F31: the placeholder key and example feed are gone; a build gets an
        // updater only from `scripts/build-shells.*` (MW_SHELL_UPDATER_*).
        let conf: serde_json::Value =
            serde_json::from_str(include_str!("../tauri.conf.json")).unwrap();
        assert!(conf.pointer("/plugins/updater").is_none(), "{conf}");
        assert_eq!(
            conf.pointer("/bundle/createUpdaterArtifacts"),
            Some(&json!(false))
        );
        assert!(!updater_configured(conf.pointer("/plugins/updater")));
        assert!(!include_str!("../tauri.conf.json").contains("releases.mailwoman.example"));
    }

    #[test]
    fn compiled_in_manifest_parses_and_is_non_empty() {
        // The gate depends on `bundle-hash.json` deserializing; pin that so a broken
        // emitter output fails a unit test rather than every launch.
        let m: BundleManifest = serde_json::from_str(BUNDLE_MANIFEST_JSON).unwrap();
        assert_eq!(m.files.len(), m.file_count);
        assert!(!m.bundle_hash.is_empty());
        assert!(!m.files.is_empty(), "manifest lists no files");
    }

    #[test]
    fn verify_passes_when_every_asset_matches() {
        let m: BundleManifest = serde_json::from_str(BUNDLE_MANIFEST_JSON).unwrap();
        // Fake the resolver with a map that returns bytes hashing to each expected
        // value — proves the happy path without a live app/WebView.
        let synthetic: std::collections::BTreeMap<String, Vec<u8>> = m
            .files
            .keys()
            .map(|rel| (rel.clone(), rel.clone().into_bytes()))
            .collect();
        // Rebuild an expected-hash manifest over the synthetic bytes.
        let files = synthetic
            .iter()
            .map(|(rel, bytes)| (rel.clone(), sha256_hex(bytes)))
            .collect();
        let fake = BundleManifest {
            bundle_hash: m.bundle_hash.clone(),
            file_count: synthetic.len(),
            files,
        };
        let checked =
            verify_bundle_files(&fake, |rel| synthetic.get(rel).cloned()).expect("all match");
        assert_eq!(checked, synthetic.len());
    }

    #[test]
    fn removes_only_the_stored_service_workers() {
        let root = std::env::temp_dir().join(format!("mw-desktop-sw-{}", std::process::id()));
        let profile = root.join("EBWebView").join("Default");
        std::fs::create_dir_all(profile.join("Service Worker").join("ScriptCache")).unwrap();
        std::fs::write(profile.join("Service Worker").join("Database"), b"x").unwrap();
        std::fs::create_dir_all(profile.join("Local Storage")).unwrap();
        std::fs::write(profile.join("Local Storage").join("keep"), b"x").unwrap();

        assert_eq!(remove_stored_service_workers(&root), Ok(true));
        assert!(!profile.join("Service Worker").exists());
        assert!(
            profile.join("Local Storage").join("keep").exists(),
            "other data stays"
        );
        // Nothing stored: nothing to do, not an error.
        assert_eq!(remove_stored_service_workers(&root), Ok(false));

        // Another instance holds the profile: left alone.
        std::fs::create_dir_all(profile.join("Service Worker")).unwrap();
        std::fs::write(root.join("EBWebView").join("lockfile"), b"").unwrap();
        assert!(remove_stored_service_workers(&root).is_err());
        assert!(profile.join("Service Worker").exists());
        std::fs::remove_dir_all(&root).unwrap();
    }

    #[test]
    fn verify_fails_on_missing_asset() {
        let manifest = BundleManifest {
            bundle_hash: "x".into(),
            file_count: 1,
            files: [("index.html".to_string(), sha256_hex(b"hello"))]
                .into_iter()
                .collect(),
        };
        let err = verify_bundle_files(&manifest, |_| None).unwrap_err();
        assert!(err.contains("missing"), "got: {err}");
    }

    #[test]
    fn verify_fails_on_tampered_asset() {
        let manifest = BundleManifest {
            bundle_hash: "x".into(),
            file_count: 1,
            files: [("app.js".to_string(), sha256_hex(b"original"))]
                .into_iter()
                .collect(),
        };
        // The shell returns DIFFERENT bytes → hash mismatch → blocked.
        let err = verify_bundle_files(&manifest, |_| Some(b"tampered".to_vec())).unwrap_err();
        assert!(err.contains("mismatch"), "got: {err}");
    }
}
