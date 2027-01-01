//! V6 MOUNT/WIRE smoke test (plan §3 e11): drive EVERY newly-mounted route through
//! the REAL HTTP server and assert it is reachable + wired (not a `404`/SPA
//! fall-through). Proves "unit-green ≠ wired": admin panel, OAuth/API-key surface,
//! zero-access, REST v1, `/metrics`, `/errors`, inbound webhook, and the MCP
//! Streamable-HTTP transport all respond through `build_app_full`.

use std::net::SocketAddr;

use chrono::{TimeDelta, Utc};
use serde_json::{Value, json};

use mw_server::{AppConfig, HardeningConfig, SecurityConfig, ServerMode, V6Config, build_app_full};

const INDEX_HTML: &str = "<!doctype html><title>Mailwoman</title><div id=app>MW_TEST_INDEX</div>";

mod common;
use common::test_db;

/// Origins of the mock upstreams this test binary has started. Proxy mode refuses a
/// loopback JMAP upstream unless the operator allowlist names it (t24 B2), so the
/// server under test lists these in `SecurityConfig::jmap_upstreams` — the
/// production control an operator uses for an internal upstream, not a test switch.
/// A test must start its mock before its server.
static MOCK_UPSTREAMS: std::sync::Mutex<Vec<String>> = std::sync::Mutex::new(Vec::new());

/// The mock upstreams started so far, as an allowlist.
fn mock_upstreams() -> Option<Vec<String>> {
    Some(MOCK_UPSTREAMS.lock().unwrap().clone())
}

// The mock this test started last. The server under test signs in to it as
// its configured upstream (`MW_UPSTREAM_DEFAULT`): a login can no longer name
// one (t32-h9). Per thread, so tests running in parallel keep their own.
thread_local! {
    static LAST_MOCK: std::cell::RefCell<Option<String>> = const { std::cell::RefCell::new(None) };
}

fn last_mock() -> Option<String> {
    LAST_MOCK.with(|m| m.borrow().clone())
}

async fn spawn_mock() -> String {
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    tokio::spawn(async move {
        axum::serve(listener, mw_mock_jmap::router()).await.unwrap();
    });
    let origin = format!("http://{addr}");
    MOCK_UPSTREAMS.lock().unwrap().push(origin.clone());
    LAST_MOCK.with(|m| *m.borrow_mut() = Some(origin.clone()));
    origin
}

async fn spawn_server(mode: ServerMode, v6: V6Config) -> String {
    trust_loopback_proxy();
    let base = test_db::unique_dir("mw-v6-mount");
    let web_dir = base.join("web");
    std::fs::create_dir_all(&web_dir).unwrap();
    std::fs::write(web_dir.join("index.html"), INDEX_HTML).unwrap();
    let config = AppConfig {
        db_path: base.join("mw.db").to_string_lossy().into_owned(),
        server_key_hex: None,
        web_dir: Some(web_dir),
        cookie_secure: false,
        mode,
        hardening: HardeningConfig::default(),
        security: SecurityConfig {
            jmap_upstreams: mock_upstreams(),
            upstream_default: last_mock(),
            ..SecurityConfig::default()
        },
    };
    let app = build_app_full(config, v6).await.unwrap().0;
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr: SocketAddr = listener.local_addr().unwrap();
    tokio::spawn(async move {
        // Matches `main.rs`: without connect info the server has no peer address and
        // every source-IP check degrades to "unknown".
        axum::serve(
            listener,
            app.into_make_service_with_connect_info::<SocketAddr>(),
        )
        .await
        .unwrap();
    });
    format!("http://{addr}")
}

/// Configure the process as if it sat behind a reverse proxy on loopback, which is
/// what the test client connects from. Set once for the whole binary — every test
/// here wants the same posture, so the value never changes after the first call.
///
/// This is the only way a test can drive the trusted-proxy model: it is read from the
/// environment (`crates/mw-server/src/proxy.rs`), like the crate's other deployment
/// settings.
fn trust_loopback_proxy() {
    static ONCE: std::sync::Once = std::sync::Once::new();
    ONCE.call_once(|| unsafe {
        std::env::set_var("MW_TRUSTED_PROXIES", "127.0.0.0/8, ::1/128");
        std::env::set_var("MW_FORWARDED_MODE", "xff");
    });
}

