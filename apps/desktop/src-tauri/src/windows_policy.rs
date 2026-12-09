//! Read computer policy once per desktop process. The WebView gets the effective
//! capabilities for presentation; commands enforce them at their native boundary.

use serde::Serialize;
use std::sync::OnceLock;

#[derive(Debug, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Policy {
    #[serde(skip)]
    pub server_url: Option<Result<String, String>>,
    pub server_url_managed: bool,
    pub disable_updater: bool,
    pub disable_native_notifications: bool,
    pub disable_mailto_handling: bool,
    pub disable_local_file_open: bool,
    pub disable_attachment_drag_out: bool,
    pub disable_background_replay: bool,
    pub disable_self_contained: bool,
    pub require_screen_capture_protection: bool,
}

pub(crate) fn current() -> &'static Policy {
    static POLICY: OnceLock<Policy> = OnceLock::new();
    POLICY.get_or_init(load)
}

pub(crate) fn require_allowed(disabled: bool) -> Result<(), String> {
    if disabled {
        return Err("Disabled by Windows computer policy".into());
    }
    Ok(())
}

#[cfg(any(windows, test))]
fn effective(
    server_url: Option<Result<String, String>>,
    restricted: impl Fn(&str) -> bool,
) -> Policy {
    let server_url_managed = server_url.is_some();
    Policy {
        server_url,
        server_url_managed,
        disable_updater: restricted("DisableUpdater"),
        disable_native_notifications: restricted("DisableNativeNotifications"),
        disable_mailto_handling: restricted("DisableMailtoHandling"),
        disable_local_file_open: restricted("DisableLocalFileOpen"),
        disable_attachment_drag_out: restricted("DisableAttachmentDragOut"),
        disable_background_replay: restricted("DisableBackgroundReplay"),
        disable_self_contained: server_url_managed || restricted("DisableSelfContained"),
        require_screen_capture_protection: restricted("RequireScreenCaptureProtection"),
    }
}

#[cfg(not(windows))]
fn load() -> Policy {
    Policy::default()
}

#[cfg(windows)]
fn load() -> Policy {
    use std::io::ErrorKind;
    use winreg::{
        RegKey,
        enums::{HKEY_LOCAL_MACHINE, KEY_QUERY_VALUE, KEY_WOW64_64KEY},
    };

    const KEY: &str = r"Software\Policies\Mailwoman";
    let machine = RegKey::predef(HKEY_LOCAL_MACHINE);
    let key = machine.open_subkey_with_flags(KEY, KEY_QUERY_VALUE | KEY_WOW64_64KEY);
    if key
        .as_ref()
        .is_err_and(|error| error.kind() == ErrorKind::NotFound)
    {
        return Policy::default();
    }

    let server_url = match &key {
        Ok(key) => match key.get_value("ServerUrl") {
            Ok(url) => Some(Ok(url)),
            Err(error) if error.kind() == ErrorKind::NotFound => None,
            Err(error) => Some(Err(format!(
                "cannot read Windows policy ServerUrl: {error}"
            ))),
        },
        Err(error) => Some(Err(format!("cannot read Windows computer policy: {error}"))),
    };
    let restricted = |name: &str| match &key {
        Ok(key) => match key.get_value::<u32, _>(name) {
            Ok(0) => false,
            Ok(1) => true,
            Err(error) if error.kind() == ErrorKind::NotFound => false,
            _ => {
                eprintln!("[mailwoman] applying restrictive default for Windows policy {name}");
                true
            }
        },
        Err(_) => true,
    };
    effective(server_url, restricted)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn managed_server_also_blocks_starting_a_local_server() {
        assert!(!effective(None, |_| false).disable_self_contained);
        let valid = effective(Some(Ok("https://managed.example.test".into())), |_| false);
        assert!(valid.server_url_managed);
        assert!(valid.disable_self_contained);
        let invalid = effective(Some(Err("invalid value".into())), |_| false);
        assert!(invalid.disable_self_contained);
    }

    #[test]
    fn registry_names_map_to_desktop_bootstrap_capabilities() {
        let policy = effective(None, |name| {
            matches!(
                name,
                "DisableAttachmentDragOut" | "RequireScreenCaptureProtection"
            )
        });
        let view = serde_json::to_value(policy).unwrap();
        assert_eq!(view["disableAttachmentDragOut"], true);
        assert_eq!(view["requireScreenCaptureProtection"], true);
        assert_eq!(view["disableLocalFileOpen"], false);
        assert!(view.get("serverUrl").is_none());
    }
}
