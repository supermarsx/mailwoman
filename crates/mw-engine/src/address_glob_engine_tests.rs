use super::*;
use mw_store::{
    AccountKind, Credentials, MailboxUpsert, MessageUpsert, NewAccount, ServerKey, Store,
};
#[tokio::test]
async fn incomplete_content_index_searches_stored_source_until_reconciled() {
    let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
    let account = store
        .create_account(
            &NewAccount {
                kind: AccountKind::Imap,
                host: "example.test",
                port: 993,
                tls: "implicit",
                username: "owner@example.test",
                sync_policy_json: "{}",
            },
            &Credentials {
                username: "owner@example.test".into(),
                password: "test".into(),
            },
        )
        .await
        .unwrap();
    let mailbox = store
        .upsert_mailbox(&MailboxUpsert {
            account_id: &account,
            name: "INBOX",
            role: Some("inbox"),
            uidvalidity: 1,
            uidnext: 2,
            highestmodseq: 0,
            total: 1,
            unread: 1,
            parent_id: None,
        })
        .await
        .unwrap();
    let raw=b"From: Misleading <person@name.test>\r\nTo: Recipient <to@recipient.test>\r\nCc: Copy <cc@copy.test>\r\nSubject: Plan\r\nMessage-ID: <glob@x>\r\n\r\nBody\r\n";
    let blob = store.put_body(&account, raw).await.unwrap();
    let id = store
        .upsert_message(&MessageUpsert {
            account_id: &account,
            mailbox_id: &mailbox,
            uid: 1,
            uidvalidity: 1,
            message_id: Some("glob@x"),
            thread_id: None,
            internaldate: Some("2026-07-01T09:00:00Z"),
            size: raw.len() as u64,
            flags_json: "[]",
            envelope: None,
            blob_ref: Some(&blob),
        })
        .await
        .unwrap();
    let engine = Engine::new(store);
    let request = json!({"filter":{"text":"*@*name*"},"calculateTotal":true});
    for filter in [
        json!({"subject":"Plan"}),
        json!({"from":"person"}),
        json!({"body":"Body"}),
        json!({"text":"Plan"}),
        json!({"text":"from:*@*name* AND NOT subject:Other"}),
        // The metadata arm has no hits. Its SQL still needs to return the
        // account count so the missing indexed subject reaches source search.
        json!({"text":"is:read OR subject:Plan"}),
    ] {
        let result = engine
            .email_query(&account, &json!({"filter":filter,"calculateTotal":true}))
            .await;
        assert_eq!(result["ids"], json!([id]), "{result}");
        assert_eq!(result["total"], 1, "{result}");
    }
    let sorted = engine
        .email_query(&account, &json!({"sort":[{"property":"subject"}]}))
        .await;
    assert_eq!(sorted["ids"], json!([id]), "{sorted}");
    assert!(engine.search().fetch_doc(&id).unwrap().is_none());
    let folder_only = engine
        .email_query(&account, &json!({"filter":{"inMailbox":mailbox}}))
        .await;
    assert_eq!(folder_only["ids"], json!([id]));
    let before = engine.email_query(&account, &request).await;
    assert_eq!(before["ids"], json!([id]), "{before}");
    assert_eq!(before["total"], 1, "{before}");
    let domain = json!({"filter":{"text":"from-domain:\"NAME.test\"","inMailboxOtherThan":["trash"]},"calculateTotal":true});
    let cold_domain = engine.email_query(&account, &domain).await;
    assert_eq!(cold_domain["ids"], json!([id]), "{cold_domain}");
    assert_eq!(cold_domain["total"], 1);
    let no_subdomain = engine
        .email_query(
            &account,
            &json!({"filter":{"text":"from-domain:\"test\""},"calculateTotal":true}),
        )
        .await;
    assert_eq!(no_subdomain["ids"], json!([]), "{no_subdomain}");
    engine.reconcile_search_index().await.unwrap().unwrap();
    let doc = engine.search().fetch_doc(&id).unwrap().unwrap();
    assert_eq!(doc.from_addresses, ["person@name.test"]);
    assert_eq!(doc.to_addresses, ["to@recipient.test"]);
    assert_eq!(doc.cc_addresses, ["cc@copy.test"]);
    let after = engine.email_query(&account, &request).await;
    assert_eq!(
        engine.email_query(&account, &domain).await["ids"],
        cold_domain["ids"]
    );
    assert_eq!(after["ids"], json!([id]), "{after}");
    engine
        .index_rebuild
        .running
        .store(true, std::sync::atomic::Ordering::SeqCst);
    for text in ["Plan", "*@*name*"] {
        let held = engine
            .email_query(&account, &json!({"filter":{"text":text}}))
            .await;
        assert_eq!(
            held["ids"],
            json!([id]),
            "global busy does not prove this account incomplete: {held}"
        );
    }
    engine
        .index_rebuild
        .running
        .store(false, std::sync::atomic::Ordering::SeqCst);
    let owner = engine
        .store()
        .native_personal_subject(&account)
        .await
        .unwrap()
        .unwrap();
    engine
        .store()
        .upsert_personal_saved_search(&mw_store::SavedSearchRow {
            id: "glob-virtual".into(),
            user: owner,
            name: "Globs".into(),
            query_json: json!({"text":"*@*name*"}).to_string(),
            as_folder: true,
        })
        .await
        .unwrap();
    let since = after["queryState"].as_str().unwrap();
    engine.search().delete_account(&account).unwrap();
    let folder = engine
        .email_query(
            &account,
            &json!({"filter":{"text":"*@*name*","inMailbox":mailbox}}),
        )
        .await;
    assert_eq!(folder["ids"], json!([id]), "real folder: {folder}");
    let saved_folder = engine
        .email_query(
            &account,
            &json!({
                "filter":{"inMailbox":"glob-virtual","body":"Body"},
                "anchor":id,
                "calculateTotal":true
            }),
        )
        .await;
    assert_eq!(
        saved_folder["ids"],
        json!([id]),
        "saved folder: {saved_folder}"
    );
    assert_eq!(saved_folder["position"], 0, "{saved_folder}");
    assert_eq!(saved_folder["total"], 1, "{saved_folder}");
    for filter in [
        json!({"text":"*@*name*"}),
        json!({"inMailbox":"glob-virtual"}),
    ] {
        for total in [false, true] {
            let delta=engine.email_query_changes(&account,&json!({"filter":filter,"sinceQueryState":since,"calculateTotal":total,"upToId":id})).await;
            assert_eq!(delta["type"], "cannotCalculateChanges", "delta: {delta}");
            for field in ["removed", "added", "total"] {
                assert!(delta.get(field).is_none(), "{delta}");
            }
        }
    }
    engine.reconcile_search_index().await.unwrap().unwrap();
    let delta = engine
        .email_query_changes(
            &account,
            &json!({"filter":{"text":"*@*name*"},"sinceQueryState":since,"calculateTotal":true}),
        )
        .await;
    assert_eq!(delta["total"], 1, "after backfill: {delta}");

    let raw = b"From: sender@porkbun.com\r\nSubject: Domain match\r\n\r\n";
    let mut envelope = mw_mime::parse(raw).unwrap().email;
    envelope.body_values.clear();
    let envelope = serde_json::to_vec(&envelope).unwrap();
    let envelope_id = engine
        .store()
        .upsert_message(&MessageUpsert {
            account_id: &account,
            mailbox_id: &mailbox,
            uid: 2,
            uidvalidity: 1,
            message_id: Some("envelope@x"),
            thread_id: None,
            internaldate: Some("2026-07-01T10:00:00Z"),
            size: raw.len() as u64,
            flags_json: "[]",
            envelope: Some(&envelope),
            blob_ref: None,
        })
        .await
        .unwrap();
    let domain_from_envelope = engine
        .email_query(
            &account,
            &json!({
                "filter":{"text":"from-domain:\"porkbun.com\""},
                "calculateTotal":true
            }),
        )
        .await;
    assert_eq!(
        domain_from_envelope["ids"],
        json!([envelope_id]),
        "{domain_from_envelope}"
    );
    assert_eq!(domain_from_envelope["total"], 1, "{domain_from_envelope}");
}
