//! Unit coverage for the mail-family completeness surface (t16 J1–J5): one test
//! per method plus the dispatch guard + capability advertisement. Messages are
//! ingested through the real [`Engine::ingest`] path so `Thread/get` exercises
//! genuine JWZ threads, and copy/import/parse round-trip real stored bytes.

use serde_json::{Value, json};

use mw_store::{AccountKind, Credentials, MailboxUpsert, NewAccount, QuotaRow, ServerKey, Store};

use crate::backend::{MessageRef, RawMailboxRef, RawMessage};
use crate::engine::Engine;

// ---- fixtures -----------------------------------------------------------

async fn engine() -> Engine {
    let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
    Engine::new(store)
}

/// Create a connected account and return its store id. Mailboxes carry a foreign
/// key to `accounts`, so any test that upserts a mailbox must seed one first.
async fn account(engine: &Engine) -> String {
    named_account(engine, "me@example.org").await
}

async fn named_account(engine: &Engine, username: &str) -> String {
    engine
        .store()
        .create_account(
            &NewAccount {
                kind: AccountKind::Imap,
                host: "imap.example.org",
                port: 993,
                tls: "implicit",
                username,
                sync_policy_json: "{}",
            },
            &Credentials {
                username: username.into(),
                password: "pw".into(),
            },
        )
        .await
        .unwrap()
}

async fn mailbox(engine: &Engine, account: &str, name: &str, role: Option<&str>) -> String {
    engine
        .store()
        .upsert_mailbox(&MailboxUpsert {
            account_id: account,
            name,
            role,
            uidvalidity: 1,
            uidnext: 0,
            highestmodseq: 0,
            total: 0,
            unread: 0,
            parent_id: None,
        })
        .await
        .unwrap()
}

/// A minimal RFC822 message. `mid` carries its angle brackets (`<a@x>`).
fn raw_msg(
    mid: &str,
    subject: &str,
    in_reply_to: Option<&str>,
    refs: &[&str],
    body: &str,
) -> Vec<u8> {
    let mut s = String::new();
    s.push_str(&format!("Message-ID: {mid}\r\n"));
    s.push_str("From: sender@example.com\r\n");
    s.push_str("To: rcpt@example.com\r\n");
    s.push_str(&format!("Subject: {subject}\r\n"));
    if let Some(irt) = in_reply_to {
        s.push_str(&format!("In-Reply-To: {irt}\r\n"));
    }
    if !refs.is_empty() {
        s.push_str(&format!("References: {}\r\n", refs.join(" ")));
    }
    s.push_str("Date: Mon, 01 Jan 2024 00:00:00 +0000\r\n\r\n");
    s.push_str(body);
    s.into_bytes()
}

async fn ingest(
    engine: &Engine,
    account: &str,
    mailbox_id: &str,
    raw: Vec<u8>,
    uid: u32,
    when: &str,
) -> String {
    let msg = RawMessage {
        message_ref: MessageRef::Imap {
            mailbox: RawMailboxRef {
                name: "INBOX".into(),
                uidvalidity: 1,
            },
            uidvalidity: 1,
            uid,
        },
        raw,
        flags: Vec::new(),
        internaldate: Some(when.to_string()),
    };
    engine.ingest(account, mailbox_id, msg).await.unwrap()
}

// ---- Thread/get + Thread/changes (J1) -----------------------------------

