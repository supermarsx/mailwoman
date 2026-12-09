//! Verified-owner identity profiles, notification preferences and push subscriptions.
use crate::{
    IdentityRow, NotificationRulesRow, PushSubscriptionRow, Store, StoreError,
    backend::{Row, q},
};
use chrono::Utc;
impl Store {
    pub async fn put_personal_notification_rules(
        &self,
        rules: &NotificationRulesRow,
    ) -> Result<(), StoreError> {
        let now = Utc::now().to_rfc3339();
        q("INSERT INTO personal_notification_rules (owner_subject, rule_json, quiet_hours_json, enabled, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5)
             ON CONFLICT(owner_subject) DO UPDATE SET
                 rule_json = excluded.rule_json, quiet_hours_json = excluded.quiet_hours_json,
                 enabled = excluded.enabled, updated_at = excluded.updated_at")
        .bind(&rules.account_id)
        .bind(&rules.rule_json)
        .bind(&rules.quiet_hours_json)
        .bind(i64::from(rules.enabled))
        .bind(&now)
        .execute(&self.backend)
        .await?;
        Ok(())
    }

    /// Read an account's notification configuration, if set.
    /// t50hp-e9: one personal settings layer in ONE statement: the values of
    /// `keys` in the key-value `settings` table (as `get_setting` per key) and
    /// whether `rules_owner`'s notification rules are enabled (as
    /// `get_personal_notification_rules(..).enabled`), from one snapshot.
    /// Absent keys are absent from the map; no rules row is `None`.
    pub async fn personal_layer(
        &self,
        keys: &[&str],
        rules_owner: Option<&str>,
    ) -> Result<(std::collections::HashMap<String, String>, Option<bool>), StoreError> {
        if keys.len() > 16 {
            return Err(StoreError::Invalid("personal layer key budget"));
        }
        let sql = match self.backend.dialect() {
            crate::backend::Dialect::Sqlite => {
                "SELECT 's' AS tag,key AS k,value AS v,CAST(NULL AS BIGINT) AS enabled FROM settings WHERE key IN (SELECT value FROM json_each(?1)) UNION ALL SELECT 'r' AS tag,CAST(NULL AS TEXT) AS k,CAST(NULL AS TEXT) AS v,CAST(enabled AS BIGINT) AS enabled FROM personal_notification_rules WHERE owner_subject=?2 AND ?3=1"
            }
            crate::backend::Dialect::Postgres => {
                "SELECT 's' AS tag,key AS k,value AS v,CAST(NULL AS BIGINT) AS enabled FROM settings WHERE key IN (SELECT value FROM json_array_elements_text(?1::json)) UNION ALL SELECT 'r' AS tag,CAST(NULL AS TEXT) AS k,CAST(NULL AS TEXT) AS v,CAST(enabled AS BIGINT) AS enabled FROM personal_notification_rules WHERE owner_subject=?2 AND ?3=1"
            }
        };
        let encoded = serde_json::to_string(keys).map_err(|error| {
            StoreError::Corrupt(format!("setting keys could not serialize: {error}"))
        })?;
        let rows = q(sql)
            .bind(encoded)
            .bind(rules_owner.unwrap_or(""))
            .bind(i64::from(rules_owner.is_some()))
            .fetch_all(&self.backend)
            .await?;
        let mut values = std::collections::HashMap::new();
        let mut enabled = None;
        for row in rows {
            if row.get_string("tag") == "r" {
                enabled = Some(row.get_i64("enabled") != 0);
            } else if let Some(key) = row.get_opt_string("k") {
                values.insert(key, row.get_opt_string("v").unwrap_or_default());
            }
        }
        Ok((values, enabled))
    }
    pub async fn get_personal_notification_rules(
        &self,
        owner_subject: &str,
    ) -> Result<Option<NotificationRulesRow>, StoreError> {
        let row = q(
            "SELECT owner_subject, rule_json, quiet_hours_json, enabled, updated_at
                     FROM personal_notification_rules WHERE owner_subject = ?1",
        )
        .bind(owner_subject)
        .fetch_optional(&self.backend)
        .await?;
        Ok(row.as_ref().map(personal_notification_rules_from_row))
    }
    pub async fn upsert_personal_push_subscription(
        &self,
        row: &PushSubscriptionRow,
    ) -> Result<(), StoreError> {
        self.upsert_personal_push_subscription_shared(row, &[])
            .await
    }

    /// Store a subscription, keyed by owner and endpoint (t87 D3). One browser
    /// has one endpoint, so the signed-in account and each linked mailbox open in
    /// it keep their own row for it. An endpoint already held by any owner other
    /// than `row`'s and those in `may_share_with` is refused with `NotFound`, so
    /// a leaked endpoint cannot be bound to an unrelated account.
    pub async fn upsert_personal_push_subscription_shared(
        &self,
        row: &PushSubscriptionRow,
        may_share_with: &[String],
    ) -> Result<(), StoreError> {
        let mut tx = self.backend.begin().await?;
        let owners =
            q("SELECT DISTINCT owner_subject FROM personal_push_subscription WHERE endpoint=?1")
                .bind(&row.endpoint)
                .fetch_all_tx(&mut tx)
                .await?;
        if owners
            .iter()
            .map(|o| o.get_string("owner_subject"))
            .any(|owner| owner != row.account_id && !may_share_with.contains(&owner))
        {
            return Err(StoreError::NotFound);
        }
        q("INSERT INTO personal_push_subscription
                 (id, owner_subject, transport, endpoint, p256dh, auth, app_id,
                  expires_at, created_at, last_wake_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)
             ON CONFLICT(owner_subject, endpoint) DO UPDATE SET
                 transport=excluded.transport,
                 p256dh=excluded.p256dh, auth=excluded.auth, app_id=excluded.app_id,
                 expires_at=excluded.expires_at")
        .bind(&row.id)
        .bind(&row.account_id)
        .bind(&row.transport)
        .bind(&row.endpoint)
        .bind(row.p256dh.as_deref())
        .bind(row.auth.as_deref())
        .bind(row.app_id.as_deref())
        .bind(row.expires_at.as_deref())
        .bind(&row.created_at)
        .bind(row.last_wake_at.as_deref())
        .execute_tx(&mut tx)
        .await?;
        tx.commit().await?;
        Ok(())
    }

    /// All active subscriptions for an account (the dispatcher's fan-out set).
    pub async fn list_personal_push_subscriptions(
        &self,
        owner_subject: &str,
    ) -> Result<Vec<PushSubscriptionRow>, StoreError> {
        let rows = q(
            "SELECT * FROM personal_push_subscription WHERE owner_subject = ?1 ORDER BY created_at",
        )
        .bind(owner_subject)
        .fetch_all(&self.backend)
        .await?;
        Ok(rows.iter().map(push_sub_from_row).collect())
    }

    /// Account-authorized unsubscribe. Unknown/foreign identifiers are no-ops.
    pub async fn delete_personal_push_subscription(
        &self,
        account: &str,
        endpoint: Option<&str>,
        id: Option<&str>,
    ) -> Result<(), StoreError> {
        q("DELETE FROM personal_push_subscription WHERE owner_subject=?1 AND ((?2 IS NOT NULL AND endpoint=?2) OR (?2 IS NULL AND id=?3))")
            .bind(account).bind(endpoint).bind(id).execute(&self.backend).await?;
        Ok(())
    }

    /// Record that an opaque wake was last sent to a subscription (rate/telemetry).
    pub async fn touch_personal_push_wake(
        &self,
        owner: &str,
        id: &str,
        at: &str,
    ) -> Result<(), StoreError> {
        q("UPDATE personal_push_subscription SET last_wake_at = ?2 WHERE id = ?1 AND owner_subject = ?3")
            .bind(id)
            .bind(at).bind(owner)
            .execute(&self.backend)
            .await?;
        Ok(())
    }

    /// Native-only adapters; session routes must derive their verified personal subject.
    pub async fn list_native_personal_identities(
        &self,
        account: &str,
    ) -> Result<Vec<IdentityRow>, StoreError> {
        let owner = self
            .native_personal_subject(account)
            .await?
            .ok_or(StoreError::NotFound)?;
        // Variants are served with their effective profile (empty fields come from
        // the base) so sending, signatures and JMAP never see a half-empty identity.
        let mut rows = crate::personal_identity::resolve_variants(
            self.list_personal_identities(&owner).await?,
        );
        for row in &mut rows {
            row.account_id = account.into();
        }
        Ok(rows)
    }
    pub async fn get_native_personal_identity(
        &self,
        account: &str,
        id: &str,
    ) -> Result<Option<IdentityRow>, StoreError> {
        let owner = self
            .native_personal_subject(account)
            .await?
            .ok_or(StoreError::NotFound)?;
        let Some(mut row) = self.get_personal_identity(&owner, id).await? else {
            return Ok(None);
        };
        if let Some(base_id) = row.variant_of.clone()
            && let Some(base) = self.get_personal_identity(&owner, &base_id).await?
        {
            row = row.resolved_against(&base);
        }
        row.account_id = account.into();
        Ok(Some(row))
    }
    pub async fn upsert_native_personal_identity(
        &self,
        row: &IdentityRow,
    ) -> Result<(), StoreError> {
        let mut owned = row.clone();
        owned.account_id = self
            .native_personal_subject(&row.account_id)
            .await?
            .ok_or(StoreError::NotFound)?;
        self.upsert_personal_identity(&owned).await
    }

    /// Seed a native identity without replacing a personal profile.
    pub async fn seed_native_personal_identity(&self, row: &IdentityRow) -> Result<(), StoreError> {
        let mut owned = row.clone();
        owned.account_id = self
            .native_personal_subject(&row.account_id)
            .await?
            .ok_or(StoreError::NotFound)?;
        self.seed_personal_identity(&owned).await
    }
}

fn personal_notification_rules_from_row(r: &Row) -> NotificationRulesRow {
    NotificationRulesRow {
        account_id: r.get_string("owner_subject"),
        rule_json: r.get_string("rule_json"),
        quiet_hours_json: r.get_string("quiet_hours_json"),
        enabled: r.get_i64("enabled") != 0,
        updated_at: r.get_string("updated_at"),
    }
}
fn push_sub_from_row(r: &Row) -> PushSubscriptionRow {
    PushSubscriptionRow {
        id: r.get_string("id"),
        account_id: r.get_string("owner_subject"),
        transport: r.get_string("transport"),
        endpoint: r.get_string("endpoint"),
        p256dh: r.get_opt_string("p256dh"),
        auth: r.get_opt_string("auth"),
        app_id: r.get_opt_string("app_id"),
        expires_at: r.get_opt_string("expires_at"),
        created_at: r.get_string("created_at"),
        last_wake_at: r.get_opt_string("last_wake_at"),
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    async fn isolation(store: Store) {
        let identity = |owner: &str, name: &str| IdentityRow {
            id: "shared-provider-id".into(),
            account_id: owner.into(),
            name: name.into(),
            email: "authorized@example.test".into(),
            reply_to: None,
            signature_html: Some("<p>Rich</p>".into()),
            signature_text: Some("Plain".into()),
            signature_name: Some("work".into()),
            reply_signature_name: Some(format!("reply-{owner}")),
            organization: Some(format!("Company {owner}")),
            auto_bcc: Some("Audit <audit@example.test>; second@example.test".into()),
            pgp_key_id: Some(format!("key-{owner}")),
            sent_mailbox_id: None,
            source: "configured".into(),
            ..Default::default()
        };
        store
            .upsert_personal_identity(&identity("po1-a", "Realm A"))
            .await
            .unwrap();
        store
            .upsert_personal_identity(&identity("po1-b", "Realm B"))
            .await
            .unwrap();
        assert_eq!(
            store.list_personal_identities("po1-a").await.unwrap()[0].name,
            "Realm A"
        );
        assert_eq!(
            store
                .get_personal_identity("po1-b", "shared-provider-id")
                .await
                .unwrap()
                .unwrap()
                .name,
            "Realm B"
        );
        assert!(
            store
                .delete_personal_identity(
                    "po1-b",
                    "shared-provider-id",
                    crate::personal_identity::VariantPolicy::Reject
                )
                .await
                .unwrap()
                == crate::personal_identity::IdentityDelete::Deleted
        );
        assert!(
            store
                .get_personal_identity("po1-a", "shared-provider-id")
                .await
                .unwrap()
                .is_some()
        );
        let row = store
            .get_personal_identity("po1-a", "shared-provider-id")
            .await
            .unwrap()
            .unwrap();
        assert_eq!(row.organization.as_deref(), Some("Company po1-a"));
        assert_eq!(
            row.auto_bcc.as_deref(),
            Some("Audit <audit@example.test>; second@example.test")
        );
        assert_eq!(row.pgp_key_id.as_deref(), Some("key-po1-a"));
        assert_eq!(row.reply_signature_name.as_deref(), Some("reply-po1-a"));
        let rules = NotificationRulesRow {
            account_id: "po1-a".into(),
            enabled: true,
            rule_json: "[]".into(),
            quiet_hours_json: "{}".into(),
            updated_at: String::new(),
        };
        store.put_notification_rules(&rules).await.unwrap();
        assert!(
            store
                .get_personal_notification_rules("po1-a")
                .await
                .unwrap()
                .is_none()
        );
        store.put_personal_notification_rules(&rules).await.unwrap();
        assert!(
            store
                .get_personal_notification_rules("po1-b")
                .await
                .unwrap()
                .is_none()
        );
        let mut push = PushSubscriptionRow {
            id: "old-subscription".into(),
            account_id: "po1-a".into(),
            transport: "unifiedpush".into(),
            endpoint: "https://push.example.test/endpoint".into(),
            p256dh: None,
            auth: None,
            app_id: None,
            expires_at: None,
            created_at: "2026-01-01T00:00:00Z".into(),
            last_wake_at: None,
        };
        store.upsert_push_subscription(&push).await.unwrap();
        assert!(
            store
                .list_personal_push_subscriptions("po1-a")
                .await
                .unwrap()
                .is_empty()
        );
        store
            .upsert_personal_push_subscription(&push)
            .await
            .unwrap();
        push.account_id = "po1-b".into();
        push.id = "new-subscription".into();
        assert!(matches!(
            store.upsert_personal_push_subscription(&push).await,
            Err(StoreError::NotFound)
        ));
        store
            .delete_personal_push_subscription("po1-b", Some(&push.endpoint), None)
            .await
            .unwrap();
        assert_eq!(
            store
                .list_personal_push_subscriptions("po1-a")
                .await
                .unwrap()
                .len(),
            1
        );
        store
            .delete_personal_push_subscription("po1-a", Some(&push.endpoint), None)
            .await
            .unwrap();
        store
            .upsert_personal_push_subscription(&push)
            .await
            .unwrap();
        // A stale dispatcher result from the old owner cannot remove or touch the replacement.
        store
            .delete_personal_push_subscription("po1-a", None, Some("old-subscription"))
            .await
            .unwrap();
        store
            .touch_personal_push_wake("po1-a", "new-subscription", "later")
            .await
            .unwrap();
        let rows = store
            .list_personal_push_subscriptions("po1-b")
            .await
            .unwrap();
        assert_eq!(rows.len(), 1);
        assert!(rows[0].last_wake_at.is_none());
        assert_eq!(
            store.list_push_subscriptions("po1-a").await.unwrap().len(),
            1,
            "legacy bytes stay intact"
        );
    }
    #[tokio::test]
    async fn personal_delivery_sqlite() {
        isolation(
            Store::open_in_memory(crate::ServerKey::generate())
                .await
                .unwrap(),
        )
        .await;
    }
    #[tokio::test]
    async fn personal_delivery_postgres() {
        use sqlx::Connection;
        let Ok(dsn) = std::env::var("MW_TEST_PG") else {
            eprintln!("SKIP: MW_TEST_PG absent");
            return;
        };
        let schema = format!("personal_delivery_{}", uuid::Uuid::new_v4().simple());
        let mut admin = sqlx::PgConnection::connect(&dsn).await.unwrap();
        sqlx::query(&format!("CREATE SCHEMA {schema}"))
            .execute(&mut admin)
            .await
            .unwrap();
        let mut scoped = url::Url::parse(&dsn).unwrap();
        scoped
            .query_pairs_mut()
            .append_pair("options", &format!("-csearch_path={schema}"));
        isolation(
            Store::open(scoped.as_str(), crate::ServerKey::generate())
                .await
                .unwrap(),
        )
        .await;
        sqlx::query(&format!("DROP SCHEMA {schema} CASCADE"))
            .execute(&mut admin)
            .await
            .unwrap();
    }
}

/// t50hp-e9: `personal_layer` answers what `get_setting` per key and
/// `get_personal_notification_rules(..).enabled` answer, on both dialects.
#[cfg(test)]
mod personal_layer_tests {
    use crate::{NotificationRulesRow, ServerKey, Store};
    async fn exercise(store: Store) {
        let suffix = uuid::Uuid::new_v4().simple().to_string();
        let (a, b, owner) = (
            format!("e9:a:{suffix}"),
            format!("e9:b:{suffix}"),
            format!("owner-{suffix}"),
        );
        let (values, rules) = store.personal_layer(&[&a, &b], Some(&owner)).await.unwrap();
        assert!(values.is_empty() && rules.is_none(), "nothing stored");
        store.set_setting(&a, "{\"x\":1}").await.unwrap();
        let (values, rules) = store.personal_layer(&[&a, &b], Some(&owner)).await.unwrap();
        assert_eq!(
            values.get(&a),
            store.get_setting(&a).await.unwrap().as_ref()
        );
        assert!(!values.contains_key(&b) && rules.is_none());
        for enabled in [true, false] {
            store
                .put_personal_notification_rules(&NotificationRulesRow {
                    account_id: owner.clone(),
                    rule_json: "{}".into(),
                    quiet_hours_json: "{}".into(),
                    enabled,
                    updated_at: "2026-11-25T00:00:00Z".into(),
                })
                .await
                .unwrap();
            let (_, rules) = store.personal_layer(&[&a], Some(&owner)).await.unwrap();
            assert_eq!(
                rules,
                store
                    .get_personal_notification_rules(&owner)
                    .await
                    .unwrap()
                    .map(|r| r.enabled)
            );
            assert_eq!(rules, Some(enabled));
        }
        // No owner: the rules are not read.
        let (_, rules) = store.personal_layer(&[&a], None).await.unwrap();
        assert_eq!(rules, None);
        // Another owner's rules never answer.
        let (_, rules) = store
            .personal_layer(&[], Some("someone-else"))
            .await
            .unwrap();
        assert_eq!(rules, None);
    }
    #[tokio::test]
    async fn sqlite_personal_layer_equals_the_separate_reads() {
        exercise(Store::open_in_memory(ServerKey::generate()).await.unwrap()).await;
    }
    #[tokio::test]
    async fn postgres_personal_layer_equals_the_separate_reads() {
        let Some(url) = std::env::var("MW_TEST_PG")
            .ok()
            .filter(|url| !url.is_empty())
        else {
            return;
        };
        exercise(Store::open(&url, ServerKey::generate()).await.unwrap()).await;
    }
}
