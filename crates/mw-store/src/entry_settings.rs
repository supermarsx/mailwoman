//! Atomic cross-key admission configuration. A client slug and console path
//! cannot both validate against an older value and then collide.
use crate::compliance::ComplianceRecord;
use crate::{Store, StoreError, backend::q};
impl Store {
    pub async fn compare_entry_setting(
        &self,
        key: &str,
        expected: Option<&str>,
        replacement: &str,
        other_expected: Option<&str>,
    ) -> Result<bool, StoreError> {
        self.compare_entry_setting_with_delivery(key, expected, replacement, other_expected, None)
            .await
    }

    pub async fn compare_client_entry_and_queue(
        &self,
        expected: Option<&str>,
        replacement: &str,
        console_expected: Option<&str>,
        delivery: &ComplianceRecord,
    ) -> Result<bool, StoreError> {
        self.compare_entry_setting_with_delivery(
            "security.clientAccess.v1",
            expected,
            replacement,
            console_expected,
            Some(delivery),
        )
        .await
    }

    /// Publish an already-staged private file only while its active client-entry
    /// revision is still current. The callback must only finalize local output.
    /// An error keeps the same pending setting for a later retry.
    pub async fn publish_client_entry_file(
        &self,
        expected: &str,
        replacement: &str,
        publish: impl FnOnce() -> std::io::Result<()> + Send,
    ) -> Result<bool, StoreError> {
        if replacement.len() > 8192 {
            return Err(StoreError::Corrupt(
                "entry configuration exceeds limit".into(),
            ));
        }
        let mut tx = self.backend.begin().await?;
        crate::branding::lock(&mut tx).await?;
        let current = q("SELECT value FROM settings WHERE key='security.clientAccess.v1'")
            .fetch_all_tx(&mut tx)
            .await?;
        if !current
            .first()
            .is_some_and(|row| row.get_string("value") == expected)
        {
            return Ok(false);
        }
        publish().map_err(sqlx::Error::Io)?;
        q("UPDATE settings SET value=?1 WHERE key='security.clientAccess.v1'")
            .bind(replacement)
            .execute_tx(&mut tx)
            .await?;
        tx.commit().await?;
        Ok(true)
    }