#[tokio::test]
async fn large_mime_delivery_and_historical_import_keep_their_bodies_and_arrival_semantics() {
    #[derive(Default)]
    struct Arrivals(std::sync::Mutex<Vec<String>>);
    impl crate::change::EventSink for Arrivals {
        fn emit(&self, event: crate::change::EngineEvent) {
            if event.kind == crate::change::EventKind::MessageReceived {
                self.0.lock().unwrap().extend(event.ids);
            }
        }
    }
    let engine = engine().await;
    let account = account(&engine).await;
    let mailbox = mailbox(&engine, &account, "INBOX", Some("inbox")).await;
    let arrivals = std::sync::Arc::new(Arrivals::default());
    engine.attach_event_sink(arrivals.clone());
    let body = "large text part\r\n".repeat(8192);
    let mut ids = Vec::new();
    for (uid, subject) in [(1, "delivery"), (2, "historical import")] {
        let raw = RawMessage {
            message_ref: MessageRef::Imap {
                mailbox: RawMailboxRef {
                    name: "INBOX".into(),
                    uidvalidity: 1,
                },
                uidvalidity: 1,
                uid,
            },
            raw: raw_msg(&format!("<{uid}@test.invalid>"), subject, None, &[], &body),
            flags: vec![],
            internaldate: None,
        };
        let id = if uid == 1 {
            engine.ingest(&account, &mailbox, raw).await
        } else {
            engine.ingest_import(&account, &mailbox, raw, None).await
        }
        .unwrap();
        let row = engine.email_get(&account, &json!({"ids":[id],"properties":["subject","bodyValues"],"fetchTextBodyValues":true})).await;
        let email = &row["list"][0];
        assert_eq!(email["subject"], subject);
        let text = email["bodyValues"]
            .as_object()
            .unwrap()
            .values()
            .next()
            .unwrap()["value"]
            .as_str()
            .unwrap();
        assert_eq!(text.lines().count(), 8192);
        assert!(text.lines().all(|line| line == "large text part"));
        ids.push(id);
    }
    assert_eq!(*arrivals.0.lock().unwrap(), ids[..1]);
}

#[tokio::test]
async fn email_get_projects_requested_properties_without_changing_default_or_extensions() {
    let engine = engine().await;
    let account = account(&engine).await;
    let mailbox = mailbox(&engine, &account, "INBOX", Some("inbox")).await;
    let raw = b"Message-ID: <projection@example.invalid>\r\nFrom: sender@example.invalid\r\nTo: recipient@example.invalid\r\nSubject: Projection\r\nExpires: Tue, 01 Jan 2030 00:00:00 +0000\r\nDisposition-Notification-To: receipt@example.invalid\r\nContent-Type: text/plain\r\n\r\nBody content".to_vec();
    let id = ingest(&engine, &account, &mailbox, raw, 1, "2024-01-01T00:00:00Z").await;
    let row = engine.store().get_message(&id).await.unwrap();
    let mut envelope: Value =
        serde_json::from_slice(&engine.store().get_envelope(&id).await.unwrap().unwrap()).unwrap();
    envelope["futureMetadata"] = json!({"preserved":true});
    engine
        .store()
        .repair_message_envelope(
            &account,
            &id,
            row.blob_ref.as_deref().unwrap(),
            &serde_json::to_vec(&envelope).unwrap(),
        )
        .await
        .unwrap();
    let all = engine.email_get(&account, &json!({"ids":[id]})).await;
    assert!(all["list"][0]["bodyValues"].is_object());
    assert_eq!(all["list"][0]["futureMetadata"], json!({"preserved":true}));
    assert_eq!(
        engine
            .email_get(&account, &json!({"ids":[id],"properties":null}))
            .await,
        all
    );
    let headers = engine
        .email_get(
            &account,
            &json!({"ids":[id,id],"properties":["subject","from"]}),
        )
        .await;
    let rows = headers["list"].as_array().unwrap();
    assert_eq!(rows.len(), 2);
    assert_eq!(rows[0], rows[1]);
    assert_eq!(
        rows[0]
            .as_object()
            .unwrap()
            .keys()
            .map(String::as_str)
            .collect::<Vec<_>>(),
        ["from", "id", "subject"]
    );
    for properties in [json!([]), json!(["unknownProperty"])] {
        let only_id = engine
            .email_get(&account, &json!({"ids":[id],"properties":properties}))
            .await;
        assert_eq!(only_id["list"], json!([{"id":id}]));
    }
    let properties = [
        "bodyValues",
        "attachments",
        "mailwomanMentions",
        "mailwomanCalendar",
        "mailwomanAuth",
        "mailwomanMdn",
        "header:Expires:asText",
        "futureMetadata",
    ];
    let selected = engine
        .email_get(&account, &json!({"ids":[id],"properties":properties}))
        .await;
    let object = selected["list"][0].as_object().unwrap();
    assert_eq!(object.len(), properties.len() + 1);
    for property in properties {
        assert!(
            object.contains_key(property),
            "missing {property}: {selected}"
        );
    }
    assert_eq!(object["bodyValues"], all["list"][0]["bodyValues"]);
    assert_eq!(object["futureMetadata"], json!({"preserved":true}));
    assert!(object["mailwomanMdn"].is_object());
    assert!(object["header:Expires:asText"].is_string());
    assert!(!object.contains_key("mailwomanDsnReport"));
    assert!(!object.contains_key("mailwomanInlineParts"));

    // This message requests a receipt. A CID-only read must not consult
    // the receipt ledger; a combined request adds exactly that one read.
    let cid = json!({"ids":[id],"properties":["mailwomanInlineParts"]});
    let combined = json!({"ids":[id],"properties":["mailwomanInlineParts","mailwomanMdn","mailwomanMdnReport","mailwomanDsnReport"]});
    let (parts, cid_queries) =
        mw_store::pool_telemetry::measure_queries(engine.email_get(&account, &cid)).await;
    let (full, full_queries) =
        mw_store::pool_telemetry::measure_queries(engine.email_get(&account, &combined)).await;
    assert_eq!(parts["list"][0], json!({"id":id,"mailwomanInlineParts":[]}));
    assert_eq!(full["list"][0]["mailwomanMdn"], object["mailwomanMdn"]);
    assert_eq!(full_queries.read.calls, cid_queries.read.calls + 1);
    engine.store().close().await;
}

