//! t50hp-e31 (design part 7 b-e, C6): the planner end to end, through
//! `Email/query`, against the brute-force oracle of the differential test.
//!
//! * stale index: flags, labels, pins and follow-ups changed in SQL only (the
//!   index keeps the old values); today's path follows the index, the planner
//!   follows SQL. Proves the index's mutable fields are not read any more.
//! * fail closed: projection triggers missing or disabled, an SQL error, and a
//!   refusing index: an error, never rows.
//! * a lowered id-set cap: the filter strategy, the complement and
//!   `unsupportedFilter`.
//! * S3-a: the unread count's limit-1 id from SQL against the index's.
use super::query_differential_tests::{
    Account, Row, SortSpec, WINDOWS, World, check_path, singles, sorts, text_filter, text_forms,
};
use super::*;
use crate::query_plan::{CAP, COMBINE_CAP, LEGACY, TAKEN, Taken, UNCACHED_PROJECTION_CHECK};
use mw_store::{ServerKey, Store};
use std::collections::BTreeSet;

fn plain_sort() -> SortSpec {
    sorts().swap_remove(0)
}

async fn query(w: &World, acct: &Account, filter: Value, legacy: bool) -> Value {
    LEGACY.with(|l| l.set(legacy));
    let r = w
        .send(&acct.id, json!([["Email/query", {"accountId": acct.id, "filter": filter, "calculateTotal": true}, "q"]]))
        .await;
    LEGACY.with(|l| l.set(false));
    r["methodResponses"][0].clone()
}

fn id_set(resp: &Value) -> BTreeSet<String> {
    resp[1]["ids"]
        .as_array()
        .unwrap_or_else(|| panic!("{resp}"))
        .iter()
        .map(|v| v.as_str().unwrap().to_owned())
        .collect()
}

fn oracle_set(rows: &[Row], pred: impl Fn(&Row) -> bool) -> BTreeSet<String> {
    rows.iter()
        .filter(|r| pred(r))
        .map(|r| r.id.clone())
        .collect()
}

/// Every filter of the differential matrix on the planner, against the oracle.
async fn planner_matches_oracle(w: &World, which: char, context: &str) -> usize {
    let acct = w.account(which);
    let rows = w.rows(acct).await;
    let mut filters: Vec<String> = singles().into_iter().map(str::to_owned).collect();
    filters.extend(text_forms().into_iter().map(text_filter));
    let mut n = 0;
    for f in &filters {
        for win in [WINDOWS[0], WINDOWS[1], WINDOWS[5]] {
            check_path(w, acct, &rows, f, &plain_sort(), win, context, false, false)
                .await
                .unwrap();
            n += 1;
        }
        for s in &sorts()[1..] {
            check_path(w, acct, &rows, f, s, WINDOWS[0], context, false, false)
                .await
                .unwrap();
            n += 1;
        }
    }
    n
}

async fn flags_of(w: &World, id: &str) -> Vec<Flag> {
    let m = w
        .engine
        .store()
        .get_messages(&[id.to_owned()])
        .await
        .unwrap()
        .remove(0)
        .unwrap();
    crate::mapping::flags_from_json(&m.flags_json)
}

async fn set_flags_sql_only(w: &World, id: &str, flags: Vec<Flag>) {
    w.engine
        .store()
        .set_flags(id, &serde_json::to_string(&flags).unwrap())
        .await
        .unwrap();
}

/// D: the index's keyword, pin and follow-up fields go stale (SQL writes with
/// no index publication); queries follow SQL, today's path follows the index.
async fn stale_index_is_not_read(store: Store) {
    let w = World::new(store, 30).await;
    let acct = &w.a;
    let rows = w.rows(acct).await;
    let mut used = BTreeSet::new();
    let mut pick = |pred: &dyn Fn(&Row) -> bool| {
        let r = rows
            .iter()
            .find(|r| !used.contains(&r.id) && pred(r))
            .expect("corpus has one")
            .clone();
        used.insert(r.id.clone());
        r
    };
    let read = pick(&|r| r.keywords.contains("$seen"));
    let unread = pick(&|r| !r.keywords.contains("$seen"));
    let unlabelled = pick(&|r| !r.keywords.contains("work"));
    let flagged = pick(&|r| r.keywords.contains("$flagged"));
    let unpinned = pick(&|r| !r.pinned);
    let no_follow_up = pick(&|r| !r.keywords.contains(mw_search::KW_FOLLOWUP_ACTIVE));
    let store = w.engine.store();
    // Flags: read -> unread, unread -> read, + label, - $flagged.
    let mut f = flags_of(&w, &read.id).await;
    f.retain(|x| *x != Flag::Seen);
    set_flags_sql_only(&w, &read.id, f).await;
    let mut f = flags_of(&w, &unread.id).await;
    f.push(Flag::Seen);
    set_flags_sql_only(&w, &unread.id, f).await;
    let mut f = flags_of(&w, &unlabelled.id).await;
    f.push(Flag::Keyword("work".into()));
    set_flags_sql_only(&w, &unlabelled.id, f).await;
    let mut f = flags_of(&w, &flagged.id).await;
    f.retain(|x| *x != Flag::Flagged);
    set_flags_sql_only(&w, &flagged.id, f).await;
    // message_meta: a pin and a follow-up, no publication.
    let mut meta = store
        .get_message_meta(&unpinned.id)
        .await
        .unwrap()
        .unwrap_or_default();
    meta.pinned = true;
    store
        .upsert_message_meta(&unpinned.id, &meta)
        .await
        .unwrap();
    let mut meta = store
        .get_message_meta(&no_follow_up.id)
        .await
        .unwrap()
        .unwrap_or_default();
    meta.follow_up_at = Some("2026-09-01T00:00:00Z".into());
    store
        .upsert_message_meta(&no_follow_up.id, &meta)
        .await
        .unwrap();
    // The index really is stale: today's path answers the old values.
    let now = w.rows(acct).await;
    let checks: Vec<(Value, BTreeSet<String>)> = vec![
        (
            json!({"notKeyword": "$seen"}),
            oracle_set(&now, |r| !r.keywords.contains("$seen")),
        ),
        (
            json!({"hasKeyword": "work"}),
            oracle_set(&now, |r| r.keywords.contains("work")),
        ),
        (
            json!({"hasKeyword": "$flagged"}),
            oracle_set(&now, |r| r.keywords.contains("$flagged")),
        ),
        (
            json!({"text": "pinned:true"}),
            oracle_set(&now, |r| r.pinned),
        ),
        (
            json!({"hasKeyword": "$mw-followup-active"}),
            oracle_set(&now, |r| r.keywords.contains(mw_search::KW_FOLLOWUP_ACTIVE)),
        ),
        (
            json!({"text": "is:unread alpha OR is:unread bravo OR is:unread charlie OR is:unread delta OR is:unread echo OR is:unread foxtrot"}),
            oracle_set(&now, |r| !r.keywords.contains("$seen")),
        ),
    ];
    for (filter, want) in &checks {
        let old = id_set(&query(&w, acct, filter.clone(), true).await);
        let new = id_set(&query(&w, acct, filter.clone(), false).await);
        assert_ne!(
            &old, want,
            "{filter}: the index is not stale, the test proves nothing"
        );
        assert_eq!(&new, want, "{filter}: the planner must follow SQL");
    }
    // And every matrix query equals the oracle (which reads SQL).
    let n = planner_matches_oracle(&w, 'a', "stale index").await;
    eprintln!(
        "t50hp-e31 stale-index: {n} planner compares, {} old-path differences shown",
        checks.len()
    );
    // The unread count's id too (S3-a, now from SQL).
    for (_, mb) in &acct.folders {
        let r = w
            .send(&acct.id, json!([["Email/query", {"accountId": acct.id, "filter": {"inMailbox": mb, "notKeyword": "$seen"}, "limit": 1, "calculateTotal": true}, "u"]]))
            .await;
        let body = &r["methodResponses"][0][1];
        let unread_here: Vec<&Row> = now
            .iter()
            .filter(|r| &r.mailbox == mb && !r.keywords.contains("$seen"))
            .collect();
        assert_eq!(body["total"], json!(unread_here.len()), "{r}");
        if let Some(id) = body["ids"][0].as_str() {
            let row = unread_here
                .iter()
                .find(|r| r.id == id)
                .unwrap_or_else(|| panic!("S3-a id {id} is not unread in SQL: {r}"));
            assert_eq!(row.date, unread_here.iter().map(|r| r.date).max().unwrap());
        }
    }
}

