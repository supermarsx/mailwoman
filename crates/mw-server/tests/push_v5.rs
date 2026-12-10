//! Integration tests for the V5 push relay + native bearer auth (plan §2.2/§2.3,
//! §3 e5). Exercised over loopback against the in-repo `mw-mock-jmap` upstream and
//! a fake Web Push endpoint — no live engine, no network, no Apple/Google infra.
//!
//! Covers the e5 acceptance:
//!   * native login returns a bearer token + a `/jmap/api` bearer request succeeds
//!     WHILE the cookie/browser path is byte-identical (both asserted);
//!   * a subscription round-trips (+ `/api/push/vapid` serves the public key);
//!   * client-supplied private/plaintext push endpoints are refused before dispatch;
//!   * CORS is OFF by default (the browser response has no `Access-Control-*`).

use std::net::SocketAddr;
use std::path::PathBuf;
use std::time::Duration;

use axum::Router;
use axum::body::Bytes;
use axum::extract::State;
use axum::http::{HeaderMap, StatusCode};
use axum::routing::post;
use serde_json::{Value, json};
use tokio::sync::mpsc;

use mw_engine::StateChange;
use mw_server::{AppConfig, HardeningConfig, PushHandle, build_app_with_push};

mod common;
use common::test_db;

const INDEX_HTML: &str = "<!doctype html><title>Mailwoman</title><div id=app>MW</div>";

/// A well-formed browser subscription: the base64url of a valid uncompressed P-256
/// public key (derived from a fixed valid scalar so it is deterministic) + a
/// 16-byte auth secret. The dispatcher must accept these to encrypt a wake.
fn sample_keys() -> (String, String) {
    use base64::Engine as _;
    use p256::elliptic_curve::sec1::ToSec1Point;
    let secret = p256::SecretKey::from_slice(&[0x11u8; 32]).unwrap();
    let point = secret.public_key().to_sec1_point(false);
    let b64 = base64::engine::general_purpose::URL_SAFE_NO_PAD;
    (b64.encode(point.as_bytes()), b64.encode([0x22u8; 16]))
}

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

async fn spawn_server() -> (String, SocketAddr, PushHandle) {
    spawn_server_hardening(HardeningConfig::default()).await
}
async fn spawn_server_hardening(hardening: HardeningConfig) -> (String, SocketAddr, PushHandle) {
    let base = test_db::unique_dir("mw-pushv5");
    let web_dir = base.join("web");
    std::fs::create_dir_all(&web_dir).unwrap();
    std::fs::write(web_dir.join("index.html"), INDEX_HTML).unwrap();

    let config = AppConfig {
        db_path: base.join("mw.db").to_string_lossy().into_owned(),
        server_key_hex: None,
        web_dir: Some(PathBuf::from(&web_dir)),
        cookie_secure: false,
        mode: mw_server::ServerMode::Proxy,
        hardening,
        security: mw_server::SecurityConfig {
            jmap_upstreams: mock_upstreams(),
            upstream_default: last_mock(),
            ..mw_server::SecurityConfig::default()
        },
    };
    let (app, push) = build_app_with_push(config).await.unwrap();
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });
    (format!("http://{addr}"), addr, push)
}

/// A fake Web Push endpoint that records the request it receives. Returns its full
/// URL + a receiver the test drains.
async fn spawn_fake_push() -> (String, mpsc::UnboundedReceiver<(HeaderMap, Vec<u8>)>) {
    let (tx, rx) = mpsc::unbounded_channel::<(HeaderMap, Vec<u8>)>();
    let app = Router::new().route("/wake", post(capture)).with_state(tx);
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });
    (format!("http://{addr}/wake"), rx)
}

async fn capture(
    State(tx): State<mpsc::UnboundedSender<(HeaderMap, Vec<u8>)>>,
    headers: HeaderMap,
    body: Bytes,
) -> StatusCode {
    let _ = tx.send((headers, body.to_vec()));
    StatusCode::CREATED
}