#[tokio::test]
async fn email_get_never_exposes_foreign_ids_in_headers_bodies_or_extensions() {
    let engine = engine().await;
    let owner = named_account(&engine, "owner@isolation.invalid").await;
    let foreign = named_account(&engine, "foreign@isolation.invalid").await;
    let own_box = mailbox(&engine, &owner, "INBOX", Some("inbox")).await;
    let foreign_box = mailbox(&engine, &foreign, "INBOX", Some("inbox")).await;
    let own_id = ingest(
        &engine,
        &owner,
        &own_box,
        raw_msg("<own@isolation.invalid>", "Owner", None, &[], "owner body"),
        1,
        "2024-01-01T00:00:00Z",
    )
    .await;
    let foreign_id = ingest(
        &engine,
        &foreign,
        &foreign_box,
        raw_msg(
            "<foreign@isolation.invalid>",
            "FOREIGN SECRET",
            None,
            &[],
            "foreign body",
        ),
        1,
        "2024-01-01T00:00:00Z",
    )
    .await;
    engine
        .store()
        .register_refetchable_cached_body(&foreign, &foreign_id)
        .await
        .unwrap();
    let lease_before = engine.store().cached_body_expiry_stats().await.unwrap();
    let foreign_envelope = engine.store().get_envelope(&foreign_id).await.unwrap();
    for mut args in [
        json!({"properties":["id","subject","from"]}),
        json!({"properties":["id","bodyValues","attachments"],"fetchAllBodyValues":true,"mailwomanBodyUse":true}),
        json!({"properties":["id","mailwomanMentions","mailwomanCalendar"]}),
        json!({}),
    ] {
        args["ids"] = json!([own_id, foreign_id, foreign_id, "missing", own_id]);
        let result = engine.email_get(&owner, &args).await;
        assert!(result.get("type").is_none(), "{result}");
        let rows = result["list"].as_array().unwrap();
        assert_eq!(rows.len(), 2, "foreign IDs must be notFound: {result}");
        assert!(rows.iter().all(|row| row["id"] == own_id));
        assert_eq!(
            result["notFound"],
            json!([foreign_id, foreign_id, "missing"])
        );
        assert_eq!(
            engine.store().get_envelope(&foreign_id).await.unwrap(),
            foreign_envelope
        );
    }
    assert_eq!(
        serde_json::to_value(engine.store().cached_body_expiry_stats().await.unwrap()).unwrap(),
        serde_json::to_value(lease_before).unwrap()
    );
    let before = engine.search().doc_fetch_count();
    let result = engine.email_get(&owner, &json!({"ids":[foreign_id,foreign_id],"properties":["id","mailwomanMentions","mailwomanCalendar"]})).await;
    assert_eq!(result["list"], json!([]));
    assert_eq!(result["notFound"], json!([foreign_id, foreign_id]));
    assert_eq!(
        engine.search().doc_fetch_count(),
        before,
        "foreign IDs must never reach the search index"
    );
    engine.store().close().await;
}

