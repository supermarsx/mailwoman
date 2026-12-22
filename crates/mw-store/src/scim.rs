//! Domain-scoped SCIM directory. Only bindings created here are manageable.
//! A disabled or deleted resource keeps a local access hold, never an upstream delete.
use crate::{
    Store, StoreError,
    backend::{Dialect, Row, Tx},
    q,
    user_lifecycle::{LifecycleChange, UserLifecycle},
};
use serde::Serialize;
use std::collections::HashMap;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Token {
    pub id: String,
    pub label: String,
    pub domain: String,
    pub created_at: i64,
    pub last_used_at: Option<i64>,
    pub revoked_at: Option<i64>,
}
impl Token {
    fn read(row: Row) -> Self {
        Self {
            id: row.get_string("id"),
            label: row.get_string("label"),
            domain: row.get_string("domain"),
            created_at: row.get_i64("created_at"),
            last_used_at: row.get_opt_i64("last_used_at"),
            revoked_at: row.get_opt_i64("revoked_at"),
        }
    }
}

#[derive(Clone, Debug, Default)]
pub struct Resource {
    pub id: String,
    pub name: String,
    pub display_name: String,
    pub external_id: Option<String>,
    /// Present for a User, absent for a Group.
    pub address: Option<String>,
    pub active: bool,
    pub members: Vec<String>,
    /// Internal compare-and-set guard for read/modify/write PATCH operations.
    pub revision: String,
}
impl Resource {
    pub fn kind(&self) -> &'static str {
        if self.address.is_some() {
            "User"
        } else {
            "Group"
        }
    }
}
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Change {
    Create,
    Replace,
    Delete,
}
pub const MAX_MEMBERS: usize = 2000;
pub const MAX_PAGE: i64 = 100;

impl Store {
    /// An explicitly provisioned SCIM mailbox qualifies for first login. The
    /// provider's domain, access holds and sign-in policy are checked separately.
    pub async fn scim_login_allowed(&self, address: &str) -> Result<bool, StoreError> {
        let address = crate::user_lifecycle::access_identity(address)?;
        Ok(q(
            "SELECT r.id FROM scim_resource r JOIN mail_user m ON m.address=r.address
              WHERE r.address=?1 AND r.kind='User' AND r.removed_at IS NULL
                AND m.status='active' AND m.domain=r.domain
                AND NOT EXISTS (SELECT 1 FROM domain_alias a WHERE a.alias=r.domain)",
        )
        .bind(address)
        .fetch_opt_scalar_string(&self.backend)
        .await?
        .is_some())
    }

    pub async fn issue_scim_token(&self, token: &Token, digest: &str) -> Result<(), StoreError> {
        q("INSERT INTO scim_token(id,label,domain,digest,created_at) VALUES(?1,?2,?3,?4,?5)")
            .bind(&token.id)
            .bind(&token.label)
            .bind(&token.domain)
            .bind(digest)
            .bind(token.created_at)
            .execute(&self.backend)
            .await?;
        Ok(())
    }
    pub async fn scim_tokens(&self) -> Result<Vec<Token>, StoreError> {
        let rows = q(
            "SELECT id,label,domain,created_at,last_used_at,revoked_at FROM scim_token
                      ORDER BY created_at DESC,id",
        )
        .fetch_all(&self.backend)
        .await?;
        Ok(rows.into_iter().map(Token::read).collect())
    }
    pub async fn revoke_scim_token(&self, id: &str, now: i64) -> Result<(), StoreError> {
        q("UPDATE scim_token SET revoked_at=?2 WHERE id=?1 AND revoked_at IS NULL")
            .bind(id)
            .bind(now)
            .execute(&self.backend)
            .await?;
        Ok(())
    }
    pub async fn authenticate_scim(
        &self,
        digest: &str,
        now: i64,
    ) -> Result<Option<Token>, StoreError> {
        // No bearer value is persisted. Re-evaluate the exact domain on every call:
        // a subsequently configured alias must not expand the issuer's scope.
        let Some(row) = q(
            "SELECT id,label,domain,created_at,last_used_at,revoked_at FROM scim_token
             WHERE digest=?1 AND revoked_at IS NULL
             AND NOT EXISTS(SELECT 1 FROM domain_alias a WHERE a.alias=scim_token.domain)",
        )
        .bind(digest)
        .fetch_optional(&self.backend)
        .await?
        else {
            return Ok(None);
        };
        let token = Token::read(row);
        if token.last_used_at.is_none_or(|last| last < now) {
            q("UPDATE scim_token SET last_used_at=?2 WHERE id=?1 AND revoked_at IS NULL")
                .bind(&token.id)
                .bind(now)
                .execute(&self.backend)
                .await?;
        }
        Ok(Some(token))
    }