#[tokio::test]
async fn stale_index_fields_are_not_read_sqlite() {
    stale_index_is_not_read(Store::open_in_memory(ServerKey::generate()).await.unwrap()).await;
}

#[tokio::test]
async fn gmail_account_operators_read_owned_folders_identities_and_live_metadata() {
    let w = World::new(
        Store::open_in_memory(ServerKey::generate()).await.unwrap(),
        30,
    )
    .await;
    let account = &w.a;
    let rows = w.rows(account).await;
    let store = w.engine.store();
    store
        .upsert_native_personal_identity(&mw_store::IdentityRow {
            id: "gmail-search-fixture-identity".into(),
            account_id: account.id.clone(),
            email: "o1@fixture.invalid".into(),
            source: "configured".into(),
            ..Default::default()
        })
        .await
        .unwrap();

    let mine = id_set(&query(&w, account, json!({"text":"to:me"}), false).await);
    assert!(!mine.is_empty());
    let primary = id_set(&query(&w, account, json!({"text":"to:o0@fixture.invalid"}), false).await);
    let alias = id_set(&query(&w, account, json!({"text":"to:o1@fixture.invalid"}), false).await);
    assert!(!alias.is_empty());
    assert_eq!(mine, primary.union(&alias).cloned().collect());
    assert_eq!(
        id_set(&query(&w, &w.b, json!({"text":"to:me"}), false).await),
        id_set(&query(&w, &w.b, json!({"text":"to:o0@fixture.invalid"}), false).await),
    );
    assert_eq!(
        id_set(&query(&w, account, json!({"text":"in:archive"}), false).await),
        oracle_set(&rows, |row| row.mailbox == account.folder("Archive")),
    );

    let one = &rows[0];
    let other = &rows[1];
    for (row, when) in [
        (one, "2999-01-01T00:00:00Z"),
        (other, "2000-01-01T00:00:00Z"),
    ] {
        let mut meta = store
            .get_message_meta(&row.id)
            .await
            .unwrap()
            .unwrap_or_default();
        meta.snoozed_until = Some(when.into());
        store.upsert_message_meta(&row.id, &meta).await.unwrap();
    }
    set_flags_sql_only(&w, &one.id, vec![Flag::Keyword("external-tag".into())]).await;
    set_flags_sql_only(
        &w,
        &other.id,
        vec![
            Flag::Seen,
            Flag::Keyword(mw_search::KW_FOLLOWUP_COMPLETED.into()),
        ],
    )
    .await;
    let thread_id = store.get_message(&one.id).await.unwrap().thread_id.unwrap();
    store
        .insert_sender_control(&mw_store::SenderControlRow {
            account_id: account.id.clone(),
            thread_id: Some(thread_id),
            address: None,
            action: "ignore-conversation".into(),
            mail_rule_id: None,
            at: "2020-01-01T00:00:00Z".into(),
        })
        .await
        .unwrap();
    assert_eq!(
        id_set(
            &query(
                &w,
                account,
                json!({"text":"in:snoozed is:muted has:userlabels"}),
                false
            )
            .await
        ),
        BTreeSet::from([one.id.clone()]),
    );
    let without_labels =
        id_set(&query(&w, account, json!({"text":"has:nouserlabels"}), false).await);
    assert!(without_labels.contains(&other.id));
    assert!(!without_labels.contains(&one.id));
}

#[tokio::test]
async fn stale_index_fields_are_not_read_postgres() {
    let Some((store, pg)) = private_pg("stale").await else {
        return;
    };
    stale_index_is_not_read(store).await;
    pg.drop().await;
}

// ---- fail closed ------------------------------------------------------------------

/// A PostgreSQL store in a private schema of MW_E14_PG_DSN, and a raw handle.
struct PgSchema {
    admin: sqlx::PgPool,
    schema: String,
}
impl PgSchema {
    async fn exec(&self, sql: &str) {
        sqlx::query(&format!("SET search_path TO {}", self.schema))
            .execute(&self.admin)
            .await
            .unwrap();
        sqlx::query(sql).execute(&self.admin).await.unwrap();
    }
    async fn drop(self) {
        sqlx::query(&format!("DROP SCHEMA {} CASCADE", self.schema))
            .execute(&self.admin)
            .await
            .unwrap();
    }
}

async fn private_pg(test: &str) -> Option<(Store, PgSchema)> {
    let Some(dsn) = mw_test_gate::pg_dsn() else {
        mw_test_gate::skip(format!(
            "DATABASE_URL_PG and MW_E14_PG_DSN unset: {test} on PostgreSQL"
        ));
        return None;
    };
    let admin = sqlx::postgres::PgPoolOptions::new()
        .max_connections(1)
        .connect(&dsn)
        .await
        .unwrap();
    let schema = format!(
        "e31_{test}_{}_{}",
        std::process::id(),
        chrono::Utc::now().timestamp_micros()
    );
    sqlx::query(&format!("CREATE SCHEMA {schema}"))
        .execute(&admin)
        .await
        .unwrap();
    let sep = if dsn.contains('?') { '&' } else { '?' };
    let scoped = format!("{dsn}{sep}options=-csearch_path%3D{schema}");
    let store = Store::open(&scoped, ServerKey::generate()).await.unwrap();
    Some((store, PgSchema { admin, schema }))
}