#[tokio::test]
async fn identical_ingest_repairs_index_without_growing_change_history() {
    let engine = engine().await;
    let account = account(&engine).await;
    let mailbox = mailbox(&engine, &account, "INBOX", Some("inbox")).await;
    let bytes = raw_msg("<replayed@ingest.invalid>", "Replay", None, &[], "Body");
    let id = ingest(
        &engine,
        &account,
        &mailbox,
        bytes.clone(),
        1,
        "2024-01-01T00:00:00Z",
    )
    .await;
    let email_state = engine
        .store()
        .current_state(&account, "Email")
        .await
        .unwrap();
    let mailbox_state = engine
        .store()
        .current_state(&account, "Mailbox")
        .await
        .unwrap();
    assert_eq!(email_state, 1);
    assert_eq!(mailbox_state, 1);
    assert!(engine.search().fetch_doc(&id).unwrap().is_some());
    engine.search().delete(&id).unwrap();
    assert!(engine.search().fetch_doc(&id).unwrap().is_none());
    for _ in 0..2 {
        assert_eq!(
            ingest(
                &engine,
                &account,
                &mailbox,
                bytes.clone(),
                1,
                "2024-01-01T00:00:00Z"
            )
            .await,
            id
        );
        assert_eq!(
            engine
                .store()
                .current_state(&account, "Email")
                .await
                .unwrap(),
            email_state
        );
        assert_eq!(
            engine
                .store()
                .current_state(&account, "Mailbox")
                .await
                .unwrap(),
            mailbox_state
        );
    }
    assert!(
        engine.search().fetch_doc(&id).unwrap().is_some(),
        "unchanged retry must repair an incomplete index write"
    );
    let changed = raw_msg(
        "<replayed@ingest.invalid>",
        "Replay",
        None,
        &[],
        "Changed body",
    );
    assert_eq!(
        ingest(
            &engine,
            &account,
            &mailbox,
            changed,
            1,
            "2024-01-01T00:00:00Z"
        )
        .await,
        id
    );
    assert_eq!(
        engine
            .store()
            .current_state(&account, "Email")
            .await
            .unwrap(),
        email_state + 1
    );
    assert_eq!(
        engine
            .store()
            .current_state(&account, "Mailbox")
            .await
            .unwrap(),
        mailbox_state + 1
    );
    engine.store().close().await;
}

#[tokio::test]
async fn thread_get_returns_real_jwz_thread_oldest_first() {
    let e = engine().await;
    let acct = account(&e).await;
    let acct = acct.as_str();
    let mb = mailbox(&e, acct, "Archive", Some("archive")).await;

    let root = ingest(
        &e,
        acct,
        &mb,
        raw_msg("<o@x>", "Plan", None, &[], "hi"),
        10,
        "2024-01-01T00:00:00Z",
    )
    .await;
    let reply = ingest(
        &e,
        acct,
        &mb,
        raw_msg("<r@x>", "Re: Plan", Some("<o@x>"), &["<o@x>"], "reply"),
        11,
        "2024-01-02T00:00:00Z",
    )
    .await;

    let thread_id = e
        .store()
        .get_message(&root)
        .await
        .unwrap()
        .thread_id
        .unwrap();
    assert_eq!(
        e.store()
            .get_message(&reply)
            .await
            .unwrap()
            .thread_id
            .as_deref(),
        Some(thread_id.as_str()),
        "reply converges onto the root's JWZ thread"
    );

    let resp = e.thread_get(acct, &json!({ "ids": [thread_id] })).await;
    assert_eq!(resp["list"].as_array().unwrap().len(), 1);
    let email_ids: Vec<&str> = resp["list"][0]["emailIds"]
        .as_array()
        .unwrap()
        .iter()
        .map(|v| v.as_str().unwrap())
        .collect();
    assert_eq!(
        email_ids,
        vec![root.as_str(), reply.as_str()],
        "oldest first"
    );
    assert!(resp["notFound"].as_array().unwrap().is_empty());
    let mixed = e
        .thread_get(acct, &json!({"ids":["missing",thread_id,thread_id]}))
        .await;
    assert_eq!(mixed["notFound"], json!(["missing"]));
    assert_eq!(mixed["list"], json!([resp["list"][0], resp["list"][0]]));
    assert_eq!(e.thread_get(acct, &json!({})).await["list"], resp["list"]);
    assert_eq!(
        e.thread_get(acct, &json!({"ids":[]})).await["list"],
        json!([])
    );
}

