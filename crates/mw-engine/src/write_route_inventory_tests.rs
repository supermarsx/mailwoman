//! t50hp-e19 (e23 inventory): every SQL statement and commit of the JMAP write
//! routes, through `Engine::handle_jmap`, on SQLite and PostgreSQL. Report
//! only (prints `WRITE_INVENTORY` lines); the budgets come later.
use super::*;
use std::sync::atomic::{AtomicU32, Ordering};

/// A backend that accepts every write: flags, moves (UIDPLUS), appends,
/// expunges. No reads beyond what the routes ask for.
struct WriteBackend(AtomicU32);

#[async_trait::async_trait]
impl AccountBackend for WriteBackend {
    async fn capabilities(&self) -> crate::backend::Result<crate::backend::BackendCaps> {
        Err(crate::backend::EngineError::Unsupported(
            "capabilities".into(),
        ))
    }
    async fn list_mailboxes(&self) -> crate::backend::Result<Vec<crate::backend::RawMailbox>> {
        Ok(Vec::new())
    }
    async fn sync_mailbox(
        &self,
        _: &crate::backend::RawMailboxRef,
        _: &crate::backend::SyncCursor,
    ) -> crate::backend::Result<crate::backend::MailboxDelta> {
        Err(crate::backend::EngineError::Unsupported("sync".into()))
    }
    async fn fetch_raw(
        &self,
        _: &[crate::backend::MessageRef],
    ) -> crate::backend::Result<Vec<crate::backend::RawMessage>> {
        Err(crate::backend::EngineError::Unsupported("fetch".into()))
    }
    async fn store_flags(
        &self,
        _: &[crate::backend::MessageRef],
        _: &[crate::backend::Flag],
        _: &[crate::backend::Flag],
    ) -> crate::backend::Result<()> {
        Ok(())
    }
    async fn move_messages(
        &self,
        refs: &[crate::backend::MessageRef],
        to: &crate::backend::RawMailboxRef,
    ) -> crate::backend::Result<crate::backend::MoveOutcome> {
        let uids = refs
            .iter()
            .map(|_| self.0.fetch_add(1, Ordering::Relaxed))
            .collect();
        Ok(crate::backend::MoveOutcome::Uidplus {
            uidvalidity: to.uidvalidity,
            uids,
        })
    }
    async fn append(
        &self,
        mbox: &crate::backend::RawMailboxRef,
        _: &[u8],
        _: &[crate::backend::Flag],
    ) -> crate::backend::Result<crate::backend::MessageRef> {
        Ok(crate::backend::MessageRef::Imap {
            mailbox: mbox.clone(),
            uidvalidity: mbox.uidvalidity,
            uid: self.0.fetch_add(1, Ordering::Relaxed),
        })
    }
    async fn expunge_messages(
        &self,
        _: &[crate::backend::MessageRef],
    ) -> crate::backend::Result<()> {
        Ok(())
    }
    async fn watch(
        &self,
        _: crate::backend::ChangeSink,
    ) -> crate::backend::Result<crate::backend::WatchHandle> {
        Err(crate::backend::EngineError::Unsupported("watch".into()))
    }
    // As the rig's fixture backend (native_fixture_backend.rs).
    fn supports_cached_body_refetch(&self) -> bool {
        true
    }
}

fn shape(sql: &str) -> String {
    sql.split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .chars()
        .take(160)
        .collect()
}

async fn mailbox(hot: &Hot, role: &str) -> String {
    let response = hot
        .send(
            &hot.a,
            vec![json!(["Mailbox/get", {"accountId": hot.a, "properties": ["id", "role"]}, "m"])],
        )
        .await;
    method_responses(&response)[0][1]["list"]
        .as_array()
        .unwrap()
        .iter()
        .find(|m| m["role"] == role)
        .unwrap()["id"]
        .as_str()
        .unwrap()
        .to_string()
}

