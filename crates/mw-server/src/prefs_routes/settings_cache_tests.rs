//! t135: the per-account settings cache, over the production router where a
//! route is involved. "Two processes" are two AppStates with their own Store,
//! publication worker and mirror on one database (`pg_tests::Fixture`); the
//! PostgreSQL legs run only with `MW_TEST_PG`.
use super::*;
use crate::request_inputs::snapshot::{
    Mode,
    pg_tests::{self as pg, BOUND, CHROME, Fixture, HOME, Node, OFF, SHORT},
    test_control as snap,
};
use axum::body::to_bytes;
use axum::http::{HeaderMap, Request};
use serde_json::{Value, json};
use std::net::SocketAddr;
use std::time::Duration;
use tower::ServiceExt;

struct Reply {
    status: StatusCode,
    headers: HeaderMap,
    body: Vec<u8>,
    reads: u64,
}
impl Reply {
    fn json(&self) -> Value {
        serde_json::from_slice(&self.body).unwrap_or(Value::Null)
    }
    fn etag(&self) -> String {
        self.headers["etag"].to_str().unwrap().to_owned()
    }
}

async fn call(node: &Node, request: Request<axum::body::Body>, mode: Mode) -> Reply {
    let (response, sql) = mw_store::pool_telemetry::measure_queries(snap::with_mode(
        mode,
        node.router.clone().oneshot(request),
    ))
    .await;
    let response = response.unwrap();
    let status = response.status();
    let headers = response.headers().clone();
    let body = to_bytes(response.into_body(), 1024 * 1024)
        .await
        .unwrap()
        .to_vec();
    Reply {
        status,
        headers,
        body,
        reads: sql.read.calls,
    }
}

fn get(session: &str, uri: &str, if_none_match: Option<&str>) -> Request<axum::body::Body> {
    let mut builder = Request::builder()
        .method("GET")
        .uri(uri)
        .header("host", "localhost")
        .header("origin", "http://localhost")
        .header("user-agent", CHROME)
        .header("cookie", format!("mw_session={session}"));
    if let Some(tag) = if_none_match {
        builder = builder.header("if-none-match", tag);
    }
    let mut request = builder.body(axum::body::Body::empty()).unwrap();
    request.extensions_mut().insert(axum::extract::ConnectInfo(
        HOME.parse::<SocketAddr>().unwrap(),
    ));
    request
}

fn put(
    store: &Store,
    session: &str,
    uri: &str,
    authority: &str,
    if_match: &str,
    body: Value,
) -> Request<axum::body::Body> {
    let csrf = store.session_csrf_token(session);
    let mut request = Request::builder()
        .method("PUT")
        .uri(uri)
        .header("host", "localhost")
        .header("origin", "http://localhost")
        .header("user-agent", CHROME)
        .header("content-type", "application/json")
        .header("cookie", format!("mw_session={session}; mw_csrf={csrf}"))
        .header("x-csrf-token", csrf)
        .header(personal_storage::AUTHORITY_HEADER, authority)
        .header("if-match", if_match)
        .body(axum::body::Body::from(body.to_string()))
        .unwrap();
    request.extensions_mut().insert(axum::extract::ConnectInfo(
        HOME.parse::<SocketAddr>().unwrap(),
    ));
    request
}

const PREFS: &str = "/api/account/preferences";

fn prefs(preset: &str) -> Value {
    json!({"version":1,"preferences":{"keyboardPreset":preset}})
}

fn customization_uri(account: &str) -> String {
    format!("/api/account/appearance/customization?accountId={account}")
}

async fn authority(store: &Store, session: &str) -> String {
    store
        .session_storage_authority(session)
        .await
        .unwrap()
        .expect("verified storage authority")
}