/// A plain (unencrypted) SQLite file store and a raw pool on the same file.
/// A raw `UPDATE messages` bypasses the folder counters every store write
/// maintains. Since 9976eb6a0 an `inMailbox` total is the folder's counter, so
/// recount them the way migration 0122 does after such an update.
async fn recount_folders(pool: &sqlx::SqlitePool) {
    sqlx::query(
        "UPDATE mailboxes SET
            total = (SELECT COUNT(*) FROM messages m WHERE m.mailbox_id = mailboxes.id),
            unread = (SELECT COUNT(*) FROM messages m WHERE m.mailbox_id = mailboxes.id
                AND NOT (json_valid(m.flags_json) AND json_type(m.flags_json) = 'array'
                    AND EXISTS (SELECT 1 FROM json_each(m.flags_json) e
                        WHERE e.type = 'text' AND e.value = 'Seen')))",
    )
    .execute(pool)
    .await
    .unwrap();
}

async fn sqlite_file(test: &str) -> (Store, sqlx::SqlitePool) {
    let dir = std::env::temp_dir().join(format!(
        "e31-{test}-{}-{}",
        std::process::id(),
        chrono::Utc::now().timestamp_micros()
    ));
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("mail.db");
    let store = Store::open_with_encryption(
        path.to_str().unwrap(),
        ServerKey::generate(),
        &mw_store::encryption::EncryptionConfig::off(),
    )
    .await
    .unwrap();
    let pool = sqlx::sqlite::SqlitePoolOptions::new()
        .max_connections(1)
        .connect_with(sqlx::sqlite::SqliteConnectOptions::new().filename(&path))
        .await
        .unwrap();
    (store, pool)
}

fn is_error(resp: &Value, kind: &str) -> bool {
    resp[0] == json!("error") && resp[1]["type"] == json!(kind) && resp[1].get("ids").is_none()
}

/// The metadata routes (R1, R3 inject, R3 nested, the unread count's id)
/// against a broken SQL side: each must be `serverFail`; R2 still answers.
/// `unread_id_reads_it`: whether the broken object is one the unread count's
/// limit-1 id reads (message_state via the folder read, or the trigger check);
/// when it is not (message_keyword), that id must still be right.
async fn metadata_routes_refuse(w: &World, context: &str, unread_id_reads_it: bool) {
    let acct = &w.a;
    let inbox = acct.folder("INBOX").to_owned();
    for filter in [
        json!({"notKeyword": "$seen"}),
        json!({"hasKeyword": "work", "inMailbox": inbox}),
        json!({"notKeyword": "$seen", "text": "alpha"}),
        json!({"text": "is:unread OR from:s3"}),
        json!({"text": "list:x"}),
        json!({"inMailbox": acct.saved}),
    ] {
        let resp = query(w, acct, filter.clone(), false).await;
        assert!(
            is_error(&resp, "serverFail"),
            "{context}: {filter} must refuse: {resp}"
        );
    }
    let r = w
        .send(&acct.id, json!([["Email/query", {"accountId": acct.id, "filter": {"inMailbox": inbox, "notKeyword": "$seen"}, "limit": 1, "calculateTotal": true}, "u"]]))
        .await;
    let resp = &r["methodResponses"][0];
    let unread_in_inbox = w
        .rows(acct)
        .await
        .iter()
        .filter(|r| r.mailbox == inbox && !r.keywords.contains("$seen"))
        .count();
    assert!(unread_in_inbox > 0);
    if unread_id_reads_it {
        assert!(
            is_error(resp, "serverFail"),
            "{context}: unread count id must refuse: {resp}"
        );
    } else {
        assert_eq!(
            resp[1]["total"],
            json!(unread_in_inbox),
            "{context}: {resp}"
        );
        let id = resp[1]["ids"][0]
            .as_str()
            .unwrap_or_else(|| panic!("{context}: {resp}"));
        assert!(
            w.rows(acct)
                .await
                .iter()
                .any(|r| r.id == id && r.mailbox == inbox && !r.keywords.contains("$seen")),
            "{context}: {resp}"
        );
    }
    // No metadata condition: since slice 2 the index's hits are confirmed as
    // the account's in SQL, so this refuses too when SQL is broken.
    let resp = query(w, acct, json!({"text": "alpha"}), false).await;
    if context.contains("keyword table") {
        // The confirmation reads message_state only: still answered, right.
        assert_eq!(resp[0], json!("Email/query"), "{context}: {resp}");
    } else {
        assert!(is_error(&resp, "serverFail"), "{context}: {resp}");
    }
}

#[tokio::test]
async fn missing_or_broken_projection_refuses_sqlite() {
    UNCACHED_PROJECTION_CHECK.with(|c| c.set(true));
    // Triggers missing: the projection is not maintained.
    let (store, pool) = sqlite_file("trigger").await;
    let w = World::new(store, 12).await;
    sqlx::query("DROP TRIGGER message_projection_update")
        .execute(&pool)
        .await
        .unwrap();
    metadata_routes_refuse(&w, "sqlite trigger dropped", true).await;
    // An SQL error: the table is gone (triggers intact).
    let (store, pool) = sqlite_file("table").await;
    let w = World::new(store, 12).await;
    sqlx::query("DROP TABLE message_keyword")
        .execute(&pool)
        .await
        .unwrap();
    metadata_routes_refuse(&w, "sqlite keyword table dropped", true).await;
    let (store, pool) = sqlite_file("state").await;
    let w = World::new(store, 12).await;
    sqlx::query("DROP TABLE message_state")
        .execute(&pool)
        .await
        .unwrap();
    metadata_routes_refuse(&w, "sqlite state table dropped", true).await;
    UNCACHED_PROJECTION_CHECK.with(|c| c.set(false));
}

#[tokio::test]
async fn missing_or_broken_projection_refuses_postgres() {
    UNCACHED_PROJECTION_CHECK.with(|c| c.set(true));
    let Some((store, pg)) = private_pg("disabled").await else {
        return;
    };
    let w = World::new(store, 12).await;
    pg.exec("ALTER TABLE messages DISABLE TRIGGER message_projection_insert")
        .await;
    metadata_routes_refuse(&w, "postgres trigger disabled", true).await;
    pg.drop().await;
    let Some((store, pg)) = private_pg("renamed").await else {
        return;
    };
    let w = World::new(store, 12).await;
    pg.exec("ALTER TABLE message_keyword RENAME TO message_keyword_gone")
        .await;
    metadata_routes_refuse(&w, "postgres keyword table renamed", true).await;
    pg.drop().await;
    let Some((store, pg)) = private_pg("staterenamed").await else {
        return;
    };
    let w = World::new(store, 12).await;
    pg.exec("ALTER TABLE message_state RENAME TO message_state_gone")
        .await;
    metadata_routes_refuse(&w, "postgres state table renamed", true).await;
    pg.drop().await;
    UNCACHED_PROJECTION_CHECK.with(|c| c.set(false));
}