fn client() -> reqwest::Client {
    reqwest::Client::builder()
        .cookie_store(true)
        .build()
        .unwrap()
}

fn admin_v6() -> V6Config {
    V6Config {
        admin_enabled: true,
        admin_username: Some("root".into()),
        admin_password: Some("hunter2".into()),
        redis_url: None,
    }
}

async fn login(c: &reqwest::Client, server: &str, _mock: &str) -> String {
    let resp = c
        .post(format!("{server}/api/login"))
        .json(&json!({ "username": mw_mock_jmap::USER, "password": mw_mock_jmap::PASS }))
        .send()
        .await
        .unwrap();
    assert_eq!(resp.status(), 200, "mailbox login must succeed");
    let body: Value = resp.json().await.unwrap();
    body["accountId"].as_str().unwrap().to_string()
}

/// Confirm the mailbox password for the signed-in session. Minting an API key
/// answers `403 step_up_required` without a recent proof (7e9af0d0).
async fn step_up(c: &reqwest::Client, server: &str) {
    let resp = c
        .post(format!("{server}/api/security/step-up"))
        .json(&json!({ "password": mw_mock_jmap::PASS, "action": "apiKeyCreate" }))
        .send()
        .await
        .unwrap();
    let status = resp.status();
    let body: Value = resp.json().await.unwrap_or(Value::Null);
    assert!(
        status.is_success() && body["ok"] == json!(true),
        "step-up must be granted: {status} {body}"
    );
}