#[tokio::test]
async fn thread_get_reports_unknown_thread_ids_as_not_found() {
    let e = engine().await;
    let resp = e.thread_get("acct-a", &json!({ "ids": ["nope"] })).await;
    assert!(resp["list"].as_array().unwrap().is_empty());
    assert_eq!(resp["notFound"][0], "nope");
}

#[tokio::test]
async fn thread_changes_maps_email_changes_to_threads() {
    let e = engine().await;
    let acct = account(&e).await;
    let acct = acct.as_str();
    let mb = mailbox(&e, acct, "Archive", Some("archive")).await;
    let sid = ingest(
        &e,
        acct,
        &mb,
        raw_msg("<o@x>", "Plan", None, &[], "hi"),
        10,
        "2024-01-01T00:00:00Z",
    )
    .await;
    let thread_id = e
        .store()
        .get_message(&sid)
        .await
        .unwrap()
        .thread_id
        .unwrap();

    let resp = e.thread_changes(acct, &json!({ "sinceState": "0" })).await;
    let updated: Vec<&str> = resp["updated"]
        .as_array()
        .unwrap()
        .iter()
        .map(|v| v.as_str().unwrap())
        .collect();
    assert!(updated.contains(&thread_id.as_str()));
    assert_eq!(resp["hasMoreChanges"], json!(false));
}

// ---- SearchSnippet/get (J2) ---------------------------------------------

#[tokio::test]
async fn search_snippet_highlights_query_terms() {
    let e = engine().await;
    let acct = account(&e).await;
    let acct = acct.as_str();
    let mb = mailbox(&e, acct, "Archive", Some("archive")).await;
    let sid = ingest(
        &e,
        acct,
        &mb,
        raw_msg("<o@x>", "Invoice for March", None, &[], "body"),
        10,
        "2024-01-01T00:00:00Z",
    )
    .await;

    let resp = e
        .search_snippet_get(
            acct,
            &json!({ "filter": { "text": "invoice" }, "emailIds": [sid] }),
        )
        .await;
    let subject = resp["list"][0]["subject"].as_str().unwrap();
    assert!(
        subject.contains("<mark>Invoice</mark>"),
        "case-insensitive term is marked: {subject}"
    );
    assert_eq!(resp["list"][0]["emailId"], json!(sid));
}

#[tokio::test]
async fn search_snippet_escapes_html_and_flags_unknown_ids() {
    let e = engine().await;
    let acct = account(&e).await;
    let acct = acct.as_str();
    let mb = mailbox(&e, acct, "Archive", Some("archive")).await;
    let sid = ingest(
        &e,
        acct,
        &mb,
        raw_msg("<o@x>", "a <b> & c", None, &[], "body"),
        10,
        "2024-01-01T00:00:00Z",
    )
    .await;
    let resp = e
        .search_snippet_get(acct, &json!({ "emailIds": [sid, "missing"] }))
        .await;
    let subject = resp["list"][0]["subject"].as_str().unwrap();
    assert!(subject.contains("&lt;b&gt;") && subject.contains("&amp;"));
    assert_eq!(resp["notFound"][0], "missing");
}

// ---- VacationResponse/get|set (J4) --------------------------------------

#[tokio::test]
async fn vacation_response_defaults_disabled_singleton() {
    let e = engine().await;
    let resp = e.vacation_response_get("acct-a", &json!({})).await;
    assert_eq!(resp["list"][0]["id"], "singleton");
    assert_eq!(resp["list"][0]["isEnabled"], json!(false));
}