/// The index side refusing (journal mode, owner poisoned for a rebuild): every
/// route that needs the index refuses as today; the SQL-only route and the
/// unread count answer from SQL, equal to the oracle.
#[tokio::test]
async fn rebuilding_index_preserves_search_and_metadata_results() {
    let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
    let search = std::sync::Arc::new(mw_search::Index::open_in_ram().unwrap());
    let options = crate::PublicationOptions {
        ack: crate::PublicationAck::Journal,
        collection_window: std::time::Duration::ZERO,
        ..Default::default()
    };
    let w = World::with_engine(
        store,
        12,
        |s| Engine::with_search_and_publication_options(s, search.clone(), options).unwrap(),
        true,
    )
    .await;
    let acct = &w.a;
    let rows = w.rows(acct).await;
    let filters = [
        json!({"text": "alpha"}),
        json!({"notKeyword": "$seen", "text": "alpha"}),
        json!({"text": "is:unread OR from:s3"}),
        json!({"hasKeyword": "$list:x"}),
    ];
    let mut warm = Vec::new();
    for filter in &filters {
        let response = query(&w, acct, filter.clone(), false).await;
        assert_eq!(response[0], "Email/query", "{response}");
        warm.push(response);
    }
    w.engine.index_publisher.begin_full_rebuild(true);
    for (filter, expected) in filters.into_iter().zip(warm) {
        let response = query(&w, acct, filter.clone(), false).await;
        assert_eq!(response[0], "Email/query", "{filter}: {response}");
        // The default comparator leaves messages with equal dates tied.
        assert_eq!(id_set(&response), id_set(&expected), "{filter}");
        assert_eq!(response[1]["total"], expected[1]["total"], "{filter}");
    }
    // SQL-only: answered, equal to the oracle.
    for template in [
        r#"{"notKeyword":"$seen"}"#,
        r#"{"hasKeyword":"work","inMailbox":"{INBOX}"}"#,
        r#"{"text":"tag:work -tag:home"}"#,
    ] {
        check_path(
            &w,
            acct,
            &rows,
            template,
            &plain_sort(),
            WINDOWS[0],
            "index refusing",
            false,
            false,
        )
        .await
        .unwrap();
    }
    let inbox = acct.folder("INBOX");
    let r = w
        .send(&acct.id, json!([["Email/query", {"accountId": acct.id, "filter": {"inMailbox": inbox, "notKeyword": "$seen"}, "limit": 1, "calculateTotal": true}, "u"]]))
        .await;
    assert_eq!(r["methodResponses"][0][0], json!("Email/query"), "{r}");
}

// ---- the id-set cap ---------------------------------------------------------------

/// A lowered cap drives the filter strategy, the complement and
/// `unsupportedFilter`; every answer that is not `unsupportedFilter` equals
/// the oracle, and the old path (no cap) is untouched.
#[tokio::test]
async fn id_set_cap_strategies_equal_the_oracle() {
    let w = World::new(
        Store::open_in_memory(ServerKey::generate()).await.unwrap(),
        40,
    )
    .await;
    let acct = &w.a;
    let rows = w.rows(acct).await;
    let unread = rows
        .iter()
        .filter(|r| !r.keywords.contains("$seen"))
        .count();
    let read = rows.len() - unread;
    assert!(
        unread > 4 && read > unread,
        "corpus: {unread} unread of {}",
        rows.len()
    );
    let set_cap = |n: usize| CAP.with(|c| c.set(n));
    TAKEN.with(|t| t.borrow_mut().clear());

    // Filter strategy: the top-level set is above the cap.
    set_cap(4);
    for template in [
        r#"{"notKeyword":"$seen","text":"alpha"}"#,
        r#"{"hasKeyword":"$seen","subject":"bravo"}"#,
        r#"{"notKeyword":"$seen","hasAttachment":false}"#,
    ] {
        for sort in [plain_sort(), sorts().swap_remove(9)] {
            check_path(
                &w,
                acct,
                &rows,
                template,
                &sort,
                WINDOWS[0],
                "cap 4 filter",
                false,
                false,
            )
            .await
            .unwrap();
        }
    }
    assert!(
        TAKEN.with(|t| t.borrow().contains(&Taken::Filter)),
        "filter strategy taken"
    );
    // Nested, both the set and its complement above the cap: unsupportedFilter.
    let resp = query(&w, acct, json!({"text": "is:unread OR from:s3"}), false).await;
    assert!(is_error(&resp, "unsupportedFilter"), "{resp}");
    assert_eq!(resp[1]["description"], json!(crate::query_plan::TOO_BROAD));
    assert!(TAKEN.with(|t| t.borrow().contains(&Taken::TooBroad)));
    assert_eq!(
        query(&w, acct, json!({"text": "is:unread OR from:s3"}), true).await[0],
        json!("Email/query"),
        "old path has no cap"
    );
    // Complement: the read set is above the cap, the unread set within it.
    set_cap(unread);
    for template in [
        r#"{"text":"is:read OR from:s3"}"#,
        r#"{"text":"NOT is:read OR subject:bravo"}"#,
    ] {
        check_path(
            &w,
            acct,
            &rows,
            template,
            &plain_sort(),
            WINDOWS[0],
            "complement",
            false,
            false,
        )
        .await
        .unwrap();
    }
    // The whole matrix under a small cap: unsupportedFilter or the oracle.
    let mut unsupported = 0;
    let mut answered = 0;
    let mut filters: Vec<String> = singles().into_iter().map(str::to_owned).collect();
    filters.extend(text_forms().into_iter().map(text_filter));
    for f in &filters {
        match check_path(
            &w,
            acct,
            &rows,
            f,
            &plain_sort(),
            WINDOWS[0],
            "cap matrix",
            false,
            true,
        )
        .await
        {
            Some(_) => answered += 1,
            None => unsupported += 1,
        }
    }
    set_cap(COMBINE_CAP);
    eprintln!(
        "t50hp-e31 cap {unread}: {answered} answered = oracle, {unsupported} unsupportedFilter"
    );
    assert!(answered > unsupported);
}

// ---- S3-a (C6) ----------------------------------------------------------------------