async fn report(hot: &Hot, backend: &str, route: &str, calls: Vec<Value>) -> Value {
    let (response, stmts) = counted(&hot.threads, hot.send(&hot.a, calls)).await;
    let all: Vec<String> = stmts.0.iter().map(|s| shape(&s.sql)).collect();
    if route == "move" {
        // The batched ownership read and fresh relocation coordinates now
        // share the first 160 characters. Check both joins before truncation.
        for join in ["mb.name AS source_name", "src.name AS source_name"] {
            assert_eq!(
                stmts
                    .0
                    .iter()
                    .filter(|stmt| stmt.sql.contains(join))
                    .count(),
                1,
                "expected one {join} read: {all:#?}"
            );
        }
        assert_eq!(
            all.iter()
                .filter(|sql| sql.starts_with("SELECT COALESCE((SELECT head FROM change_heads"))
                .count(),
            1,
            "{all:#?}"
        );
        assert!(
            !all.iter().any(|sql| sql.starts_with(
                "SELECT id, account_id, name, role, uidvalidity, uidnext, highestmodseq,"
            )),
            "{all:#?}"
        );
    }
    if route == "keywords" {
        assert_eq!(
            all.iter()
                .filter(|sql| sql.starts_with("SELECT COALESCE((SELECT head FROM change_heads"))
                .count(),
            1,
            "{all:#?}"
        );
    }
    if route == "goal-mix-write (2 set + 2 get)" {
        assert_eq!(
            all.iter()
                .filter(|sql| sql.starts_with("SELECT 'member' AS family"))
                .count(),
            2,
            "{all:#?}"
        );
    }
    let commits = all
        .iter()
        .filter(|s| s.eq_ignore_ascii_case("COMMIT"))
        .count();
    let begins = all
        .iter()
        .filter(|s| s.to_ascii_uppercase().starts_with("BEGIN"))
        .count();
    println!(
        "WRITE_INVENTORY {}",
        json!({"backend": backend, "route": route, "statements": all.len(), "begins": begins, "commits": commits, "sql": all})
    );
    // Budgets (t50hp-e19, after slice 1 + W11): SQLite statements, PostgreSQL
    // round trips (statements + transactions; BEGIN is not recorded). Lower
    // them when a change saves more; never raise them silently.
    let budget = match (backend, route) {
        ("sqlite", "keywords") => Some(11),
        ("sqlite", "move") => Some(18),
        ("sqlite", "destroy") => Some(18),
        ("sqlite", "goal-mix-write (2 set + 2 get)") => Some(21),
        ("postgres", "keywords") => Some(11),
        ("postgres", "move") => Some(12),
        ("postgres", "destroy") => Some(18),
        ("postgres", "goal-mix-write (2 set + 2 get)") => Some(22),
        // t121-e17 (before → after): SQLite draft-create 29 → 18 statements,
        // PostgreSQL 32 statements + 2 COMMIT + 1 autocommit thread insert →
        // 21 statements with 1 COMMIT. The save no longer waits for the index
        // owner, whose first statement (the journal bound) runs on the same
        // SQLite worker threads and lands in the window in about half the
        // runs: 18 or 19. Before, the window always held 3 owner statements.
        // t121-p5 D8: on PostgreSQL the save is BEGIN, the account lock (with
        // the thread row), one CTE and COMMIT: 21 statements with 1 COMMIT ->
        // 9 with 1 COMMIT (cost 22 -> 10).
        // The discard gained the orphan-thread prune (+1) and, on SQLite, the
        // journal acknowledgement of its own publication (+2): 16 → 19
        // SQLite, 17 → 18 PostgreSQL.
        ("sqlite", "draft-create") => Some(19),
        ("postgres", "draft-create") => Some(10),
        ("sqlite", "draft-destroy") => Some(19),
        ("postgres", "draft-destroy") => Some(19),
        _ => None,
    };
    if backend == "postgres" && route == "draft-create" {
        // One transaction: the thread row, the body, the message, its change
        // rows and its index journal row commit together.
        assert_eq!(commits, 1, "{all:#?}");
        assert!(
            all.iter()
                .all(|sql| !sql.contains("message_body_cache_lease")),
            "{all:#?}"
        );
    }
    if let Some(budget) = budget {
        let cost = if backend == "postgres" {
            all.len() + commits
        } else {
            all.len()
        };
        assert!(
            cost <= budget,
            "{backend} {route}: {cost} > budget {budget}: {all:#?}"
        );
    }
    response
}