/// Bounded GETs on `node` until one is answered from memory.
async fn until_memory(node: &Node, request: impl Fn() -> Request<axum::body::Body>) -> Reply {
    for _ in 0..400 {
        let before = node.state.settings_cache.counts().0;
        let reply = call(node, request(), SHORT).await;
        assert_eq!(
            reply.status,
            StatusCode::OK,
            "{}",
            String::from_utf8_lossy(&reply.body)
        );
        if node.state.settings_cache.counts().0 > before {
            return reply;
        }
        tokio::time::sleep(Duration::from_millis(5)).await;
    }
    panic!("the settings cache never answered from memory");
}

/// A second account and session on the fixture's database.
async fn second_session(f: &Fixture) -> String {
    use mw_store::{AccountKind, Credentials, NewAccount};
    let user = format!(
        "q{}@t49pg-snapshot.test",
        &uuid::Uuid::new_v4().simple().to_string()[..12]
    );
    let credentials = Credentials {
        username: user.clone(),
        password: "fixture-secret-never-log".into(),
    };
    let account = f
        .writer
        .create_account(
            &NewAccount {
                kind: AccountKind::Imap,
                host: "127.0.0.1",
                port: 9,
                tls: "starttls",
                username: &user,
                sync_policy_json: "{}",
            },
            &credentials,
        )
        .await
        .unwrap();
    f.writer
        .remember_account_names(&account, &[user.as_str()])
        .await
        .unwrap();
    let session = f
        .writer
        .create_session(&account, &user, "engine", "engine", &credentials)
        .await
        .unwrap();
    f.writer
        .set_session_authentication(&session, "password")
        .await
        .unwrap();
    f.writer
        .bind_verified_primary(
            &session,
            mw_store::identity_principal::VerifiedPrimary {
                account_id: &account,
                kind: "mailbox",
                authority: "fixture-native",
                subject: &user,
            },
            chrono::Utc::now().timestamp(),
        )
        .await
        .unwrap()
        .unwrap();
    f.writer.touch_session(&session).await.unwrap();
    session
}

/// `DELETE` of one settings row on a connection of its own (no Store API).
async fn raw_delete(f: &Fixture, key: &str) {
    use sqlx::Connection;
    if f.writer.uses_sqlite() {
        let options = sqlx::sqlite::SqliteConnectOptions::new().filename(&f.url);
        let mut conn = sqlx::SqliteConnection::connect_with(&options)
            .await
            .unwrap();
        sqlx::query("DELETE FROM settings WHERE key = ?1")
            .bind(key)
            .execute(&mut conn)
            .await
            .unwrap();
        conn.close().await.unwrap();
    } else {
        assert!(!key.contains('\''));
        assert_eq!(
            f.pg(&format!("DELETE FROM settings WHERE key = '{key}'"))
                .await,
            1
        );
    }
}

// ---------------------------------------------------------------------------
// Account preferences: memory answers, local invalidation, 304
// ---------------------------------------------------------------------------

