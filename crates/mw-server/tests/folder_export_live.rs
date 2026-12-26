//! Folder export over HTTP (`/api/export/folder/{id}.zip`), engine mode against a
//! live IMAP account. Env-gated on `GREENMAIL_IMAP` and `#[ignore]` otherwise,
//! like `engine_download.rs`. The pure parts (subfolder paths, caps, formats)
//! are unit-tested in `src/folder_export.rs`.

use std::net::SocketAddr;

use serde_json::{Value, json};

use mw_server::{AppConfig, HardeningConfig, ServerMode, build_app};

mod common;
use common::{auth, test_db};

/// The names of a stored ZIP's entries, read from its central directory.
fn zip_names(bytes: &[u8]) -> Vec<String> {
    let mut names = Vec::new();
    let mut at = 0;
    while at + 46 <= bytes.len() {
        if bytes[at..at + 4] == [0x50, 0x4b, 0x01, 0x02] {
            let n = u16::from_le_bytes([bytes[at + 28], bytes[at + 29]]) as usize;
            let extra = u16::from_le_bytes([bytes[at + 30], bytes[at + 31]]) as usize;
            let comment = u16::from_le_bytes([bytes[at + 32], bytes[at + 33]]) as usize;
            names.push(String::from_utf8_lossy(&bytes[at + 46..at + 46 + n]).into_owned());
            at += 46 + n + extra + comment;
        } else {
            at += 1;
        }
    }
    names
}

#[tokio::test]
#[ignore = "requires a live IMAP server; set GREENMAIL_IMAP=host:port"]
async fn folder_zip_streams_entries_and_the_estimate_and_audit_follow() {
    let Ok(addr) = std::env::var("GREENMAIL_IMAP") else {
        return;
    };
    let user = std::env::var("GREENMAIL_USER").unwrap_or_else(|_| "user@example.org".into());
    let pass = std::env::var("GREENMAIL_PASS").unwrap_or_else(|_| "pass".into());
    let base = test_db::unique_dir("mw-folder-export");
    let web_dir = base.join("web");
    std::fs::create_dir_all(&web_dir).unwrap();
    std::fs::write(
        web_dir.join("index.html"),
        "<!doctype html><title>MW</title>",
    )
    .unwrap();
    let app = build_app(AppConfig {
        db_path: base.join("mw.db").to_string_lossy().into_owned(),
        server_key_hex: None,
        web_dir: Some(web_dir),
        cookie_secure: false,
        mode: ServerMode::Engine,
        hardening: HardeningConfig::default(),
        security: mw_server::SecurityConfig {
            upstream_default: Some(format!("imap://{addr}")),
            ..mw_server::SecurityConfig::default()
        },
    })
    .await
    .unwrap();
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let local: SocketAddr = listener.local_addr().unwrap();
    tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
    let server = format!("http://{local}");
    let c = reqwest::Client::builder()
        .cookie_store(true)
        .build()
        .unwrap();
    assert_eq!(
        c.post(format!("{server}/api/login"))
            .json(&json!({ "username": user, "password": pass }))
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    // Login returns as soon as folder metadata is available. The estimate
    // and ZIP must observe the same completed first Inbox sync.
    let inbox = tokio::time::timeout(std::time::Duration::from_secs(60), async {
        loop {
            let boxes: Value = c
                .post(format!("{server}/jmap/api"))
                .json(&json!({
                    "using": ["urn:ietf:params:jmap:mail"],
                    "methodCalls": [["Mailbox/get", {"properties":["id","role","mailwomanSynced"]}, "m"]]
                }))
                .send()
                .await
                .unwrap()
                .error_for_status()
                .unwrap()
                .json()
                .await
                .unwrap();
            let response = &boxes["methodResponses"][0][1];
            assert_ne!(response["mailwomanInitialSync"], "failed", "{response}");
            if let Some(inbox) = response["list"]
                .as_array()
                .expect("Mailbox/get list")
                .iter()
                .find(|m| m["role"] == "inbox" && m["mailwomanSynced"] == true)
            {
                break inbox["id"].as_str().unwrap().to_string();
            }
            tokio::time::sleep(std::time::Duration::from_millis(100)).await;
        }
    })
    .await
    .expect("initial Inbox sync did not finish");

    // The estimate answers sizes and a verdict, and sends no mail.
    let est: Value = c
        .get(format!("{server}/api/export/folder/{inbox}.zip?estimate=1"))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(est["allowed"], true, "{est}");
    let messages = est["messages"].as_u64().unwrap();

    // A folder of another account is not found.
    let missing = c
        .get(format!("{server}/api/export/folder/nope.zip"))
        .send()
        .await
        .unwrap();
    assert_eq!(missing.status(), 404);

    // The download needs a fresh password proof, then streams a valid archive.
    auth::user_step_up(&c, &server, &pass).await;
    let zip = c
        .get(format!("{server}/api/export/folder/{inbox}.zip?format=eml"))
        .send()
        .await
        .unwrap();
    assert_eq!(zip.status(), 200);
    assert_eq!(
        zip.headers()[reqwest::header::CONTENT_TYPE],
        "application/zip"
    );
    let bytes = zip.bytes().await.unwrap();
    assert_eq!(&bytes[..4], &[0x50, 0x4b, 0x03, 0x04]);
    let names = zip_names(&bytes);
    assert_eq!(names.len() as u64, messages, "{names:?}");
    assert!(
        names
            .iter()
            .all(|n| n.ends_with(".eml") && !n.contains(".."))
    );

    // Search/selection exports capture exact IDs, then stream without a browser Blob.
    let query: Value = c.post(format!("{server}/jmap/api"))
        .json(&json!({"using":["urn:ietf:params:jmap:mail"],"methodCalls":[["Email/query",{"filter":{"inMailbox":inbox},"limit":2},"selection"]]}))
        .send().await.unwrap().json().await.unwrap();
    let ids = query["methodResponses"][0][1]["ids"]
        .as_array()
        .unwrap()
        .clone();
    assert!(!ids.is_empty(), "live fixture needs at least one message");
    let prepared = c
        .post(format!("{server}/api/export/selection"))
        .json(&json!({"ids":ids}))
        .send()
        .await
        .unwrap();
    assert_eq!(prepared.status(), 200);
    let snapshot: Value = prepared.json().await.unwrap();
    assert_eq!(snapshot["messages"].as_u64().unwrap(), ids.len() as u64);
    let download = format!(
        "{server}/api/export/selection/{}.zip",
        snapshot["downloadId"].as_str().unwrap()
    );
    assert_eq!(reqwest::get(&download).await.unwrap().status(), 401);
    let zip = c.get(&download).send().await.unwrap();
    assert_eq!(zip.status(), 200);
    assert_eq!(zip.headers()[reqwest::header::CACHE_CONTROL], "no-store");
    let names = zip_names(&zip.bytes().await.unwrap());
    assert_eq!(names.len(), ids.len());
    assert!(
        names
            .iter()
            .all(|name| name.starts_with("messages/") && name.ends_with(".eml"))
    );
    let duplicate = c
        .post(format!("{server}/api/export/selection"))
        .json(&json!({"ids":[ids[0],ids[0]]}))
        .send()
        .await
        .unwrap();
    assert_eq!(duplicate.status(), 400);
    let missing = c
        .post(format!("{server}/api/export/selection"))
        .json(&json!({"ids":["not-owned-or-missing"]}))
        .send()
        .await
        .unwrap();
    assert_eq!(missing.status(), 404);
}