    async fn compare_entry_setting_with_delivery(
        &self,
        key: &str,
        expected: Option<&str>,
        replacement: &str,
        other_expected: Option<&str>,
        delivery: Option<&ComplianceRecord>,
    ) -> Result<bool, StoreError> {
        let other = match key {
            "security.clientAccess.v1" => "admin.consolePath",
            "admin.consolePath" => "security.clientAccess.v1",
            _ => {
                return Err(StoreError::Corrupt(
                    "invalid entry configuration key".into(),
                ));
            }
        };
        if replacement.len() > 8192 {
            return Err(StoreError::Corrupt(
                "entry configuration exceeds limit".into(),
            ));
        }
        let mut tx = self.backend.begin().await?;
        // Reuse the existing durable settings mutation lock on SQLite and PG.
        crate::branding::lock(&mut tx).await?;
        for (read_key, wanted) in [(key, expected), (other, other_expected)] {
            let rows = q("SELECT value FROM settings WHERE key=?1")
                .bind(read_key)
                .fetch_all_tx(&mut tx)
                .await?;
            let actual = rows.first().map(|r| r.get_string("value"));
            if actual.as_deref() != wanted {
                return Ok(false);
            }
        }
        q("INSERT INTO settings(key,value) VALUES(?1,?2) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(key).bind(replacement).execute_tx(&mut tx).await?;
        if let Some(row) = delivery {
            q("INSERT INTO compliance_record(id,kind,name,body_json,updated_by,updated_at) VALUES(?1,?2,?3,?4,?5,?6)")
                .bind(row.id.as_str())
                .bind(row.kind.as_str())
                .bind(row.name.as_str())
                .bind(row.body_json.as_str())
                .bind(row.updated_by.as_str())
                .bind(row.updated_at)
                .execute_tx(&mut tx)
                .await?;
        }
        tx.commit().await?;
        Ok(true)
    }
}
#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn stale_or_failed_file_publish_keeps_current_delivery_pending() {
        let store = Store::open_in_memory(crate::ServerKey::generate())
            .await
            .unwrap();
        let key = "security.clientAccess.v1";
        store.set_setting(key, "current-pending").await.unwrap();
        let stale = store
            .publish_client_entry_file("superseded", "cleared", || panic!("stale publication"))
            .await
            .unwrap();
        assert!(!stale);
        let error = store
            .publish_client_entry_file("current-pending", "cleared", || {
                Err(std::io::Error::other("could not publish"))
            })
            .await;
        assert!(error.is_err());
        assert_eq!(
            store.get_setting(key).await.unwrap().as_deref(),
            Some("current-pending")
        );
        assert!(
            store
                .publish_client_entry_file("current-pending", "cleared", || Ok(()))
                .await
                .unwrap()
        );
        assert_eq!(
            store.get_setting(key).await.unwrap().as_deref(),
            Some("cleared")
        );
    }

    #[tokio::test]
    async fn rotation_and_notification_commit_together() {
        let store = Store::open_in_memory(crate::ServerKey::generate())
            .await
            .unwrap();
        let key = "security.clientAccess.v1";
        store.set_setting(key, "old-client").await.unwrap();
        store
            .set_setting("admin.consolePath", "console")
            .await
            .unwrap();
        let row = ComplianceRecord {
            id: "client-access-notice".into(),
            kind: "compliance-mail:pending".into(),
            name: "test".into(),
            body_json: "encrypted-fixture".into(),
            updated_by: "system".into(),
            updated_at: 1,
        };
        assert!(
            !store
                .compare_client_entry_and_queue(Some("old-client"), "new-client", None, &row)
                .await
                .unwrap()
        );
        assert!(
            store
                .get_compliance_record(&row.id)
                .await
                .unwrap()
                .is_none()
        );
        assert!(
            store
                .compare_client_entry_and_queue(
                    Some("old-client"),
                    "new-client",
                    Some("console"),
                    &row
                )
                .await
                .unwrap()
        );
        assert!(
            store
                .get_compliance_record(&row.id)
                .await
                .unwrap()
                .is_some()
        );
        assert!(
            store
                .compare_client_entry_and_queue(
                    Some("new-client"),
                    "must-rollback",
                    Some("console"),
                    &row
                )
                .await
                .is_err()
        );
        assert_eq!(
            store.get_setting(key).await.unwrap().as_deref(),
            Some("new-client")
        );
    }

    #[tokio::test]
    async fn concurrent_cross_key_writes_cannot_both_use_stale_validation() {
        let store = Store::open_in_memory(crate::ServerKey::generate())
            .await
            .unwrap();
        let (a, b) = tokio::join!(
            store.compare_entry_setting("security.clientAccess.v1", None, "client", None),
            store.compare_entry_setting("admin.consolePath", None, "console", None)
        );
        assert_ne!(a.unwrap(), b.unwrap());
        assert!(
            store
                .compare_entry_setting("unrelated", None, "bad", None)
                .await
                .is_err()
        );
    }
    #[tokio::test]
    async fn postgres_cross_replica_entry_writes_share_the_durable_lock() {
        let Ok(dsn) = std::env::var("MW_TEST_PG").or_else(|_| std::env::var("DATABASE_URL_PG"))
        else {
            assert!(
                std::env::var_os("MW_REQUIRE_LIVE").is_none(),
                "PostgreSQL is required"
            );
            eprintln!("SKIP PostgreSQL entry-setting CAS: no test DSN");
            return;
        };
        let schema = format!("entry_{}", uuid::Uuid::new_v4().simple());
        let pool = sqlx::postgres::PgPoolOptions::new()
            .max_connections(1)
            .connect(&dsn)
            .await
            .unwrap();
        sqlx::query(&format!("CREATE SCHEMA {schema}"))
            .execute(&pool)
            .await
            .unwrap();
        let scoped = format!(
            "{dsn}{}options=-csearch_path%3D{schema}",
            if dsn.contains('?') { "&" } else { "?" }
        );
        let key = crate::ServerKey::generate();
        let first = Store::open(&scoped, key.clone()).await.unwrap();
        let second = Store::open(&scoped, key).await.unwrap();
        let (a, b) = tokio::join!(
            first.compare_entry_setting("security.clientAccess.v1", None, "client", None),
            second.compare_entry_setting("admin.consolePath", None, "console", None)
        );
        assert_ne!(a.unwrap(), b.unwrap());
        drop(first);
        drop(second);
        sqlx::query(&format!("DROP SCHEMA {schema} CASCADE"))
            .execute(&pool)
            .await
            .unwrap();
        pool.close().await;
    }
}