#[tokio::test]
async fn admin_key_lifetime_is_enforced_for_api_and_mcp_keys() {
    spawn_mock().await;
    let base = spawn_server(ServerMode::Proxy, admin_v6()).await;
    let c = client();
    let signed = c
        .post(format!("{base}/api/login"))
        .json(&json!({"username": mw_mock_jmap::USER, "password": mw_mock_jmap::PASS}))
        .send()
        .await
        .unwrap();
    assert_eq!(signed.status(), 200);
    let signed: Value = signed.json().await.unwrap();
    let account_id = signed["accountId"].as_str().unwrap();
    let storage_authority = signed["storageAuthority"].as_str().unwrap();
    let key = "security.apiKeys.maxLifetimeDays";
    let key_url = format!("{base}/api/keys");
    let user_settings_url = format!("{base}/api/settings");
    let admin_setting_url = format!("{base}/admin/settings/{key}");
    let mint = |scope: &mw_oauth::Scope| c.post(&key_url).json(&json!({"scope": scope}));
    let mut scope = mw_oauth::Scope::read_only(account_id);

    step_up(&c, &base).await;
    let old = mint(&scope).send().await.unwrap();
    assert_eq!(old.status(), 200);
    let old: Value = old.json().await.unwrap();
    let old_prefix = old["record"]["prefix"].as_str().unwrap();
    assert!(old["record"]["scope"]["expiresAt"].is_null());

    let a = client();
    assert_eq!(
        a.post(format!("{base}/admin/login"))
            .json(&json!({"username": "root", "password": "hunter2"}))
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    let setting = a.get(&admin_setting_url).send().await.unwrap();
    assert_eq!(setting.status(), 200);
    let etag = setting.headers()["etag"].clone();
    assert_eq!(
        a.put(&admin_setting_url)
            .header("If-Match", etag.clone())
            .json(&json!({"globalValue": -1}))
            .send()
            .await
            .unwrap()
            .status(),
        422
    );
    let saved = a
        .put(&admin_setting_url)
        .header("If-Match", etag)
        .json(&json!({"globalValue": 2}))
        .send()
        .await
        .unwrap();
    assert_eq!(saved.status(), 200, "{}", saved.text().await.unwrap());

    let settings: Value = c
        .get(&user_settings_url)
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(settings["settings"][key]["value"], 2);
    assert_eq!(settings["settings"][key]["locked"], true);
    assert_eq!(
        c.put(format!("{user_settings_url}/{key}"))
            .header("x-mailwoman-storage-authority", storage_authority)
            .json(&json!({"value": 0}))
            .send()
            .await
            .unwrap()
            .status(),
        403
    );

    let now = Utc::now();
    let past = (now - TimeDelta::days(1)).to_rfc3339();
    let too_far = (now + TimeDelta::days(3)).to_rfc3339();
    let valid = (now + TimeDelta::days(1)).to_rfc3339();
    for tools in [vec![], vec!["mail.search".to_string()]] {
        scope.mcp_tools = tools;
        step_up(&c, &base).await;
        for (expiry, code) in [
            (None, "apiKeyExpiryRequired"),
            (Some("invalid"), "apiKeyExpiryInvalid"),
            (Some(past.as_str()), "apiKeyExpiryInvalid"),
            (Some(too_far.as_str()), "apiKeyExpiryTooLong"),
        ] {
            scope.expires_at = expiry.map(str::to_string);
            let response = mint(&scope).send().await.unwrap();
            assert_eq!(response.status(), 422);
            let response: Value = response.json().await.unwrap();
            assert_eq!(response["code"], code);
            assert_eq!(response["maxLifetimeDays"], 2);
        }
        // Failed validation leaves the outstanding single-use proof available.
        scope.expires_at = Some(valid.clone());
        let response = mint(&scope).send().await.unwrap();
        assert_eq!(response.status(), 200, "{}", response.text().await.unwrap());
    }

    let keys: Vec<Value> = c.get(&key_url).send().await.unwrap().json().await.unwrap();
    assert_eq!(keys.len(), 3);
    assert!(
        keys.iter()
            .any(|key| key["prefix"] == old_prefix && key["scope"]["expiresAt"].is_null())
    );
    assert!(keys.iter().any(|key| key["scope"]["expiresAt"] == valid
        && key["scope"]["mcpTools"] == json!(["mail.search"])));
    assert_eq!(
        c.post(format!("{key_url}/{old_prefix}/revoke"))
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
}

/// The user-facing V6 surfaces (cookie-authed) + the unauthenticated surfaces, all
/// mounted through the real proxy-mode server.
#[tokio::test]
async fn v6_user_and_unauth_routes_are_wired() {
    let mock = spawn_mock().await;
    let server = spawn_server(ServerMode::Proxy, admin_v6()).await;
    let c = client();
    let account_id = login(&c, &server, &mock).await;
    step_up(&c, &server).await;

    // ── scoped API keys: mint (shown once) → list → revoke ────────────────────
    let scope = json!({
        "read": true, "send": false, "delete": false,
        "accounts": { "subset": [account_id] }, "folders": "all",
        "mail": true, "pim": false, "ip_allowlist": [], "expires_at": null,
        "rate_limit": null, "mcp_tools": [], "unattended_send": false,
    });
    let mint: Value = c
        .post(format!("{server}/api/keys"))
        .json(&json!({ "label": "smoke", "accountId": account_id, "scope": scope }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let token = mint["displayToken"]
        .as_str()
        .expect("display token shown once");
    assert!(token.starts_with("mwk_"), "key wire format: {token}");
    let prefix = mint["record"]["prefix"].as_str().unwrap().to_string();

    let keys: Value = c
        .get(format!("{server}/api/keys"))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert!(
        keys.as_array()
            .unwrap()
            .iter()
            .any(|k| k["prefix"] == prefix),
        "minted key is listed"
    );

    let revoke = c
        .post(format!("{server}/api/keys/{prefix}/revoke"))
        .send()
        .await
        .unwrap();
    assert_eq!(revoke.status(), 200, "key revoke wired");

    // ── OAuth 2.1 endpoints (mounted + functional) ────────────────────────────
    let consent: Value = c
        .post(format!("{server}/oauth/consent"))
        .json(&json!({
            "responseType": "code", "clientId": "unregistered-client",
            "redirectUri": "https://app.example/cb", "codeChallenge": "abc",
            "codeChallengeMethod": "S256", "resource": "https://api.example",
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(
        consent["approved"],
        json!(false),
        "unregistered client is not approved"
    );

    let tok = c
        .post(format!("{server}/oauth/token"))
        .json(&json!({ "grant_type": "authorization_code", "code": "bogus", "client_id": "x", "code_verifier": "y", "resource": "z", "redirect_uri": "r" }))
        .send()
        .await
        .unwrap();
    assert_eq!(
        tok.status(),
        400,
        "invalid grant is a clean 400 (route mounted)"
    );

    let intro: Value = c
        .post(format!("{server}/oauth/introspect"))
        .json(&json!({ "token": "bogus" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(
        intro["active"],
        json!(false),
        "unknown token introspects inactive"
    );

    let rev = c
        .post(format!("{server}/oauth/revoke"))
        .json(&json!({ "token": "bogus" }))
        .send()
        .await
        .unwrap();
    assert_eq!(rev.status(), 200, "revoke is idempotent (RFC 7009)");

    // ── zero-access: enable → status shows ciphertext material, never a key ────
    let enable = c
        .post(format!("{server}/api/zeroaccess/enable"))
        .json(&json!({ "saltB64": "c2FsdA==", "kdfParams": { "mCost": 19456, "tCost": 2, "pCost": 1 }, "wrappedDataKeyB64": "d3JhcHBlZA==" }))
        .send()
        .await
        .unwrap();
    assert_eq!(enable.status(), 200, "zero-access enable wired");
    let za: Value = c
        .get(format!("{server}/api/zeroaccess"))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(za["enabled"], json!(true));
    assert!(
        za["wrappedDataKeyB64"].is_string(),
        "server returns wrapped material only"
    );

    // pairing relay (server relays ciphertext only)
    let offer: Value = c
        .post(format!("{server}/api/zeroaccess/pair/offer"))
        .json(&json!({ "publicB64": "cHVi" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let pairing_id = offer["pairingId"].as_str().unwrap().to_string();
    c.post(format!("{server}/api/zeroaccess/pair/envelope"))
        .json(&json!({ "pairingId": pairing_id, "envelopeB64": "ZW52" }))
        .send()
        .await
        .unwrap();
    let got: Value = c
        .get(format!(
            "{server}/api/zeroaccess/pair/envelope/{pairing_id}"
        ))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(
        got["envelopeB64"],
        json!("ZW52"),
        "pairing envelope relayed verbatim"
    );

    // ── REST v1 (cookie-authed, translates to the JMAP surface) ───────────────
    let rest = c
        .get(format!("{server}/api/v1/messages?limit=5"))
        .send()
        .await
        .unwrap();
    assert_eq!(
        rest.status(),
        200,
        "/api/v1/messages wired to the JMAP surface"
    );
    let rest_body: Value = rest.json().await.unwrap();
    assert!(
        rest_body.get("messages").is_some(),
        "REST returns the JMAP list verbatim"
    );

    // ── observability + error tunnel + inbound webhook (mounted) ──────────────
    let metrics = c.get(format!("{server}/metrics")).send().await.unwrap();
    assert_eq!(
        metrics.status(),
        401,
        "/metrics is bearer-gated (never open)"
    );

    let errors = c
        .post(format!("{server}/errors"))
        .json(&json!({ "message": "boom", "context": { "subject": "TOP SECRET", "from": "a@b.com" } }))
        .send()
        .await
        .unwrap();
    assert_eq!(
        errors.status(),
        202,
        "/errors scrubber tunnel accepts + scrubs"
    );

    let inbound = c
        .post(format!("{server}/api/webhooks/inbound"))
        .json(&json!({}))
        .send()
        .await
        .unwrap();
    // An unsigned call naming no webhook → the handler (not the SPA) answers 401
    // with its JSON error (t28-e18: inbound webhooks are stored, each with a secret).
    assert_eq!(
        inbound.status(),
        401,
        "inbound webhook handler mounted (unsigned → 401)"
    );
    let body: Value = inbound.json().await.unwrap();
    assert_eq!(body["error"], "invalid webhook signature");
}

/// The admin panel: login on the SEPARATE session domain, provision a user, and see
/// the audit entry — real provisioning through the mounted `/admin/*` surface.
#[tokio::test]
async fn admin_panel_is_wired_and_audits() {
    let server = spawn_server(ServerMode::Proxy, admin_v6()).await;
    let a = client();

    // Unauthenticated → 401 gate.
    let gated = a
        .get(format!("{server}/admin/session"))
        .send()
        .await
        .unwrap();
    assert_eq!(gated.status(), 401);

    // Login on the admin session domain.
    let login = a
        .post(format!("{server}/admin/login"))
        .json(&json!({ "username": "root", "password": "hunter2" }))
        .send()
        .await
        .unwrap();
    assert_eq!(login.status(), 200, "admin login succeeds");
    let sess: Value = a
        .get(format!("{server}/admin/session"))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(sess["username"], json!("root"));

    // Provision a user → 204, then it appears in the audit log + user list.
    let prov = a
        .post(format!("{server}/admin/users"))
        .json(&json!({ "domain": "example.com", "username": "alice", "quota": { "bytesLimit": 1000, "msgLimit": 50 } }))
        .send()
        .await
        .unwrap();
    assert_eq!(prov.status(), 204, "provision user wired");

    let users: Value = a
        .get(format!("{server}/admin/users"))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert!(
        users
            .as_array()
            .unwrap()
            .iter()
            .any(|u| u["accountId"] == json!("alice@example.com")),
        "provisioned user is listed"
    );

    let audit: Value = a
        .get(format!("{server}/admin/audit?limit=10"))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert!(
        audit
            .as_array()
            .unwrap()
            .iter()
            .any(|e| e["action"] == json!("user-provisioned")),
        "provisioning wrote an audit entry"
    );

    let event = audit
        .as_array()
        .unwrap()
        .iter()
        .find(|e| e["action"] == "user-provisioned")
        .unwrap();
    let exact: Value = a
        .get(format!("{server}/admin/audit"))
        .query(&[("id", event["id"].as_str().unwrap())])
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(exact, json!([event]));
    let absent: Value = a
        .get(format!("{server}/admin/audit?id=missing"))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(absent, json!([]));

    // A domain round-trips.
    let save = a
        .put(format!("{server}/admin/domains/example.com"))
        .json(&json!({ "name": "example.com", "upstreamJson": "{}", "allowlist": [], "blocklist": [] }))
        .send()
        .await
        .unwrap();
    assert_eq!(save.status(), 204);
    let domains: Value = a
        .get(format!("{server}/admin/domains"))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert!(
        domains
            .as_array()
            .unwrap()
            .iter()
            .any(|d| d["name"] == json!("example.com"))
    );

    // Wrong password fails closed.
    let bad = a
        .post(format!("{server}/admin/login"))
        .json(&json!({ "username": "root", "password": "wrong" }))
        .send()
        .await
        .unwrap();
    assert_eq!(bad.status(), 401);
}

/// `admin.enabled = false` makes the panel unreachable (401 on every admin route).
#[tokio::test]
async fn admin_disabled_unmounts_the_panel() {
    let v6 = V6Config {
        admin_enabled: false,
        admin_username: Some("root".into()),
        admin_password: Some("hunter2".into()),
        redis_url: None,
    };
    let server = spawn_server(ServerMode::Proxy, v6).await;
    let a = client();
    let sess = a
        .get(format!("{server}/admin/session"))
        .send()
        .await
        .unwrap();
    assert_eq!(sess.status(), 401, "disabled panel: /admin/session is 401");
    let login = a
        .post(format!("{server}/admin/login"))
        .json(&json!({ "username": "root", "password": "hunter2" }))
        .send()
        .await
        .unwrap();
    assert_eq!(login.status(), 401, "disabled panel: login refused");
}

/// Scoped-API-key enforcement on `/api/v1/*` (t6-e11b): a real minted `mwk_…` key
/// authorizes REST through the real server, and every out-of-scope / IP / expiry /
/// rate-limit case is denied. The cookie-authed browser path stays working.
///
/// The key is presented in `x-api-key` alongside the cookie session, so the guard
/// downscopes that session to the key's grant: an in-scope key reaches the JMAP
/// surface (200), an out-of-scope key is denied *even though the cookie alone would
/// have full access* — proving the key genuinely gates the request.
#[tokio::test]
async fn scoped_key_enforced_on_rest() {
    let mock = spawn_mock().await;
    let server = spawn_server(ServerMode::Proxy, admin_v6()).await;
    let c = client();
    let account_id = login(&c, &server, &mock).await;
    // Helper: mint a key for `account_id` with an explicit scope, return the token.
    async fn mint(c: &reqwest::Client, server: &str, account_id: &str, scope: Value) -> String {
        step_up(c, server).await;
        let mint: Value = c
            .post(format!("{server}/api/keys"))
            .json(&json!({ "label": "e11b", "accountId": account_id, "scope": scope }))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        mint["displayToken"]
            .as_str()
            .expect("display token")
            .to_string()
    }

    fn scope(account: &str, read: bool, mail: bool) -> Value {
        json!({
            "read": read, "send": false, "delete": false,
            "accounts": { "subset": [account] }, "folders": "all",
            "mail": mail, "pim": !mail, "ip_allowlist": [], "expires_at": null,
            "rate_limit": null, "mcp_tools": [], "unattended_send": false,
        })
    }

    // ── GRANT: an in-scope key (read + account:X + mail) GETs /api/v1/messages ──
    let good = mint(&c, &server, &account_id, scope(&account_id, true, true)).await;
    let resp = c
        .get(format!("{server}/api/v1/messages?limit=5"))
        .header("x-api-key", &good)
        .send()
        .await
        .unwrap();
    assert_eq!(
        resp.status(),
        200,
        "in-scope scoped key authorizes /api/v1/messages"
    );
    assert!(
        resp.json::<Value>()
            .await
            .unwrap()
            .get("messages")
            .is_some(),
        "scoped key returns the JMAP list verbatim"
    );

    // ── DENY: a key without `read` → 403 (capability) ──────────────────────────
    let no_read = mint(&c, &server, &account_id, scope(&account_id, false, true)).await;
    let resp = c
        .get(format!("{server}/api/v1/messages"))
        .header("x-api-key", &no_read)
        .send()
        .await
        .unwrap();
    assert_eq!(resp.status(), 403, "no-read key is denied");

    // ── DENY: a PIM-only key (mail=false) on a mail route → 403 (surface) ──────
    let pim_only = mint(&c, &server, &account_id, scope(&account_id, true, false)).await;
    let resp = c
        .get(format!("{server}/api/v1/messages"))
        .header("x-api-key", &pim_only)
        .send()
        .await
        .unwrap();
    assert_eq!(resp.status(), 403, "PIM-only key can't hit a mail route");

    // ── DENY: a key scoped to a DIFFERENT account → 403 (account selector) ─────
    let wrong_acct = mint(
        &c,
        &server,
        &account_id,
        scope("someone-else@example.org", true, true),
    )
    .await;
    let resp = c
        .get(format!("{server}/api/v1/messages"))
        .header("x-api-key", &wrong_acct)
        .send()
        .await
        .unwrap();
    assert_eq!(resp.status(), 403, "wrong-account key is denied");

    // ── DENY: an expired key → 401 ─────────────────────────────────────────────
    let mut expired = scope(&account_id, true, true);
    expired["expires_at"] = json!("2000-01-01T00:00:00Z");
    let expired_key = mint(&c, &server, &account_id, expired).await;
    let resp = c
        .get(format!("{server}/api/v1/messages"))
        .header("x-api-key", &expired_key)
        .send()
        .await
        .unwrap();
    assert_eq!(resp.status(), 401, "expired key is rejected");

    // ── The per-key IP allowlist, under the trusted-proxy model (t20 B1) ───────
    // `trust_loopback_proxy()` made this process trust a proxy on loopback, which is
    // where the test client connects from, so `X-Forwarded-For` is read here — and
    // read the way a proxy writes it, not the way a caller would like it read.
    let mut ip_scoped = scope(&account_id, true, true);
    ip_scoped["ip_allowlist"] = json!(["10.0.0.0/8"]);
    let ip_key = mint(&c, &server, &account_id, ip_scoped).await;

    // DENY: the proxy reports a client outside the allowlist → 403.
    let resp = c
        .get(format!("{server}/api/v1/messages"))
        .header("x-api-key", &ip_key)
        .header("x-forwarded-for", "8.8.8.8")
        .send()
        .await
        .unwrap();
    assert_eq!(
        resp.status(),
        403,
        "source IP outside the allowlist is denied"
    );

    // GRANT: the proxy reports a client inside the allowlist → 200.
    let resp = c
        .get(format!("{server}/api/v1/messages"))
        .header("x-api-key", &ip_key)
        .header("x-forwarded-for", "10.1.2.3")
        .send()
        .await
        .unwrap();
    assert_eq!(
        resp.status(),
        200,
        "source IP inside the allowlist is allowed"
    );

    // DENY (the spoof this test used to encode as expected): the client prepends a
    // hop naming an allowlisted address, and the proxy appends the address it really
    // saw. The right-to-left walk stops at that rightmost untrusted hop, so the
    // forged one is never reached and the key is refused.
    let resp = c
        .get(format!("{server}/api/v1/messages"))
        .header("x-api-key", &ip_key)
        .header("x-forwarded-for", "10.1.2.3, 8.8.8.8")
        .send()
        .await
        .unwrap();
    assert_eq!(
        resp.status(),
        403,
        "a forged left-hand X-Forwarded-For hop does not defeat the allowlist"
    );

    // ── DENY: over the per-key rate limit → 429 ────────────────────────────────
    let mut rl = scope(&account_id, true, true);
    rl["rate_limit"] = json!(1);
    let rl_key = mint(&c, &server, &account_id, rl).await;
    let first = c
        .get(format!("{server}/api/v1/messages"))
        .header("x-api-key", &rl_key)
        .send()
        .await
        .unwrap();
    assert_eq!(first.status(), 200, "first request within the rate limit");
    let second = c
        .get(format!("{server}/api/v1/messages"))
        .header("x-api-key", &rl_key)
        .send()
        .await
        .unwrap();
    assert_eq!(
        second.status(),
        429,
        "second request over the rate limit is 429"
    );

    // ── DENY: an unknown / malformed key → 401 ─────────────────────────────────
    let resp = c
        .get(format!("{server}/api/v1/messages"))
        .header("x-api-key", "mwk_deadbeef.notarealsecret")
        .send()
        .await
        .unwrap();
    assert_eq!(resp.status(), 401, "unknown key is rejected");

    // ── The cookie-only browser path is unchanged (no key → cookie session) ────
    let resp = c
        .get(format!("{server}/api/v1/messages?limit=5"))
        .send()
        .await
        .unwrap();
    assert_eq!(resp.status(), 200, "cookie-authed REST still works");
}

/// The MCP Streamable-HTTP transport is nested at `/mcp` in engine mode: a real
/// JSON-RPC `initialize` + `tools/list` round-trip returns the frozen 10-tool set.
#[tokio::test]
async fn mcp_streamable_http_is_wired() {
    let server = spawn_server(ServerMode::Engine, admin_v6()).await;
    let c = client();

    let init: Value = c
        .post(format!("{server}/mcp"))
        .json(&json!({ "jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {} }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(init["result"]["serverInfo"]["name"], json!("mailwoman-mcp"));

    let list: Value = c
        .post(format!("{server}/mcp"))
        .json(&json!({ "jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {} }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let tools = list["result"]["tools"].as_array().expect("tools array");
    let mut names: Vec<_> = tools.iter().map(|t| t["name"].as_str().unwrap()).collect();
    let mut expected = mw_mcp::ALL_TOOLS.map(|tool| tool.wire_name());
    names.sort_unstable();
    expected.sort_unstable();
    assert_eq!(names, expected);
    assert!(
        tools.iter().any(|t| t["name"] == json!("mail.send")),
        "mail.send is enumerated (gated at call time)"
    );
    // A read tool declares its output untrusted (prompt-injection posture).
    let search = tools
        .iter()
        .find(|t| t["name"] == json!("mail.search"))
        .unwrap();
    assert_eq!(search["_meta"]["untrustedOutput"], json!(true));
}
