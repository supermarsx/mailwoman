//! Start a copy-only native drag for attachment bytes already authorized and fetched by the web client.

use serde::Deserialize;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, mpsc};
use std::time::Duration;
use tauri::{
    Manager, Runtime,
    ipc::{InvokeBody, Request},
};

const MAX_FILES: usize = 200;
const MAX_METADATA: usize = 64 * 1024;
const MAX_BYTES: usize = 200 * 1024 * 1024;

#[derive(Deserialize)]
struct FileMetadata {
    name: String,
    size: usize,
}

fn sanitize_name(name: &str) -> String {
    let mut name: String = name
        .rsplit(['/', '\\'])
        .next()
        .unwrap_or_default()
        .trim_matches(|character: char| character.is_whitespace() || character == '.')
        .chars()
        .map(|character| {
            if character.is_control()
                || matches!(character, '<' | '>' | ':' | '"' | '|' | '?' | '*')
            {
                '_'
            } else {
                character
            }
        })
        .collect();
    while name.len() > 200 {
        name.pop();
    }
    let name = name.trim_end_matches([' ', '.']);
    let stem = name
        .split('.')
        .next()
        .unwrap_or_default()
        .trim_end()
        .to_ascii_uppercase();
    if matches!(
        stem.as_str(),
        "CON" | "PRN" | "AUX" | "NUL" | "CONIN$" | "CONOUT$"
    ) || ["COM", "LPT"].into_iter().any(|prefix| {
        stem.strip_prefix(prefix).is_some_and(|suffix| {
            matches!(
                suffix,
                "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "¹" | "²" | "³"
            )
        })
    }) {
        return format!("_{name}");
    }
    if name.is_empty() {
        "attachment".into()
    } else {
        name.into()
    }
}

fn parse_payload(payload: &[u8]) -> Result<(Vec<FileMetadata>, &[u8]), String> {
    let (length, rest) = payload
        .split_first_chunk::<4>()
        .ok_or("Missing drag metadata")?;
    let length = u32::from_le_bytes(*length) as usize;
    if length > MAX_METADATA {
        return Err("Drag metadata is too large".into());
    }
    let (metadata, bytes) = rest
        .split_at_checked(length)
        .ok_or("Incomplete drag metadata")?;
    let files: Vec<FileMetadata> =
        serde_json::from_slice(metadata).map_err(|error| error.to_string())?;
    if files.is_empty() || files.len() > MAX_FILES || bytes.len() > MAX_BYTES {
        return Err("Drag files exceed the allowed size or count".into());
    }
    if files
        .iter()
        .try_fold(0usize, |total, file| total.checked_add(file.size))
        != Some(bytes.len())
    {
        return Err("Drag file sizes do not match the payload".into());
    }
    Ok((files, bytes))
}

fn materialize(dir: &Path, payload: &[u8]) -> Result<Vec<PathBuf>, String> {
    let (files, mut bytes) = parse_payload(payload)?;
    let mut paths = Vec::with_capacity(files.len());
    for (index, file) in files.into_iter().enumerate() {
        // Separate same-named attachments without changing the displayed basename.
        let parent = dir.join(index.to_string());
        std::fs::create_dir(&parent).map_err(|error| error.to_string())?;
        let path = parent.join(sanitize_name(&file.name));
        let (data, rest) = bytes.split_at(file.size);
        std::fs::File::create_new(&path)
            .and_then(|mut file| file.write_all(data))
            .map_err(|error| error.to_string())?;
        paths.push(path);
        bytes = rest;
    }
    Ok(paths)
}

