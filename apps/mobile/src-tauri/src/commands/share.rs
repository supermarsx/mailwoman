//! Share targets + file handlers (§2.1 `onShareTarget`, plan §3 e2).
//!
//! Android delivers a share (`ACTION_SEND` / `ACTION_SEND_MULTIPLE`) or a file open (`ACTION_VIEW` on a
//! `.eml`/`.ics`/`.vcf`/`.msg` — see `android-src/manifest-intents.xml`) as an
//! `Intent` to the activity. The Kotlin `MailwomanMobilePlugin` captures that
//! intent on launch and via `onNewIntent`, queues the payload, and wakes the
//! WebView through a Rust channel. The event never carries file contents.
//!
//! `mw_share_take_pending` returns one queued payload, or null once drained.
//! Kotlin returns `{ kind, title?, text?, url?, files?: [{ name, mime, bytesB64 }], failedFiles? }`, and
//! e6's `tauri.ts` maps `bytesB64` → `Uint8Array` for the frozen interface. We
//! forward it as opaque JSON so the Rust surface does not have to re-freeze the
//! payload schema. On the desktop host there is no share intent → `Ok(None)`.

#[cfg(target_os = "android")]
use tauri::Emitter;
use tauri::{AppHandle, Runtime};

#[cfg(mobile)]
use crate::commands::MobileBridge;
#[cfg(mobile)]
use tauri::Manager;

pub const SHARE_TARGET_EVENT: &str = "mw://share-target";

/// Forward native queue notifications to the WebView's global event listener.
#[cfg(target_os = "android")]
pub fn register_wake_handler<R: Runtime>(app: &AppHandle<R>) -> Result<(), String> {
    let emitter = app.clone();
    let handler = tauri::ipc::Channel::<serde_json::Value>::new(move |_| {
        let _ = emitter.emit(SHARE_TARGET_EVENT, ());
        Ok(())
    });
    let _: serde_json::Value = app.state::<MobileBridge<R>>().run(
        "setShareWakeHandler",
        serde_json::json!({ "handler": handler }),
    )?;
    Ok(())
}

/// Pull one pending share/file-open from the launch or a subsequent intent.
#[tauri::command]
pub fn mw_share_take_pending<R: Runtime>(
    app: AppHandle<R>,
) -> Result<Option<serde_json::Value>, String> {
    #[cfg(mobile)]
    {
        // Kotlin resolves `{ payload: <obj|null> }` (its `resolve` needs an
        // object); null `payload` means nothing is pending.
        let reply: serde_json::Value =
            app.state::<MobileBridge<R>>().run("takePendingShare", ())?;
        Ok(match reply.get("payload") {
            Some(p) if !p.is_null() => Some(p.clone()),
            _ => None,
        })
    }
    #[cfg(not(mobile))]
    {
        let _ = app;
        Ok(None)
    }
}
