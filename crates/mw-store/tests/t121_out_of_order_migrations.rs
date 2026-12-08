//! t121-p1-e1: migrations 0139 and 0140 landed after 0141 had already shipped.
//! A database migrated through 0141 without 0139/0140 must get both on the next
//! start, and the Store must open and report no pending migration. Both
//! backends; the PostgreSQL leg runs when `MW_TEST_PG` (or `DATABASE_URL_PG`) is
//! set, in a schema of its own that is dropped afterwards.

use mw_store::{ServerKey, Store};

const LATE: &[i64] = &[139, 140];

fn key() -> ServerKey {
    ServerKey::from_bytes(&[7u8; 32]).unwrap()
}

fn pg_dsn() -> Option<String> {
    std::env::var("MW_TEST_PG")
        .ok()
        .or_else(|| std::env::var("DATABASE_URL_PG").ok())
        .filter(|s| !s.trim().is_empty())
}

/// Every compiled migration except 0139 and 0140, so the database ends at 0141
/// with a gap below it (what a server that shipped 0141 first has).
fn without_late(mut m: sqlx::migrate::Migrator) -> sqlx::migrate::Migrator {
    assert!(
        m.migrations.iter().any(|mig| mig.version == 141),
        "0141 is compiled in"
    );
    m.migrations
        .to_mut()
        .retain(|mig| !LATE.contains(&mig.version));
    m
}

async fn assert_complete(store: &Store) {
    let detail = store.migration_detail().await.unwrap();
    assert!(detail.pending.is_empty(), "pending: {:?}", detail.pending);
    assert!(detail.failed.is_empty(), "failed: {:?}", detail.failed);
    assert!(detail.unknown.is_empty(), "unknown: {:?}", detail.unknown);
    assert_eq!(detail.applied, detail.expected);
}

#[tokio::test]
async fn sqlite_database_at_0141_gets_0139_and_0140_on_open() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("late.db").to_string_lossy().to_string();
    let url = format!("sqlite://{path}?mode=rwc");
    let pool = sqlx::sqlite::SqlitePoolOptions::new()
        .max_connections(1)
        .connect(&url)
        .await
        .unwrap();
    without_late(sqlx::migrate!("./migrations"))
        .run(&pool)
        .await
        .unwrap();
    let (max,): (i64,) = sqlx::query_as("SELECT MAX(version) FROM _sqlx_migrations")
        .fetch_one(&pool)
        .await
        .unwrap();
    assert!(max >= 141);
    let gap: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM _sqlx_migrations WHERE version IN (139,140)")
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(gap, 0, "the seed has the gap");
    pool.close().await;

    let store = Store::open(&path, key())
        .await
        .expect("a database at 0141 without 0139/0140 opens");
    assert_complete(&store).await;
    store.close().await;

    let pool = sqlx::sqlite::SqlitePoolOptions::new()
        .max_connections(1)
        .connect(&url)
        .await
        .unwrap();
    let applied: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM _sqlx_migrations WHERE version IN (139,140) AND success",
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    assert_eq!(applied, 2, "0139 and 0140 applied");
    let table: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='authority_change_log_pruned'",
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    assert_eq!(table, 1);
    pool.close().await;
    // A second open is a no-op.
    let store = Store::open(&path, key()).await.unwrap();
    assert_complete(&store).await;
    store.close().await;
}

#[tokio::test]
async fn postgres_database_at_0141_gets_0139_and_0140_on_open() {
    let Some(dsn) = pg_dsn() else {
        mw_test_gate::skip(
            "MW_TEST_PG absent; postgres_database_at_0141_gets_0139_and_0140_on_open not executed",
        );
        return;
    };
    let schema = format!("t121_late_{}", uuid::Uuid::new_v4().simple());
    let admin = sqlx::postgres::PgPoolOptions::new()
        .max_connections(1)
        .connect(&dsn)
        .await
        .unwrap();
    sqlx::query(&format!("CREATE SCHEMA {schema}"))
        .execute(&admin)
        .await
        .unwrap();
    let sep = if dsn.contains('?') { '&' } else { '?' };
    let scoped = format!("{dsn}{sep}options=-c%20search_path%3D{schema}");
    let pool = sqlx::postgres::PgPoolOptions::new()
        .max_connections(1)
        .connect(&scoped)
        .await
        .unwrap();
    without_late(sqlx::migrate!("./migrations_pg"))
        .run(&pool)
        .await
        .unwrap();
    let gap: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM _sqlx_migrations WHERE version IN (139,140)")
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(gap, 0, "the seed has the gap");

    let store = Store::open(&scoped, key())
        .await
        .expect("a database at 0141 without 0139/0140 opens");
    assert_complete(&store).await;
    // 0139: the watermark table and its trigger; 0140: required triggers ALWAYS,
    // including 0141's neighbours on `settings` that the validator requires.
    let (rows, enabled): (i64, String) = sqlx::query_as(
        "SELECT (SELECT COUNT(*) FROM authority_change_log_pruned), \
         (SELECT tgenabled::text FROM pg_trigger WHERE tgname='change_log_pruned_watermark' \
          AND tgrelid='authority_change_log'::regclass)",
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    assert_eq!((rows, enabled.as_str()), (1, "A"));
    let origin_only: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM pg_trigger WHERE tgname IN ('authority_sessions','authority_accounts','authority_change_log_epoch','settings_revision_guard_keys') \
         AND tgrelid IN (SELECT c.oid FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname=current_schema()) AND tgenabled<>'A'",
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    assert_eq!(origin_only, 0, "0140 ran after 0141 too");
    assert!(
        store
            .validate_current_native_publication_schema()
            .await
            .unwrap(),
        "the publication schema validator accepts the upgraded database"
    );
    store.close().await;
    pool.close().await;
    sqlx::query(&format!("DROP SCHEMA {schema} CASCADE"))
        .execute(&admin)
        .await
        .unwrap();
}