#[tauri::command]
pub async fn mw_dragout_start<R: Runtime>(
    window: tauri::Window<R>,
    request: Request<'_>,
) -> Result<(), String> {
    crate::windows_policy::require_allowed(
        crate::windows_policy::current().disable_attachment_drag_out,
    )?;
    let InvokeBody::Raw(payload) = request.body() else {
        return Err("Expected binary drag data".into());
    };
    let dir = tempfile::Builder::new()
        .prefix("mailwoman-drag-")
        .tempdir_in(
            window
                .app_handle()
                .path()
                .temp_dir()
                .map_err(|error| error.to_string())?,
        )
        .map_err(|error| error.to_string())?;
    let paths = materialize(dir.path(), payload)?;
    // The GTK backend constructs `file://` URIs from these path strings.
    // Keep literal spaces, non-ASCII characters, and `#` in the filename on disk.
    #[cfg(target_os = "linux")]
    let paths = paths
        .iter()
        .map(|path| {
            tauri::Url::from_file_path(path)
                .map(|uri| PathBuf::from(uri.path()))
                .map_err(|()| "The drag file path cannot be represented as a file URI".to_string())
        })
        .collect::<Result<Vec<_>, _>>()?;
    let source = window.clone();
    let (send, receive) = mpsc::sync_channel(1);
    window
        .run_on_main_thread(move || {
            #[cfg(target_os = "linux")]
            let target = source.gtk_window();
            #[cfg(not(target_os = "linux"))]
            let target = tauri::Result::Ok(source);

            let result = target
                .map_err(|error| error.to_string())
                .and_then(|target| {
                    let directory = Mutex::new(Some(dir));
                    drag::start_drag(
                        &target,
                        drag::DragItem::Files(paths),
                        drag::Image::Raw(include_bytes!("../icons/32x32.png").to_vec()),
                        move |result, _| {
                            if let Some(directory) =
                                directory.lock().ok().and_then(|mut value| value.take())
                            {
                                if matches!(result, drag::DragResult::Dropped) {
                                    // Drop targets can open the path shortly after the drag ends.
                                    std::thread::spawn(move || {
                                        std::thread::sleep(Duration::from_secs(120));
                                        drop(directory);
                                    });
                                }
                            }
                        },
                        drag::Options::default(),
                    )
                    .map_err(|error| error.to_string())
                });
            let _ = send.send(result);
        })
        .map_err(|error| error.to_string())?;
    tauri::async_runtime::spawn_blocking(move || {
        receive.recv().map_err(|error| error.to_string())?
    })
    .await
    .map_err(|error| error.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;

    fn payload(metadata: &str, bytes: &[u8]) -> Vec<u8> {
        let mut buf = (metadata.len() as u32).to_le_bytes().to_vec();
        buf.extend_from_slice(metadata.as_bytes());
        buf.extend_from_slice(bytes);
        buf
    }

    #[test]
    fn stores_exact_bytes_and_keeps_duplicate_attachment_names() {
        let dir = tempfile::tempdir().unwrap();
        let input = payload(
            r#"[{"name":"../report.txt","size":3},{"name":"report.txt","size":4}]"#,
            b"onefour",
        );
        let paths = materialize(dir.path(), &input).unwrap();
        assert_eq!(paths[0], dir.path().join("0/report.txt"));
        assert_eq!(paths[1], dir.path().join("1/report.txt"));
        assert_eq!(std::fs::read(&paths[0]).unwrap(), b"one");
        assert_eq!(std::fs::read(&paths[1]).unwrap(), b"four");
    }

    #[test]
    fn rejects_invalid_lengths_before_creating_files() {
        let dir = tempfile::tempdir().unwrap();
        for input in [
            vec![0, 0],
            payload("[]", b"extra"),
            payload(r#"[{"name":"x","size":9}]"#, b"one"),
        ] {
            assert!(materialize(dir.path(), &input).is_err());
        }
        assert_eq!(std::fs::read_dir(dir.path()).unwrap().count(), 0);
    }

    #[test]
    fn restricts_names_to_safe_basenames_on_windows_and_unix() {
        assert_eq!(sanitize_name("../../etc/passwd"), "passwd");
        assert_eq!(sanitize_name(r"C:\Windows\NUL.txt"), "_NUL.txt");
        assert_eq!(sanitize_name("report.txt:stream"), "report.txt_stream");
        assert_eq!(sanitize_name(".."), "attachment");
    }
}