async fn preferences_memory_put_and_304(url: String) {
    let f = Fixture::new(url).await;
    let authority = authority(&f.writer, &f.session).await;
    f.ready(&f.b, SHORT).await;
    let mirror = f.mirror(&f.b).await;
    let first = call(&f.b, get(&f.session, PREFS, None), SHORT).await;
    assert_eq!(first.status, StatusCode::OK);
    assert_eq!(first.json(), json!({"version":1,"preferences":{}}));
    assert_eq!(first.etag(), "\"0\"");
    assert_eq!(first.headers["cache-control"], "private, no-store");
    let hit = until_memory(&f.b, || get(&f.session, PREFS, None)).await;
    assert_eq!(
        (hit.json(), hit.etag()),
        (first.json(), first.etag()),
        "same answer from memory"
    );
    // A memory answer reads nothing; without the mirror the row is read.
    let key = personal_storage::key("ui-preferences", &authority);
    let cache = &f.b.state.settings_cache;
    let (answer, sql) = mw_store::pool_telemetry::measure_queries(cache.load(
        Some(&mirror),
        &f.b.state.store,
        &key,
        ui_preferences::encode,
    ))
    .await;
    assert_eq!(
        (answer.unwrap().unwrap().1, sql.read.calls),
        (Source::Memory, 0)
    );
    let (answer, sql) = mw_store::pool_telemetry::measure_queries(cache.load(
        None,
        &f.b.state.store,
        &key,
        ui_preferences::encode,
    ))
    .await;
    assert_eq!(
        (answer.unwrap().unwrap().1, sql.read.calls),
        (Source::Revalidated, 1)
    );
    // Whole-request statements (the request path is t121-p2-e2's), for the log.
    let fresh = call(&f.b, get(&f.session, PREFS, None), OFF).await;
    eprintln!(
        "{}",
        json!({"kind":"t135-preferences-reads","memory":hit.reads,"off":fresh.reads})
    );

    // A write through this process is seen by the next read at once.
    let saved = call(
        &f.b,
        put(
            &f.writer,
            &f.session,
            PREFS,
            &authority,
            "\"0\"",
            prefs("vim"),
        ),
        SHORT,
    )
    .await;
    assert_eq!(
        saved.status,
        StatusCode::OK,
        "{}",
        String::from_utf8_lossy(&saved.body)
    );
    let tag = saved.etag();
    assert_ne!(tag, "\"0\"");
    let after = call(&f.b, get(&f.session, PREFS, None), SHORT).await;
    assert_eq!(after.json()["preferences"]["keyboardPreset"], "vim");
    assert_eq!(after.etag(), tag);

    // Conditional reads: 304 without a body for the current revision (also
    // from memory, also as a list or weak), 200 for an older one.
    until_memory(&f.b, || get(&f.session, PREFS, None)).await;
    for candidate in [tag.clone(), format!("\"x\", W/{tag}")] {
        let not_modified = call(&f.b, get(&f.session, PREFS, Some(&candidate)), SHORT).await;
        assert_eq!(not_modified.status, StatusCode::NOT_MODIFIED);
        assert!(not_modified.body.is_empty());
        assert_eq!(not_modified.etag(), tag);
        assert_eq!(not_modified.headers["cache-control"], "private, no-store");
    }
    let stale = call(&f.b, get(&f.session, PREFS, Some("\"0\"")), SHORT).await;
    assert_eq!(stale.status, StatusCode::OK);
    assert_eq!(stale.json()["preferences"]["keyboardPreset"], "vim");
    // Off mode (no mirror): the row is read, the answer is the same, and 304
    // still works.
    let off = call(&f.b, get(&f.session, PREFS, Some(&tag)), OFF).await;
    assert_eq!(off.status, StatusCode::NOT_MODIFIED);
}

#[test]
fn sqlite_preferences_memory_put_and_304() {
    pg::run(|| async { preferences_memory_put_and_304(pg::sqlite_db()).await });
}

#[test]
fn postgres_preferences_memory_put_and_304() {
    let Some(dsn) = pg::pg_dsn() else { return };
    pg::run(move || async move { preferences_memory_put_and_304(pg::pg_schema(&dsn).await).await });
}

// ---------------------------------------------------------------------------
// Cross-process: a write through A, and a raw SQL write, reach B's memory
// within the mirror bound
// ---------------------------------------------------------------------------

