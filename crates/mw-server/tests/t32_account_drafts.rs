//! Real HTTP saves use IMAP APPEND; replay and refusals cannot write again.
mod common;
use mw_server::{AppConfig, SecurityConfig, ServerMode, build_app};
use serde_json::{Value, json};
const KEY_HEX: &str = "5a69788796a5b4c3d2e1f00f1e2d3c4b5a69788796a5b4c3d2e1f00f1e2d3c4b";

async fn next_draft_hint(stream: &mut reqwest::Response, buffer: &mut String) -> Value {
    tokio::time::timeout(std::time::Duration::from_secs(5), async {
        loop {
            while let Some(end) = buffer.find("\n\n") {
                let event: String = buffer.drain(..end + 2).collect();
                for data in event.lines().filter_map(|line| line.strip_prefix("data: ")) {
                    let frame: Value = serde_json::from_str(data).unwrap();
                    if frame["changed"]["AccountDraft"].is_string() {
                        return frame;
                    }
                }
            }
            let chunk = stream.chunk().await.unwrap().expect("draft stream closed");
            buffer.push_str(&String::from_utf8_lossy(&chunk));
        }
    })
    .await
    .expect("draft invalidation timed out")
}

#[tokio::test]
async fn drafts_confirm_upstream_and_fence_replay_authority_and_partial_content() {
    let mail =
        common::mock_imap::MockImap::start_drafts("owner@example.org", "test-password").await;
    let root = common::test_db::unique_dir("account-drafts-http");
    let uploads = root.join("uploads");
    std::fs::create_dir_all(&uploads).unwrap();
    unsafe {
        std::env::set_var("MW_ENGINE_TLS", "plaintext");
        std::env::set_var("MW_UPLOAD_DIR", &uploads);
    }
    let app = build_app(AppConfig {
        db_path: root.join("db.sqlite").to_string_lossy().into(),
        server_key_hex: Some(KEY_HEX.into()),
        web_dir: None,
        cookie_secure: false,
        mode: ServerMode::Engine,
        hardening: Default::default(),
        security: SecurityConfig {
            upstream_default: Some(mail.url()),
            ..Default::default()
        },
    })
    .await
    .unwrap();
    let socket = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let base = format!("http://{}", socket.local_addr().unwrap());
    tokio::spawn(async move {
        axum::serve(
            socket,
            app.into_make_service_with_connect_info::<std::net::SocketAddr>(),
        )
        .await
        .unwrap();
    });
    let client = reqwest::Client::builder()
        .no_proxy()
        .cookie_store(true)
        .timeout(std::time::Duration::from_secs(30))
        .build()
        .unwrap();
    let response = client
        .post(format!("{base}/api/login"))
        .json(&json!({"username":"owner@example.org","password":"test-password"}))
        .send()
        .await
        .unwrap();
    let status = response.status();
    let login: Value = response.json().await.unwrap();
    assert_eq!(status, 200, "{login}");
    let authority = login["storageAuthority"].as_str().unwrap();
    {
        use mw_store::account_drafts::{DraftClaim, DraftSave};
        let account_id = login["accountId"].as_str().unwrap();
        let store = mw_store::Store::open(
            root.join("db.sqlite").to_str().unwrap(),
            mw_store::ServerKey::from_hex(KEY_HEX).unwrap(),
        )
        .await
        .unwrap();
        // Unrestricted IMAP accounts defer Send As to the upstream server.
        // This fixture exercises a locally denied sender and must opt into
        // that policy explicitly, without changing the saved editor state.
        use mw_store::settings_policy::{SettingScope, SettingValueRow};
        store
            .put_setting_value(&SettingValueRow {
                scope: SettingScope::AdminUser,
                scope_id: account_id.to_owned(),
                key: "mail.senderRestrictions".into(),
                value: json!({"addresses":["owner@example.org"]}).to_string(),
                locked: true,
                updated_by: "draft-test".into(),
                updated_at: 1,
            })
            .await
            .unwrap();
        let owner = store
            .native_personal_subject(account_id)
            .await
            .unwrap()
            .unwrap();
        let id = "interrupted-before-append";
        let operation = "interrupted";
        let claim = DraftSave {
            owner: &owner,
            account_id,
            id,
            operation_id: operation,
            expected_revision: None,
            state: b"{}",
            summary: b"{}",
            now: 1,
        };
        assert!(matches!(
            store.claim_account_draft(&claim).await.unwrap(),
            DraftClaim::Claimed
        ));
        let recovered: Value = client
            .get(format!("{base}/api/account/drafts/{id}"))
            .send()
            .await
            .unwrap()
            .error_for_status()
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(recovered["status"], "refused");
        assert!(
            !store
                .record_account_draft_append_id(&owner, id, operation, "late@test")
                .await
                .unwrap()
        );
        let canceled = DraftSave {
            id: "discard-before-append",
            operation_id: "cancel-exact-operation",
            now: chrono::Utc::now().timestamp(),
            ..claim
        };
        assert!(matches!(
            store.claim_account_draft(&canceled).await.unwrap(),
            DraftClaim::Claimed
        ));
        let endpoint = format!("{base}/api/account/drafts/{}", canceled.id);
        let pending: Value = client
            .get(&endpoint)
            .query(&[("reconcile", false)])
            .send()
            .await
            .unwrap()
            .error_for_status()
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(pending["status"], "uncertain");
        assert_eq!(pending["operationId"], canceled.operation_id);
        let discarded: Value = client
            .delete(&endpoint)
            .header("x-mailwoman-storage-authority", authority)
            .json(&json!({"expectedRevision":null,"expectedOperationId":canceled.operation_id}))
            .send()
            .await
            .unwrap()
            .error_for_status()
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(discarded["deleted"], true);
        assert!(
            !store
                .record_account_draft_append_id(
                    &owner,
                    canceled.id,
                    canceled.operation_id,
                    "late@test"
                )
                .await
                .unwrap()
        );
        let unknown = DraftSave {
            id: "uncertain-unknown-copy",
            operation_id: "sent-marker-without-proof",
            now: chrono::Utc::now().timestamp(),
            ..claim
        };
        assert!(matches!(
            store.claim_account_draft(&unknown).await.unwrap(),
            DraftClaim::Claimed
        ));
        assert!(
            store
                .record_account_draft_append_id(
                    &owner,
                    unknown.id,
                    unknown.operation_id,
                    "missing-copy@test"
                )
                .await
                .unwrap()
        );
        assert!(
            store
                .uncertain_account_draft(&owner, unknown.id, unknown.operation_id)
                .await
                .unwrap()
        );
        let response = client
            .delete(format!("{base}/api/account/drafts/{}", unknown.id))
            .header("x-mailwoman-storage-authority", authority)
            .json(&json!({"expectedRevision":null,"expectedOperationId":unknown.operation_id}))
            .send()
            .await
            .unwrap();
        assert_eq!(response.status(), 409);
        assert_eq!(
            response.json::<Value>().await.unwrap()["code"],
            "draftSaveUncertain"
        );
        assert_eq!(
            store
                .account_draft(&owner, unknown.id)
                .await
                .unwrap()
                .unwrap()
                .status,
            "uncertain"
        );
        let other_mailbox = DraftSave {
            account_id: "different-mailbox",
            id: "different-mailbox-draft",
            operation_id: "different-mailbox-operation",
            ..claim
        };
        assert!(matches!(
            store.claim_account_draft(&other_mailbox).await.unwrap(),
            DraftClaim::Claimed
        ));
        let listed: Value = client
            .get(format!("{base}/api/account/drafts"))
            .send()
            .await
            .unwrap()
            .error_for_status()
            .unwrap()
            .json()
            .await
            .unwrap();
        let items = listed["items"].as_array().unwrap();
        assert!(items.iter().any(|item| item["id"] == id));
        assert!(items.iter().all(|item| item["accountId"] == account_id));
        assert!(mail.messages.lock().await.is_empty());
    }
    let eml = concat!(
        "From: outsider@example.org\r\nTo: recipient@example.org\r\nCc: copy@example.org\r\n",
        "Bcc: blind@example.org\r\nSubject: Imported draft\r\nMIME-Version: 1.0\r\n",
        "Content-Type: multipart/mixed; boundary=outer\r\n\r\n",
        "--outer\r\nContent-Type: multipart/related; boundary=inner\r\n\r\n",
        "--inner\r\nContent-Type: text/html\r\n\r\n<p>Body</p><img src=\"cid:chart@test\">\r\n",
        "--inner\r\nContent-Type: image/png\r\nContent-ID: <chart@test>\r\n",
        "Content-Transfer-Encoding: base64\r\n\r\nAQID\r\n--inner--\r\n",
        "--outer\r\nContent-Type: text/plain\r\nContent-Disposition: attachment; filename=notes.txt\r\n\r\nNotes\r\n",
        "--outer--\r\n"
    );
    let import = format!("{base}/api/account/drafts/import");
    let response = client
        .post(&import)
        .header("content-type", "message/rfc822")
        .body(eml)
        .send()
        .await
        .unwrap();
    assert_eq!(response.status(), 428);
    let response = client
        .post(&import)
        .header("content-type", "message/rfc822")
        .header("x-mailwoman-storage-authority", authority)
        .body(eml)
        .send()
        .await
        .unwrap();
    let status = response.status();
    let imported: Value = response.json().await.unwrap();
    assert_eq!(status, 200, "{imported}");
    let draft = &imported["state"];
    assert_eq!(draft["subject"], "Imported draft");
    assert_eq!(draft["to"], "recipient@example.org");
    assert_eq!(draft["cc"], "copy@example.org");
    assert_eq!(draft["bcc"], "blind@example.org");
    assert!(draft.get("fromOverride").is_none());
    assert!(
        draft["bodyHtml"]
            .as_str()
            .unwrap()
            .contains("cid:chart@test")
    );
    assert_eq!(draft["inline"][0]["cid"], "chart@test");
    assert_eq!(draft["attachments"][0]["name"], "notes.txt");
    let image_blob = draft["inline"][0]["blobId"].as_str().unwrap();
    let image = client
        .get(format!(
            "{base}/jmap/download/{}/{image_blob}/chart.png",
            login["accountId"].as_str().unwrap()
        ))
        .send()
        .await
        .unwrap()
        .error_for_status()
        .unwrap()
        .bytes()
        .await
        .unwrap();
    assert_eq!(image.as_ref(), &[1, 2, 3]);
    assert!(
        mail.messages.lock().await.is_empty(),
        "opening an EML must not APPEND"
    );
    let roundtrip = format!("{base}/api/account/drafts/import-roundtrip");
    mail.refuse_next_append();
    let response = client
        .put(&roundtrip)
        .header("x-mailwoman-storage-authority", authority)
        .json(&json!({"operationId":"refused-imported-copy","expectedRevision":null,"state":draft}))
        .send()
        .await
        .unwrap();
    assert_eq!(response.status(), 422);
    assert_eq!(
        response.json::<Value>().await.unwrap()["code"],
        "draftSaveRefused"
    );
    assert!(mail.messages.lock().await.is_empty());

    mail.omit_next_append_uid();
    let response = client
        .put(&roundtrip)
        .header("x-mailwoman-storage-authority", authority)
        .json(&json!({"operationId":"save-imported-copy","expectedRevision":null,"state":draft}))
        .send()
        .await
        .unwrap();
    assert_eq!(response.status(), 409);
    assert_eq!(
        response.json::<Value>().await.unwrap()["code"],
        "draftSaveUncertain"
    );
    let saved_import: Value = client
        .get(&roundtrip)
        .send()
        .await
        .unwrap()
        .error_for_status()
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(saved_import["status"], "saved");
    assert_eq!(saved_import["state"]["attachments"][0]["name"], "notes.txt");
    assert_eq!(saved_import["state"]["inline"][0]["cid"], "chart@test");
    assert_eq!(mail.messages.lock().await.len(), 1);
    let response = client
        .delete(&roundtrip)
        .header("x-mailwoman-storage-authority", authority)
        // A separate read reconciled this exact operation after the user saw
        // its original pending revision.
        .json(&json!({"expectedRevision":null,"expectedOperationId":"save-imported-copy"}))
        .send()
        .await
        .unwrap();
    assert_eq!(response.status(), 200);
    assert!(mail.messages.lock().await.is_empty());

    let ghost = format!("{base}/api/account/drafts/uncertain-discard");
    mail.omit_next_append_uid();
    let response = client
        .put(&ghost)
        .header("x-mailwoman-storage-authority", authority)
        .json(&json!({"operationId":"accepted-but-unconfirmed","expectedRevision":null,"state":{
            "version":1,"bodyFormat":"plain","subject":"Discard pending draft","bodyText":"Unsent reply"
        }}))
        .send()
        .await
        .unwrap();
    assert_eq!(response.status(), 409);
    assert_eq!(
        response.json::<Value>().await.unwrap()["code"],
        "draftSaveUncertain"
    );
    let listed: Value = client
        .get(format!("{base}/api/account/drafts"))
        .send()
        .await
        .unwrap()
        .error_for_status()
        .unwrap()
        .json()
        .await
        .unwrap();
    let pending = listed["items"]
        .as_array()
        .unwrap()
        .iter()
        .find(|row| row["id"] == "uncertain-discard")
        .unwrap();
    assert_eq!(pending["status"], "uncertain");
    assert_eq!(pending["operationId"], "accepted-but-unconfirmed");
    for (operation, expected) in [
        (None, "draftSaveUncertain"),
        (Some("other-operation"), "draftConflict"),
    ] {
        let response = client
            .delete(&ghost)
            .header("x-mailwoman-storage-authority", authority)
            .json(&json!({"expectedRevision":null,"expectedOperationId":operation}))
            .send()
            .await
            .unwrap();
        assert_eq!(response.status(), 409);
        assert_eq!(response.json::<Value>().await.unwrap()["code"], expected);
        assert_eq!(mail.messages.lock().await.len(), 1);
    }
    let response = client
        .delete(&ghost)
        .header("x-mailwoman-storage-authority", authority)
        .json(&json!({"expectedRevision":pending["revision"],"expectedOperationId":pending["operationId"]}))
        .send()
        .await
        .unwrap();
    let status = response.status();
    let body: Value = response.json().await.unwrap();
    assert_eq!(status, 200, "{body}");
    assert_eq!(body["deleted"], true);
    assert!(mail.messages.lock().await.is_empty());
    assert_eq!(client.get(&ghost).send().await.unwrap().status(), 404);

    // An APPEND acknowledged for the wrong mailbox epoch must not create
    // a local phantom. Recover the one real copy from synchronized Drafts.
    let epoch_endpoint = format!("{base}/api/account/drafts/draft-epoch");
    let plain = json!({"operationId":"save-plain","expectedRevision":null,"state":{
        "version":1,"bodyFormat":"plain","subject":"Check actual Drafts","bodyText":"A plain draft"
    }});
    mail.report_wrong_uidvalidity_on_next_append();
    let response = client
        .put(&epoch_endpoint)
        .header("x-mailwoman-storage-authority", authority)
        .json(&plain)
        .send()
        .await
        .unwrap();
    assert_eq!(response.status(), 409);
    assert_eq!(
        response.json::<Value>().await.unwrap()["code"],
        "draftSaveUncertain"
    );
    let recovered: Value = client
        .get(&epoch_endpoint)
        .send()
        .await
        .unwrap()
        .error_for_status()
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(recovered["status"], "saved");
    assert_eq!(recovered["state"]["bodyText"], "A plain draft");
    assert_eq!(mail.messages.lock().await.len(), 1);
    let account = &login["accountId"];
    let mailboxes: Value = client
        .post(format!("{base}/jmap/api"))
        .header("x-mailwoman-account", account.as_str().unwrap())
        .header("x-mailwoman-storage-authority", authority)
        .json(
            &json!({"using":["urn:ietf:params:jmap:core","urn:ietf:params:jmap:mail"],
            "methodCalls":[["Mailbox/get",{"accountId":account,"properties":["id","role"]},"i"]]}),
        )
        .send()
        .await
        .unwrap()
        .error_for_status()
        .unwrap()
        .json()
        .await
        .unwrap();
    let folder = mailboxes["methodResponses"][0][1]["list"]
        .as_array()
        .unwrap()
        .iter()
        .find(|row| row["role"] == "drafts")
        .unwrap();
    let messages: Value = client
        .post(format!("{base}/jmap/api"))
        .header("x-mailwoman-account", account.as_str().unwrap())
        .header("x-mailwoman-storage-authority", authority)
        .json(&json!({"using":["urn:ietf:params:jmap:core","urn:ietf:params:jmap:mail"],
            "methodCalls":[["Email/query",{"accountId":account,"filter":{"inMailbox":folder["id"]}},"i"]]}))
        .send().await.unwrap().error_for_status().unwrap().json().await.unwrap();
    assert_eq!(
        messages["methodResponses"][0][1]["ids"],
        json!([recovered["emailId"]])
    );
    let response = client
        .delete(&epoch_endpoint)
        .header("x-mailwoman-storage-authority", authority)
        .json(&json!({"expectedRevision":recovered["revision"]}))
        .send()
        .await
        .unwrap();
    assert_eq!(response.status(), 200);
    assert!(mail.messages.lock().await.is_empty());

    // Saving must survive a stale profile or an X-Original-To address that the
    // account cannot send as. The saved editor and provider MIME have different
    // authority: the former retains the requested sender for later editing.
    let apparent_from = "original-recipient@example.net";
    let mut profiles = Vec::new();
    for (name, email) in [
        ("Allowed name", "owner@example.org"),
        ("Unverified name", apparent_from),
    ] {
        let profile: Value = client
            .post(format!("{base}/api/account/identities"))
            .header("x-mailwoman-storage-authority", authority)
            .json(&json!({"name":name,"email":email}))
            .send()
            .await
            .unwrap()
            .error_for_status()
            .unwrap()
            .json()
            .await
            .unwrap();
        profiles.push(profile);
    }
    let denied = client
        .post(format!("{base}/api/account/sender/resolve"))
        .header("x-mailwoman-storage-authority", authority)
        .json(&json!({"email":apparent_from}))
        .send()
        .await
        .unwrap();
    assert_eq!(denied.status(), 403);
    assert_eq!(
        denied.json::<Value>().await.unwrap()["code"],
        "forbiddenFrom"
    );
    for (case, id, expected_name) in [
        (
            "authorized",
            profiles[0]["id"].as_str().unwrap(),
            Some("Allowed name"),
        ),
        ("denied", profiles[1]["id"].as_str().unwrap(), None),
        ("stale", "a-deleted-sender-profile", None),
    ] {
        let endpoint = format!("{base}/api/account/drafts/sender-{case}");
        let saved: Value = client
            .put(&endpoint)
            .header("x-mailwoman-storage-authority", authority)
            .json(&json!({"operationId":format!("save-{case}"),"expectedRevision":null,"state":{
                "version":1,"bodyFormat":"plain","subject":"Reply draft","bodyText":"Unsent reply",
                "identityId":id,"fromOverride":apparent_from
            }}))
            .send()
            .await
            .unwrap()
            .error_for_status()
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(saved["state"]["identityId"], id, "{case}");
        assert_eq!(saved["state"]["fromOverride"], apparent_from, "{case}");
        {
            let captured = mail.messages.lock().await;
            assert_eq!(captured.len(), 1);
            let message = mw_mime::parse(&captured[0]).unwrap().email;
            let from = &message.from.unwrap()[0];
            assert_eq!(from.email, "owner@example.org", "{case}");
            assert_eq!(
                from.name.as_deref().filter(|name| !name.is_empty()),
                expected_name,
                "{case}"
            );
        }
        let response = client
            .delete(&endpoint)
            .header("x-mailwoman-storage-authority", authority)
            .json(&json!({"expectedRevision":saved["revision"]}))
            .send()
            .await
            .unwrap();
        assert_eq!(response.status(), 200, "{case}");
        assert!(mail.messages.lock().await.is_empty());
    }

    let upload: Value = client
        .post(format!(
            "{base}/jmap/upload/{}",
            login["accountId"].as_str().unwrap()
        ))
        .header("content-type", "text/plain")
        .body("durable attachment")
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let blob = upload["blobId"]
        .as_str()
        .unwrap_or_else(|| panic!("{upload}"));
    let endpoint = format!("{base}/api/account/drafts/draft-test");
    let input = json!({"operationId":"operation-one","expectedRevision":null,"state":{"version":1,"bodyFormat":"plain","subject":"Saved across devices","bodyText":"Never sent","tagIds":["work"],"to":"incomplete, valid@example.test","bcc":"private@example.test","attachments":[{"blobId":blob,"name":"note.txt","size":1,"contentType":"text/plain"}]}});
    assert_eq!(
        client
            .put(&endpoint)
            .json(&input)
            .send()
            .await
            .unwrap()
            .status(),
        428
    );
    assert_eq!(
        client
            .put(&endpoint)
            .header("x-mailwoman-storage-authority", "other-realm")
            .json(&input)
            .send()
            .await
            .unwrap()
            .status(),
        409
    );
    let response = client
        .put(&endpoint)
        .header("x-mailwoman-storage-authority", authority)
        .json(&input)
        .send()
        .await
        .unwrap();
    let status = response.status();
    let saved: Value = response.json().await.unwrap();
    assert_eq!(status, 200, "{saved}");
    assert_eq!(saved["status"], "saved");
    assert_eq!(saved["operationId"], "operation-one");
    assert!(saved["revision"].is_string());
    assert!(saved["emailId"].is_string());
    assert_eq!(saved["state"]["to"], "incomplete, valid@example.test");
    assert!(saved["state"].get("editorMode").is_none());
    assert!(saved["state"].get("source").is_none());
    assert!(saved["summary"].get("source").is_none());
    assert!(
        saved["state"]["attachments"][0]["blobId"]
            .as_str()
            .unwrap()
            .starts_with(&format!("{}.", saved["emailId"].as_str().unwrap()))
    );
    assert_eq!(saved["state"]["attachments"][0]["size"], 18);

    {
        let raw = mail.messages.lock().await;
        assert_eq!(raw.len(), 1);
        let text = String::from_utf8_lossy(&raw[0]);
        assert!(text.contains("Never sent"));
        assert!(text.contains("valid@example.test"));
        assert!(!text.contains("incomplete"));
    }
    let response = client
        .put(&endpoint)
        .header("x-mailwoman-storage-authority", authority)
        .json(&input)
        .send()
        .await
        .unwrap();
    assert_eq!(response.status(), 200);
    assert_eq!(
        mail.messages.lock().await.len(),
        1,
        "same operation must not append twice"
    );
    let loaded = client.get(&endpoint).send().await.unwrap();
    assert_eq!(loaded.headers()["cache-control"], "no-store");
    let loaded: Value = loaded.json().await.unwrap();
    assert_eq!(loaded["operationId"], "operation-one");
    assert_eq!(loaded["state"]["bcc"], "private@example.test");
    assert_eq!(loaded["state"]["tagIds"], json!(["work"]));
    let email_id = saved["emailId"].as_str().unwrap();
    let account_id = login["accountId"].as_str().unwrap();
    let flags: Value = client
        .post(format!("{base}/jmap/api"))
        .header("x-mailwoman-account", account_id)
        .header("x-mailwoman-storage-authority", authority)
        .json(&json!({"using":["urn:ietf:params:jmap:core","urn:ietf:params:jmap:mail"],
            "methodCalls":[["Email/get",{"accountId":account_id,"ids":[email_id],"properties":["keywords"]},"keywords"]]}))
        .send().await.unwrap().json().await.unwrap();
    assert_eq!(
        flags["methodResponses"][0][1]["list"][0]["keywords"]["work"], true,
        "{flags}"
    );

    assert_eq!(loaded["revision"], saved["revision"]);
    assert!(loaded["state"].get("editorMode").is_none());
    let mut conflict = input.clone();
    conflict["operationId"] = json!("other-device");
    conflict["state"]["bodyText"] = json!("stale replacement");
    assert_eq!(
        client
            .put(&endpoint)
            .header("x-mailwoman-storage-authority", authority)
            .json(&conflict)
            .send()
            .await
            .unwrap()
            .status(),
        409
    );
    assert_eq!(mail.messages.lock().await.len(), 1);
    let mut protected = input.clone();
    protected["state"]["protectedContent"] = json!(true);
    assert_eq!(
        client
            .put(format!("{base}/api/account/drafts/protected"))
            .header("x-mailwoman-storage-authority", authority)
            .json(&protected)
            .send()
            .await
            .unwrap()
            .status(),
        400
    );
    assert_eq!(mail.messages.lock().await.len(), 1);
    let oversized = vec![b' '; 1024 * 1024 + 8193];
    assert_eq!(
        client
            .put(format!("{base}/api/account/drafts/oversized"))
            .header("x-mailwoman-storage-authority", authority)
            .body(oversized)
            .send()
            .await
            .unwrap()
            .status(),
        413
    );
    assert_eq!(mail.messages.lock().await.len(), 1);
    let resolved: Value = client
        .get(format!("{base}/api/account/drafts/resolve"))
        .query(&[("emailId", saved["emailId"].as_str().unwrap())])
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(resolved["draft"]["id"], "draft-test");
    let refused = client
        .delete(&endpoint)
        .header("x-mailwoman-storage-authority", authority)
        .json(&json!({"expectedRevision":"stale"}))
        .send()
        .await
        .unwrap();
    assert_eq!(refused.status(), 409);
    assert_eq!(mail.messages.lock().await.len(), 1);
    let deleted = client
        .delete(&endpoint)
        .header("x-mailwoman-storage-authority", authority)
        .json(&json!({"expectedRevision":saved["revision"]}))
        .send()
        .await
        .unwrap();
    let status = deleted.status();
    let deleted: Value = deleted.json().await.unwrap();
    assert_eq!(status, 200, "{deleted}");
    assert_eq!(deleted["deleted"], true);
    assert!(mail.messages.lock().await.is_empty());
    assert_eq!(client.get(&endpoint).send().await.unwrap().status(), 404);
    let anonymous = reqwest::Client::new().get(&endpoint).send().await.unwrap();
    assert_eq!(anonymous.status(), 401);

    // The HTML editing surface survives remote resume without changing the MIME
    // body or granting any sender authority. Legacy drafts above omit the field.
    let html = "<table><tbody><tr><td>Preserved HTML layout</td></tr></tbody></table>";
    let mut hints = client
        .get(format!("{base}/jmap/eventsource"))
        .send()
        .await
        .unwrap()
        .error_for_status()
        .unwrap();
    let mut hint_buffer = String::new();
    for (mode, keyword) in [("rich", "$answered"), ("html", "$forwarded")] {
        let endpoint = format!("{base}/api/account/drafts/editor-{mode}");
        let original = if mode == "html" {
            "x".repeat(512)
        } else {
            format!("original-source-{mode}")
        };
        let source = json!({"emailId":original,"keyword":keyword});
        let input = json!({"operationId":format!("editor-{mode}"),"expectedRevision":null,"state":{"version":1,"bodyFormat":"html","editorMode":mode,"bodyHtml":html,"bodyText":"Preserved HTML layout","source":source}});
        let response = client
            .put(&endpoint)
            .header("x-mailwoman-storage-authority", authority)
            .json(&input)
            .send()
            .await
            .unwrap();
        let status = response.status();
        let saved: Value = response.json().await.unwrap();
        assert_eq!(status, 200, "{saved}");
        let save_hint = next_draft_hint(&mut hints, &mut hint_buffer).await;
        assert_eq!(save_hint["@type"], "MailboxChange");
        assert_eq!(save_hint["storageAuthority"], authority);
        assert!(save_hint["link"].is_null());
        assert_eq!(save_hint["changed"].as_object().unwrap().len(), 1);
        assert!(!save_hint.to_string().contains(&original));
        assert_eq!(saved["state"]["editorMode"], mode);
        assert_eq!(saved["state"]["source"], source);
        assert_eq!(saved["summary"]["source"], source);
        let loaded: Value = client
            .get(&endpoint)
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(loaded["state"]["editorMode"], mode);
        assert_eq!(loaded["state"]["bodyHtml"], html);
        assert_eq!(loaded["state"]["source"], source);
        let listed: Value = client
            .get(format!("{base}/api/account/drafts"))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        let item = listed["items"]
            .as_array()
            .unwrap()
            .iter()
            .find(|item| item["id"] == format!("editor-{mode}"))
            .unwrap();
        assert_eq!(item["summary"]["source"], source);
        assert!(item.get("operationId").is_none());
        assert!(item.get("backingDraftPresent").is_none());
        assert!(
            item.get("state").is_none(),
            "listing must not expose editor bodies"
        );
        {
            let raw = mail.messages.lock().await;
            assert_eq!(raw.len(), 1);
            assert!(!String::from_utf8_lossy(&raw[0]).contains("editorMode"));
            assert!(
                !String::from_utf8_lossy(&raw[0]).contains(original.as_str()),
                "draft source metadata must not enter unsent MIME"
            );
            assert!(
                !String::from_utf8_lossy(&raw[0]).contains(keyword),
                "saving a draft must not apply source keywords"
            );
        }
        if mode == "rich" {
            // A mail client can remove the message through Email/set without
            // touching the durable editor record behind the reply indicator.
            let destroyed: Value = client
                .post(format!("{base}/jmap/api"))
                .header("x-mailwoman-account", login["accountId"].as_str().unwrap())
                .header("x-mailwoman-storage-authority", authority)
                .json(
                    &json!({"using":["urn:ietf:params:jmap:core","urn:ietf:params:jmap:mail"],
                    "methodCalls":[["Email/set",{"accountId":login["accountId"],
                        "destroy":[saved["emailId"]]},"destroy"]]}),
                )
                .send()
                .await
                .unwrap()
                .error_for_status()
                .unwrap()
                .json()
                .await
                .unwrap();
            assert_eq!(
                destroyed["methodResponses"][0][1]["destroyed"],
                json!([saved["emailId"]])
            );
            let listed: Value = client
                .get(format!("{base}/api/account/drafts"))
                .send()
                .await
                .unwrap()
                .error_for_status()
                .unwrap()
                .json()
                .await
                .unwrap();
            let item = listed["items"]
                .as_array()
                .unwrap()
                .iter()
                .find(|item| item["id"] == "editor-rich")
                .unwrap();
            assert_eq!(item["backingDraftPresent"], false);
            assert_eq!(item["summary"]["source"], source);
            let recovered: Value = client
                .get(&endpoint)
                .send()
                .await
                .unwrap()
                .error_for_status()
                .unwrap()
                .json()
                .await
                .unwrap();
            assert_eq!(recovered["revision"], saved["revision"]);
            assert_eq!(recovered["state"], saved["state"]);
            assert_eq!(recovered["backingDraftPresent"], false);
            let resolved: Value = client
                .get(format!("{base}/api/account/drafts/resolve"))
                .query(&[("emailId", saved["emailId"].as_str().unwrap())])
                .send()
                .await
                .unwrap()
                .error_for_status()
                .unwrap()
                .json()
                .await
                .unwrap();
            assert!(resolved["draft"].is_null());
            let adopted = client
                .post(format!("{base}/api/account/drafts/adopt"))
                .header("x-mailwoman-storage-authority", authority)
                .json(&json!({"emailId":saved["emailId"]}))
                .send()
                .await
                .unwrap();
            assert_eq!(adopted.status(), 404);
            let replay = client
                .put(&endpoint)
                .header("x-mailwoman-storage-authority", authority)
                .json(&input)
                .send()
                .await
                .unwrap();
            assert_eq!(replay.status(), 409);
            assert_eq!(
                replay.json::<Value>().await.unwrap()["code"],
                "draftSourceChanged"
            );
            assert!(mail.messages.lock().await.is_empty());
        }
        let response = client
            .delete(&endpoint)
            .header("x-mailwoman-storage-authority", authority)
            .json(&json!({"expectedRevision":saved["revision"]}))
            .send()
            .await
            .unwrap();
        assert_eq!(response.status(), 200);
        let discard_hint = next_draft_hint(&mut hints, &mut hint_buffer).await;
        assert_eq!(discard_hint["storageAuthority"], authority);
        assert_ne!(
            discard_hint["changed"]["AccountDraft"],
            save_hint["changed"]["AccountDraft"]
        );
        assert!(mail.messages.lock().await.is_empty());
    }
    for invalid in ["plain", "source", "HTML", ""] {
        let response = client
            .put(format!("{base}/api/account/drafts/invalid-editor"))
            .header("x-mailwoman-storage-authority", authority)
            .json(&json!({"operationId":"invalid-editor","expectedRevision":null,"state":{"version":1,"bodyFormat":"html","editorMode":invalid,"bodyHtml":html}}))
            .send()
            .await
            .unwrap();
        assert_eq!(response.status(), 400, "{invalid}");
        assert_eq!(
            response.json::<Value>().await.unwrap()["error"],
            "invalidDraftState"
        );
        assert!(mail.messages.lock().await.is_empty());
    }
    for (source, expected) in [
        (json!({"emailId":"","keyword":"$answered"}), 400),
        (
            json!({"emailId":"x".repeat(513),"keyword":"$answered"}),
            400,
        ),
        (
            json!({"emailId":"bad\r\nsource","keyword":"$forwarded"}),
            400,
        ),
        (
            json!({"emailId":"bad\u{0000}source","keyword":"$answered"}),
            400,
        ),
        (json!({"emailId":"source","keyword":"$seen"}), 400),
        (
            json!({"emailId":"source","keyword":"$answered","unexpected":true}),
            400,
        ),
        (json!({"emailId":"source"}), 400),
        (json!({"emailId":7,"keyword":"$answered"}), 400),
        (json!("source"), 400),
    ] {
        let response = client
            .put(format!("{base}/api/account/drafts/invalid-source"))
            .header("x-mailwoman-storage-authority", authority)
            .json(&json!({"operationId":"invalid-source","expectedRevision":null,"state":{"version":1,"bodyFormat":"plain","bodyText":"Never sent","source":source}}))
            .send()
            .await
            .unwrap();
        assert_eq!(response.status().as_u16(), expected, "{source}");
        assert!(
            mail.messages.lock().await.is_empty(),
            "refused metadata must never append a draft"
        );
    }

    // Drop only the editor record to model a draft saved by another client.
    // Its authoritative cached and upstream messages both remain.
    let response = client.put(format!("{base}/api/account/drafts/pre-existing"))
        .header("x-mailwoman-storage-authority", authority)
        .json(&json!({"operationId":"save-before-adoption","expectedRevision":null,"state":{
            "version":1,"bodyFormat":"html","bodyHtml":"<p>Existing draft body</p>",
            "bodyText":"Existing draft body","to":"older@example.org","subject":"Upstream draft",
            "attachments":[{"blobId":blob,"name":"notes.txt","size":18,"contentType":"text/plain"}]
        }})).send().await.unwrap();
    let status = response.status();
    let previous: Value = response.json().await.unwrap();
    assert_eq!(status, 200, "{previous}");
    let store = mw_store::Store::open(
        root.join("db.sqlite").to_str().unwrap(),
        mw_store::ServerKey::from_hex(KEY_HEX).unwrap(),
    )
    .await
    .unwrap();
    let owner = store
        .native_personal_subject(login["accountId"].as_str().unwrap())
        .await
        .unwrap()
        .unwrap();
    let revision = previous["revision"].as_str().unwrap();
    let email_id = previous["emailId"].as_str().unwrap();
    assert!(matches!(
        store
            .claim_account_draft_discard(&owner, "pre-existing", Some(revision))
            .await
            .unwrap(),
        mw_store::account_drafts::DraftDiscard::Ready(_)
    ));
    assert!(
        store
            .complete_account_draft_discard(&owner, "pre-existing", revision, email_id)
            .await
            .unwrap()
    );
    let resolve: Value = client
        .get(format!("{base}/api/account/drafts/resolve"))
        .query(&[("emailId", email_id)])
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert!(resolve["draft"].is_null());

    // Emulate an APPEND observed by sync after the request lost confirmation.
    // The polling GET must finish the exact operation without adding a copy.
    {
        use mw_store::account_drafts::{DraftClaim, DraftSave};
        let account_id = login["accountId"].as_str().unwrap();
        let id = "unconfirmed-saved-copy";
        let operation = "confirmed-after-poll";
        let pending = serde_json::to_vec(&previous["state"]).unwrap();
        let claim = DraftSave {
            owner: &owner,
            account_id,
            id,
            operation_id: operation,
            expected_revision: None,
            state: &pending,
            summary: b"{}",
            now: 1,
        };
        assert!(matches!(
            store.claim_account_draft(&claim).await.unwrap(),
            DraftClaim::Claimed
        ));
        let marker = store
            .get_message(email_id)
            .await
            .unwrap()
            .message_id
            .unwrap();
        assert!(
            store
                .record_account_draft_append_id(&owner, id, operation, &marker)
                .await
                .unwrap()
        );
        assert!(
            store
                .uncertain_account_draft(&owner, id, operation)
                .await
                .unwrap()
        );
        let recovered: Value = client
            .get(format!("{base}/api/account/drafts/{id}"))
            .send()
            .await
            .unwrap()
            .error_for_status()
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(recovered["status"], "saved");
        assert_eq!(recovered["emailId"], email_id);
        assert_eq!(recovered["state"]["attachments"][0]["name"], "notes.txt");
        assert_eq!(mail.messages.lock().await.len(), 1);
        let revision = recovered["revision"].as_str().unwrap();
        assert!(matches!(
            store
                .claim_account_draft_discard(&owner, id, Some(revision))
                .await
                .unwrap(),
            mw_store::account_drafts::DraftDiscard::Ready(_)
        ));
        assert!(
            store
                .complete_account_draft_discard(&owner, id, revision, email_id)
                .await
                .unwrap()
        );
    }

    let mut adopted_id = None;
    for _ in 0..2 {
        let response = client
            .post(format!("{base}/api/account/drafts/adopt"))
            .header("x-mailwoman-storage-authority", authority)
            .json(&json!({"emailId":email_id}))
            .send()
            .await
            .unwrap();
        let status = response.status();
        let body: Value = response.json().await.unwrap();
        assert_eq!(status, 200, "{body}");
        assert_eq!(body["emailId"], email_id);
        assert_eq!(body["state"]["subject"], "Upstream draft");
        assert_eq!(body["state"]["to"], "older@example.org");
        assert!(
            body["state"]["bodyHtml"]
                .as_str()
                .unwrap()
                .contains("Existing draft body")
        );
        assert_eq!(body["state"]["attachments"][0]["name"], "notes.txt");
        assert!(
            body["state"]["attachments"][0]["blobId"]
                .as_str()
                .unwrap()
                .starts_with(&format!("{email_id}."))
        );
        let current_id = body["id"].as_str().unwrap().to_owned();
        assert_eq!(
            adopted_id.get_or_insert(current_id.clone()).as_str(),
            current_id.as_str()
        );
    }
    assert_eq!(
        mail.messages.lock().await.len(),
        1,
        "adoption never appends a copy"
    );

    // The old copy is already absent upstream, but its cleanup marker may
    // survive an interrupted save. One Discard must finish both operations.
    let id = "discard-after-interrupted-cleanup";
    let account_id = login["accountId"].as_str().unwrap();
    let old_email_id = "already-expunged-draft";
    let state = br#"{"version":1,"bodyFormat":"plain","bodyText":"Draft"}"#;
    let mut revision = None;
    for (operation_id, email_id) in [("old", old_email_id), ("replacement", email_id)] {
        use mw_store::account_drafts::{DraftClaim, DraftSave};
        let claim = DraftSave {
            owner: &owner,
            account_id,
            id,
            operation_id,
            expected_revision: revision.as_deref(),
            state,
            summary: b"{}",
            now: 1,
        };
        assert!(matches!(
            store.claim_account_draft(&claim).await.unwrap(),
            DraftClaim::Claimed
        ));
        let row = store
            .complete_account_draft(&owner, id, operation_id, email_id, 1)
            .await
            .unwrap()
            .unwrap();
        revision = row.revision;
    }
    let row = store.account_draft(&owner, id).await.unwrap().unwrap();
    assert_eq!(row.cleanup_email_id.as_deref(), Some(old_email_id));
    let response = client
        .delete(format!("{base}/api/account/drafts/{id}"))
        .header("x-mailwoman-storage-authority", authority)
        .json(&json!({"expectedRevision":"stale"}))
        .send()
        .await
        .unwrap();
    assert_eq!(response.status(), 409);
    assert_eq!(mail.messages.lock().await.len(), 1);
    let discard = || {
        client
            .delete(format!("{base}/api/account/drafts/{id}"))
            .header("x-mailwoman-storage-authority", authority)
            .json(&json!({"expectedRevision":revision}))
            .send()
    };
    let (first, retry) = tokio::join!(discard(), discard());
    for response in [first.unwrap(), retry.unwrap()] {
        let status = response.status();
        let body: Value = response.json().await.unwrap();
        assert_eq!(status, 200, "{body}");
        assert_eq!(body["deleted"], true);
    }
    assert!(mail.messages.lock().await.is_empty());
}