fn client() -> reqwest::Client {
    reqwest::Client::builder()
        .cookie_store(true)
        .build()
        .unwrap()
}

/// A client that does NOT keep cookies (proves the bearer path needs no cookie).
fn cookieless_client() -> reqwest::Client {
    reqwest::Client::builder().build().unwrap()
}

fn has_set_cookie(resp: &reqwest::Response, name: &str) -> bool {
    resp.headers()
        .get_all(reqwest::header::SET_COOKIE)
        .iter()
        .any(|v| v.to_str().unwrap_or_default().contains(&format!("{name}=")))
}

#[tokio::test]
async fn native_login_returns_bearer_and_cookie_path_is_byte_identical() {
    let _mock = spawn_mock().await;
    let (server, _addr, _push) = spawn_server().await;

    // ── Native login: bearer token in the body, NO cookies. ──
    let native = cookieless_client()
        .post(format!("{server}/api/login"))
        .json(&json!({
            "username": mw_mock_jmap::USER,
            "password": mw_mock_jmap::PASS,
            "clientType": "native",
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(native.status(), 200);
    assert!(
        !has_set_cookie(&native, "mw_session"),
        "native login must NOT set the session cookie"
    );
    let nbody: Value = native.json().await.unwrap();
    let token = nbody["token"]
        .as_str()
        .expect("native login returns a token");
    assert!(!token.is_empty());
    assert_eq!(nbody["accountId"], json!(mw_mock_jmap::ACCOUNT_ID));
    assert!(nbody.get("csrfToken").is_none(), "no CSRF token for bearer");

    // A bearer `/jmap/api` request succeeds with no cookie and no Origin/CSRF.
    let bearer = cookieless_client()
        .post(format!("{server}/jmap/api"))
        .header(reqwest::header::AUTHORIZATION, format!("Bearer {token}"))
        .json(&json!({ "using": ["urn:ietf:params:jmap:core"], "methodCalls": [] }))
        .send()
        .await
        .unwrap();
    assert_eq!(
        bearer.status(),
        200,
        "bearer /jmap/api must proxy successfully"
    );

    // A bogus bearer token is rejected.
    let bad = cookieless_client()
        .post(format!("{server}/jmap/api"))
        .header(reqwest::header::AUTHORIZATION, "Bearer not-a-real-token")
        .json(&json!({ "using": [], "methodCalls": [] }))
        .send()
        .await
        .unwrap();
    assert_eq!(bad.status(), 401, "unknown bearer token must be rejected");

    tokio::time::sleep(Duration::from_secs(4)).await; // independent login obeys configured cooldown
    // ── Browser login: byte-identical to before — sets the session + CSRF cookies,
    // returns a csrfToken, and NO bearer token. ──
    let browser = client()
        .post(format!("{server}/api/login"))
        .json(&json!({
            "username": mw_mock_jmap::USER,
            "password": mw_mock_jmap::PASS,
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(browser.status(), 200);
    assert!(
        has_set_cookie(&browser, "mw_session"),
        "browser login still sets the session cookie"
    );
    assert!(has_set_cookie(&browser, "mw_csrf"));
    let bbody: Value = browser.json().await.unwrap();
    assert!(bbody["csrfToken"].is_string());
    assert!(
        bbody.get("token").is_none(),
        "browser login mints no bearer"
    );
}

#[tokio::test]
async fn subscription_round_trips_and_vapid_public_is_served() {
    let mock = spawn_mock().await;
    let (server, _addr, _push) = spawn_server().await;
    let c = client();
    let authority = login_cookie(&c, &server, &mock).await;

    // VAPID public key is served (generated on first boot).
    let vapid: Value = c
        .get(format!("{server}/api/push/vapid"))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let public_key = vapid["publicKey"]
        .as_str()
        .expect("VAPID public key served");
    assert!(!public_key.is_empty());
    let (p256dh, auth) = sample_keys();

    // Subscribe → { id, vapidPublicKey }; the served key matches.
    let sub: Value = c
        .post(format!("{server}/api/push/subscribe"))
        .header("x-mailwoman-storage-authority", &authority)
        .json(&json!({
            "transport": "webpush",
            "endpoint": "https://push.example/abc",
            "keys": { "p256dh": p256dh, "auth": auth },
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert!(sub["id"].is_string());
    assert_eq!(sub["vapidPublicKey"].as_str(), Some(public_key));

    // Re-subscribing the same endpoint is idempotent (still succeeds).
    let resub = c
        .post(format!("{server}/api/push/subscribe"))
        .header("x-mailwoman-storage-authority", &authority)
        .json(&json!({
            "transport": "webpush",
            "endpoint": "https://push.example/abc",
            "keys": { "p256dh": p256dh, "auth": auth },
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(resub.status(), 200);

    // Unsubscribe by endpoint → 204.
    let unsub = c
        .post(format!("{server}/api/push/unsubscribe"))
        .header("x-mailwoman-storage-authority", &authority)
        .json(&json!({ "endpoint": "https://push.example/abc" }))
        .send()
        .await
        .unwrap();
    assert_eq!(unsub.status(), 204);
}

#[tokio::test]
async fn client_supplied_private_push_endpoint_never_receives_a_wake() {
    let mock = spawn_mock().await;
    let (server, _addr, push) = spawn_server().await;
    let (fake_endpoint, mut rx) = spawn_fake_push().await;
    let c = client();
    let authority = login_cookie(&c, &server, &mock).await;

    // Subscribe with the fake endpoint as the push target.
    let (p256dh, auth) = sample_keys();
    let resp = c
        .post(format!("{server}/api/push/subscribe"))
        .header("x-mailwoman-storage-authority", &authority)
        .json(&json!({
            "transport": "webpush",
            "endpoint": fake_endpoint,
            "keys": { "p256dh": p256dh, "auth": auth },
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(resp.status(), 400);

    // Simulate the engine broadcasting a change for the subscribed account.
    push.send(StateChange {
        account_id: mw_mock_jmap::ACCOUNT_ID.to_string(),
        email: "42".into(),
        mailbox: "3".into(),
        submission: "1".into(),
        thread: "42".into(),
        crypto_key: "0".into(),
        mail_rule: "0".into(),
    });

    assert!(
        tokio::time::timeout(Duration::from_millis(250), rx.recv())
            .await
            .is_err(),
        "no request may reach a client-supplied private endpoint"
    );
}

#[tokio::test]
async fn cors_answers_only_the_native_shell_origins() {
    let (server, _addr, _push) = spawn_server().await;
    let c = client();

    // No CORS headers on a plain response…
    let resp = c.get(format!("{server}/healthz")).send().await.unwrap();
    assert!(
        resp.headers()
            .get(reqwest::header::ACCESS_CONTROL_ALLOW_ORIGIN)
            .is_none(),
        "browser deployments must see no Access-Control-Allow-Origin"
    );

    // …nor for a web page's origin…
    let resp = c
        .get(format!("{server}/healthz"))
        .header(reqwest::header::ORIGIN, "https://evil.example")
        .send()
        .await
        .unwrap();
    assert!(
        resp.headers()
            .get(reqwest::header::ACCESS_CONTROL_ALLOW_ORIGIN)
            .is_none()
    );

    // …but a Tauri shell origin is answered with no `MW_NATIVE_ORIGINS` set (t31
    // D10: the fixed Tauri origins are native origins by default).
    let resp = c
        .get(format!("{server}/healthz"))
        .header(reqwest::header::ORIGIN, "tauri://localhost")
        .send()
        .await
        .unwrap();
    assert_eq!(
        resp.headers()
            .get(reqwest::header::ACCESS_CONTROL_ALLOW_ORIGIN)
            .and_then(|v| v.to_str().ok()),
        Some("tauri://localhost")
    );
}

// ── helpers ────────────────────────────────────────────────────────────────

/// Log in (browser/cookie path) so the reqwest cookie jar carries the session.
/// Returns the login's storage authority, which personal-settings and push
/// subscription writes carry (0a11b581).
async fn login_cookie(c: &reqwest::Client, server: &str, _mock: &str) -> String {
    let resp = c
        .post(format!("{server}/api/login"))
        .json(&json!({
            "username": mw_mock_jmap::USER,
            "password": mw_mock_jmap::PASS,
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(resp.status(), 200, "login should succeed");
    // A personal-settings write carries the login's storage authority (0a11b581).
    let login: Value = resp.json().await.unwrap();
    let authority = login["storageAuthority"]
        .as_str()
        .expect("login names a storageAuthority");
    let saved=c.put(format!("{server}/api/account/notifications")).header("x-mailwoman-storage-authority", authority).json(&json!({"enabled":true,"rules":[],"quietHours":{"enabled":false,"start":"22:00","end":"07:00","timezone":"UTC"}})).send().await.unwrap();
    assert_eq!(saved.status(), 200, "explicit account notification opt-in");
    authority.to_string()
}

#[tokio::test]
async fn websocket_actions_reuse_csrf_and_verified_account_fences() {
    use futures_util::{SinkExt, StreamExt};
    use tokio_tungstenite::tungstenite::{Message, client::IntoClientRequest};
    let _mock = spawn_mock().await;
    let (server, _, _) = spawn_server_hardening(HardeningConfig {
        csrf_strict: true,
        ..HardeningConfig::default()
    })
    .await;
    let c = client();
    let response = c
        .post(format!("{server}/api/login"))
        .json(&json!({"username":mw_mock_jmap::USER,"password":mw_mock_jmap::PASS}))
        .send()
        .await
        .unwrap();
    assert_eq!(response.status(), 200);
    let cookies = response
        .headers()
        .get_all("set-cookie")
        .iter()
        .map(|header| {
            header
                .to_str()
                .unwrap()
                .split(';')
                .next()
                .unwrap()
                .to_string()
        })
        .collect::<Vec<_>>();
    let csrf = cookies
        .iter()
        .find_map(|cookie| cookie.strip_prefix("mw_csrf="))
        .unwrap()
        .to_string();
    let me: Value = response.json().await.unwrap();
    let request = server.replacen("http://", "ws://", 1).to_string() + "/jmap/actions";
    let mut request = request.into_client_request().unwrap();
    request
        .headers_mut()
        .insert("cookie", cookies.join("; ").parse().unwrap());
    request
        .headers_mut()
        .insert("origin", server.parse().unwrap());
    let foreign = server.replacen("http://", "ws://", 1).to_string() + "/jmap/actions";
    let mut foreign = foreign.into_client_request().unwrap();
    *foreign.headers_mut() = request.headers().clone();
    foreign
        .headers_mut()
        .insert("origin", "https://foreign.invalid".parse().unwrap());
    match tokio_tungstenite::connect_async(foreign).await {
        Err(tokio_tungstenite::tungstenite::Error::Http(response)) => {
            assert_eq!(response.status().as_u16(), 403)
        }
        _ => panic!("cross-origin action socket must not upgrade"),
    };
    let (mut ws, _) = tokio_tungstenite::connect_async(request).await.unwrap();
    let ready: Value =
        serde_json::from_str(ws.next().await.unwrap().unwrap().to_text().unwrap()).unwrap();
    assert_eq!(ready["type"], "ready");
    let body = json!({"using":[],"methodCalls":[["Core/echo",{"value":"ws"},"echo"]]}).to_string();
    ws.send(Message::Text(json!({"id":"csrf","method":"POST","path":"/jmap/api","headers":{"content-type":"application/json"},"body":body}).to_string().into())).await.unwrap();
    let refusal: Value =
        serde_json::from_str(ws.next().await.unwrap().unwrap().to_text().unwrap()).unwrap();
    assert_eq!(refusal["status"], 403, "WS must not bypass CSRF: {refusal}");
    let headers = json!({"content-type":"application/json","x-csrf-token":csrf,"x-mailwoman-account":me["accountId"],"x-mailwoman-storage-authority":me["storageAuthority"]});
    let status_body = json!({"accountId":me["accountId"]});
    let mut without_csrf = headers.clone();
    without_csrf.as_object_mut().unwrap().remove("x-csrf-token");
    let cases = [
        ("status", &headers, &status_body, 200),
        ("status-csrf", &without_csrf, &status_body, 403),
        (
            "status-account",
            &headers,
            &json!({"accountId":"another-account"}),
            409,
        ),
    ];
    for (id, request_headers, body, expected) in cases {
        ws.send(Message::Text(
            json!({"id":id,"method":"POST","path":"/api/mail/status","headers":request_headers,"body":body.to_string()})
                .to_string()
                .into(),
        ))
        .await
        .unwrap();
        let reply: Value =
            serde_json::from_str(ws.next().await.unwrap().unwrap().to_text().unwrap()).unwrap();
        assert_eq!(reply["status"], expected, "mail status through WS: {reply}");
        if expected == 200 {
            let status: Value = serde_json::from_str(reply["body"].as_str().unwrap()).unwrap();
            assert_eq!(status["accountId"], me["accountId"]);
        }
    }
    ws.send(Message::Text(json!({"id":"save","method":"PUT","path":"/api/settings/notifications.incoming.toast","headers":headers,"body":json!({"value":false}).to_string()}).to_string().into())).await.unwrap();
    let saved: Value =
        serde_json::from_str(ws.next().await.unwrap().unwrap().to_text().unwrap()).unwrap();
    assert_eq!(
        saved["status"], 200,
        "normal policy route must execute: {saved}"
    );
    let read: Value = c
        .get(format!("{server}/api/settings"))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(
        read["settings"]["notifications.incoming.toast"]["value"],
        false
    );
    // A real JMAP move uses the same channel and can be read back over HTTP.
    let queried:Value=c.post(format!("{server}/jmap/api")).header("x-csrf-token",&csrf).json(&json!({"using":["urn:ietf:params:jmap:mail"],"methodCalls":[["Email/query",{"accountId":mw_mock_jmap::ACCOUNT_ID,"limit":1},"q"]]})).send().await.unwrap().json().await.unwrap();
    let email = queried["methodResponses"][0][1]["ids"][0].as_str().unwrap();
    let move_body=json!({"using":["urn:ietf:params:jmap:mail"],"methodCalls":[["Email/set",{"accountId":mw_mock_jmap::ACCOUNT_ID,"update":{email:{"mailboxIds":{"mb-sent":true}}}},"move"]]}).to_string();
    ws.send(Message::Text(
        json!({"id":"move","method":"POST","path":"/jmap/api","headers":headers,"body":move_body})
            .to_string()
            .into(),
    ))
    .await
    .unwrap();
    let moved: Value =
        serde_json::from_str(ws.next().await.unwrap().unwrap().to_text().unwrap()).unwrap();
    assert_eq!(moved["status"], 200, "JMAP move route: {moved}");
    let read:Value=c.post(format!("{server}/jmap/api")).header("x-csrf-token",&csrf).json(&json!({"using":["urn:ietf:params:jmap:mail"],"methodCalls":[["Email/get",{"accountId":mw_mock_jmap::ACCOUNT_ID,"ids":[email]},"get"]]})).send().await.unwrap().json().await.unwrap();
    assert_eq!(
        read["methodResponses"][0][1]["list"][0]["mailboxIds"]["mb-sent"], true,
        "WS action must actually move the message"
    );
    // Bounded concurrent requests are correlated independently, including JSON reads.
    for index in 0..8 {
        ws.send(Message::Text(json!({"id":format!("read-{index}"),"method":"GET","path":"/api/account/preferences","headers":headers}).to_string().into())).await.unwrap();
    }
    let mut seen = std::collections::HashSet::new();
    for _ in 0..8 {
        let reply: Value =
            serde_json::from_str(ws.next().await.unwrap().unwrap().to_text().unwrap()).unwrap();
        assert_eq!(
            reply["status"], 200,
            "account JSON reads use the guarded socket: {reply}"
        );
        assert!(seen.insert(reply["id"].as_str().unwrap().to_string()));
    }
    let mut wrong = headers;
    wrong["x-mailwoman-storage-authority"] = json!("msa1_wrong_account_authority");
    ws.send(Message::Text(json!({"id":"wrong","method":"PUT","path":"/api/settings/notifications.incoming.toast","headers":wrong,"body":json!({"value":true}).to_string()}).to_string().into())).await.unwrap();
    let fenced: Value =
        serde_json::from_str(ws.next().await.unwrap().unwrap().to_text().unwrap()).unwrap();
    assert!(
        matches!(fenced["status"].as_u64(), Some(403 | 409)),
        "wrong authority must be refused: {fenced}"
    );
    ws.close(None).await.unwrap();
}

#[tokio::test]
async fn proxy_compose_exposes_saved_profiles_without_granting_sending_authority() {
    let mock = spawn_mock().await;
    let (server, _, _) = spawn_server().await;
    let c = client();
    let authority = login_cookie(&c, &server, &mock).await;
    for signature in [
        json!({"name":"work","body":"Work fallback","html":"<strong>Work signature</strong>","format":"rich","text":"Work plain text","isDefault":false}),
        json!({"name":"reply","body":"Short reply","isDefault":false}),
    ] {
        let saved = c
            .post(format!("{server}/api/account/signatures"))
            .header("x-mailwoman-storage-authority", &authority)
            .json(&signature)
            .send()
            .await
            .unwrap();
        assert_eq!(
            saved.status(),
            200,
            "signature save: {:?}",
            saved.text().await
        );
    }
    let save_profile = async |profile: Value| {
        let saved = c
            .post(format!("{server}/api/account/identities"))
            .header("x-mailwoman-storage-authority", &authority)
            .json(&profile)
            .send()
            .await
            .unwrap();
        let status = saved.status();
        let body: Value = saved.json().await.unwrap();
        assert_eq!(status, 200, "identity save: {body}");
        body["id"].as_str().unwrap().to_owned()
    };
    let local_id =
        save_profile(json!({"email":"elsewhere@example.test","name":"Local only"})).await;
    let identities = json!({"using":["urn:ietf:params:jmap:core","urn:ietf:params:jmap:submission"],"methodCalls":[["Identity/get",{"accountId":mw_mock_jmap::ACCOUNT_ID,"ids":null},"i"]]});
    let fallback: Value = c
        .post(format!("{server}/jmap/api"))
        .header("x-mailwoman-identity-profile", "compose-v2")
        .json(&identities)
        .send()
        .await
        .unwrap()
        .error_for_status()
        .unwrap()
        .json()
        .await
        .unwrap();
    let fallback = fallback["methodResponses"][0][1]["list"]
        .as_array()
        .unwrap();
    assert_eq!(fallback.len(), 2);
    assert!(
        fallback
            .iter()
            .any(|row| row["id"] == "ident-1" && row["submissionIdentityId"] == "ident-1")
    );
    let work_id = save_profile(json!({
        "email":mw_mock_jmap::USER.to_uppercase(),
        "name":"Updated sender",
        "isDefault":true,
        "replyTo":"team@example.test",
        "organization":"Example Team",
        "signatureName":"work",
        "replySignatureName":"reply"
    }))
    .await;
    let variant_id = save_profile(json!({
        "email":mw_mock_jmap::USER,
        "name":"Personal sender",
        "variantOf":work_id,
        "label":"Personal",
        "replySignatureName":""
    }))
    .await;
    for profile_header in [None, Some("compose"), Some("compose-v2")] {
        let mut read = c.post(format!("{server}/jmap/api")).json(&identities);
        if let Some(header) = profile_header {
            read = read.header("x-mailwoman-identity-profile", header);
        }
        let response = read.send().await.unwrap();
        assert_eq!(response.status(), 200);
        let response: Value = response.json().await.unwrap();
        let list = response["methodResponses"][0][1]["list"]
            .as_array()
            .unwrap();
        if profile_header == Some("compose-v2") {
            assert_eq!(list.len(), 3);
            let profile = |id: &str| list.iter().find(|row| row["id"] == id).unwrap();
            let work = profile(&work_id);
            assert_eq!(work["name"], "Updated sender");
            assert_eq!(work["isDefault"], true);
            assert_eq!(work["submissionIdentityId"], "ident-1");
            assert_eq!(work["signatureHtml"], "<strong>Work signature</strong>");
            assert_eq!(work["signatureText"], "Work plain text");
            assert_eq!(work["signatureFormat"], "rich");
            assert_eq!(work["replySignatureText"], "Short reply");
            assert_eq!(work["organization"], "Example Team");
            let variant = profile(&variant_id);
            assert_eq!(variant["label"], "Personal");
            assert_eq!(variant["variantOf"], work_id.as_str());
            assert_eq!(variant["submissionIdentityId"], "ident-1");
            assert_eq!(variant["replyTo"], "team@example.test");
            assert_eq!(variant["signatureText"], work["signatureText"]);
            assert_eq!(variant.get("replySignatureText"), Some(&Value::Null));
            let local = profile(&local_id);
            assert_eq!(local["name"], "Local only");
            assert_eq!(local.get("submissionIdentityId"), Some(&Value::Null));
        } else {
            assert_eq!(list.len(), 1);
            assert_eq!(list[0]["id"], "ident-1");
            assert_eq!(list[0]["email"], mw_mock_jmap::USER);
            if profile_header == Some("compose") {
                assert_eq!(list[0]["name"], "Updated sender");
                assert_eq!(list[0]["isDefault"], true);
                assert_ne!(list[0]["signatureHtml"], "<strong>Work signature</strong>");
            } else {
                assert_ne!(list[0]["name"], "Updated sender");
                assert!(list[0].get("isDefault").is_none());
            }
            assert!(list[0].get("submissionIdentityId").is_none());
        }
    }
    let unauthorized = c
        .post(format!("{server}/api/account/sender/resolve"))
        .header("x-mailwoman-storage-authority", &authority)
        .json(&json!({"email":"elsewhere@example.test"}))
        .send()
        .await
        .unwrap();
    assert_eq!(unauthorized.status(), 403);
    assert_eq!(
        unauthorized.json::<Value>().await.unwrap()["code"],
        "forbiddenFrom"
    );
    let wrong_authority = c
        .post(format!("{server}/jmap/api"))
        .header("x-mailwoman-identity-profile", "compose-v2")
        .header(
            "x-mailwoman-storage-authority",
            "msa1_wrong_account_authority",
        )
        .json(&identities)
        .send()
        .await
        .unwrap();
    if wrong_authority.status().is_success() {
        let body: Value = wrong_authority.json().await.unwrap();
        assert_eq!(body["methodResponses"][0][0], "error");
        assert_eq!(body["methodResponses"][0][1]["type"], "serverFail");
    } else {
        assert!(matches!(wrong_authority.status().as_u16(), 403 | 409));
    }
}