async fn cross_process(url: String) {
    let f = Fixture::new(url).await;
    let authority = authority(&f.writer, &f.session).await;
    for node in [&f.a, &f.b] {
        f.ready(node, SHORT).await;
        f.mirror(node).await;
    }
    let base = call(&f.a, get(&f.session, PREFS, None), SHORT).await;
    assert_eq!(base.status, StatusCode::OK);
    until_memory(&f.b, || get(&f.session, PREFS, None)).await;
    // Through A's router.
    let saved = call(
        &f.a,
        put(
            &f.writer,
            &f.session,
            PREFS,
            &authority,
            &base.etag(),
            prefs("gmail"),
        ),
        SHORT,
    )
    .await;
    assert_eq!(
        saved.status,
        StatusCode::OK,
        "{}",
        String::from_utf8_lossy(&saved.body)
    );
    tokio::time::sleep(BOUND + Duration::from_millis(20)).await;
    let seen = call(&f.b, get(&f.session, PREFS, None), SHORT).await;
    assert_eq!(
        seen.json()["preferences"]["keyboardPreset"],
        "gmail",
        "B sees A's write within the bound"
    );
    assert_eq!(seen.etag(), saved.etag());
    // B keeps answering from memory afterwards (the new document).
    let hit = until_memory(&f.b, || get(&f.session, PREFS, None)).await;
    assert_eq!(hit.json()["preferences"]["keyboardPreset"], "gmail");
    // A raw write (another Store, no route, no Rust-side invalidation): the
    // 0141 trigger logs it.
    let key = personal_storage::key("ui-preferences", &authority);
    let raw = f.writer.get_setting(&key).await.unwrap().unwrap();
    let mut stored: Value = serde_json::from_str(&raw).unwrap();
    stored["document"]["preferences"]["keyboardPreset"] = json!("outlook");
    stored["revision"] = json!("feedfeedfeedfeedfeedfeedfeedfeed");
    assert!(
        f.writer
            .compare_and_set_setting(&key, Some(&raw), &stored.to_string())
            .await
            .unwrap()
    );
    tokio::time::sleep(BOUND + Duration::from_millis(20)).await;
    for node in [&f.a, &f.b] {
        let seen = call(node, get(&f.session, PREFS, None), SHORT).await;
        assert_eq!(
            seen.json()["preferences"]["keyboardPreset"],
            "outlook",
            "raw write seen within the bound"
        );
        assert_eq!(seen.etag(), "\"feedfeedfeedfeedfeedfeedfeedfeed\"");
    }
    // A delete of the row (erasure) is logged as well.
    until_memory(&f.b, || get(&f.session, PREFS, None)).await;
    raw_delete(&f, &key).await;
    tokio::time::sleep(BOUND + Duration::from_millis(20)).await;
    let gone = call(&f.b, get(&f.session, PREFS, None), SHORT).await;
    assert_eq!(
        (gone.json(), gone.etag()),
        (json!({"version":1,"preferences":{}}), "\"0\"".to_owned())
    );
}

#[test]
fn sqlite_a_write_in_one_appstate_reaches_the_other_within_the_bound() {
    pg::run(|| async { cross_process(pg::sqlite_db()).await });
}

#[test]
fn postgres_a_write_in_one_appstate_reaches_the_other_within_the_bound() {
    let Some(dsn) = pg::pg_dsn() else { return };
    pg::run(move || async move { cross_process(pg::pg_schema(&dsn).await).await });
}

// ---------------------------------------------------------------------------
// The data-subject objection write (dsr): a new revision and invalidation
// ---------------------------------------------------------------------------

#[test]
fn sqlite_an_analytics_objection_invalidates_and_moves_the_revision() {
    pg::run(|| async {
        let f = Fixture::new(pg::sqlite_db()).await;
        let authority = authority(&f.writer, &f.session).await;
        f.ready(&f.b, SHORT).await;
        f.mirror(&f.b).await;
        let consent = json!({"version":1,"preferences":{"analyticsConsent":true}});
        let saved = call(
            &f.b,
            put(&f.writer, &f.session, PREFS, &authority, "\"0\"", consent),
            SHORT,
        )
        .await;
        assert_eq!(
            saved.status,
            StatusCode::OK,
            "{}",
            String::from_utf8_lossy(&saved.body)
        );
        let held = until_memory(&f.b, || get(&f.session, PREFS, None)).await;
        assert_eq!(held.json()["preferences"]["analyticsConsent"], true);
        assert!(crate::dsr::switch_off_analytics_preference(&f.b.state, &authority, false).await);
        let after = call(&f.b, get(&f.session, PREFS, Some(&held.etag())), SHORT).await;
        assert_eq!(
            after.status,
            StatusCode::OK,
            "the old revision is no longer current"
        );
        assert_eq!(after.json()["preferences"]["analyticsConsent"], false);
        assert_ne!(after.etag(), held.etag());
        // A device still holding the old revision cannot write the consent back.
        let replay = json!({"version":1,"preferences":{"analyticsConsent":true}});
        let refused = call(
            &f.b,
            put(
                &f.writer,
                &f.session,
                PREFS,
                &authority,
                &held.etag(),
                replay,
            ),
            SHORT,
        )
        .await;
        assert_eq!(refused.status, StatusCode::PRECONDITION_FAILED);
    });
}