async fn inventory(hot: Hot, backend: &str) {
    let a = hot.a.clone();
    for account in [&hot.a, &hot.b] {
        hot.engine.register_backend(
            account.clone(),
            crate::account::AccountRuntime::new(
                Arc::new(WriteBackend(AtomicU32::new(10_000))) as Arc<dyn AccountBackend>,
                Arc::new(NoSubmit) as Arc<dyn crate::MailSubmitter>,
                "owner@hot.invalid",
            ),
        );
    }
    let drafts = mailbox(&hot, "drafts").await;
    let sent = mailbox(&hot, "sent").await;
    let (k, m, d) = (
        hot.a_ids[0].clone(),
        hot.a_ids[1].clone(),
        hot.a_ids[2].clone(),
    );
    // Warm the caches the routes use (state, mailboxes) once.
    hot.send(
        &a,
        vec![json!(["Email/get", {"accountId": a, "ids": [k], "properties": ["keywords"]}, "w"])],
    )
    .await;
    let r = report(&hot, backend, "keywords", vec![json!(["Email/set", {"accountId": a, "update": {k.clone(): {"keywords/$seen": true}}}, "s"])]).await;
    assert!(
        method_responses(&r)[0][1]["updated"].get(&k).is_some(),
        "{r}"
    );
    assert_eq!(
        method_responses(&r)[0][1]["newState"],
        hot.engine
            .type_state(&a, crate::change::ChangeType::Email)
            .await
            .unwrap(),
        "{r}",
    );
    let r = report(&hot, backend, "move", vec![json!(["Email/set", {"accountId": a, "update": {m.clone(): {"mailboxIds": {sent.clone(): true}}}}, "s"])]).await;
    assert!(
        method_responses(&r)[0][1]["updated"].get(&m).is_some(),
        "{r}"
    );
    assert_eq!(
        method_responses(&r)[0][1]["newState"],
        hot.engine
            .type_state(&a, crate::change::ChangeType::Email)
            .await
            .unwrap(),
        "{r}",
    );
    let r = report(
        &hot,
        backend,
        "destroy",
        vec![json!(["Email/set", {"accountId": a, "destroy": [d]}, "s"])],
    )
    .await;
    assert!(
        method_responses(&r)[0][1]["destroyed"]
            .as_array()
            .is_some_and(|v| !v.is_empty()),
        "{r}"
    );
    let r = report(&hot, backend, "draft-create", vec![json!(["Email/set", {"accountId": a, "create": {"c1": {
        "mailboxIds": {drafts.clone(): true}, "keywords": {"$draft": true},
        "from": [{"email": "owner@hot.invalid"}], "to": [{"email": "friend@hot.invalid"}],
        "subject": "inventory", "textBody": [{"partId": "t"}], "bodyValues": {"t": {"value": "hello"}}}}}, "s"])]).await;
    assert!(
        method_responses(&r)[0][1]["created"].get("c1").is_some(),
        "{r}"
    );
    let local_draft = method_responses(&r)[0][1]["created"]["c1"]["id"]
        .as_str()
        .unwrap()
        .to_owned();
    assert_eq!(
        method_responses(&r)[0][1]["newState"],
        hot.engine
            .type_state(&a, crate::change::ChangeType::Email)
            .await
            .unwrap(),
        "{r}",
    );
    // The goal-mix write request: two Email/set with an Email/get after each.
    let (x, y) = (hot.a_ids[3].clone(), hot.a_ids[4].clone());
    let get = |id: &str, call: &str| json!(["Email/get", {"accountId": a, "ids": [id], "properties": ["id", "keywords", "mailboxIds"]}, call]);
    let response = report(&hot, backend, "goal-mix-write (2 set + 2 get)", vec![
        json!(["Email/set", {"accountId": a, "update": {x.clone(): {"keywords/$flagged": true}}}, "s1"]),
        get(&x, "g1"),
        json!(["Email/set", {"accountId": a, "update": {y.clone(): {"keywords/$seen": true}}}, "s2"]),
        get(&y, "g2"),
    ])
    .await;
    let methods = method_responses(&response);
    for (write, read, id) in [(0, 1, &x), (2, 3, &y)] {
        assert_eq!(
            methods[read][1]["state"], methods[write][1]["newState"],
            "{response}"
        );
        assert_eq!(methods[read][1]["list"][0]["id"], json!(id), "{response}");
    }

    // The move's pre-upstream read must fence the account and supply the
    // current source revision, including any keyword update made first.
    let store = hot.engine.store();
    let id = &hot.a_ids[5];
    let coordinates = store.message_move_coordinates(&a, id, &sent).await.unwrap();
    assert_eq!(coordinates.message, store.get_message(id).await.unwrap());
    assert_eq!(coordinates.source_name, "INBOX");
    assert_eq!(coordinates.destination_name, "Sent");
    assert_eq!(coordinates.destination_uidvalidity, 100);
    let foreign = store.get_message(&hot.b_ids[0]).await.unwrap();
    for (owner, source, destination) in [
        (&hot.b, id, &sent),
        (&a, &foreign.stable_id, &sent),
        (&a, id, &foreign.mailbox_id),
        (&a, &d, &sent),
    ] {
        assert!(matches!(
            store
                .message_move_coordinates(owner, source, destination)
                .await,
            Err(mw_store::StoreError::NotFound)
        ));
    }
    let r = hot.send(&a, vec![
        json!(["Email/set", {"accountId": a, "update": {id: {"keywords/$seen": true, "mailboxIds": {sent.clone(): true}}}}, "both"]),
        get(id, "verify"),
    ]).await;
    let methods = method_responses(&r);
    assert!(methods[0][1]["updated"].get(id).is_some(), "{r}");
    assert_eq!(
        methods[1][1]["list"][0]["mailboxIds"],
        json!({sent.clone(): true})
    );
    assert_eq!(methods[1][1]["list"][0]["keywords"]["$seen"], true);
    assert!(
        !store
            .relocate_message_if_current_recorded(&coordinates.message, &drafts, 20_000, 100)
            .await
            .unwrap()
    );

    let local = store.get_message(&local_draft).await.unwrap();
    assert_eq!(local.uidvalidity, 0);
    let r = hot
        .send(
            &a,
            vec![json!(["Email/set", {
        "accountId": a, "update": {local_draft.clone(): {"mailboxIds": {sent.clone(): true}}}
    }, "local"])],
        )
        .await;
    assert!(
        method_responses(&r)[0][1]["updated"]
            .get(&local_draft)
            .is_some(),
        "{r}"
    );
    let moved_local = store.get_message(&local_draft).await.unwrap();
    assert_eq!(moved_local.mailbox_id, sent);
    assert_eq!(
        moved_local.uid,
        crate::jmap::pseudo_uid(local.message_id.as_deref().unwrap_or(&local_draft))
    );
}