/// The unread count's limit-1 id from SQL against the old answer (the index's
/// top-1): both unread, both of the newest unread date (ties may pick another
/// member: the index breaks them by document address, SQL by uid), same total.
#[tokio::test]
async fn unread_count_id_from_sql_matches_the_index_answer() {
    let w = World::new(
        Store::open_in_memory(ServerKey::generate()).await.unwrap(),
        36,
    )
    .await;
    let mut rng = super::query_differential_tests::Rng::new(7);
    for round in 0..4 {
        for acct in [&w.a, &w.b] {
            let rows = w.rows(acct).await;
            for (_, mb) in &acct.folders {
                let call = json!([["Email/query", {"accountId": acct.id, "filter": {"inMailbox": mb, "notKeyword": "$seen"}, "limit": 1, "calculateTotal": true}, "u"]]);
                LEGACY.with(|l| l.set(true));
                let old = w.send(&acct.id, call.clone()).await["methodResponses"][0].clone();
                LEGACY.with(|l| l.set(false));
                let new = w.send(&acct.id, call).await["methodResponses"][0].clone();
                assert_eq!(
                    old[1]["total"], new[1]["total"],
                    "round {round}: {old} / {new}"
                );
                let unread: Vec<&Row> = rows
                    .iter()
                    .filter(|r| &r.mailbox == mb && !r.keywords.contains("$seen"))
                    .collect();
                let newest = unread.iter().map(|r| r.date).max();
                for resp in [&old, &new] {
                    match resp[1]["ids"][0].as_str() {
                        None => assert!(unread.is_empty(), "{resp}"),
                        Some(id) => {
                            let row = unread
                                .iter()
                                .find(|r| r.id == id)
                                .unwrap_or_else(|| panic!("{id} not unread: {resp}"));
                            assert_eq!(Some(row.date), newest, "round {round}: {resp}");
                        }
                    }
                }
            }
        }
        for _ in 0..6 {
            w.mutate(&w.a, &mut rng).await;
        }
    }
}

// ---- decision P1: zero-access accounts ---------------------------------------------

/// Zero-access for one account id; standard for every other.
struct ZeroAccessFor(String);
impl crate::v6::AccountPostureSource for ZeroAccessFor {
    fn posture(&self, account_id: &str) -> crate::v6::AccountPosture {
        if account_id == self.0 {
            crate::v6::AccountPosture::ZeroAccess
        } else {
            crate::v6::AccountPosture::Standard
        }
    }
}

/// P1 (designer's default): a zero-access account has no index document, so
/// every index route answers nothing, as before; a metadata-only query (R1)
/// is answered from SQL. The other (standard) account is unaffected.
#[tokio::test]
async fn zero_access_metadata_queries_are_answered_from_sql() {
    let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
    // Account ids are created inside World; the posture source is attached
    // before any message is ingested, keyed by the first account created.
    let w = World::new(store, 0).await;
    w.engine.attach_v6(
        crate::v6::V6Hooks::new()
            .with_posture_source(std::sync::Arc::new(ZeroAccessFor(w.a.id.clone()))),
    );
    for _ in 0..16 {
        w.ingest_pair_for_tests().await;
    }
    let acct = &w.a;
    assert_eq!(
        w.engine.search().account_doc_count(&acct.id).unwrap(),
        0,
        "zero-access: nothing indexed"
    );
    assert!(w.engine.search().account_doc_count(&w.b.id).unwrap() > 0);
    let rows = w.rows(acct).await;
    assert!(!rows.is_empty());
    for template in [
        r#"{"notKeyword":"$seen"}"#,
        r#"{"hasKeyword":"work","inMailbox":"{INBOX}"}"#,
        r#"{"text":"tag:work -tag:home"}"#,
        r#"{"text":"pinned:false"}"#,
    ] {
        check_path(
            &w,
            acct,
            &rows,
            template,
            &plain_sort(),
            WINDOWS[0],
            "zero-access R1",
            false,
            false,
        )
        .await
        .unwrap();
    }
    for filter in [
        json!({"text": "alpha"}),
        json!({"notKeyword": "$seen", "text": "alpha"}),
        json!({"text": "is:unread OR from:s3"}),
    ] {
        let resp = query(&w, acct, filter.clone(), false).await;
        assert_eq!(resp[0], json!("Email/query"), "{filter}: {resp}");
        assert!(
            id_set(&resp).is_empty(),
            "{filter}: no index document, no hit: {resp}"
        );
    }
    // The standard account answers every route.
    let b_rows = w.rows(&w.b).await;
    for template in [
        r#"{"notKeyword":"$seen"}"#,
        r#"{"notKeyword":"$seen","text":"alpha"}"#,
    ] {
        check_path(
            &w,
            &w.b,
            &b_rows,
            template,
            &plain_sort(),
            WINDOWS[0],
            "standard account",
            false,
            false,
        )
        .await
        .unwrap();
    }
}

// ---- pre-existing bug, recorded, not fixed here --------------------------------------

/// Pre-existing (found by the differential test's PostgreSQL leg, t50hp-e31):
/// a keyword the user sets whose name has a derived prefix (`$list:`,
/// `$supersedes:`, `$mw-mention:`, `$priority-high/low`) can never be removed
/// from the search index. `index_publication::patch_current` rebuilds the
/// keywords from `flags_json` and then re-adds every derived-prefix value of
/// the STORED document, so the user's value is carried forever (until a full
/// rebuild from source). Decision P2 (union of index and SQL) keeps the stale
/// value visible to `hasKeyword` / `list:`.
///
/// Fix sketch (index_publication.rs, not this lane): carry over only the
/// values the content produced. Either recompute them from the source at
/// publication (mentions, List-Id, Supersedes, priority are all content), or
/// keep them in a separate `IndexDoc` field (e.g. `derived_keywords`) written
/// at build time and re-added by patch_current instead of filtering
/// `doc.keywords` by prefix; the user's keywords then come only from
/// flags_json.
#[tokio::test]
#[ignore = "pre-existing bug: patch_current keeps a user keyword with a derived-prefix name (see doc comment)"]
async fn user_keyword_with_a_derived_prefix_leaves_the_index_when_removed() {
    let w = World::new(
        Store::open_in_memory(ServerKey::generate()).await.unwrap(),
        0,
    )
    .await;
    w.ingest_pair_for_tests().await;
    let acct = &w.a;
    let id = w.rows(acct).await.remove(0).id;
    for set in [json!(true), Value::Null] {
        w.update(&acct.id, &id, json!({"keywords/$list:x": set}))
            .await;
    }
    let keywords = w.engine.search().fetch_doc(&id).unwrap().unwrap().keywords;
    assert!(
        !keywords.contains(&"$list:x".to_owned()),
        "index still holds the removed keyword: {keywords:?}"
    );
    let resp = query(&w, acct, json!({"hasKeyword": "$list:x"}), false).await;
    assert!(id_set(&resp).is_empty(), "{resp}");
}