    /// Equality filters are supplied as a validated selector and a bound value.
    pub async fn scim_page(
        &self,
        token: &Token,
        kind: &str,
        filter: (&str, &str),
        offset: i64,
        count: i64,
    ) -> Result<(i64, Vec<Resource>), StoreError> {
        macro_rules! selection {
            () => {
                " FROM scim_resource r LEFT JOIN mail_user m ON m.address=r.address
                  WHERE r.domain=?1 AND r.kind=?2 AND r.removed_at IS NULL
                    AND (?3='' OR (?3='id' AND r.id=?4) OR (?3='name' AND r.folded_name=?4)
                     OR (?3='external' AND r.external_id=?4) OR (?3='address' AND r.address=?4)
                     OR (?3='active' AND CASE WHEN m.status='active' THEN 'true' ELSE 'false' END=?4))"
            };
        }
        let bind = |sql| {
            q(sql)
                .bind(&token.domain)
                .bind(kind)
                .bind(filter.0)
                .bind(filter.1)
        };
        let total = bind(concat!("SELECT COUNT(*)", selection!()))
            .fetch_scalar_i64(&self.backend)
            .await?;
        if count <= 0 || offset >= total {
            return Ok((total, vec![]));
        }
        let rows = bind(concat!(
            "SELECT r.id,r.name,r.external_id,r.display_name,r.address,r.revision,m.status",
            selection!(),
            " ORDER BY r.id LIMIT ?5 OFFSET ?6"
        ))
        .bind(count.min(MAX_PAGE))
        .bind(offset.max(0))
        .fetch_all(&self.backend)
        .await?;
        // One membership read per bounded page, even for full directory sync.
        let mut memberships: HashMap<String, Vec<String>> = HashMap::new();
        if kind == "Group" && !rows.is_empty() {
            let ids: Vec<_> = rows.iter().map(|row| row.get_string("id")).collect();
            let sql = match self.backend.dialect() {
                Dialect::Sqlite => {
                    "SELECT group_id,user_id FROM scim_member WHERE group_id IN (SELECT value FROM json_each(?1)) ORDER BY group_id,user_id"
                }
                Dialect::Postgres => {
                    "SELECT group_id,user_id FROM scim_member WHERE group_id IN (SELECT value FROM json_array_elements_text(?1::json)) ORDER BY group_id,user_id"
                }
            };
            for entry in q(sql)
                .bind(serde_json::to_string(&ids).map_err(|_| StoreError::Invalid("members"))?)
                .fetch_all(&self.backend)
                .await?
            {
                memberships
                    .entry(entry.get_string("group_id"))
                    .or_default()
                    .push(entry.get_string("user_id"));
            }
        }
        let mut resources = Vec::with_capacity(rows.len());
        for row in rows {
            let id = row.get_string("id");
            let members = memberships.remove(&id).unwrap_or_default();
            resources.push(Resource {
                id,
                name: row.get_string("name"),
                display_name: row.get_string("display_name"),
                external_id: row.get_opt_string("external_id"),
                active: row.get_opt_string("status").as_deref() == Some("active"),
                address: row.get_opt_string("address"),
                revision: row.get_string("revision"),
                members,
            });
        }
        Ok((total, resources))
    }

