use mw_store::{ServerKey, Store};
async fn exercise(store: Store) {
    let now = chrono::Utc::now().timestamp();
    let ids = vec!["message-a".to_string(), "message-b".to_string()];
    store
        .prepare_selection_export("session-a", "account-a", "hash-a", now + 600, &ids)
        .await
        .unwrap();
    assert_eq!(
        store
            .selection_export_ids("session-a", "account-a", "hash-a", now)
            .await
            .unwrap(),
        Some(ids)
    );
    for (session, account, token) in [
        ("session-b", "account-a", "hash-a"),
        ("session-a", "account-b", "hash-a"),
        ("session-a", "account-a", "hash-b"),
    ] {
        assert!(
            store
                .selection_export_ids(session, account, token, now)
                .await
                .unwrap()
                .is_none()
        );
    }
    assert!(
        store
            .selection_export_ids("session-a", "account-a", "hash-a", now + 600)
            .await
            .unwrap()
            .is_none()
    );
    store
        .prepare_selection_export(
            "session-a",
            "account-a",
            "hash-new",
            now + 600,
            &["new".into()],
        )
        .await
        .unwrap();
    assert!(
        store
            .selection_export_ids("session-a", "account-a", "hash-a", now)
            .await
            .unwrap()
            .is_none()
    );
    assert_eq!(
        store
            .selection_export_ids("session-a", "account-a", "hash-new", now)
            .await
            .unwrap(),
        Some(vec!["new".into()])
    );
}
#[tokio::test]
async fn session_bound_snapshot_sqlite() {
    exercise(Store::open_in_memory(ServerKey::generate()).await.unwrap()).await;
}
#[tokio::test]
async fn session_bound_snapshot_postgres() {
    if let Ok(url) = std::env::var("MW_TEST_PG") {
        exercise(Store::open(&url, ServerKey::generate()).await.unwrap()).await;
    }
}