/// t49pg-e5b F1: a nested metadata subtree with its own folder (`in:M`) in an
/// account-wide query, under OR / NOT / double NOT, with the cap set so that
/// the subtree's set is above it and its complement within it: the
/// complement must keep the folder condition. Every answer equals the
/// oracle (or is unsupportedFilter).
#[tokio::test]
async fn nested_folder_complement_keeps_the_folder() {
    let w = World::new(
        Store::open_in_memory(ServerKey::generate()).await.unwrap(),
        48,
    )
    .await;
    let acct = &w.a;
    let rows = w.rows(acct).await;
    let archive = acct.folder("Archive").to_owned();
    let in_archive = |seen: bool| {
        rows.iter()
            .filter(|r| r.mailbox == archive && r.keywords.contains("$seen") == seen)
            .count()
    };
    let (read, unread) = (in_archive(true), in_archive(false));
    assert!(
        read > unread && unread > 0,
        "corpus: Archive read {read} unread {unread}"
    );
    CAP.with(|c| c.set(unread));
    TAKEN.with(|t| t.borrow_mut().clear());
    let mut answered = 0;
    for form in [
        "(in:{Archive} is:read) OR from:s3",
        "NOT (in:{Archive} is:read) OR subject:bravo",
        "-(-(in:{Archive} is:read)) OR from:s3",
        "(in:{Archive} is:read) OR (in:{Work} is:unread) OR from:s3",
        "NOT (in:{Archive} is:read)",
        "(in:{Archive} is:read) OR (in:{Archive} is:read) OR from:s3",
    ] {
        if check_path(
            &w,
            acct,
            &rows,
            &text_filter(form),
            &plain_sort(),
            WINDOWS[0],
            "F1 complement",
            false,
            true,
        )
        .await
        .is_some()
        {
            answered += 1;
        }
    }
    CAP.with(|c| c.set(COMBINE_CAP));
    // Slice 2: a subtree with a folder of its own has no complement (the
    // index's mailbox field is not read), so above the cap these refuse;
    // what answers equals the oracle (checked above).
    eprintln!("F1 forms answered under the lowered cap: {answered} of 6");
}

/// t49pg-e5b F2: one request must not materialise unbounded id sets. More
/// metadata subtrees than the per-query limit is unsupportedFilter before any
/// SQL; identical subtrees are fetched once; all sets of one query share one
/// id budget. `ids_materialised` counts every id row the planner reads.
#[tokio::test]
async fn metadata_subtrees_are_bounded_per_query() {
    let w = World::new(
        Store::open_in_memory(ServerKey::generate()).await.unwrap(),
        48,
    )
    .await;
    let acct = &w.a;
    let rows = w.rows(acct).await;
    let read = rows.iter().filter(|r| r.keywords.contains("$seen")).count();
    let unread = rows.len() - read;
    let materialised = crate::query_plan::ids_materialised;
    // 64 copies of a subtree that matches most of the account.
    let adversarial = "(pinned:false OR zz) ".repeat(64);
    let before = materialised();
    let started = std::time::Instant::now();
    let resp = query(&w, acct, json!({"text": adversarial}), false).await;
    assert!(is_error(&resp, "unsupportedFilter"), "{resp}");
    assert_eq!(
        materialised() - before,
        0,
        "refused before any id set was read"
    );
    assert!(
        started.elapsed() < std::time::Duration::from_secs(5),
        "{:?}",
        started.elapsed()
    );
    // Up to the limit, distinct subtrees answer (= oracle).
    let eight = (0..crate::query_plan::MAX_META_NODES)
        .map(|i| format!("(pinned:false OR zz{i})"))
        .collect::<Vec<_>>()
        .join(" OR ");
    check_path(
        &w,
        acct,
        &rows,
        &text_filter(&eight),
        &plain_sort(),
        WINDOWS[0],
        "eight subtrees",
        false,
        false,
    )
    .await
    .unwrap();
    // Identical subtrees are read once.
    let before = materialised();
    check_path(
        &w,
        acct,
        &rows,
        &text_filter("(is:unread OR zz) (is:unread OR zz) (is:unread OR zz) alpha"),
        &plain_sort(),
        WINDOWS[0],
        "duplicates",
        false,
        false,
    )
    .await
    .unwrap();
    assert!(
        materialised() - before <= unread as u64 + 1,
        "one fetch for three equal subtrees: {}",
        materialised() - before
    );
    // One id budget per query: two sets that each fit the cap but not together.
    CAP.with(|c| c.set(read.max(unread) + 2));
    let before = materialised();
    let r = check_path(
        &w,
        acct,
        &rows,
        &text_filter("(is:read OR zz) (is:unread OR zz2) OR from:s3"),
        &plain_sort(),
        WINDOWS[0],
        "budget",
        false,
        true,
    )
    .await;
    let used = materialised() - before;
    CAP.with(|c| c.set(COMBINE_CAP));
    // The budget, plus one look-ahead row per refused attempt (a set and its
    // complement per subtree) and one for the prefetch.
    let bound = (read.max(unread) + 2 + 2 * 2 + 1) as u64;
    assert!(used <= bound, "budget exceeded: {used} > {bound}");
    eprintln!(
        "t49pg-e5b F2 budget case: answered {}, {used} ids read",
        r.is_some()
    );
}

/// t49pg-e5b F5: a message whose flags hold the keyword `$seen` (IMAP keyword,
/// Sieve, rules write `{"Keyword":"$seen"}`, not the system flag) is read in
/// Email/get, so every query route must treat it as read too.
#[tokio::test]
async fn keyword_seen_is_read_on_every_route() {
    let w = World::new(
        Store::open_in_memory(ServerKey::generate()).await.unwrap(),
        12,
    )
    .await;
    let acct = &w.a;
    let target = w
        .rows(acct)
        .await
        .into_iter()
        .find(|r| !r.keywords.contains("$seen"))
        .expect("an unread message")
        .id;
    set_flags_sql_only(&w, &target, vec![Flag::Keyword("$seen".into())]).await;
    let got = w
        .send(&acct.id, json!([["Email/get", {"accountId": acct.id, "ids": [target], "properties": ["keywords", "mailboxIds"]}, "g"]]))
        .await;
    assert_eq!(
        got["methodResponses"][0][1]["list"][0]["keywords"]["$seen"],
        json!(true),
        "{got}"
    );
    let mailbox = w
        .rows(acct)
        .await
        .into_iter()
        .find(|r| r.id == target)
        .unwrap()
        .mailbox;
    for (filter, read) in [
        (json!({"notKeyword": "$seen"}), false),
        (json!({"hasKeyword": "$seen"}), true),
        (json!({"text": "is:unread"}), false),
        (json!({"text": "is:read"}), true),
        (json!({"inMailbox": mailbox, "notKeyword": "$seen"}), false),
        (json!({"text": "is:unread OR zzz"}), false),
    ] {
        let ids = id_set(&query(&w, acct, filter.clone(), false).await);
        assert_eq!(
            ids.contains(&target),
            read,
            "{filter}: Email/get shows $seen, the query must agree"
        );
    }
    // The unread count's limit-1 id never names it.
    let r = w
        .send(&acct.id, json!([["Email/query", {"accountId": acct.id, "filter": {"inMailbox": mailbox, "notKeyword": "$seen"}, "limit": 1, "calculateTotal": true}, "u"]]))
        .await;
    assert_ne!(r["methodResponses"][0][1]["ids"][0], json!(target), "{r}");
}