    /// Recheck token and resource ownership under the same lock as the mutation.
    /// No management path adopts an existing unowned account or lifts an admin hold.
    pub async fn save_scim(
        &self,
        token: &Token,
        r: &Resource,
        change: Change,
        now: i64,
    ) -> Result<Vec<String>, StoreError> {
        let mut tx = self.backend.begin().await?;
        let valid = q("UPDATE scim_token SET last_used_at=?3
            WHERE id=?1 AND domain=?2 AND revoked_at IS NULL
            AND NOT EXISTS(SELECT 1 FROM domain_alias a WHERE a.alias=scim_token.domain)")
        .bind(&token.id)
        .bind(&token.domain)
        .bind(now)
        .execute_tx(&mut tx)
        .await?;
        if valid != 1 {
            return Err(StoreError::Invalid("token"));
        }
        let actor = format!("scim:{}", token.id);
        let revision = Uuid::new_v4().to_string();
        let deleting = change == Change::Delete;
        let mut previous_owner = None;
        let mut sessions = Vec::new();
        if change == Change::Create {
            if let Some(address) = &r.address {
                let (local, domain) = address
                    .rsplit_once('@')
                    .ok_or(StoreError::Invalid("address"))?;
                if domain != token.domain
                    || local.contains('@')
                    || local.is_empty()
                    || crate::user_lifecycle::access_identity(address)? != *address
                {
                    return Err(StoreError::Invalid("address"));
                }
                let inserted = q("INSERT INTO mail_user(address,domain,local_part,origin,status,created_at,created_by,access_identity)
                    SELECT ?1,?2,?3,'provisioned','active',?4,?5,?1 WHERE NOT EXISTS (SELECT 1 FROM admin_users WHERE lower(username)=?1)
                    ON CONFLICT(address) DO NOTHING")
                    .bind(address).bind(domain).bind(local).bind(now).bind(&actor).execute_tx(&mut tx).await?;
                if inserted != 1 {
                    // Re-provisioning gets a fresh SCIM ID. Require the exact
                    // previous external identity as well as the same mailbox.
                    let old = q("DELETE FROM scim_resource WHERE domain=?1 AND address=?2
                        AND external_id=?3 AND removed_at IS NOT NULL RETURNING id")
                    .bind(domain)
                    .bind(address)
                    .bind(r.external_id.clone())
                    .fetch_opt_scalar_string_tx(&mut tx)
                    .await?
                    .ok_or(StoreError::Invalid("conflict"))?;
                    previous_owner = Some(format!("scim-resource:{old}"));
                }
            }
            let inserted = q("INSERT INTO scim_resource(id,domain,kind,name,folded_name,external_id,display_name,address,revision)
                VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9) ON CONFLICT DO NOTHING")
                .bind(&r.id).bind(&token.domain).bind(r.kind()).bind(&r.name).bind(r.name.to_lowercase()).bind(r.external_id.clone())
                .bind(&r.display_name).bind(r.address.clone()).bind(&revision).execute_tx(&mut tx).await?;
            if inserted != 1 {
                return Err(StoreError::Invalid("conflict"));
            }
        } else {
            let changed = q(
                "UPDATE scim_resource SET name=?5,folded_name=?6,external_id=?7,
                 display_name=?8,revision=?9,removed_at=?10
                 WHERE id=?1 AND domain=?2 AND kind=?3 AND revision=?4
                 AND removed_at IS NULL AND COALESCE(address,'')=?11",
            )
            .bind(&r.id)
            .bind(&token.domain)
            .bind(r.kind())
            .bind(&r.revision)
            .bind(&r.name)
            .bind(r.name.to_lowercase())
            .bind(r.external_id.clone())
            .bind(&r.display_name)
            .bind(&revision)
            .bind(deleting.then_some(now))
            .bind(r.address.as_deref().unwrap_or(""))
            .execute_tx(&mut tx)
            .await?;
            if changed != 1 {
                return Err(StoreError::SourceChanged);
            }
        }
        if let Some(address) = &r.address {
            // Read status, actor and CAS revision from the same snapshot.
            let row = q(
                "SELECT status,deleted_at,status_changed_at,status_changed_by,
                (SELECT value FROM settings WHERE key=?3) AS lifecycle_revision
                FROM mail_user WHERE address=?1 AND domain=?2",
            )
            .bind(address)
            .bind(&token.domain)
            .bind(format!("mail-user-lifecycle:{address}"))
            .fetch_all_tx(&mut tx)
            .await?
            .pop()
            .ok_or(StoreError::NotFound)?;
            let current = UserLifecycle {
                directory_address: address.clone(),
                status: row.get_string("status"),
                deleted_at: row.get_opt_i64("deleted_at"),
                changed_at: row.get_opt_i64("status_changed_at"),
                revision: row.get_opt_string("lifecycle_revision").unwrap_or_default(),
            };
            let desired = if deleting || !r.active {
                "disabled"
            } else {
                "active"
            };
            let owner = format!("scim-resource:{}", r.id);
            if current.status != desired || previous_owner.is_some() {
                let expected_owner = previous_owner.as_deref().unwrap_or(&owner);
                if current.status != "active"
                    && (current.status != "disabled"
                        || row.get_opt_string("status_changed_by").as_deref()
                            != Some(expected_owner))
                {
                    return Err(StoreError::Invalid("adminHold"));
                }
                let LifecycleChange::Applied {
                    sessions: revoked, ..
                } = self
                    .change_user_lifecycle_tx(&mut tx, &current, desired, &owner, now)
                    .await?
                else {
                    return Err(StoreError::SourceChanged);
                };
                sessions = revoked;
            }
            q("UPDATE mail_user SET display_name=?2 WHERE address=?1")
                .bind(address)
                .bind(&r.display_name)
                .execute_tx(&mut tx)
                .await?;
            if deleting {
                q("DELETE FROM scim_member WHERE user_id=?1")
                    .bind(&r.id)
                    .execute_tx(&mut tx)
                    .await?;
            }
        } else if deleting {
            q("DELETE FROM scim_resource WHERE id=?1 AND domain=?2")
                .bind(&r.id)
                .bind(&token.domain)
                .execute_tx(&mut tx)
                .await?;
        } else {
            replace_members(&mut tx, &token.domain, r).await?;
        }
        let action = match change {
            Change::Create => "scim-created",
            Change::Replace => "scim-updated",
            Change::Delete => "scim-deprovisioned",
        };
        let detail = serde_json::json!({
            "resourceType": r.kind(),
            "active": r.address.as_ref().map(|_|r.active && !deleting),
            "revokedSessions": sessions.len()
        });
        q(
            "INSERT INTO audit_log(id,ts,actor,actor_kind,action,target,detail_json)
           VALUES(?1,?2,?3,'api-key',?4,?5,?6)",
        )
        .bind(Uuid::new_v4().to_string())
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(actor)
        .bind(action)
        .bind(format!("scim:{}", r.id))
        .bind(detail.to_string())
        .execute_tx(&mut tx)
        .await?;
        tx.commit().await?;
        if r.address.is_some() {
            crate::authority_publication::mirror::expedite_store(self);
        }
        Ok(sessions)
    }
}

async fn replace_members(tx: &mut Tx, domain: &str, r: &Resource) -> Result<(), StoreError> {
    if r.members.len() > MAX_MEMBERS {
        return Err(StoreError::Invalid("members"));
    }
    q("DELETE FROM scim_member WHERE group_id=?1")
        .bind(&r.id)
        .execute_tx(tx)
        .await?;
    if r.members.is_empty() {
        return Ok(());
    }
    let sql = match tx {
        Tx::Sqlite(_) => {
            "INSERT INTO scim_member(group_id,user_id) SELECT ?1,id FROM scim_resource WHERE domain=?2 AND kind='User' AND removed_at IS NULL AND id IN (SELECT value FROM json_each(?3))"
        }
        Tx::Postgres(_) => {
            "INSERT INTO scim_member(group_id,user_id) SELECT ?1,id FROM scim_resource WHERE domain=?2 AND kind='User' AND removed_at IS NULL AND id IN (SELECT value FROM json_array_elements_text(?3::json)) FOR SHARE"
        }
    };
    let ids = serde_json::to_string(&r.members).map_err(|_| StoreError::Invalid("members"))?;
    if q(sql)
        .bind(&r.id)
        .bind(domain)
        .bind(ids)
        .execute_tx(tx)
        .await?
        != r.members.len() as u64
    {
        return Err(StoreError::Invalid("members"));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    fn token(domain: &str) -> Token {
        Token {
            id: Uuid::new_v4().to_string(),
            domain: domain.into(),
            label: "fixture".into(),
            created_at: 1,
            last_used_at: None,
            revoked_at: None,
        }
    }
    fn user(address: &str) -> Resource {
        Resource {
            id: Uuid::new_v4().to_string(),
            name: address.to_string(),
            display_name: "Test User".into(),
            address: Some(address.into()),
            active: true,
            ..Default::default()
        }
    }
    #[tokio::test]
    async fn scim_domain_isolation_cas_and_admin_holds() {
        let store = Store::open_in_memory(crate::ServerKey::generate())
            .await
            .unwrap();
        let first = token("a.test");
        let second = token("b.test");
        let rotated = token("a.test");
        for (token, digest) in [(&first, "a"), (&second, "b"), (&rotated, "new")] {
            store.issue_scim_token(token, digest).await.unwrap();
        }
        assert!(store.authenticate_scim("bogus", 2).await.unwrap().is_none());
        let address = "alice@a.test";
        let alice = user(address);
        assert!(
            store
                .save_scim(&second, &alice, Change::Create, 2)
                .await
                .is_err()
        );
        store
            .save_scim(&first, &alice, Change::Create, 2)
            .await
            .unwrap();
        assert!(store.scim_login_allowed("ALICE@a.test").await.unwrap());
        assert_eq!(
            store
                .scim_page(&second, "User", ("id", &alice.id), 0, 1)
                .await
                .unwrap()
                .0,
            0
        );
        let group = Resource {
            id: Uuid::new_v4().to_string(),
            name: "group".into(),
            display_name: "Group".into(),
            members: vec![alice.id.clone()],
            ..Default::default()
        };
        assert!(
            store
                .save_scim(&second, &group, Change::Create, 3)
                .await
                .is_err()
        );
        assert_eq!(
            store
                .scim_page(&second, "Group", ("", ""), 0, 1)
                .await
                .unwrap()
                .0,
            0
        );
        store
            .save_scim(&rotated, &group, Change::Create, 3)
            .await
            .unwrap();
        let mut alice = store
            .scim_page(&rotated, "User", ("name", address), 0, 1)
            .await
            .unwrap()
            .1
            .pop()
            .unwrap();
        store.revoke_scim_token(&first.id, 4).await.unwrap();
        assert!(store.authenticate_scim("a", 5).await.unwrap().is_none());
        assert!(
            store
                .save_scim(&first, &alice, Change::Delete, 5)
                .await
                .is_err()
        );
        assert!(
            store
                .save_scim(&second, &alice, Change::Delete, 5)
                .await
                .is_err()
        );
        let session = store
            .create_session(
                "account",
                address,
                "sso",
                "sso",
                &crate::Credentials {
                    username: address.into(),
                    password: String::new(),
                },
            )
            .await
            .unwrap();
        alice.active = false;
        assert_eq!(
            store
                .save_scim(&rotated, &alice, Change::Replace, 6)
                .await
                .unwrap(),
            vec![session.clone()]
        );
        assert!(matches!(
            store.get_session(&session).await,
            Err(StoreError::NotFound)
        ));
        assert!(!store.scim_login_allowed(address).await.unwrap());
        assert!(matches!(
            store.save_scim(&rotated, &alice, Change::Replace, 7).await,
            Err(StoreError::SourceChanged)
        ));
        let before = store.user_lifecycle(address).await.unwrap().unwrap();
        store
            .change_user_lifecycle(&before, "disabled", "operator", 8)
            .await
            .unwrap();
        let mut alice = store
            .scim_page(&rotated, "User", ("id", &alice.id), 0, 1)
            .await
            .unwrap()
            .1
            .pop()
            .unwrap();
        alice.active = true;
        assert!(matches!(
            store.save_scim(&rotated, &alice, Change::Replace, 9).await,
            Err(StoreError::Invalid("adminHold"))
        ));
        assert!(store.directory_access_held(address).await.unwrap());
        store
            .save_scim(&rotated, &alice, Change::Delete, 10)
            .await
            .unwrap();
        assert_eq!(
            store
                .scim_page(&rotated, "User", ("", ""), 0, 100)
                .await
                .unwrap()
                .0,
            0
        );
        assert!(
            store
                .scim_page(&rotated, "Group", ("", ""), 0, 100)
                .await
                .unwrap()
                .1[0]
                .members
                .is_empty()
        );
    }
}

#[cfg(test)]
#[tokio::test]
async fn scim_reprovision_requires_same_external_identity_and_new_resource_id() {
    let store = Store::open_in_memory(crate::ServerKey::generate())
        .await
        .unwrap();
    let token = Token {
        id: Uuid::new_v4().to_string(),
        domain: "a.test".into(),
        label: "fixture".into(),
        created_at: 1,
        last_used_at: None,
        revoked_at: None,
    };
    store.issue_scim_token(&token, "opaque").await.unwrap();
    let address = "again@a.test";
    let mut user = Resource {
        id: Uuid::new_v4().to_string(),
        name: address.into(),
        display_name: "Test User".into(),
        address: Some(address.into()),
        active: true,
        external_id: Some("stable-id".into()),
        ..Default::default()
    };
    store
        .save_scim(&token, &user, Change::Create, 2)
        .await
        .unwrap();
    let previous = store
        .scim_page(&token, "User", ("id", &user.id), 0, 1)
        .await
        .unwrap()
        .1
        .pop()
        .unwrap();
    store
        .save_scim(&token, &previous, Change::Delete, 3)
        .await
        .unwrap();
    assert!(!store.scim_login_allowed(address).await.unwrap());
    user.id = Uuid::new_v4().to_string();
    user.external_id = Some("different-id".into());
    assert!(
        store
            .save_scim(&token, &user, Change::Create, 4)
            .await
            .is_err()
    );
    assert!(store.directory_access_held(address).await.unwrap());
    user.external_id = Some("stable-id".into());
    store
        .save_scim(&token, &user, Change::Create, 5)
        .await
        .unwrap();
    assert!(store.scim_login_allowed(address).await.unwrap());
    assert_eq!(
        store
            .scim_page(&token, "User", ("id", &previous.id), 0, 1)
            .await
            .unwrap()
            .0,
        0
    );
}