#[tokio::test]
async fn vacation_response_without_sieve_refuses_to_enable_a_reply_it_cannot_send() {
    let e = engine().await;
    let acct = "acct-a";
    let set = e
        .vacation_response_set(
            acct,
            &json!({
                "update": { "singleton": { "isEnabled": true, "subject": "Away", "textBody": "Back Monday" } }
            }),
        )
        .await;
    assert_eq!(set["notUpdated"]["singleton"]["type"], "forbidden", "{set}");
    assert!(set["updated"].get("singleton").is_none(), "{set}");
    assert_eq!(set["oldState"], set["newState"], "nothing was written");
    let get = e.vacation_response_get(acct, &json!({})).await;
    assert_eq!(get["list"][0]["isEnabled"], json!(false));
    assert_eq!(get["list"][0]["subject"], Value::Null);

    // A disabled draft may still be kept, and the state advances.
    let set = e
        .vacation_response_set(
            acct,
            &json!({ "update": { "singleton": { "isEnabled": false, "subject": "Away" } } }),
        )
        .await;
    assert_eq!(set["updated"]["singleton"], Value::Null, "{set}");
    assert_ne!(set["oldState"], set["newState"]);
    let get = e.vacation_response_get(acct, &json!({})).await;
    assert_eq!(get["list"][0]["subject"], "Away");
    assert_eq!(get["list"][0]["isEnabled"], json!(false));
    assert_eq!(get["state"], set["newState"]);
}

#[tokio::test]
async fn vacation_response_get_reports_a_legacy_enabled_row_as_off() {
    let e = engine().await;
    e.store()
        .set_setting(
            "vacationResponse:acct-a",
            &json!({"obj":{"id":"singleton","isEnabled":true,"textBody":"x"},"state":3})
                .to_string(),
        )
        .await
        .unwrap();
    let get = e.vacation_response_get("acct-a", &json!({})).await;
    assert_eq!(get["list"][0]["isEnabled"], json!(false));
}

#[tokio::test]
async fn vacation_response_refuses_create_and_destroy() {
    let e = engine().await;
    let resp = e
        .vacation_response_set(
            "acct-a",
            &json!({ "create": { "c1": {} }, "destroy": ["singleton"] }),
        )
        .await;
    assert_eq!(resp["notCreated"]["c1"]["type"], "singleton");
    assert_eq!(resp["notDestroyed"]["singleton"]["type"], "singleton");
}

// ---- Quota/get (J3) ------------------------------------------------------

#[tokio::test]
async fn quota_get_reports_usage_against_configured_limit() {
    let e = engine().await;
    let acct = account(&e).await;
    let acct = acct.as_str();
    let mb = mailbox(&e, acct, "Archive", Some("archive")).await;
    ingest(
        &e,
        acct,
        &mb,
        raw_msg("<o@x>", "Plan", None, &[], "some body bytes"),
        10,
        "2024-01-01T00:00:00Z",
    )
    .await;
    e.store()
        .set_quota(
            acct,
            QuotaRow {
                bytes_limit: 1_000_000,
                msg_limit: 500,
            },
        )
        .await
        .unwrap();

    let resp = e.quota_get(acct, &json!({})).await;
    let list = resp["list"].as_array().unwrap();
    assert_eq!(list.len(), 2, "octets + count");
    let storage = list.iter().find(|q| q["resourceType"] == "octets").unwrap();
    assert_eq!(storage["hardLimit"], json!(1_000_000));
    assert!(storage["used"].as_u64().unwrap() > 0);
    let count = list.iter().find(|q| q["resourceType"] == "count").unwrap();
    assert_eq!(count["used"], json!(1));
    let partial = e
        .quota_get(acct, &json!({"ids":["mail-count", "unknown"]}))
        .await;
    assert_eq!(partial["list"], json!([count]));
    assert_eq!(partial["notFound"], json!(["unknown"]));
    let missing = e.quota_get(acct, &json!({"ids":["unknown"]})).await;
    assert_eq!(missing["list"], json!([]));
    assert_eq!(missing["notFound"], json!(["unknown"]));
}

#[tokio::test]
async fn quota_get_is_empty_without_a_configured_limit() {
    let e = engine().await;
    let resp = e.quota_get("acct-a", &json!({})).await;
    assert!(resp["list"].as_array().unwrap().is_empty());
}

// ---- Email/parse|import|copy (J5) ---------------------------------------