/// t49pg-e5b F3: a row with no internaldate but a Date header (stored before
/// ingest fell back to the Date header) is dated by that header in the index.
/// A date condition next to metadata must use the index's date, not epoch 0.
#[tokio::test]
async fn date_conditions_use_the_index_date_for_rows_without_internaldate() {
    let (store, pool) = sqlite_file("undated").await;
    let w = World::new(store, 24).await;
    let acct = &w.a;
    let dated: Vec<String> = w
        .rows(acct)
        .await
        .into_iter()
        .filter(|r| !r.undated)
        .map(|r| r.id)
        .take(6)
        .collect();
    for id in &dated {
        sqlx::query("UPDATE messages SET internaldate=NULL WHERE stable_id=?1")
            .bind(id)
            .execute(&pool)
            .await
            .unwrap();
    }
    // The index document a row stored without internaldate gets: built from
    // the current source, dated by the Date header.
    w.engine
        .publish_current_index(
            &acct.id,
            dated.clone(),
            crate::index_publication::PublicationMode::Rebuild,
        )
        .await
        .unwrap();
    let rows = w.rows(acct).await;
    assert_eq!(
        rows.iter()
            .filter(|r| dated.contains(&r.id) && r.undated && r.date > 0)
            .count(),
        dated.len()
    );
    for template in [
        r#"{"notKeyword":"$seen","after":"2026-06-01T00:00:00Z"}"#,
        r#"{"hasKeyword":"$seen","after":"2026-06-01T00:00:00Z"}"#,
        r#"{"hasKeyword":"$seen","before":"2026-06-01T00:00:00Z"}"#,
        r#"{"notKeyword":"$seen","before":"2026-07-01T10:00:00Z","inMailbox":"{INBOX}"}"#,
        r#"{"text":"after:1782000000 tag:work"}"#,
        r#"{"text":"(is:unread after:1782000000) OR from:s3"}"#,
    ] {
        check_path(
            &w,
            acct,
            &rows,
            template,
            &plain_sort(),
            WINDOWS[0],
            "F3 undated",
            false,
            false,
        )
        .await
        .unwrap();
    }
}

// ---- slice 2: folders and account isolation ------------------------------------------

fn uses_own_folder(template: &str) -> bool {
    ["{INBOX}", "{Archive}", "{Work}", "{SAVED}"]
        .iter()
        .any(|k| template.contains(k))
}

/// An account with no mailboxes (new, before its first sync) matches nothing
/// on any route, with A's folder ids too, on both paths (design part 13
/// risk 1; t32-h7).
#[tokio::test]
async fn account_without_mailboxes_matches_nothing() {
    let w = World::new(
        Store::open_in_memory(ServerKey::generate()).await.unwrap(),
        24,
    )
    .await;
    let c = super::query_differential_tests::empty_account(&w).await;
    let mut n = 0;
    let mut filters: Vec<String> = singles().into_iter().map(str::to_owned).collect();
    filters.extend(text_forms().into_iter().map(text_filter));
    for f in filters.iter().filter(|f| !uses_own_folder(f)) {
        for legacy in [true, false] {
            check_path(
                &w,
                &c,
                &[],
                f,
                &plain_sort(),
                WINDOWS[0],
                "no mailboxes",
                legacy,
                false,
            )
            .await
            .unwrap();
            n += 1;
        }
    }
    assert!(n > 40, "{n}");
}

/// A message whose row moved to the other account (its stable id now B's),
/// with the index document rebuilt for B: neither account sees it in the
/// other's results, on any route, both paths.
#[tokio::test]
async fn stable_id_moved_across_accounts_stays_with_its_new_account() {
    let (store, pool) = sqlite_file("reassign").await;
    let w = World::new(store, 24).await;
    let moved: Vec<String> = w
        .rows(&w.a)
        .await
        .into_iter()
        .map(|r| r.id)
        .take(3)
        .collect();
    for (i, id) in moved.iter().enumerate() {
        sqlx::query("UPDATE messages SET account_id=?1, mailbox_id=?2, uid=?4 WHERE stable_id=?3")
            .bind(&w.b.id)
            .bind(w.b.folder("INBOX"))
            .bind(id)
            .bind(900_000 + i as i64)
            .execute(&pool)
            .await
            .unwrap();
    }
    recount_folders(&pool).await;
    w.engine
        .publish_current_index(
            &w.b.id,
            moved.clone(),
            crate::index_publication::PublicationMode::Rebuild,
        )
        .await
        .unwrap();
    let mut filters: Vec<String> = singles().into_iter().map(str::to_owned).collect();
    filters.extend(text_forms().into_iter().map(text_filter));
    for legacy in [false, true] {
        if legacy {
            // The test-only legacy route requires the index to contain current
            // follow-ups and flags. The planner run above uses live SQL.
            w.rebuild_index(&w.a).await;
            w.rebuild_index(&w.b).await;
        }
        for acct in [&w.a, &w.b] {
            let rows = w.rows(acct).await;
            assert_eq!(
                rows.iter().filter(|r| moved.contains(&r.id)).count(),
                if acct.id == w.b.id { 3 } else { 0 }
            );
            for f in &filters {
                check_path(
                    &w,
                    acct,
                    &rows,
                    f,
                    &plain_sort(),
                    WINDOWS[0],
                    "reassigned",
                    legacy,
                    false,
                )
                .await
                .unwrap();
            }
        }
    }
}