// ---------------------------------------------------------------------------
// Isolation: two accounts on one AppState never see each other's documents
// ---------------------------------------------------------------------------

#[test]
fn sqlite_two_accounts_on_one_appstate_get_their_own_documents() {
    pg::run(|| async {
        let f = Fixture::new(pg::sqlite_db()).await;
        let other = second_session(&f).await;
        let (mine, theirs) = (
            authority(&f.writer, &f.session).await,
            authority(&f.writer, &other).await,
        );
        assert_ne!(mine, theirs);
        f.ready(&f.b, SHORT).await;
        f.mirror(&f.b).await;
        for (session, owner, preset) in [(&f.session, &mine, "vim"), (&other, &theirs, "gmail")] {
            let saved = call(
                &f.b,
                put(&f.writer, session, PREFS, owner, "\"0\"", prefs(preset)),
                SHORT,
            )
            .await;
            assert_eq!(
                saved.status,
                StatusCode::OK,
                "{}",
                String::from_utf8_lossy(&saved.body)
            );
        }
        for _ in 0..3 {
            for (session, preset) in [(&f.session, "vim"), (&other, "gmail")] {
                let reply = until_memory(&f.b, || get(session, PREFS, None)).await;
                assert_eq!(reply.json()["preferences"]["keyboardPreset"], preset);
            }
        }
        // A tag of one account's document is not current for the other's.
        let mine_tag = call(&f.b, get(&f.session, PREFS, None), SHORT).await.etag();
        let crossed = call(&f.b, get(&other, PREFS, Some(&mine_tag)), SHORT).await;
        assert_eq!(crossed.status, StatusCode::OK);
        assert_eq!(crossed.json()["preferences"]["keyboardPreset"], "gmail");
        // The storage authority header of another account is refused, cache or not.
        let mut request = get(&f.session, PREFS, None);
        request
            .headers_mut()
            .insert(personal_storage::AUTHORITY_HEADER, theirs.parse().unwrap());
        assert_eq!(
            call(&f.b, request, SHORT).await.status,
            StatusCode::CONFLICT
        );
    });
}

// ---------------------------------------------------------------------------
// Appearance customization: memory, 304 per answer, If-Match on the document
// ---------------------------------------------------------------------------