#[tokio::test]
async fn email_parse_returns_email_without_importing() {
    let e = engine().await;
    let acct = account(&e).await;
    let acct = acct.as_str();
    let mb = mailbox(&e, acct, "Archive", Some("archive")).await;
    let sid = ingest(
        &e,
        acct,
        &mb,
        raw_msg("<o@x>", "Parse me", None, &[], "body"),
        10,
        "2024-01-01T00:00:00Z",
    )
    .await;

    // The whole-message blobId is the stable id itself.
    let resp = e.email_parse(acct, &json!({ "blobIds": [sid] })).await;
    assert_eq!(resp["parsed"][&sid]["subject"], "Parse me");
    assert_eq!(resp["parsed"][&sid]["blobId"], json!(sid));
    assert!(resp["notParsable"].as_array().unwrap().is_empty());
}

#[tokio::test]
async fn email_import_refuses_disconnected_accounts_instead_of_local_only_success() {
    let e = engine().await;
    let acct = account(&e).await;
    let acct = acct.as_str();
    let src = mailbox(&e, acct, "Archive", Some("archive")).await;
    let dst = mailbox(&e, acct, "Imported", Some("archive")).await;
    let sid = ingest(
        &e,
        acct,
        &src,
        raw_msg("<o@x>", "Import me", None, &[], "body"),
        10,
        "2024-01-01T00:00:00Z",
    )
    .await;

    let resp = e
        .email_import(
            acct,
            &json!({
                "emails": { "c1": { "blobId": sid, "mailboxIds": { dst.clone(): true } } }
            }),
        )
        .await;
    assert!(resp["created"].as_object().unwrap().is_empty());
    assert_eq!(resp["notCreated"]["c1"]["type"], "forbidden");
}

#[tokio::test]
async fn email_import_missing_mailbox_is_clean_not_created() {
    let e = engine().await;
    let acct = account(&e).await;
    let acct = acct.as_str();
    let mb = mailbox(&e, acct, "Archive", Some("archive")).await;
    let sid = ingest(
        &e,
        acct,
        &mb,
        raw_msg("<o@x>", "x", None, &[], "body"),
        10,
        "2024-01-01T00:00:00Z",
    )
    .await;
    let resp = e
        .email_import(
            acct,
            &json!({ "emails": { "c1": { "blobId": sid, "mailboxIds": { "no-such-mb": true } } } }),
        )
        .await;
    assert!(resp["created"].as_object().unwrap().is_empty());
    assert!(resp["notCreated"]["c1"]["type"].is_string());
}

#[tokio::test]
async fn email_copy_round_trips_and_can_destroy_original() {
    let e = engine().await;
    let acct = account(&e).await;
    let acct = acct.as_str();
    let src = mailbox(&e, acct, "Archive", Some("archive")).await;
    let dst = mailbox(&e, acct, "Copies", Some("archive")).await;
    let sid = ingest(
        &e,
        acct,
        &src,
        raw_msg("<o@x>", "Copy me", None, &[], "body"),
        10,
        "2024-01-01T00:00:00Z",
    )
    .await;

    let resp = e
        .email_copy(
            acct,
            &json!({
                "fromAccountId": acct,
                "onSuccessDestroyOriginal": true,
                "create": { "c1": { "id": sid, "mailboxIds": { dst.clone(): true } } }
            }),
        )
        .await;
    let new_id = resp["created"]["c1"]["id"].as_str().unwrap().to_string();
    assert_ne!(new_id, sid);
    assert_eq!(
        e.store().get_message(&new_id).await.unwrap().mailbox_id,
        dst
    );
    // Original destroyed.
    assert!(matches!(
        e.store().get_message(&sid).await,
        Err(mw_store::StoreError::NotFound)
    ));
}

#[tokio::test]
async fn email_copy_requires_from_account() {
    let e = engine().await;
    let resp = e.email_copy("acct-a", &json!({ "create": {} })).await;
    assert_eq!(resp["type"], "invalidArguments");
}