/// Warm SQL statements per shape with a populated index (the hot-route
/// fixture's index is empty, so content shapes there return no hit and skip
/// the statements a hit costs). Old path (pre-planner) and now; each shape is
/// held to master's count before slice 2 (t50hp-e31 log, measured on the
/// same shapes): no regression.
async fn statements_with_hits(store: Store, backend: &str) {
    use crate::state::session_state_tests::{counted, db_threads};
    let w = World::new(store, 30).await;
    let threads = db_threads(w.engine.store()).await;
    let acct = &w.a;
    let inbox = acct.folder("INBOX").to_owned();
    let q = |filter: Value, limit: u64| json!(["Email/query", {"accountId": acct.id, "filter": filter, "limit": limit, "position": 0, "calculateTotal": true}, "q"]);
    let shapes: Vec<(&str, Vec<Value>, usize)> = vec![
        (
            "list batch (query + get + unread count)",
            vec![
                q(json!({"inMailbox": inbox}), 50),
                json!(["Email/get", {"accountId": acct.id, "#ids": {"resultOf": "q", "name": "Email/query", "path": "/ids"}, "properties": ["id", "subject", "keywords"]}, "g"]),
                json!(["Email/query", {"accountId": acct.id, "filter": {"inMailbox": inbox, "notKeyword": "$seen"}, "limit": 1, "calculateTotal": true}, "u"]),
            ],
            usize::MAX,
        ),
        (
            "unread in folder",
            vec![q(json!({"inMailbox": inbox, "notKeyword": "$seen"}), 50)],
            3,
        ),
        ("all mail with total", vec![q(json!({}), 50)], 1),
        (
            "all mail without total",
            vec![json!(["Email/query", {"accountId": acct.id, "limit": 50}, "q"])],
            1,
        ),
        (
            "flagged account-wide",
            vec![q(json!({"hasKeyword": "$flagged"}), 50)],
            2,
        ),
        (
            "label in folder",
            vec![q(json!({"inMailbox": inbox, "hasKeyword": "work"}), 50)],
            3,
        ),
        (
            "text in folder",
            vec![q(json!({"inMailbox": inbox, "text": "alpha"}), 50)],
            2,
        ),
        (
            "text account-wide",
            vec![q(json!({"text": "alpha"}), 50)],
            2,
        ),
        (
            "unread + text in folder",
            vec![q(
                json!({"inMailbox": inbox, "notKeyword": "$seen", "text": "alpha"}),
                50,
            )],
            3,
        ),
        (
            "unread + text account-wide",
            vec![q(json!({"notKeyword": "$seen", "text": "alpha"}), 50)],
            2,
        ),
        (
            "single request: text in folder, limit 5",
            vec![q(json!({"inMailbox": inbox, "text": "alpha"}), 5)],
            2,
        ),
        (
            "is:unread OR from: in folder",
            vec![q(
                json!({"inMailbox": inbox, "text": "is:unread OR from:s3"}),
                50,
            )],
            3,
        ),
        // The SQL confirmation of the hits as the account's (no top-level SQL
        // set) rides on the response's state read: no extra statement.
        (
            "is:unread OR from: account-wide",
            vec![q(json!({"text": "is:unread OR from:s3"}), 50)],
            2,
        ),
    ];
    for (name, calls, master) in shapes {
        let mut counts = Vec::new();
        for legacy in [true, false] {
            LEGACY.with(|l| l.set(legacy));
            for _ in 0..2 {
                w.send(&acct.id, json!(calls.clone())).await;
            }
            let (resp, stmts) = counted(&threads, w.send(&acct.id, json!(calls.clone()))).await;
            LEGACY.with(|l| l.set(false));
            assert!(
                resp["methodResponses"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .all(|r| r[0] != json!("error")),
                "{name}: {resp}"
            );
            counts.push(stmts.len());
        }
        eprintln!(
            "t50hp-e31 S2 {backend} {name}: old path {} -> now {} (master before S2 {})",
            counts[0],
            counts[1],
            if master == usize::MAX {
                "list".into()
            } else {
                master.to_string()
            }
        );
        if master != usize::MAX {
            assert!(
                counts[1] <= master,
                "{backend} {name}: {} > master {master}",
                counts[1]
            );
        }
    }
}

#[tokio::test]
async fn statements_per_shape_with_hits_sqlite() {
    statements_with_hits(
        Store::open_in_memory(ServerKey::generate()).await.unwrap(),
        "sqlite",
    )
    .await;
}

#[tokio::test]
async fn statements_per_shape_with_hits_postgres() {
    let Some(dsn) = mw_test_gate::pg_dsn() else {
        mw_test_gate::skip(
            "DATABASE_URL_PG and MW_E14_PG_DSN unset: statements per shape on PostgreSQL",
        );
        return;
    };
    statements_with_hits(
        Store::open(&dsn, ServerKey::generate()).await.unwrap(),
        "postgres",
    )
    .await;
}

fn all_filters() -> Vec<String> {
    let mut filters: Vec<String> = singles().into_iter().map(str::to_owned).collect();
    filters.extend(text_forms().into_iter().map(text_filter));
    filters.extend(super::query_differential_tests::pairs());
    filters
}

/// Slice 2: messages moved in SQL only (the index keeps their old folder):
/// the old path follows the index, the planner follows SQL, on every route.
#[tokio::test]
async fn stale_index_folders_are_not_read() {
    let w = World::new(
        Store::open_in_memory(ServerKey::generate()).await.unwrap(),
        30,
    )
    .await;
    let acct = &w.a;
    let (inbox, archive, work) = (
        acct.folder("INBOX").to_owned(),
        acct.folder("Archive").to_owned(),
        acct.folder("Work").to_owned(),
    );
    let rows = w.rows(acct).await;
    for (moved, r) in (0u32..).zip(rows.iter().filter(|r| r.mailbox == inbox).take(4)) {
        let to = if moved.is_multiple_of(2) {
            &archive
        } else {
            &work
        };
        w.engine
            .store()
            .relocate_message(&r.id, to, 700_000 + moved, 1)
            .await
            .unwrap();
    }
    let now = w.rows(acct).await;
    let old = id_set(&query(&w, acct, json!({"inMailbox": inbox, "text": "alpha OR bravo OR charlie OR delta OR echo OR foxtrot"}), true).await);
    let want = oracle_set(&now, |r| r.mailbox == inbox);
    assert_ne!(old, want, "the index is not stale, the test proves nothing");
    for f in all_filters() {
        check_path(
            &w,
            acct,
            &now,
            &f,
            &plain_sort(),
            WINDOWS[0],
            "stale folders",
            false,
            false,
        )
        .await
        .unwrap();
    }
}

/// Slice 2, the account scope (design part 13 risk 1): a row that moved to the
/// other account while its index document still names the first account
/// (no publication). Under every filter of the matrix, the first account
/// never receives it and never counts it; the new owner gets it on every
/// SQL-answered route.
#[tokio::test]
async fn a_stale_document_of_another_account_is_never_returned_or_counted() {
    let (store, pool) = sqlite_file("stale-owner").await;
    let w = World::new(store, 24).await;
    let moved: Vec<String> = w
        .rows(&w.a)
        .await
        .into_iter()
        .map(|r| r.id)
        .take(4)
        .collect();
    for (i, id) in moved.iter().enumerate() {
        sqlx::query("UPDATE messages SET account_id=?1, mailbox_id=?2, uid=?4 WHERE stable_id=?3")
            .bind(&w.b.id)
            .bind(w.b.folder("INBOX"))
            .bind(id)
            .bind(800_000 + i as i64)
            .execute(&pool)
            .await
            .unwrap();
    }
    recount_folders(&pool).await;
    let a_rows = w.rows(&w.a).await;
    assert!(a_rows.iter().all(|r| !moved.contains(&r.id)));
    let mut n = 0;
    for f in all_filters() {
        for win in [WINDOWS[0], WINDOWS[4]] {
            // check_path asserts every id is the account's own and the total
            // is the oracle's count of the account's own messages.
            check_path(
                &w,
                &w.a,
                &a_rows,
                &f,
                &plain_sort(),
                win,
                "stale other-account document",
                false,
                false,
            )
            .await
            .unwrap();
            n += 1;
        }
    }
    assert!(n > 200, "{n}");
}