/// t121-e17: the draft save (`Email/set create` into Drafts, the rig's
/// draft-save shape) and the discard of a saved draft, measured on their own
/// so an earlier route's assertion cannot hide them. Each runs three times;
/// the report is the third (warm) run.
async fn draft_inventory(hot: Hot, backend: &str) {
    let a = hot.a.clone();
    hot.engine.register_backend(
        a.clone(),
        crate::account::AccountRuntime::new(
            Arc::new(WriteBackend(AtomicU32::new(10_000))) as Arc<dyn AccountBackend>,
            Arc::new(NoSubmit) as Arc<dyn crate::MailSubmitter>,
            "owner@hot.invalid",
        ),
    );
    let drafts = mailbox(&hot, "drafts").await;
    let create = |n: usize| {
        vec![json!(["Email/set", {"accountId": a, "create": {"c": {
        "mailboxIds": {drafts.clone(): true}, "keywords": {"$draft": true, "$seen": true},
        "from": [{"email": "owner@hot.invalid"}], "to": [{"email": "friend@hot.invalid"}],
        "subject": "inventory", "textBody": [{"partId": "t"}], "bodyValues": {"t": {"value": format!("hello {n}")}}}}}, "s"])]
    };
    for n in 0..3 {
        let route = if n == 2 {
            "draft-create"
        } else {
            "draft-create (warm-up)"
        };
        let r = report(&hot, backend, route, create(n)).await;
        let methods = method_responses(&r);
        let id = methods[0][1]["created"]["c"]["id"]
            .as_str()
            .unwrap_or_else(|| panic!("{r}"))
            .to_owned();
        assert_eq!(
            methods[0][1]["newState"],
            hot.engine
                .type_state(&a, crate::change::ChangeType::Email)
                .await
                .unwrap(),
            "{r}"
        );
        // The save returns before the index has the draft; let that
        // publication finish so it is not counted in the discard below.
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(10);
        while hot.engine.search().fetch_doc(&id).unwrap().is_none() {
            assert!(std::time::Instant::now() < deadline, "draft {id} indexed");
            tokio::time::sleep(std::time::Duration::from_millis(5)).await;
        }
        tokio::time::sleep(std::time::Duration::from_millis(50)).await;
        let route = if n == 2 {
            "draft-destroy"
        } else {
            "draft-destroy (warm-up)"
        };
        let r = report(
            &hot,
            backend,
            route,
            vec![json!(["Email/set", {"accountId": a, "destroy": [id.clone()]}, "s"])],
        )
        .await;
        assert_eq!(method_responses(&r)[0][1]["destroyed"], json!([id]), "{r}");
    }
}

