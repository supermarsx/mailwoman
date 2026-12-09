use base64::{Engine, engine::general_purpose::STANDARD};
use std::{
    collections::VecDeque,
    ffi::OsStr,
    fs::File,
    io::Read,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::{AppHandle, Emitter, Manager, Runtime};

const MAX_FILE_BYTES: u64 = 8 * 1024 * 1024;
const MAX_PENDING: usize = 8;

#[derive(Default)]
pub struct OpenFiles(Mutex<VecDeque<PathBuf>>);

fn file_mime(path: &Path) -> Option<&'static str> {
    match path.extension()?.to_str()?.to_ascii_lowercase().as_str() {
        "eml" => Some("message/rfc822"),
        "ics" => Some("text/calendar"),
        "vcf" => Some("text/vcard"),
        "msg" => Some("application/vnd.ms-outlook"),
        _ => None,
    }
}

fn document_argument(argument: &OsStr, cwd: &Path) -> Option<PathBuf> {
    if argument
        .to_str()
        .is_some_and(crate::deeplink::is_handled_url)
    {
        return None;
    }
    let path = if let Some(value) = argument.to_str().filter(|value| value.starts_with("file:")) {
        tauri::Url::parse(value).ok()?.to_file_path().ok()?
    } else {
        if argument
            .to_str()
            .is_some_and(|value| value.starts_with('-') || value.contains("://"))
        {
            return None;
        }
        cwd.join(argument)
    };
    if path.is_absolute() && file_mime(&path).is_some() {
        Some(path)
    } else {
        None
    }
}

pub fn capture_arguments<R: Runtime>(
    app: &AppHandle<R>,
    arguments: impl IntoIterator<Item = impl AsRef<OsStr>>,
    cwd: &Path,
) {
    capture_paths(
        app,
        arguments
            .into_iter()
            .filter_map(|arg| document_argument(arg.as_ref(), cwd)),
    );
}

pub fn capture_paths<R: Runtime>(app: &AppHandle<R>, paths: impl IntoIterator<Item = PathBuf>) {
    if crate::windows_policy::current().disable_local_file_open {
        return;
    }
    let queue = app.state::<OpenFiles>();
    let mut pending = queue
        .0
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);
    let mut captured = false;
    for path in paths.into_iter().filter(|path| file_mime(path).is_some()) {
        if pending.len() == MAX_PENDING {
            break;
        }
        pending.push_back(path);
        captured = true;
    }
    drop(pending);
    if captured {
        if let Some(window) = app.get_webview_window("main") {
            let _ = window.show();
            let _ = window.unminimize();
            let _ = window.set_focus();
        }
        let _ = app.emit("mw://share-target", ());
    }
}

fn read_document(path: &Path) -> Option<serde_json::Value> {
    let mime = file_mime(path)?;
    let name = path.file_name()?.to_string_lossy();
    let metadata = path.metadata().ok()?;
    if !metadata.is_file() || metadata.len() > MAX_FILE_BYTES {
        return None;
    }
    let mut data = Vec::new();
    File::open(path)
        .ok()?
        .take(MAX_FILE_BYTES + 1)
        .read_to_end(&mut data)
        .ok()?;
    if data.len() as u64 > MAX_FILE_BYTES {
        return None;
    }
    Some(serde_json::json!({"name": name, "mime": mime, "bytesB64": STANDARD.encode(data)}))
}

#[tauri::command]
pub async fn mw_share_take_pending<R: Runtime>(app: AppHandle<R>) -> Option<serde_json::Value> {
    if crate::windows_policy::current().disable_local_file_open {
        return None;
    }
    let path = app
        .state::<OpenFiles>()
        .0
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner)
        .pop_front()?;
    let file = tauri::async_runtime::spawn_blocking(move || read_document(&path))
        .await
        .ok()
        .flatten();
    Some(match file {
        Some(file) => serde_json::json!({"kind": "open", "files": [file]}),
        None => serde_json::json!({"kind": "open", "failedFiles": 1}),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn association_arguments_are_local_paths_for_supported_formats() {
        let cwd = std::env::current_dir().unwrap();
        let path = cwd.join("folder with spaces").join("MESSAGE.MSG");
        assert_eq!(
            document_argument(path.as_os_str(), &cwd),
            Some(path.clone())
        );
        let url = tauri::Url::from_file_path(&path).unwrap();
        assert_eq!(
            document_argument(OsStr::new(url.as_str()), &cwd),
            Some(path)
        );
        assert_eq!(
            document_argument(OsStr::new("invite.ics"), &cwd),
            Some(cwd.join("invite.ics"))
        );
        assert_eq!(
            document_argument(OsStr::new("https://example.test/mail.eml"), &cwd),
            None
        );
        assert_eq!(document_argument(OsStr::new("archive.zip"), &cwd), None);
    }
}