#[tokio::test]
async fn import_and_copy_refuse_a_different_accounts_destination() {
    let e = engine().await;
    let actor = account(&e).await;
    let victim = named_account(&e, "victim@example.org").await;
    assert_ne!(actor, victim);
    let source = mailbox(&e, &actor, "Source", None).await;
    let foreign = mailbox(&e, &victim, "Private", None).await;
    let id = ingest(
        &e,
        &actor,
        &source,
        raw_msg("<isolation@x>", "owned source", None, &[], "body"),
        1,
        "2024-01-01T00:00:00Z",
    )
    .await;
    let before = e.store().current_state(&actor, "Email").await.unwrap();
    let imported = e
        .email_import(
            &actor,
            &json!({"emails":{"bad":{"blobId":id,"mailboxIds":{foreign.clone():true}}}}),
        )
        .await;
    assert!(
        imported["created"].as_object().unwrap().is_empty(),
        "{imported}"
    );
    let copied=e.email_copy(&actor,&json!({"fromAccountId":actor,"onSuccessDestroyOriginal":true,"create":{"bad":{"id":id,"mailboxIds":{foreign:true}}}})).await;
    assert!(
        copied["created"].as_object().unwrap().is_empty(),
        "{copied}"
    );
    assert!(e.store().get_message(&id).await.is_ok());
    assert_eq!(
        e.store().current_state(&actor, "Email").await.unwrap(),
        before
    );
}

#[tokio::test]
async fn copy_refuses_a_different_accounts_source_without_deleting_it() {
    let e = engine().await;
    let actor = account(&e).await;
    let victim = named_account(&e, "victim@example.org").await;
    let source = mailbox(&e, &victim, "Private", None).await;
    let target = mailbox(&e, &actor, "Inbox", Some("inbox")).await;
    let id = ingest(
        &e,
        &victim,
        &source,
        raw_msg("<private@x>", "private source", None, &[], "confidential"),
        1,
        "2024-01-01T00:00:00Z",
    )
    .await;
    let response=e.email_copy(&actor,&json!({"fromAccountId":victim,"onSuccessDestroyOriginal":true,"create":{"bad":{"id":id,"mailboxIds":{target:true}}}})).await;
    assert_eq!(response["type"], "fromAccountNotFound", "{response}");
    assert!(e.store().get_message(&id).await.is_ok());
}

#[tokio::test]
async fn core_ingest_refuses_foreign_mailbox_before_changing_state() {
    let e = engine().await;
    let actor = account(&e).await;
    let victim = named_account(&e, "victim@example.org").await;
    let foreign = mailbox(&e, &victim, "Private", None).await;
    let message = RawMessage {
        message_ref: MessageRef::Imap {
            mailbox: RawMailboxRef {
                name: "Private".into(),
                uidvalidity: 1,
            },
            uidvalidity: 1,
            uid: 1,
        },
        raw: raw_msg("<blocked@x>", "blocked", None, &[], "body"),
        flags: Vec::new(),
        internaldate: None,
    };
    assert!(matches!(
        e.ingest(&actor, &foreign, message).await,
        Err(crate::backend::EngineError::Store(
            mw_store::StoreError::NotFound
        ))
    ));
    assert_eq!(e.store().current_state(&actor, "Email").await.unwrap(), 0);
    assert_eq!(
        e.store().count_messages_in_mailbox(&foreign).await.unwrap(),
        0
    );
}

// ---- dispatch guard + capability advertisement --------------------------

#[test]
fn dispatch_guard_matches_mail_ext_but_not_core_email() {
    use crate::jmap::mail_ext::dispatch::is_mail_ext_method;
    for m in [
        "Thread/get",
        "Thread/changes",
        "SearchSnippet/get",
        "VacationResponse/get",
        "VacationResponse/set",
        "Quota/get",
        "Email/copy",
        "Email/import",
        "Email/parse",
    ] {
        assert!(is_mail_ext_method(m), "{m} routes to mail_ext");
    }
    for m in [
        "Email/get",
        "Email/set",
        "Email/query",
        "Mailbox/get",
        "Calendar/get",
    ] {
        assert!(!is_mail_ext_method(m), "{m} must NOT route to mail_ext");
    }
}

#[test]
fn session_advertises_added_capabilities() {
    let session = crate::jmap::session_json("acct-a", "user@example.com");
    let caps = &session["capabilities"];
    assert!(caps.get("urn:ietf:params:jmap:vacationresponse").is_some());
    assert!(caps.get("urn:ietf:params:jmap:quota").is_some());
    assert_eq!(
        session["primaryAccounts"]["urn:ietf:params:jmap:quota"],
        "acct-a"
    );
}