#[tokio::test]
async fn draft_route_inventory_sqlite() {
    draft_inventory(Hot::sqlite().await, "sqlite").await;
}

#[tokio::test]
async fn draft_route_inventory_postgres() {
    let Some(hot) = Hot::pg().await else {
        mw_test_gate::skip(
            "DATABASE_URL_PG and MW_E14_PG_DSN unset: draft route inventory on PostgreSQL",
        );
        return;
    };
    draft_inventory(hot, "postgres").await;
}

#[tokio::test]
async fn write_route_inventory_sqlite() {
    inventory(Hot::sqlite().await, "sqlite").await;
}

#[tokio::test]
async fn write_route_inventory_postgres() {
    let Some(hot) = Hot::pg().await else {
        mw_test_gate::skip(
            "DATABASE_URL_PG and MW_E14_PG_DSN unset: write route inventory on PostgreSQL",
        );
        return;
    };
    inventory(hot, "postgres").await;
}

/// Report-only cost run (ignored): `MW_E19_PG_COST=1`, PostgreSQL only.
/// 200 single-id keyword Email/set requests (toggling $seen over 20 ids) and
/// 100 single-id moves (alternating Sent/INBOX), each through handle_jmap.
/// Prints WAL bytes per request; database CPU is read outside (container
/// cgroup cpu.stat before/after).
#[tokio::test]
#[ignore = "explicit PostgreSQL cost run; set MW_E19_PG_COST=1"]
async fn write_route_pg_cost() {
    assert_eq!(std::env::var("MW_E19_PG_COST").as_deref(), Ok("1"));
    let Some(hot) = Hot::pg().await else {
        panic!("DATABASE_URL_PG required")
    };
    for account in [&hot.a, &hot.b] {
        hot.engine.register_backend(
            account.clone(),
            crate::account::AccountRuntime::new(
                Arc::new(WriteBackend(AtomicU32::new(10_000))) as Arc<dyn AccountBackend>,
                Arc::new(NoSubmit) as Arc<dyn crate::MailSubmitter>,
                "owner@hot.invalid",
            ),
        );
    }
    let a = hot.a.clone();
    let inbox = mailbox(&hot, "inbox").await;
    let sent = mailbox(&hot, "sent").await;
    let raw = sqlx::postgres::PgPoolOptions::new()
        .max_connections(1)
        .connect(&mw_test_gate::pg_dsn().unwrap())
        .await
        .unwrap();
    let lsn = || async {
        sqlx::query_scalar::<_, i64>("SELECT CAST(pg_current_wal_lsn() - '0/0'::pg_lsn AS BIGINT)")
            .fetch_one(&raw)
            .await
            .unwrap()
    };
    // Database CPU of the server container (MW_E19_PG_CONTAINER), from its cgroup.
    let cpu = || -> i64 {
        let Ok(name) = std::env::var("MW_E19_PG_CONTAINER") else {
            return 0;
        };
        let out = std::process::Command::new("docker")
            .args(["exec", &name, "cat", "/sys/fs/cgroup/cpu.stat"])
            .env("MSYS_NO_PATHCONV", "1")
            .output()
            .unwrap();
        String::from_utf8_lossy(&out.stdout)
            .lines()
            .find_map(|l| {
                l.strip_prefix("usage_usec ")
                    .map(|v| v.trim().parse().unwrap())
            })
            .unwrap_or(0)
    };
    let ids: Vec<String> = hot.a_ids[..20].to_vec();
    let cpu0 = cpu();
    let start = lsn().await;
    let started = std::time::Instant::now();
    for n in 0..200usize {
        let id = &ids[n % ids.len()];
        let on = (n / ids.len()).is_multiple_of(2);
        let r = hot.send(&a, vec![json!(["Email/set", {"accountId": a, "update": {id.clone(): {"keywords/$seen": if on { json!(true) } else { Value::Null }}}}, "s"])]).await;
        assert!(
            method_responses(&r)[0][1]["updated"].get(id).is_some(),
            "{r}"
        );
    }
    let keywords_elapsed = started.elapsed();
    let mid = lsn().await;
    let cpu1 = cpu();
    let started = std::time::Instant::now();
    for n in 0..100usize {
        let id = &ids[n % ids.len()];
        let to = if (n / ids.len()).is_multiple_of(2) {
            &sent
        } else {
            &inbox
        };
        let r = hot.send(&a, vec![json!(["Email/set", {"accountId": a, "update": {id.clone(): {"mailboxIds": {to.clone(): true}}}}, "s"])]).await;
        assert!(
            method_responses(&r)[0][1]["updated"].get(id).is_some(),
            "{r}"
        );
    }
    let moves_elapsed = started.elapsed();
    let end = lsn().await;
    let cpu2 = cpu();
    println!(
        "WRITE_COST {}",
        json!({"keywordRequests": 200, "keywordWalBytesPerRequest": (mid - start) as f64 / 200.0,
               "keywordMicrosPerRequest": keywords_elapsed.as_micros() as f64 / 200.0,
               "moveRequests": 100, "moveWalBytesPerRequest": (end - mid) as f64 / 100.0,
               "moveMicrosPerRequest": moves_elapsed.as_micros() as f64 / 100.0,
               "keywordDbCpuMicrosPerRequest": (cpu1 - cpu0) as f64 / 200.0,
               "moveDbCpuMicrosPerRequest": (cpu2 - cpu1) as f64 / 100.0})
    );
}
