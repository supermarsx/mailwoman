//! Actual password and second-factor linking keeps the primary cookie intact.
mod common;
use mw_server::{AppConfig, SecurityConfig, ServerMode, build_app};
use mw_store::{
    DomainConfigRow, MailboxUpsert, ServerKey, Store, settings_policy::SettingPolicyRow,
};
use serde_json::{Value, json};
const KEY: &str = "00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff";

async fn policy(store: &Store, key: &str, value: &str) {
    store
        .put_setting_policy(&SettingPolicyRow {
            key: key.into(),
            global_value: Some(value.into()),
            allow_user_override: false,
            global_locked: false,
            updated_by: "linked-fixture".into(),
            updated_at: 0,
        })
        .await
        .unwrap();
}
async fn value(response: reqwest::Response, expected: u16) -> Value {
    let status = response.status();
    let text = response.text().await.unwrap();
    assert_eq!(status, expected, "{text}");
    serde_json::from_str(&text).unwrap()
}
#[tokio::test]
async fn linked_password_mfa_context_personal_data_and_revocation_are_real() {
    let mail = common::mock_mail::MockPop3::start_accounts(&[
        ("parent@example.org", "parent-pass"),
        ("stranger@example.org", "stranger-pass"),
    ])
    .await;
    let child_mail = common::mock_imap::MockImap::start("child@child.test", "child-pass").await;
    let db = common::test_db::unique_db_path("linked-http");
    let uploads = db.parent().unwrap().join("uploads");
    std::fs::create_dir_all(&uploads).unwrap();
    // Single test in this binary; this fixture owns the process-local setting.
    unsafe {
        std::env::set_var("MW_UPLOAD_DIR", &uploads);
    }
    let store = Store::open(db.to_str().unwrap(), ServerKey::from_hex(KEY).unwrap())
        .await
        .unwrap();
    store.put_domain_config(&DomainConfigRow{name:"example.org".into(),upstream_json:json!({"pop3":{"host":"127.0.0.1","port":mail.addr.port(),"tls":"none","allowPrivate":true}}).to_string(),allowlist_json:"[]".into(),blocklist_json:"[]".into(),enabled:true,preferred:false,settings_json:"{}".into(),updated_at:1}).await.unwrap();
    store.put_domain_config(&DomainConfigRow{name:"child.test".into(),upstream_json:json!({"imap":{"host":"127.0.0.1","port":child_mail.addr.port(),"tls":"none","allowPrivate":true}}).to_string(),allowlist_json:"[]".into(),blocklist_json:"[]".into(),enabled:true,preferred:false,settings_json:"{}".into(),updated_at:1}).await.unwrap();
    policy(&store, "signin.retryCooldownSecs", "0").await;
    let app = build_app(AppConfig {
        db_path: db.to_string_lossy().into(),
        server_key_hex: Some(KEY.into()),
        web_dir: None,
        cookie_secure: false,
        mode: ServerMode::Engine,
        hardening: mw_server::HardeningConfig {
            csrf_strict: true,
            ..Default::default()
        },
        security: SecurityConfig {
            upstream_default: Some(mail.url()),
            ..Default::default()
        },
    })
    .await
    .unwrap();
    let socket = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let base = format!("http://{}", socket.local_addr().unwrap());
    let server = tokio::spawn(async move {
        axum::serve(
            socket,
            app.into_make_service_with_connect_info::<std::net::SocketAddr>(),
        )
        .await
        .unwrap()
    });
    let client = || {
        reqwest::Client::builder()
            .no_proxy()
            .cookie_store(true)
            .timeout(std::time::Duration::from_secs(30))
            .build()
            .unwrap()
    };
    let parent_jar = std::sync::Arc::new(reqwest::cookie::Jar::default());
    let mut parent = reqwest::Client::builder()
        .no_proxy()
        .cookie_provider(parent_jar.clone())
        .timeout(std::time::Duration::from_secs(30))
        .build()
        .unwrap();
    let child = client();
    let stranger = client();
    let p = value(
        parent
            .post(format!("{base}/api/login"))
            .json(&json!({"username":"parent@example.org","password":"parent-pass"}))
            .send()
            .await
            .unwrap(),
        200,
    )
    .await;
    let c = value(
        child
            .post(format!("{base}/api/login"))
            .json(&json!({"username":"child@child.test","password":"child-pass"}))
            .send()
            .await
            .unwrap(),
        200,
    )
    .await;
    let s = value(
        stranger
            .post(format!("{base}/api/login"))
            .json(&json!({"username":"stranger@example.org","password":"stranger-pass"}))
            .send()
            .await
            .unwrap(),
        200,
    )
    .await;
    let mut headers = reqwest::header::HeaderMap::new();
    headers.insert(
        "x-csrf-token",
        p["csrfToken"].as_str().unwrap().parse().unwrap(),
    );
    parent = reqwest::Client::builder()
        .no_proxy()
        .cookie_provider(parent_jar)
        .default_headers(headers)
        .timeout(std::time::Duration::from_secs(30))
        .build()
        .unwrap();
    let pa = p["storageAuthority"].as_str().unwrap();
    let ca = c["storageAuthority"].as_str().unwrap();
    let initial = value(
        parent
            .get(format!("{base}/api/accounts"))
            .send()
            .await
            .unwrap(),
        200,
    )
    .await;
    assert_eq!(initial["policy"]["enabled"], false);
    assert_eq!(
        parent
            .post(format!("{base}/api/accounts/link"))
            .header("x-mailwoman-storage-authority", pa)
            .json(&json!({"username":"child@child.test","password":"child-pass"}))
            .send()
            .await
            .unwrap()
            .status(),
        403
    );
    policy(&store, "accounts.linkingEnabled", "true").await;
    let endpoint = format!("{base}/api/accounts/link");
    let no_proof = value(
        parent
            .post(&endpoint)
            .header("x-mailwoman-storage-authority", pa)
            .json(&json!({"username":"child@child.test","password":"child-pass"}))
            .send()
            .await
            .unwrap(),
        403,
    )
    .await;
    assert_eq!(no_proof["code"], "step_up_required");
    assert_eq!(
        parent
            .post(format!("{base}/api/security/step-up"))
            .json(&json!({"password":"parent-pass"}))
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    assert_eq!(
        parent
            .post(&endpoint)
            .header("x-mailwoman-storage-authority", pa)
            .json(&json!({"username":"child@child.test","password":"wrong"}))
            .send()
            .await
            .unwrap()
            .status(),
        401
    );
    assert_eq!(
        value(
            parent
                .get(format!("{base}/api/accounts"))
                .send()
                .await
                .unwrap(),
            200
        )
        .await["accounts"],
        json!([])
    );
    let secret = b"linked-child-totp-secret";
    store
        .put_totp_secret(c["accountId"].as_str().unwrap(), secret, true)
        .await
        .unwrap();
    let response = parent
        .post(&endpoint)
        .header("x-mailwoman-storage-authority", pa)
        .json(&json!({"username":"child@child.test","password":"child-pass","displayName":"Work"}))
        .send()
        .await
        .unwrap();
    assert!(response.headers().get("set-cookie").is_none());
    let challenge = value(response, 202).await;
    assert!(challenge.get("pendingToken").is_none());
    assert!(challenge.get("token").is_none());
    let id = challenge["challengeId"].as_str().unwrap();
    assert_eq!(
        stranger
            .post(format!("{base}/api/security/step-up"))
            .header("x-csrf-token", s["csrfToken"].as_str().unwrap())
            .json(&json!({"password":"stranger-pass"}))
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    assert_eq!(
        stranger
            .post(format!("{base}/api/accounts/challenges/{id}/confirm"))
            .header("x-csrf-token", s["csrfToken"].as_str().unwrap())
            .header(
                "x-mailwoman-storage-authority",
                s["storageAuthority"].as_str().unwrap()
            )
            .json(&json!({"method":"totp","code":"000000"}))
            .send()
            .await
            .unwrap()
            .status(),
        410
    );
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_secs();
    let code = mw_mfa::totp::totp_at(secret, now, &mw_mfa::totp::TotpParams::default());
    let response = parent
        .post(format!("{base}/api/accounts/challenges/{id}/confirm"))
        .header("x-mailwoman-storage-authority", pa)
        .json(&json!({"method":"totp","code":code}))
        .send()
        .await
        .unwrap();
    assert!(response.headers().get("set-cookie").is_none());
    let linked = value(response, 201).await;
    assert!(linked.get("token").is_none());
    let link = linked["account"]["id"].as_str().unwrap();
    // A status probe uses the authorized link directly; it precedes the first switch.
    let probe = format!("{base}/api/mail/status");
    let child_id = c["accountId"].as_str().unwrap();
    let inbox = store
        .list_mailboxes(child_id)
        .await
        .unwrap()
        .into_iter()
        .find(|folder| folder.role.as_deref() == Some("inbox"))
        .unwrap();
    let status_folder = |account_id, name, role| MailboxUpsert {
        account_id,
        name,
        role,
        uidvalidity: 0,
        uidnext: 0,
        highestmodseq: 0,
        total: 0,
        unread: 0,
        parent_id: None,
    };
    let muted = store
        .upsert_mailbox(&status_folder(child_id, "Muted", None))
        .await
        .unwrap();
    let drafts = store
        .upsert_mailbox(&status_folder(child_id, "Local Drafts", Some("drafts")))
        .await
        .unwrap();
    let foreign = store
        .upsert_mailbox(&status_folder(
            p["accountId"].as_str().unwrap(),
            "Other account",
            None,
        ))
        .await
        .unwrap();
    policy(&store, "notifications.incoming.scope", r#""selected""#).await;
    policy(
        &store,
        "notifications.incoming.folders",
        &json!([inbox.id, muted, drafts, foreign, "missing"]).to_string(),
    )
    .await;
    policy(
        &store,
        "notifications.incoming.mutedFolders",
        &json!([muted]).to_string(),
    )
    .await;
    let status = value(
        parent
            .post(&probe)
            .header("x-mailwoman-link", link)
            .header("x-mailwoman-account", c["accountId"].as_str().unwrap())
            .header("x-mailwoman-storage-authority", ca)
            .json(&json!({"accountId": c["accountId"]}))
            .send()
            .await
            .unwrap(),
        200,
    )
    .await;
    assert_eq!(status["upstream"], true);
    assert_eq!(status["accountId"], c["accountId"]);
    assert!(
        status["folders"]
            .as_array()
            .unwrap()
            .iter()
            .any(|f| f["role"] == "inbox" && f["total"].is_u64() && f["unread"].is_u64())
    );
    assert_eq!(
        status["notificationFolders"],
        json!([{"id":inbox.id, "name":inbox.name}])
    );
    assert_eq!(
        parent
            .post(&probe)
            .json(&json!({"accountId": c["accountId"]}))
            .send()
            .await
            .unwrap()
            .status(),
        409
    );
    assert_eq!(
        parent
            .post(&probe)
            .header("x-mailwoman-link", link)
            .header("x-mailwoman-account", c["accountId"].as_str().unwrap())
            .header("x-mailwoman-storage-authority", pa)
            .json(&json!({"accountId": c["accountId"]}))
            .send()
            .await
            .unwrap()
            .status(),
        409
    );
    let pop = value(
        parent
            .post(&probe)
            .json(&json!({"accountId": p["accountId"]}))
            .send()
            .await
            .unwrap(),
        200,
    )
    .await;
    assert!(pop["folders"][0]["total"].is_u64());
    assert!(pop["folders"][0]["unread"].is_null());
    policy(&store, "access.protocols", r#"["pop3"]"#).await;
    let denied = value(
        parent
            .post(&probe)
            .header("x-mailwoman-link", link)
            .header("x-mailwoman-account", c["accountId"].as_str().unwrap())
            .header("x-mailwoman-storage-authority", ca)
            .json(&json!({"accountId": c["accountId"]}))
            .send()
            .await
            .unwrap(),
        403,
    )
    .await;
    assert_eq!(denied["key"], "access.protocols");
    store
        .delete_setting_policy("access.protocols")
        .await
        .unwrap();
    let revision = linked["account"]["revision"].as_str().unwrap();
    assert_eq!(linked["account"]["storageAuthority"], ca);
    // Direct-login policy is server-enforced and cannot be changed when the admin disables user control.
    let policy_url = format!("{base}/api/accounts/{link}/login-policy");
    assert_eq!(
        parent
            .put(&policy_url)
            .header("x-mailwoman-storage-authority", pa)
            .json(&json!({"value":false}))
            .send()
            .await
            .unwrap()
            .status(),
        403
    );
    policy(&store, "accounts.linked.allowUserLoginPolicy", "true").await;
    store
        .put_setting_policy(&SettingPolicyRow {
            key: "accounts.linked.directLogin".into(),
            global_value: Some("true".into()),
            allow_user_override: true,
            global_locked: false,
            updated_by: "linked-fixture".into(),
            updated_at: 0,
        })
        .await
        .unwrap();
    value(
        parent
            .put(&policy_url)
            .header("x-mailwoman-storage-authority", pa)
            .json(&json!({"value":false}))
            .send()
            .await
            .unwrap(),
        200,
    )
    .await;
    assert_eq!(
        child
            .get(format!("{base}/api/me"))
            .send()
            .await
            .unwrap()
            .status(),
        401
    );
    value(
        parent
            .get(format!("{base}/api/me"))
            .header("x-mailwoman-link", link)
            .send()
            .await
            .unwrap(),
        200,
    )
    .await;
    // A global administrator lock defeats an attempted per-mailbox user override.
    policy(&store, "accounts.linked.directLogin", "false").await;
    assert_eq!(
        parent
            .put(&policy_url)
            .header("x-mailwoman-storage-authority", pa)
            .json(&json!({"value":true}))
            .send()
            .await
            .unwrap()
            .status(),
        403
    );
    store
        .put_setting_policy(&SettingPolicyRow {
            key: "accounts.linked.directLogin".into(),
            global_value: Some("true".into()),
            allow_user_override: true,
            global_locked: false,
            updated_by: "linked-fixture".into(),
            updated_at: 0,
        })
        .await
        .unwrap();
    value(
        parent
            .delete(&policy_url)
            .header("x-mailwoman-storage-authority", pa)
            .send()
            .await
            .unwrap(),
        200,
    )
    .await;
    // The first-opened mailbox: stored per owner, only one of the owner's own
    // ready links, and never a grant (switching still authorizes).
    let primary_url = format!("{base}/api/accounts/primary");
    let listed = |client: reqwest::Client| {
        let url = format!("{base}/api/accounts");
        async move { value(client.get(url).send().await.unwrap(), 200).await }
    };
    assert_eq!(listed(parent.clone()).await["primaryMailbox"], Value::Null);
    assert_eq!(listed(parent.clone()).await["primaryFallback"], false);
    assert_eq!(
        stranger
            .put(&primary_url)
            .header("x-csrf-token", s["csrfToken"].as_str().unwrap())
            .header(
                "x-mailwoman-storage-authority",
                s["storageAuthority"].as_str().unwrap()
            )
            .json(&json!({"linkId": link}))
            .send()
            .await
            .unwrap()
            .status(),
        404,
        "another owner cannot mark this link"
    );
    assert_eq!(
        parent
            .put(&primary_url)
            .header("x-mailwoman-storage-authority", pa)
            .json(&json!({"linkId": "not-a-link"}))
            .send()
            .await
            .unwrap()
            .status(),
        404
    );
    assert_eq!(
        parent
            .put(&primary_url)
            .header("x-mailwoman-storage-authority", pa)
            .json(&json!({"linkId": link, "extra": 1}))
            .send()
            .await
            .unwrap()
            .status()
            .as_u16(),
        422
    );
    let marked = value(
        parent
            .put(&primary_url)
            .header("x-mailwoman-storage-authority", pa)
            .json(&json!({"linkId": link}))
            .send()
            .await
            .unwrap(),
        200,
    )
    .await;
    assert_eq!(marked["primaryMailbox"], link);
    assert_eq!(listed(parent.clone()).await["primaryMailbox"], link);
    assert_eq!(
        listed(stranger.clone()).await["primaryMailbox"],
        Value::Null
    );
    // Per user, not per session: a second sign-in of the owner sees the mark.
    let second = client();
    let p2 = value(
        second
            .post(format!("{base}/api/login"))
            .json(&json!({"username":"parent@example.org","password":"parent-pass"}))
            .send()
            .await
            .unwrap(),
        200,
    )
    .await;
    assert_eq!(listed(second.clone()).await["primaryMailbox"], link);
    assert_eq!(p2["accountId"], p["accountId"]);
    // Order and nicknames (t40 f/g): per owner, revision-guarded, validated
    // against the current links, display only.
    let layout_url = format!("{base}/api/accounts/layout");
    let initial_layout = listed(parent.clone()).await["layout"].clone();
    assert_eq!(initial_layout["revision"], "");
    assert_eq!(initial_layout["order"], json!(["main", link]));
    assert_eq!(initial_layout["nicknames"], json!({}));
    let put_layout = |body: Value| {
        let request = parent
            .put(&layout_url)
            .header("x-mailwoman-storage-authority", pa)
            .json(&body);
        async move { request.send().await.unwrap() }
    };
    let saved = value(
        put_layout(
            json!({"revision":"","order":[link,"main","not-a-link",link],
            "nicknames":{"main":"  Personal ","not-a-link":"Ghost"}}),
        )
        .await,
        200,
    )
    .await;
    let revision1 = saved["layout"]["revision"].as_str().unwrap().to_owned();
    assert_eq!(saved["layout"]["order"], json!([link, "main"]));
    assert_eq!(saved["layout"]["nicknames"], json!({"main":"Personal"}));
    assert_eq!(
        put_layout(json!({"revision":"","order":["main"],"nicknames":{}}))
            .await
            .status(),
        409,
        "a stale revision loses"
    );
    let long = "x".repeat(65);
    for bad in ["Wo\u{202E}rk", "Line\nbreak", long.as_str()] {
        assert_eq!(
            put_layout(json!({"revision":revision1,"order":[],"nicknames":{(link):bad}}))
                .await
                .status(),
            422,
            "{bad:?}"
        );
    }
    let saved = value(
        put_layout(json!({"revision":revision1,"order":[link,"main"],"nicknames":{"main":"Personal",(link):"Work"}}))
            .await,
        200,
    )
    .await;
    assert_eq!(
        saved["layout"]["nicknames"],
        json!({"main":"Personal",(link):"Work"})
    );
    // The second device sees the same arrangement; the stranger has none.
    let seen = listed(second.clone()).await["layout"].clone();
    assert_eq!(seen["order"], json!([link, "main"]));
    assert_eq!(seen["nicknames"][link], "Work");
    assert_eq!(
        listed(stranger.clone()).await["layout"]["order"],
        json!(["main"])
    );
    // A nickname is never an identity.
    let me_text = parent
        .get(format!("{base}/api/me"))
        .send()
        .await
        .unwrap()
        .text()
        .await
        .unwrap();
    assert!(
        !me_text.contains("Personal") && !me_text.contains("\"Work\""),
        "{me_text}"
    );
    let primary_me = value(
        parent.get(format!("{base}/api/me")).send().await.unwrap(),
        200,
    )
    .await;
    assert_eq!(primary_me["accountId"], p["accountId"]);
    let switched = value(
        parent
            .post(format!("{base}/api/accounts/{link}/switch"))
            .header("x-mailwoman-storage-authority", pa)
            .send()
            .await
            .unwrap(),
        200,
    )
    .await;
    assert_eq!(switched["context"]["storageAuthority"], ca);
    let me = value(
        parent
            .get(format!("{base}/api/me"))
            .header("x-mailwoman-link", link)
            .send()
            .await
            .unwrap(),
        200,
    )
    .await;
    assert_eq!(me["accountId"], c["accountId"]);
    assert_eq!(me["storageAuthority"], ca);
    assert_eq!(
        me["csrfToken"], p["csrfToken"],
        "selected Me must preserve the primary CSRF authority"
    );
    let discovery = value(
        parent
            .get(format!("{base}/jmap/session"))
            .header("x-mailwoman-link", link)
            .send()
            .await
            .unwrap(),
        200,
    )
    .await;
    assert!(discovery["accounts"][c["accountId"].as_str().unwrap()].is_object());
    let folders=value(parent.post(format!("{base}/jmap/api")).header("x-mailwoman-link",link).json(&json!({"using":["urn:ietf:params:jmap:core","urn:ietf:params:jmap:mail"],"methodCalls":[["Mailbox/get",{"accountId":c["accountId"]},"m"]]})).send().await.unwrap(),200).await;
    assert_eq!(folders["methodResponses"][0][0], "Mailbox/get");
    assert!(
        !folders["methodResponses"][0][1]["list"]
            .as_array()
            .unwrap()
            .is_empty()
    );
    assert_eq!(
        parent
            .get(format!("{base}/api/accounts"))
            .header("x-mailwoman-link", link)
            .send()
            .await
            .unwrap()
            .status(),
        403
    );
    assert_eq!(
        parent
            .get(format!("{base}/jmap/eventsource"))
            .header("x-mailwoman-link", link)
            .send()
            .await
            .unwrap()
            .status(),
        403
    );
    assert_eq!(
        stranger
            .get(format!("{base}/api/me"))
            .header("x-mailwoman-link", link)
            .send()
            .await
            .unwrap()
            .status(),
        409
    );
    let signatures = format!("{base}/api/account/signatures");
    let child_account = c["accountId"].as_str().unwrap();
    let inbox = folders["methodResponses"][0][1]["list"]
        .as_array()
        .unwrap()
        .iter()
        .find(|v| v["role"] == "inbox")
        .unwrap()["id"]
        .as_str()
        .unwrap();
    let raw = "From: Sender <sender@example.test>\r\nTo: child@child.test\r\nSubject: Linked attachment\r\nMessage-ID: <linked-proof@example.test>\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary=linked\r\n\r\n--linked\r\nContent-Type: text/plain\r\n\r\nChild body\r\n--linked\r\nContent-Type: image/png\r\nContent-Disposition: inline; filename=linked.png\r\nContent-ID: <linked-part>\r\nContent-Transfer-Encoding: base64\r\n\r\niVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGMQVDL+DwACFAFmBODefwAAAABJRU5ErkJggg==\r\n--linked--\r\n";
    let upload = value(
        parent
            .post(format!("{base}/jmap/upload/{child_account}"))
            .header("x-mailwoman-link", link)
            .header("content-type", "message/rfc822")
            .body(raw)
            .send()
            .await
            .unwrap(),
        200,
    )
    .await;
    let imported=value(parent.post(format!("{base}/jmap/api")).header("x-mailwoman-link",link).json(&json!({"using":["urn:ietf:params:jmap:core","urn:ietf:params:jmap:mail"],"methodCalls":[["Email/import",{"accountId":child_account,"emails":{"i":{"blobId":upload["blobId"],"mailboxIds":{inbox:true}}}},"i"]]})).send().await.unwrap(),200).await;
    let email = imported["methodResponses"][0][1]["created"]["i"]["id"]
        .as_str()
        .unwrap_or_else(|| panic!("{imported}"));
    // "Move to Trash" in a linked mailbox: a plain mailboxIds update through the link selector is accepted and the message is then in the child's Trash.
    let child_trash = folders["methodResponses"][0][1]["list"]
        .as_array()
        .unwrap()
        .iter()
        .find(|m| m["role"] == "trash")
        .map(|m| m["id"].as_str().unwrap().to_string());
    if let Some(trash) = child_trash {
        let moved=value(parent.post(format!("{base}/jmap/api")).header("x-mailwoman-link",link).json(&json!({"using":["urn:ietf:params:jmap:core","urn:ietf:params:jmap:mail"],"methodCalls":[["Email/set",{"accountId":child_account,"update":{email:{"mailboxIds":{trash.clone():true}}}},"s"]]})).send().await.unwrap(),200).await;
        assert!(
            moved["methodResponses"][0][1]["updated"]
                .get(email)
                .is_some(),
            "linked move to Trash: {moved}"
        );
        let back=value(parent.post(format!("{base}/jmap/api")).header("x-mailwoman-link",link).json(&json!({"using":["urn:ietf:params:jmap:core","urn:ietf:params:jmap:mail"],"methodCalls":[["Email/set",{"accountId":child_account,"update":{email:{"mailboxIds":{inbox:true}}}},"s"]]})).send().await.unwrap(),200).await;
        assert!(
            back["methodResponses"][0][1]["updated"]
                .get(email)
                .is_some(),
            "linked move back: {back}"
        );
    } else {
        eprintln!("linked child has no Trash role in this fixture: {folders}");
    }
    let message=value(parent.post(format!("{base}/jmap/api")).header("x-mailwoman-link",link).json(&json!({"using":["urn:ietf:params:jmap:core","urn:ietf:params:jmap:mail"],"methodCalls":[["Email/get",{"accountId":child_account,"ids":[email],"properties":["id","mailwomanInlineParts"]},"g"]]})).send().await.unwrap(),200).await;
    let blob = message["methodResponses"][0][1]["list"][0]["mailwomanInlineParts"][0]["blobId"]
        .as_str()
        .unwrap_or_else(|| panic!("{message}"));
    let signed = value(
        parent
            .post(format!("{base}/api/rc/sign"))
            .header("x-mailwoman-link", link)
            .json(&json!({"emailId":email,"parts":[blob]}))
            .send()
            .await
            .unwrap(),
        200,
    )
    .await;
    let signed_path = signed["parts"][0]["src"]
        .as_str()
        .unwrap_or_else(|| panic!("{signed}"));
    let public = client();
    let part = public
        .get(format!("{base}{signed_path}"))
        .send()
        .await
        .unwrap();
    assert_eq!(part.status(), 200);
    assert!(part.bytes().await.unwrap().starts_with(b"\x89PNG"));
    let download = parent
        .get(format!(
            "{base}/jmap/download/{child_account}/{blob}/note.txt?mwLink={link}"
        ))
        .send()
        .await
        .unwrap();
    assert_eq!(download.status(), 200);
    assert!(download.bytes().await.unwrap().starts_with(b"\x89PNG"));
    // The same download through the header selector (what the web client's
    // apiFetch sends) is served from the linked mailbox.
    let by_header = parent
        .get(format!(
            "{base}/jmap/download/{child_account}/{blob}/note.png"
        ))
        .header("x-mailwoman-link", link)
        .send()
        .await
        .unwrap();
    assert_eq!(by_header.status(), 200);
    assert!(by_header.bytes().await.unwrap().starts_with(b"\x89PNG"));
    // The linked grant authorises only the linked account: the primary's own
    // account id under the same selector is refused, and so is the child's id
    // with no selector (that request runs as the primary).
    let primary_account = p["accountId"].as_str().unwrap();
    assert_ne!(primary_account, child_account);
    assert_eq!(
        parent
            .get(format!(
                "{base}/jmap/download/{primary_account}/{blob}/note.png"
            ))
            .header("x-mailwoman-link", link)
            .send()
            .await
            .unwrap()
            .status(),
        403
    );
    assert_eq!(
        parent
            .get(format!(
                "{base}/jmap/download/{child_account}/{blob}/note.png"
            ))
            .send()
            .await
            .unwrap()
            .status(),
        403
    );
    // A selector is a link id: anything else is refused before a handler runs.
    assert_eq!(
        parent
            .get(format!(
                "{base}/jmap/download/{child_account}/{blob}/note.png"
            ))
            .header("x-mailwoman-link", "not-a-link")
            .send()
            .await
            .unwrap()
            .status(),
        400
    );
    // mwLink is for GET resources only and never together with the header.
    assert_eq!(
        parent
            .get(format!(
                "{base}/jmap/download/{child_account}/{blob}/note.png?mwLink={link}"
            ))
            .header("x-mailwoman-link", link)
            .send()
            .await
            .unwrap()
            .status(),
        400
    );
    for internal in store.sessions_by_account(child_account).await.unwrap() {
        if store.linked_session_kind(&internal.id).await.unwrap() != Some(0) {
            assert_eq!(
                public
                    .get(format!("{base}/api/me"))
                    .header("cookie", format!("mw_session={}", internal.id))
                    .send()
                    .await
                    .unwrap()
                    .status(),
                401
            );
            assert_eq!(
                public
                    .get(format!("{base}/api/me"))
                    .bearer_auth(&internal.id)
                    .send()
                    .await
                    .unwrap()
                    .status(),
                401
            );
        }
    }
    policy(&store, "accounts.linkingEnabled", "false").await;
    assert_eq!(
        parent
            .get(format!("{base}/api/me"))
            .header("x-mailwoman-link", link)
            .send()
            .await
            .unwrap()
            .status(),
        403
    );
    assert!(
        public
            .get(format!("{base}{signed_path}"))
            .send()
            .await
            .unwrap()
            .status()
            .is_client_error()
    );
    policy(&store, "accounts.linkingEnabled", "true").await;
    let body = json!({"name":"linked","body":"Only child","text":"Only child","isDefault":true});
    assert_eq!(
        parent
            .post(&signatures)
            .header("x-mailwoman-link", link)
            .header("x-mailwoman-storage-authority", pa)
            .json(&body)
            .send()
            .await
            .unwrap()
            .status(),
        409
    );
    assert_eq!(
        parent
            .post(&signatures)
            .header("x-mailwoman-link", link)
            .header("x-mailwoman-storage-authority", ca)
            .json(&body)
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    assert_eq!(
        value(parent.get(&signatures).send().await.unwrap(), 200).await["signatures"],
        json!([])
    );
    assert_eq!(
        value(child.get(&signatures).send().await.unwrap(), 200).await["signatures"][0]["body"],
        "Only child"
    );
    assert_eq!(
        parent
            .delete(format!("{base}/api/accounts/{link}"))
            .header("x-mailwoman-storage-authority", pa)
            .send()
            .await
            .unwrap()
            .status(),
        428
    );
    assert_eq!(
        parent
            .delete(format!("{base}/api/accounts/{link}"))
            .header("x-mailwoman-storage-authority", pa)
            .header("if-match", format!("\"{revision}\""))
            .send()
            .await
            .unwrap()
            .status(),
        204
    );
    let primary_target = format!("account:{}", p["accountId"].as_str().unwrap());
    let mut changes = store
        .list_audit(200)
        .await
        .unwrap()
        .into_iter()
        .filter_map(|row| {
            let detail: Value = serde_json::from_str(&row.detail_json).ok()?;
            if detail["alert"] != "linkedMailboxChanged" {
                return None;
            }
            assert_eq!(row.target.as_deref(), Some(primary_target.as_str()));
            assert_eq!(detail.as_object().unwrap().len(), 2);
            Some(detail["change"].as_str().unwrap().to_owned())
        })
        .collect::<Vec<_>>();
    changes.sort();
    assert_eq!(changes, ["linked", "unlinked"]);
    // The marked link is gone: the primary account opens, and the listing says
    // so until the client clears the mark.
    let after = listed(parent.clone()).await;
    assert_eq!(after["primaryMailbox"], Value::Null);
    assert_eq!(after["primaryFallback"], true);
    assert_eq!(listed(parent.clone()).await["primaryFallback"], true);
    assert_eq!(
        parent
            .put(&primary_url)
            .header("x-mailwoman-storage-authority", pa)
            .json(&json!({"linkId": link}))
            .send()
            .await
            .unwrap()
            .status(),
        404,
        "a removed link cannot be marked again"
    );
    assert_eq!(
        value(
            parent
                .put(&primary_url)
                .header("x-mailwoman-storage-authority", pa)
                .json(&json!({"linkId": null}))
                .send()
                .await
                .unwrap(),
            200
        )
        .await["primaryMailbox"],
        Value::Null
    );
    assert_eq!(listed(parent.clone()).await["primaryFallback"], false);
    // The unlinked mailbox leaves the order and its nickname is dropped.
    let after = listed(parent.clone()).await["layout"].clone();
    assert_eq!(after["order"], json!(["main"]));
    assert_eq!(after["nicknames"], json!({"main":"Personal"}));
    assert_eq!(
        parent
            .get(format!("{base}/api/me"))
            .header("x-mailwoman-link", link)
            .send()
            .await
            .unwrap()
            .status(),
        409
    );
    assert_eq!(
        child
            .get(format!("{base}/api/me"))
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    assert!(
        public
            .get(format!("{base}{signed_path}"))
            .send()
            .await
            .unwrap()
            .status()
            .is_client_error(),
        "unlink revokes already signed child resources"
    );
    assert_eq!(
        value(child.get(&signatures).send().await.unwrap(), 200).await["signatures"][0]["body"],
        "Only child"
    );
    let another = value(
        parent
            .post(&endpoint)
            .header("x-mailwoman-storage-authority", pa)
            .json(&json!({"username":"stranger@example.org","password":"stranger-pass"}))
            .send()
            .await
            .unwrap(),
        201,
    )
    .await;
    let another = another["account"]["id"].as_str().unwrap();
    assert_eq!(
        parent
            .get(format!("{base}/api/me"))
            .header("x-mailwoman-link", another)
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    assert_eq!(
        parent
            .post(format!("{base}/api/logout"))
            .send()
            .await
            .unwrap()
            .status(),
        204
    );
    assert_eq!(
        parent
            .get(format!("{base}/api/me"))
            .header("x-mailwoman-link", another)
            .send()
            .await
            .unwrap()
            .status(),
        401
    );
    assert_eq!(
        stranger
            .get(format!("{base}/api/me"))
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    server.abort();
}

/// Isolated real upstream fixture for the linked-account browser acceptance.
#[tokio::test]
#[ignore]
async fn linked_browser_fixture() {
    // A manual browser fixture: `--ignored` runs in CI reach it, and without its
    // variable it must report a skip, not panic.
    let Some(web) = std::env::var_os("MW_LINKED_FIXTURE_WEB").filter(|v| !v.is_empty()) else {
        common::gate::skip(
            "[t32 linked fixture] MW_LINKED_FIXTURE_WEB unset — manual fixture not started.",
        );
        return;
    };
    let mail = common::mock_mail::MockPop3::start_accounts(&[
        ("parent@example.org", "parent-pass"),
        ("stranger@example.org", "stranger-pass"),
    ])
    .await;
    let child = common::mock_imap::MockImap::start("child@child.test", "child-pass").await;
    let db = common::test_db::unique_db_path("linked-browser");
    let store = Store::open(db.to_str().unwrap(), ServerKey::from_hex(KEY).unwrap())
        .await
        .unwrap();
    for (name, upstream) in [
        (
            "example.org",
            json!({"pop3":{"host":"127.0.0.1","port":mail.addr.port(),"tls":"none","allowPrivate":true}}),
        ),
        (
            "child.test",
            json!({"imap":{"host":"127.0.0.1","port":child.addr.port(),"tls":"none","allowPrivate":true}}),
        ),
    ] {
        store
            .put_domain_config(&DomainConfigRow {
                name: name.into(),
                upstream_json: upstream.to_string(),
                allowlist_json: "[]".into(),
                blocklist_json: "[]".into(),
                enabled: true,
                preferred: false,
                settings_json: "{}".into(),
                updated_at: 1,
            })
            .await
            .unwrap();
    }
    policy(&store, "signin.retryCooldownSecs", "0").await;
    policy(&store, "accounts.linkingEnabled", "true").await;
    let app = build_app(AppConfig {
        db_path: db.to_string_lossy().into_owned(),
        server_key_hex: Some(KEY.into()),
        web_dir: Some(web.into()),
        cookie_secure: false,
        mode: ServerMode::Engine,
        hardening: mw_server::HardeningConfig {
            csrf_strict: true,
            ..Default::default()
        },
        security: SecurityConfig {
            upstream_default: Some(mail.url()),
            ..Default::default()
        },
    })
    .await
    .unwrap();
    let port: u16 = std::env::var("MW_LINKED_FIXTURE_PORT")
        .expect("explicit fixture port")
        .parse()
        .unwrap();
    let listener = tokio::net::TcpListener::bind((std::net::Ipv4Addr::LOCALHOST, port))
        .await
        .unwrap();
    eprintln!(
        "linked browser fixture ready on {port}; database {}",
        db.display()
    );
    axum::serve(
        listener,
        app.into_make_service_with_connect_info::<std::net::SocketAddr>(),
    )
    .await
    .unwrap();
}