async fn customization(url: String) {
    let f = Fixture::new(url).await;
    let authority = authority(&f.writer, &f.session).await;
    let uri = customization_uri(&f.account);
    f.ready(&f.b, SHORT).await;
    f.mirror(&f.b).await;
    let first = call(&f.b, get(&f.session, &uri, None), SHORT).await;
    assert_eq!(
        first.status,
        StatusCode::OK,
        "{}",
        String::from_utf8_lossy(&first.body)
    );
    assert_eq!(
        first.json()["document"],
        json!({"version":1,"css":"","script":""})
    );
    assert_eq!(first.json()["storageAuthority"], authority.as_str());
    let tag = first.etag();
    let hit = until_memory(&f.b, || get(&f.session, &uri, None)).await;
    assert_eq!((hit.json(), hit.etag()), (first.json(), tag.clone()));
    let not_modified = call(&f.b, get(&f.session, &uri, Some(&tag)), SHORT).await;
    assert_eq!(not_modified.status, StatusCode::NOT_MODIFIED);
    assert!(not_modified.body.is_empty());
    // The answer's tag is accepted as If-Match (its document part).
    let document = json!({"version":1,"css":"body{color:red}","script":""});
    let body = json!({"ownerId": f.account, "document": document});
    let saved = call(
        &f.b,
        put(&f.writer, &f.session, &uri, &authority, &tag, body.clone()),
        SHORT,
    )
    .await;
    assert_eq!(
        saved.status,
        StatusCode::OK,
        "{}",
        String::from_utf8_lossy(&saved.body)
    );
    assert_eq!(saved.json()["document"], document);
    let after = call(&f.b, get(&f.session, &uri, Some(&tag)), SHORT).await;
    assert_eq!(after.status, StatusCode::OK, "changed document: no 304");
    assert_eq!(after.json()["document"], document);
    assert_eq!(after.etag(), saved.etag());
    // The old tag is stale for a write.
    let refused = call(
        &f.b,
        put(&f.writer, &f.session, &uri, &authority, &tag, body),
        SHORT,
    )
    .await;
    assert_eq!(refused.status, StatusCode::PRECONDITION_FAILED);
    // An administrator lock changes the answer but not the document: the
    // held tag no longer earns a 304 once the change is visible (bound).
    let current = until_memory(&f.b, || get(&f.session, &uri, None)).await;
    assert_eq!(current.json()["lockedFields"], json!([]));
    pg::policy(&f.writer, "appearance.theme", json!("dark")).await;
    tokio::time::sleep(BOUND + Duration::from_millis(20)).await;
    let locked = call(&f.b, get(&f.session, &uri, Some(&current.etag())), SHORT).await;
    assert_eq!(
        locked.status,
        StatusCode::OK,
        "lock change: a new answer, not 304"
    );
    assert_eq!(locked.json()["lockedFields"], json!(["mode"]));
    assert_eq!(locked.json()["cssEnabled"], false);
    assert_eq!(locked.json()["document"], document);
    assert_ne!(locked.etag(), current.etag());
}

#[test]
fn sqlite_customization_memory_304_and_if_match() {
    pg::run(|| async { customization(pg::sqlite_db()).await });
}

#[test]
fn postgres_customization_memory_304_and_if_match() {
    let Some(dsn) = pg::pg_dsn() else { return };
    pg::run(move || async move { customization(pg::pg_schema(&dsn).await).await });
}

// ---------------------------------------------------------------------------
// The cache alone: size 0, eviction at the configured size, no mirror
// ---------------------------------------------------------------------------

async fn sqlite_store() -> Store {
    Store::open(&pg::sqlite_db(), mw_store::ServerKey::generate())
        .await
        .unwrap()
}

fn decode_counting(
    calls: &AtomicU64,
) -> impl FnOnce(Option<&str>) -> Result<(String, usize), ()> + '_ {
    move |raw| {
        calls.fetch_add(1, Ordering::Relaxed);
        let value = raw.unwrap_or("").to_owned();
        let size = value.len();
        Ok((value, size))
    }
}

#[test]
fn size_zero_reads_and_decodes_every_time_and_keeps_nothing() {
    pg::run(|| async {
        let store = sqlite_store().await;
        store
            .set_setting("personal-v2:ui-preferences:msa1_zero", "{\"a\":1}")
            .await
            .unwrap();
        let cache = SettingsCache::with_bytes(0);
        let decodes = AtomicU64::new(0);
        for _ in 0..3 {
            let (result, sql) = mw_store::pool_telemetry::measure_queries(cache.load(
                None,
                &store,
                "personal-v2:ui-preferences:msa1_zero",
                decode_counting(&decodes),
            ))
            .await;
            let (value, source) = result.unwrap().unwrap();
            assert_eq!((value.as_str(), source), ("{\"a\":1}", Source::Loaded));
            assert_eq!(sql.read.calls, 1, "one read per request, as before");
        }
        assert_eq!(decodes.load(Ordering::Relaxed), 3);
        assert!(!cache.contains("personal-v2:ui-preferences:msa1_zero"));
        assert_eq!(cache.counts(), (0, 0, 3));
        assert_eq!(SettingsCache::configured_mib(Some("0")), 0);
        assert_eq!(SettingsCache::configured_mib(None), DEFAULT_MIB);
        assert_eq!(SettingsCache::configured_mib(Some("lots")), DEFAULT_MIB);
        assert_eq!(SettingsCache::configured_mib(Some("4097")), DEFAULT_MIB);
        assert_eq!(SettingsCache::configured_mib(Some(" 64 ")), 64);
    });
}

#[test]
fn without_a_mirror_an_unchanged_row_is_read_but_not_decoded_again() {
    pg::run(|| async {
        let store = sqlite_store().await;
        let key = "personal-v2:ui-preferences:msa1_nomirror";
        store.set_setting(key, "one").await.unwrap();
        let cache = SettingsCache::with_bytes(1024 * 1024);
        let decodes = AtomicU64::new(0);
        let load = || cache.load(None, &store, key, decode_counting(&decodes));
        assert_eq!(load().await.unwrap().unwrap().1, Source::Loaded);
        let (result, sql) = mw_store::pool_telemetry::measure_queries(load()).await;
        assert_eq!(result.unwrap().unwrap().1, Source::Revalidated);
        assert_eq!((sql.read.calls, decodes.load(Ordering::Relaxed)), (1, 1));
        // A changed row (here written behind the cache's back) is decoded again.
        store.set_setting(key, "two").await.unwrap();
        let (value, source) = load().await.unwrap().unwrap();
        assert_eq!((value.as_str(), source), ("two", Source::Loaded));
        // A local write invalidates.
        cache.invalidate(key).await;
        assert!(!cache.contains(key));
    });
}

#[test]
fn eviction_keeps_the_weighted_size_within_the_configured_bytes() {
    pg::run(|| async {
        let store = sqlite_store().await;
        let capacity = 64 * 1024;
        let cache = SettingsCache::with_bytes(capacity);
        let payload = "x".repeat(4096);
        let keys = (0..64)
            .map(|i| format!("personal-v2:ui-preferences:msa1_{i:04}"))
            .collect::<Vec<_>>();
        for key in &keys {
            store
                .set_setting(key, &format!("{key}{payload}"))
                .await
                .unwrap();
        }
        let decodes = AtomicU64::new(0);
        for key in &keys {
            let (value, _) = cache
                .load(None, &store, key, decode_counting(&decodes))
                .await
                .unwrap()
                .unwrap();
            assert!(
                value.starts_with(key.as_str()),
                "each key returns its own row"
            );
        }
        let weighted = cache.weighted_size().await;
        assert!(
            weighted <= capacity,
            "weighted {weighted} > capacity {capacity}"
        );
        let kept = keys.iter().filter(|key| cache.contains(key)).count();
        assert!(
            kept > 0 && kept < keys.len(),
            "some kept, some evicted: {kept}"
        );
        // An evicted key is read again and still correct.
        for key in &keys {
            let (value, _) = cache
                .load(None, &store, key, decode_counting(&decodes))
                .await
                .unwrap()
                .unwrap();
            assert!(value.starts_with(key.as_str()));
        }
        assert!(cache.weighted_size().await <= capacity);
    });
}

#[test]
fn a_decode_error_is_returned_and_not_cached() {
    pg::run(|| async {
        let store = sqlite_store().await;
        let key = "personal-v2:ui-preferences:msa1_corrupt";
        store.set_setting(key, "not json").await.unwrap();
        let cache = SettingsCache::with_bytes(1024 * 1024);
        assert!(
            cache
                .load(None, &store, key, ui_preferences::encode)
                .await
                .unwrap()
                .is_err()
        );
        assert!(!cache.contains(key));
    });
}

// ---------------------------------------------------------------------------
// In-process cost of one GET (router, one thread): memory answer, 304, and the
// database path. Measurement only: `cargo test ... in_process_cost -- --ignored --nocapture`.
// ---------------------------------------------------------------------------

async fn in_process_cost(url: String, label: &'static str) {
    let f = Fixture::new(url).await;
    let authority = authority(&f.writer, &f.session).await;
    f.ready(&f.b, SHORT).await;
    f.mirror(&f.b).await;
    let saved = call(
        &f.b,
        put(
            &f.writer,
            &f.session,
            PREFS,
            &authority,
            "\"0\"",
            prefs("vim"),
        ),
        SHORT,
    )
    .await;
    assert_eq!(saved.status, StatusCode::OK);
    let uri = customization_uri(&f.account);
    let rounds = 400u32;
    for (route, path) in [
        ("account-preferences", PREFS.to_owned()),
        ("appearance-customization", uri),
    ] {
        let tag = until_memory(&f.b, || get(&f.session, &path, None))
            .await
            .etag();
        for (arm, mode, inm) in [
            ("memory", SHORT, None),
            ("304", SHORT, Some(tag.clone())),
            ("off-mode", OFF, None),
        ] {
            let (mut reads, started) = (0u64, std::time::Instant::now());
            for _ in 0..rounds {
                let reply = call(&f.b, get(&f.session, &path, inm.as_deref()), mode).await;
                assert!(reply.status == StatusCode::OK || reply.status == StatusCode::NOT_MODIFIED);
                reads += reply.reads;
            }
            let micros = started.elapsed().as_micros() as f64 / f64::from(rounds);
            eprintln!(
                "{}",
                json!({"kind":"t135-in-process","backend":label,"route":route,"arm":arm,"usPerRequest":micros.round(),"readsPerRequest":reads as f64 / f64::from(rounds)})
            );
        }
    }
    // The cache's own load, without the router.
    let key = personal_storage::key("ui-preferences", &authority);
    let mirror = f.mirror(&f.b).await;
    for (arm, with_mirror) in [
        ("cache-load-memory", true),
        ("cache-load-revalidate", false),
    ] {
        let started = std::time::Instant::now();
        for _ in 0..rounds {
            f.b.state
                .settings_cache
                .load(
                    with_mirror.then_some(&*mirror),
                    &f.b.state.store,
                    &key,
                    ui_preferences::encode,
                )
                .await
                .unwrap()
                .unwrap();
        }
        eprintln!(
            "{}",
            json!({"kind":"t135-in-process","backend":label,"route":"account-preferences","arm":arm,"usPerRequest":(started.elapsed().as_micros() as f64 / f64::from(rounds)).round()})
        );
    }
    let disabled = SettingsCache::with_bytes(0);
    let started = std::time::Instant::now();
    for _ in 0..rounds {
        disabled
            .load(None, &f.b.state.store, &key, ui_preferences::encode)
            .await
            .unwrap()
            .unwrap();
    }
    eprintln!(
        "{}",
        json!({"kind":"t135-in-process","backend":label,"route":"account-preferences","arm":"cache-load-size-0","usPerRequest":(started.elapsed().as_micros() as f64 / f64::from(rounds)).round()})
    );
}

#[test]
#[ignore = "measurement"]
fn sqlite_in_process_cost() {
    pg::run(|| async { in_process_cost(pg::sqlite_db(), "sqlite").await });
}

#[test]
#[ignore = "measurement"]
fn postgres_in_process_cost() {
    let Some(dsn) = pg::pg_dsn() else { return };
    pg::run(move || async move { in_process_cost(pg::pg_schema(&dsn).await, "postgres").await });
}
