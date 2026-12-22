//! Security-centre repositories over the existing 0033 schema.
use crate::backend::{Row, q};
use crate::{Store, StoreError};
use serde::Serialize;
use sha2::{Digest, Sha256};

/// One cookie authentication read ([`Store::authed_session_unit`]). Request
/// data only; never retained beyond the request that read it.
#[derive(Clone)]
pub struct AuthedSessionUnit {
    pub session: crate::Session,
    /// Telemetry (the touch-due test), as the primary read returns it.
    pub last_seen: Option<String>,
    /// `(created_at, COALESCE(activity_at, created_at))` of the same row.
    pub clocks: (String, String),
    /// Whether the account is a linked-mailbox target (the linked-login policy applies).
    pub linked_policy_required: bool,
}

#[derive(Debug, Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionDevice {
    pub user_agent: String,
    pub ip: String,
    pub client_type: String,
    pub device_label: String,
    pub client_version: String,
    /// Informational browser recognition only; never a session/factor credential.
    #[serde(skip)]
    pub recognition_hash: Option<String>,
}
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SecuritySession {
    pub handle: String,
    pub account_id: String,
    pub username: String,
    pub created_at: String,
    pub last_seen: String,
    pub last_activity: String,
    #[serde(flatten)]
    pub device: SessionDevice,
    /// Set for a `Linked mailbox access` session. Never serialized with the row:
    /// each route decides who may see the origin.
    #[serde(skip)]
    pub linked: Option<LinkedOrigin>,
}
/// Where a linked-mailbox session came from: the account that owns the link.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LinkedOrigin {
    /// The owning account's sign-in name; `None` once that account is gone
    /// (no live primary session for its principal, or the principal retired).
    pub origin_email: Option<String>,
    /// The owning account's id, for the administrator's link to it. Like the email,
    /// it is never part of the user's own listing.
    pub origin_account_id: Option<String>,
    /// Device label of the owner's live primary session (never its address or location).
    pub origin_device_label: Option<String>,
    /// When the link was created (unix seconds); `None` if the link is gone.
    pub link_created_at: Option<i64>,
}
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SigninEvent {
    pub id: String,
    pub account_id: Option<String>,
    pub username_attempted: String,
    pub ts: i64,
    pub result: String,
    pub method: String,
    pub ip: String,
    pub user_agent: String,
    pub geo_country: Option<String>,
    pub reason: String,
}
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RememberedDevice {
    pub id: String,
    pub account_id: String,
    pub label: String,
    pub created_at: i64,
    pub expires_at: i64,
    pub last_used_at: i64,
}
fn device_row(row: &Row) -> RememberedDevice {
    RememberedDevice {
        id: row.get_string("id"),
        account_id: row.get_string("account_id"),
        label: row.get_string("label"),
        created_at: row.get_i64("created_at"),
        expires_at: row.get_i64("expires_at"),
        last_used_at: row.get_i64("last_used_at"),
    }
}
impl Store {
    /// Bounded credential-free sample for the deployment expiry assessment.
    /// A missing projected scope here means that its expiry was not inspected.
    pub async fn api_key_posture_scopes(&self) -> Result<(Vec<Option<String>>, bool), StoreError> {
        let rows = q(
            "SELECT CASE WHEN octet_length(scopes)<=8192 THEN scopes ELSE NULL END AS scope
            FROM api_keys WHERE revoked_at IS NULL ORDER BY id LIMIT 257",
        )
        .fetch_all(&self.backend)
        .await?;
        let limited = rows.len() > 256;
        let scopes = rows
            .into_iter()
            .take(256)
            .map(|row| row.try_get_opt_string("scope"))
            .collect::<Result<Vec<_>, _>>()?;
        Ok((scopes, limited))
    }

    pub async fn security_posture_counts(
        &self,
        stale_before: &str,
    ) -> Result<serde_json::Value, StoreError> {
        let coverage=q("WITH known AS (SELECT id AS account_id FROM accounts UNION SELECT account_id FROM sessions UNION SELECT account_id FROM signin_identity) SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN EXISTS(SELECT 1 FROM totp_secrets t WHERE t.account_id=known.account_id AND t.confirmed=1) OR EXISTS(SELECT 1 FROM webauthn_credentials w WHERE w.account_id=known.account_id) THEN 1 ELSE 0 END),0) AS enrolled FROM known").fetch_optional(&self.backend).await?.ok_or(StoreError::NotFound)?;
        let admins=q("SELECT COUNT(*) AS n FROM admin_account a WHERE disabled=0 AND NOT EXISTS(SELECT 1 FROM admin_totp t WHERE t.account_id=a.id) AND NOT EXISTS(SELECT 1 FROM admin_webauthn_credentials w WHERE w.account_id=a.id)").fetch_optional(&self.backend).await?.ok_or(StoreError::NotFound)?.get_i64("n");
        let keys=q("SELECT COUNT(*) AS n FROM api_keys WHERE revoked_at IS NULL AND COALESCE(last_used_at,created_at)<?1").bind(stale_before).fetch_optional(&self.backend).await?.ok_or(StoreError::NotFound)?.get_i64("n");
        Ok(
            serde_json::json!({"knownAccounts":coverage.get_i64("total"),"accountsWithFactor":coverage.get_i64("enrolled"),"adminsWithoutFactor":admins,"staleApiKeys":keys}),
        )
    }
    pub async fn security_account_for_address(
        &self,
        address: &str,
    ) -> Result<Option<String>, StoreError> {
        Ok(q("SELECT account_id FROM signin_identity WHERE lower(address)=?1 ORDER BY seen_at DESC,event_id DESC,account_id DESC LIMIT 1").bind(address.to_ascii_lowercase()).fetch_optional(&self.backend).await?.map(|row|row.get_string("account_id")))
    }
    pub async fn security_account_address(
        &self,
        account: &str,
    ) -> Result<Option<String>, StoreError> {
        Ok(
            q("SELECT address AS username_attempted FROM signin_identity WHERE account_id=?1")
                .bind(account)
                .fetch_optional(&self.backend)
                .await?
                .map(|row| row.get_string("username_attempted")),
        )
    }
    /// Preserve the original authentication lifetime and device while rotating a cookie.
    /// A concurrently revoked old session cannot be resurrected by the replacement.
    pub async fn rotate_session_security(&self, old: &str, new: &str) -> Result<bool, StoreError> {
        if old == new {
            return Ok(false);
        }
        let mut tx = self.backend.begin().await?;
        // Same order as principal retirement: identity lock, then session lock.
        // Otherwise a PostgreSQL DELETE snapshot can miss a concurrently copied
        // replacement session after waiting for the old session's row lock.
        q("UPDATE identity_serialization SET id=id WHERE id=1")
            .execute_tx(&mut tx)
            .await?;
        // Serialize against another rotation/revocation of this same old session.
        if q("UPDATE sessions SET last_seen=last_seen WHERE id=?1 AND linked_internal=0")
            .bind(old)
            .execute_tx(&mut tx)
            .await?
            == 0
        {
            return Ok(false);
        }
        let changed = q("UPDATE sessions SET (created_at,last_seen,activity_at,user_agent,ip,client_type,device_label,client_version,authentication_method,oidc_logout_json)=(SELECT created_at,last_seen,activity_at,user_agent,ip,client_type,device_label,client_version,authentication_method,oidc_logout_json FROM sessions WHERE id=?1) WHERE id=?2 AND linked_internal=0 AND account_id=(SELECT account_id FROM sessions WHERE id=?1)")
            .bind(old).bind(new).execute_tx(&mut tx).await?;
        if changed != 1 {
            return Ok(false);
        }
        // A rotation cannot replace an independently authenticated identity.
        if !q("SELECT session_id FROM session_principal WHERE session_id=?1")
            .bind(new)
            .fetch_all_tx(&mut tx)
            .await?
            .is_empty()
        {
            return Ok(false);
        }
        q("INSERT INTO session_principal(session_id,principal_id,binding_id,primary_account_id,auth_time,authentication_method) SELECT ?2,principal_id,binding_id,primary_account_id,auth_time,authentication_method FROM session_principal WHERE session_id=?1")
            .bind(old).bind(new).execute_tx(&mut tx).await?;
        q("DELETE FROM sessions WHERE id=?1")
            .bind(old)
            .execute_tx(&mut tx)
            .await?;
        let hash: String = Sha256::digest(old.as_bytes())
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect();
        q("DELETE FROM native_sessions WHERE token_hash=?1")
            .bind(hash)
            .execute_tx(&mut tx)
            .await?;
        tx.commit().await?;
        crate::authority_publication::mirror::expedite_store(self); // t121-p1-e1 (A-1): revocation committed
        Ok(true)
    }
    pub async fn set_session_authentication(
        &self,
        id: &str,
        method: &str,
    ) -> Result<(), StoreError> {
        q("UPDATE sessions SET authentication_method=?2 WHERE id=?1")
            .bind(id)
            .bind(method)
            .execute(&self.backend)
            .await?;
        Ok(())
    }
    pub async fn session_authentication(&self, id: &str) -> Result<String, StoreError> {
        Ok(q("SELECT authentication_method FROM sessions WHERE id=?1")
            .bind(id)
            .fetch_optional(&self.backend)
            .await?
            .map(|r| r.get_string("authentication_method"))
            .unwrap_or_default())
    }
    pub async fn set_passkey_discoverable(
        &self,
        credential: &str,
        account: &str,
        enabled: bool,
    ) -> Result<(), StoreError> {
        q("UPDATE webauthn_credentials SET discoverable=?3 WHERE credential_id=?1 AND account_id=?2").bind(credential).bind(account).bind(i64::from(enabled)).execute(&self.backend).await?;
        Ok(())
    }
    pub async fn passkey_discoverable(&self, credential: &str) -> Result<bool, StoreError> {
        Ok(
            q("SELECT discoverable FROM webauthn_credentials WHERE credential_id=?1")
                .bind(credential)
                .fetch_optional(&self.backend)
                .await?
                .is_some_and(|r| r.get_i64("discoverable") != 0),
        )
    }

    pub async fn session_clock(&self, id: &str) -> Result<Option<(String, String)>, StoreError> {
        Ok(q("SELECT created_at,last_seen FROM sessions WHERE id=?1")
            .bind(id)
            .fetch_optional(&self.backend)
            .await?
            .map(|r| (r.get_string("created_at"), r.get_string("last_seen"))))
    }

    /// t50hp-e9: the cookie authentication unit in ONE statement — what
    /// [`Store::get_primary_session_with_activity`], [`Store::session_activity_clock`]
    /// and [`Store::linked_direct_login_policy_required`] read separately, from
    /// the same row in the same snapshot. Same filters and credential opening as
    /// the primary read (`linked_internal=0`; a row that does not open is an
    /// error). The linked-login flag equals the separate read for a primary
    /// session: its `linked_internal=1` branch cannot match this row.
    pub async fn authed_session_unit(&self, id: &str) -> Result<AuthedSessionUnit, StoreError> {
        let row = q("SELECT s.id,s.account_id,s.username,s.jmap_url,s.api_url,s.sealed_creds,s.last_seen,s.created_at,COALESCE(s.activity_at,s.created_at) AS activity_at,CAST(CASE WHEN EXISTS(SELECT 1 FROM linked_account la WHERE la.account_id=s.account_id) THEN 1 ELSE 0 END AS BIGINT) AS linked_required FROM sessions s WHERE s.id=?1 AND s.linked_internal=0")
            .bind(id).fetch_optional(&self.backend).await?.ok_or(StoreError::NotFound)?;
        let session = crate::Session {
            id: row.get_string("id"),
            account_id: row.get_string("account_id"),
            username: row.get_string("username"),
            jmap_url: row.get_string("jmap_url"),
            api_url: row.get_string("api_url"),
            credentials: crate::decode_creds(&self.key.open(&row.get_blob("sealed_creds"))?)?,
        };
        Ok(AuthedSessionUnit {
            session,
            last_seen: row.try_get_opt_string("last_seen").ok().flatten(),
            clocks: (row.get_string("created_at"), row.get_string("activity_at")),
            linked_policy_required: row.get_i64("linked_required") != 0,
        })
    }

    /// Original sign-in and genuine user activity, independent of background traffic.
    pub async fn session_activity_clock(
        &self,
        id: &str,
    ) -> Result<Option<(String, String)>, StoreError> {
        Ok(q("SELECT created_at,COALESCE(activity_at,created_at) AS activity_at FROM sessions WHERE id=?1")
            .bind(id).fetch_optional(&self.backend).await?
            .map(|row| (row.get_string("created_at"), row.get_string("activity_at"))))
    }

    /// Only an already-authenticated foreground activity request may call this.
    /// UPDATE never recreates a concurrently revoked or rotated credential.
    pub async fn record_session_activity(&self, id: &str, at: &str) -> Result<bool, StoreError> {
        // Normalize the historical clock before comparing it, and update it in
        // the same transaction as the live session: revocation cannot recreate
        // a credential or record activity for an already-removed credential.
        let historical_at = chrono::DateTime::parse_from_rfc3339(at)
            .map_err(|_| StoreError::Corrupt("invalid session activity time".into()))?
            .with_timezone(&chrono::Utc)
            .to_rfc3339_opts(chrono::SecondsFormat::Nanos, true);
        let mut tx = self.backend.begin().await?;
        let changed = q("UPDATE sessions SET activity_at=?2 WHERE id=?1")
            .bind(id)
            .bind(at)
            .execute_tx(&mut tx)
            .await?
            == 1;
        if changed {
            q("INSERT INTO user_activity(account_id,last_seen_at) SELECT account_id,?2 FROM sessions WHERE id=?1 ON CONFLICT(account_id) DO UPDATE SET last_seen_at=CASE WHEN excluded.last_seen_at>user_activity.last_seen_at THEN excluded.last_seen_at ELSE user_activity.last_seen_at END")
                .bind(id).bind(&historical_at).execute_tx(&mut tx).await?;
        }
        tx.commit().await?;
        Ok(changed)
    }

    /// Persist device metadata and cap concurrent sessions under an account write
    /// lock. The current login always survives; revoked native markers go too.
    pub async fn record_session_device(
        &self,
        id: &str,
        account: &str,
        device: &SessionDevice,
        max_sessions: usize,
    ) -> Result<Vec<String>, StoreError> {
        let mut tx = self.backend.begin().await?;
        let key = format!("sessionWriteLock:{account}");
        q("INSERT INTO settings (key,value) VALUES (?1,'0') ON CONFLICT(key) DO NOTHING")
            .bind(&key)
            .execute_tx(&mut tx)
            .await?;
        q("UPDATE settings SET value=value WHERE key=?1")
            .bind(&key)
            .execute_tx(&mut tx)
            .await?;
        let updated = q("UPDATE sessions SET user_agent=?3,ip=?4,client_type=?5,device_label=?6,client_version=?7 WHERE id=?1 AND account_id=?2")
            .bind(id).bind(account).bind(&device.user_agent).bind(&device.ip).bind(&device.client_type).bind(&device.device_label).bind(&device.client_version).execute_tx(&mut tx).await?;
        if updated == 0 {
            return Err(StoreError::NotFound);
        }
        let rows = q("SELECT id FROM sessions WHERE account_id=?1 AND linked_internal<>2 ORDER BY CASE WHEN id=?2 THEN 0 ELSE 1 END, created_at DESC,id DESC")
            .bind(account).bind(id).fetch_all_tx(&mut tx).await?;
        let evicted: Vec<_> = rows
            .iter()
            .skip(max_sessions.clamp(1, 100))
            .map(|r| r.get_string("id"))
            .collect();
        for old in &evicted {
            q("DELETE FROM sessions WHERE id=?1 AND account_id=?2")
                .bind(old)
                .bind(account)
                .execute_tx(&mut tx)
                .await?;
            let hash: String = Sha256::digest(old.as_bytes())
                .iter()
                .map(|b| format!("{b:02x}"))
                .collect();
            q("DELETE FROM native_sessions WHERE token_hash=?1")
                .bind(hash)
                .execute_tx(&mut tx)
                .await?;
        }
        tx.commit().await?;
        if !evicted.is_empty() {
            crate::authority_publication::mirror::expedite_store(self); // t121-p1-e1 (A-1): revocation committed
        }
        Ok(evicted)
    }
    pub async fn list_security_sessions(
        &self,
        account: Option<&str>,
        limit: u32,
    ) -> Result<Vec<SecuritySession>, StoreError> {
        let rows=q("SELECT id,account_id,username,created_at,last_seen,COALESCE(activity_at,created_at) AS last_activity,user_agent,ip,client_type,device_label,client_version,CAST(linked_internal AS BIGINT) AS linked_internal FROM sessions WHERE linked_internal<>2 AND (?1 IS NULL OR account_id=?1) ORDER BY last_seen DESC,id LIMIT ?2")
            .bind(account).bind(i64::from(limit.clamp(1,1000))).fetch_all(&self.backend).await?;
        let mut out = Vec::with_capacity(rows.len());
        for r in &rows {
            let linked = if r.get_i64("linked_internal") == 1 {
                Some(
                    self.linked_origin(&r.get_string("id"), &r.get_string("account_id"))
                        .await?,
                )
            } else {
                None
            };
            out.push(SecuritySession {
                linked,
                handle: crate::session_handle(&r.get_string("id")),
                account_id: r.get_string("account_id"),
                username: r.get_string("username"),
                created_at: r.get_string("created_at"),
                // t50hp-e22: a touch buffered in this process is newer.
                last_seen: crate::ephemeral::touch_buffer::later(
                    r.get_string("last_seen"),
                    self.buffered_last_seen(&r.get_string("id")),
                ),
                last_activity: r.get_string("last_activity"),
                device: SessionDevice {
                    user_agent: r.get_opt_string("user_agent").unwrap_or_default(),
                    ip: r.get_opt_string("ip").unwrap_or_default(),
                    client_type: r
                        .get_opt_string("client_type")
                        .unwrap_or_else(|| "browser".into()),
                    device_label: r.get_opt_string("device_label").unwrap_or_default(),
                    client_version: r.get_opt_string("client_version").unwrap_or_default(),
                    recognition_hash: None,
                },
            });
        }
        // Same order as the query, on the merged time (stable: ties keep id order).
        out.sort_by(|a, b| b.last_seen.cmp(&a.last_seen));
        Ok(out)
    }
    /// Resolve the link behind a private linked session. The link keeps the
    /// session id sealed, bound to owner+link+subject, so the candidates (links
    /// to this account) are opened and compared rather than joined.
    async fn linked_origin(
        &self,
        session: &str,
        account: &str,
    ) -> Result<LinkedOrigin, StoreError> {
        let links = q("SELECT id,owner_principal_id,child_subject,sealed_session,created_at FROM linked_account WHERE account_id=?1 ORDER BY created_at,id")
            .bind(account).fetch_all(&self.backend).await?;
        for link in &links {
            let owner = link.get_string("owner_principal_id");
            let opened = self.key.open_bound(
                &link.get_blob("sealed_session"),
                "linked-source-v1",
                &[
                    &owner,
                    &link.get_string("id"),
                    &link.get_string("child_subject"),
                ],
            );
            if opened.ok().as_deref() != Some(session.as_bytes()) {
                continue;
            }
            let email = q("SELECT s.username,s.account_id,s.device_label FROM session_principal sp JOIN sessions s ON s.id=sp.session_id AND s.account_id=sp.primary_account_id JOIN identity_principal p ON p.id=sp.principal_id WHERE sp.principal_id=?1 AND s.linked_internal=0 AND p.state='active' ORDER BY s.last_seen DESC LIMIT 1")
                .bind(&owner).fetch_optional(&self.backend).await?;
            return Ok(LinkedOrigin {
                origin_email: email.as_ref().map(|r| r.get_string("username")),
                origin_account_id: email.as_ref().map(|r| r.get_string("account_id")),
                origin_device_label: email
                    .as_ref()
                    .and_then(|r| r.get_opt_string("device_label"))
                    .filter(|l| !l.is_empty()),
                link_created_at: Some(link.get_i64("created_at")),
            });
        }
        Ok(LinkedOrigin {
            origin_email: None,
            origin_account_id: None,
            origin_device_label: None,
            link_created_at: None,
        })
    }
    pub async fn record_signin_event(&self, event: &SigninEvent) -> Result<(), StoreError> {
        self.record_auth_event(
            event,
            crate::AuthSurface::Webmail,
            None,
            crate::AuthLogLimits::default(),
        )
        .await
    }
    pub async fn signin_history(
        &self,
        account: &str,
        before: i64,
        result: Option<&str>,
        limit: u32,
    ) -> Result<Vec<SigninEvent>, StoreError> {
        let rows=q("SELECT id,account_id,username_attempted,ts,result,method,ip,user_agent,geo_country,reason FROM signin_event WHERE surface='webmail' AND account_id=?1 AND ts<=?2 AND (?3 IS NULL OR result=?3) ORDER BY ts DESC,id DESC LIMIT ?4")
            .bind(account).bind(before).bind(result).bind(i64::from(limit.clamp(1,500))).fetch_all(&self.backend).await?;
        Ok(rows
            .iter()
            .map(|r| SigninEvent {
                id: r.get_string("id"),
                account_id: r.get_opt_string("account_id"),
                username_attempted: r.get_string("username_attempted"),
                ts: r.get_i64("ts"),
                result: r.get_string("result"),
                method: r.get_string("method"),
                ip: r.get_string("ip"),
                user_agent: r.get_string("user_agent"),
                geo_country: r.get_opt_string("geo_country"),
                reason: r.get_string("reason"),
            })
            .collect())
    }
    /// Atomically recognize a browser within the verified principal namespace.
    /// The persisted key contains only a scoped digest; neither cookie nor session
    /// credentials are stored. Concurrent first sign-ins classify exactly one new.
    pub async fn register_browser_device(
        &self,
        session: &str,
        fingerprint: &str,
        now: i64,
    ) -> Result<bool, StoreError> {
        if fingerprint.len() != 64 || !fingerprint.bytes().all(|b| b.is_ascii_hexdigit()) {
            return Err(StoreError::Corrupt(
                "invalid browser recognition digest".into(),
            ));
        }
        let subject = self
            .session_policy_subject(session)
            .await?
            .ok_or(StoreError::NotFound)?;
        let mut digest = Sha256::new();
        digest.update(b"mailwoman-browser-recognition-v1\0");
        for part in [subject.personal_subject.as_bytes(), fingerprint.as_bytes()] {
            digest.update((part.len() as u64).to_be_bytes());
            digest.update(part);
        }
        let encoded = digest
            .finalize()
            .iter()
            .map(|byte| format!("{byte:02x}"))
            .collect::<String>();
        let key = format!("recognized-browser:v1:{encoded}");
        Ok(
            q("INSERT INTO settings(key,value) VALUES(?1,?2) ON CONFLICT(key) DO NOTHING")
                .bind(&key)
                .bind(now.to_string())
                .execute(&self.backend)
                .await?
                == 1,
        )
    }

    /// Read recognition in this session's verified principal namespace. This does
    /// not register a device or grant authentication/remembered-factor trust.
    pub async fn browser_device_known(
        &self,
        session: &str,
        fingerprint: &str,
    ) -> Result<bool, StoreError> {
        if fingerprint.len() != 64 || !fingerprint.bytes().all(|b| b.is_ascii_hexdigit()) {
            return Ok(false);
        }
        let subject = self
            .session_policy_subject(session)
            .await?
            .ok_or(StoreError::NotFound)?;
        let mut digest = Sha256::new();
        digest.update(b"mailwoman-browser-recognition-v1\0");
        for part in [subject.personal_subject.as_bytes(), fingerprint.as_bytes()] {
            digest.update((part.len() as u64).to_be_bytes());
            digest.update(part);
        }
        let encoded = digest
            .finalize()
            .iter()
            .map(|byte| format!("{byte:02x}"))
            .collect::<String>();
        Ok(self
            .get_setting(&format!("recognized-browser:v1:{encoded}"))
            .await?
            .is_some())
    }

    pub async fn put_remembered_device(
        &self,
        device: &RememberedDevice,
        token_hash: &str,
    ) -> Result<(), StoreError> {
        q("INSERT INTO remembered_device(id,account_id,token_hash,label,created_at,expires_at,last_used_at) VALUES(?1,?2,?3,?4,?5,?6,?7)")
            .bind(&device.id).bind(&device.account_id).bind(token_hash).bind(&device.label).bind(device.created_at).bind(device.expires_at).bind(device.last_used_at).execute(&self.backend).await?;
        Ok(())
    }
    pub async fn remembered_devices(
        &self,
        account: &str,
        now: i64,
    ) -> Result<Vec<RememberedDevice>, StoreError> {
        let rows=q("SELECT id,account_id,label,created_at,expires_at,last_used_at FROM remembered_device WHERE account_id=?1 AND expires_at>?2 ORDER BY last_used_at DESC LIMIT 100")
            .bind(account).bind(now).fetch_all(&self.backend).await?;
        Ok(rows.iter().map(device_row).collect())
    }
    pub async fn use_remembered_device(
        &self,
        account: &str,
        token_hash: &str,
        now: i64,
    ) -> Result<bool, StoreError> {
        Ok(q("UPDATE remembered_device SET last_used_at=?3 WHERE account_id=?1 AND token_hash=?2 AND expires_at>?3")
            .bind(account).bind(token_hash).bind(now).execute(&self.backend).await? != 0)
    }
    pub async fn revoke_remembered_device(
        &self,
        account: &str,
        id: &str,
    ) -> Result<bool, StoreError> {
        Ok(
            q("DELETE FROM remembered_device WHERE account_id=?1 AND id=?2")
                .bind(account)
                .bind(id)
                .execute(&self.backend)
                .await?
                != 0,
        )
    }
    pub async fn account_activity(
        &self,
        account: &str,
        limit: u32,
    ) -> Result<Vec<crate::AuditRow>, StoreError> {
        let target = format!("account:{account}");
        let rows=q("SELECT id,ts,actor,actor_kind,action,target,detail_json,ip FROM audit_log WHERE actor=?1 OR target=?2 ORDER BY ts DESC,id DESC LIMIT ?3")
            .bind(account).bind(target).bind(i64::from(limit.clamp(1,500))).fetch_all(&self.backend).await?;
        Ok(rows
            .iter()
            .map(|r| crate::AuditRow {
                id: r.get_string("id"),
                ts: r.get_string("ts"),
                actor: r.get_string("actor"),
                actor_kind: r.get_string("actor_kind"),
                action: r.get_string("action"),
                target: r.get_opt_string("target"),
                detail_json: r.get_string("detail_json"),
                ip: r.get_opt_string("ip"),
            })
            .collect())
    }
}

// ── t97: the security centre overview ────────────────────────────────────────
// Read-only aggregates for the admin Overview tiles. Every query is bounded and
// returns counts or short lists; no credential material is read.

/// One known mailbox account and the second factors it has.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FactorAccount {
    pub account_id: String,
    /// The address last used to sign in (or the stored account user name).
    pub address: Option<String>,
    pub totp: bool,
    pub passkey: bool,
}
/// Failed and blocked sign-ins in one time bucket.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SigninBucket {
    /// Bucket start, Unix seconds.
    pub t: i64,
    pub failed: i64,
    pub blocked: i64,
}
/// A source of failed sign-ins.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SigninSource {
    pub ip: String,
    pub country: Option<String>,
    pub count: i64,
}
/// A recent security audit row.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SecurityAuditItem {
    pub id: String,
    pub ts: String,
    pub actor: String,
    pub actor_kind: String,
    pub action: String,
    pub target: Option<String>,
}
impl Store {
    /// Every known mailbox account with its factor flags (t97). Known accounts are
    /// the same union the posture count uses.
    pub async fn security_factor_accounts(&self) -> Result<Vec<FactorAccount>, StoreError> {
        let rows = q("WITH known AS (SELECT id AS account_id FROM accounts UNION SELECT account_id FROM sessions UNION SELECT account_id FROM signin_identity) SELECT known.account_id AS account_id, COALESCE((SELECT s.address FROM signin_identity s WHERE s.account_id=known.account_id),(SELECT a.username FROM accounts a WHERE a.id=known.account_id)) AS address, CAST(CASE WHEN EXISTS(SELECT 1 FROM totp_secrets t WHERE t.account_id=known.account_id AND t.confirmed=1) THEN 1 ELSE 0 END AS BIGINT) AS totp, CAST(CASE WHEN EXISTS(SELECT 1 FROM webauthn_credentials w WHERE w.account_id=known.account_id) THEN 1 ELSE 0 END AS BIGINT) AS passkey FROM known LIMIT 200000")
            .fetch_all(&self.backend)
            .await?;
        Ok(rows
            .iter()
            .map(|r| FactorAccount {
                account_id: r.get_string("account_id"),
                address: r.get_opt_string("address"),
                totp: r.get_i64("totp") != 0,
                passkey: r.get_i64("passkey") != 0,
            })
            .collect())
    }
    /// Failed and blocked sign-ins since `since`, summed per `width`-second bucket
    /// (repeats folded into one history row count once per repeat).
    pub async fn security_signin_buckets(
        &self,
        since: i64,
        width: i64,
        surface: Option<&str>,
    ) -> Result<Vec<SigninBucket>, StoreError> {
        let width = width.max(60);
        let rows = q("SELECT CAST((last_seen/?2)*?2 AS BIGINT) AS b, CAST(SUM(CASE WHEN result='failure' THEN repeat_count ELSE 0 END) AS BIGINT) AS failed, CAST(SUM(CASE WHEN result='blocked' THEN repeat_count ELSE 0 END) AS BIGINT) AS blocked FROM signin_event WHERE last_seen>=?1 AND result IN ('failure','blocked') AND (?3 IS NULL OR surface=?3) GROUP BY b ORDER BY b")
            .bind(since)
            .bind(width)
            .bind(surface)
            .fetch_all(&self.backend)
            .await?;
        Ok(rows
            .iter()
            .map(|r| SigninBucket {
                t: r.get_i64("b"),
                failed: r.get_i64("failed"),
                blocked: r.get_i64("blocked"),
            })
            .collect())
    }
    /// The sources with the most failed or blocked sign-ins since `since`.
    pub async fn security_signin_sources(
        &self,
        since: i64,
        limit: i64,
    ) -> Result<Vec<SigninSource>, StoreError> {
        let rows = q("SELECT ip, MAX(geo_country) AS country, CAST(SUM(repeat_count) AS BIGINT) AS n FROM signin_event WHERE last_seen>=?1 AND result IN ('failure','blocked') AND ip<>'' GROUP BY ip ORDER BY n DESC, ip LIMIT ?2")
            .bind(since)
            .bind(limit.clamp(1, 50))
            .fetch_all(&self.backend)
            .await?;
        Ok(rows
            .iter()
            .map(|r| SigninSource {
                ip: r.get_string("ip"),
                country: r.get_opt_string("country"),
                count: r.get_i64("n"),
            })
            .collect())
    }
    /// The countries with the most failed or blocked sign-ins since `since`.
    pub async fn security_signin_countries(
        &self,
        since: i64,
        limit: i64,
    ) -> Result<Vec<(String, i64)>, StoreError> {
        let rows = q("SELECT geo_country AS country, CAST(SUM(repeat_count) AS BIGINT) AS n FROM signin_event WHERE last_seen>=?1 AND result IN ('failure','blocked') AND geo_country IS NOT NULL AND geo_country<>'' GROUP BY geo_country ORDER BY n DESC, geo_country LIMIT ?2")
            .bind(since)
            .bind(limit.clamp(1, 50))
            .fetch_all(&self.backend)
            .await?;
        Ok(rows
            .iter()
            .map(|r| (r.get_string("country"), r.get_i64("n")))
            .collect())
    }
    /// The latest successful administrator sign-ins: (user name, time, source).
    pub async fn security_recent_admin_signins(
        &self,
        limit: i64,
    ) -> Result<Vec<(String, i64, String)>, StoreError> {
        let rows = q("SELECT username_attempted, last_seen, ip FROM signin_event WHERE surface='admin' AND result='success' ORDER BY last_seen DESC, id DESC LIMIT ?1")
            .bind(limit.clamp(1, 50))
            .fetch_all(&self.backend)
            .await?;
        Ok(rows
            .iter()
            .map(|r| {
                (
                    r.get_string("username_attempted"),
                    r.get_i64("last_seen"),
                    r.get_string("ip"),
                )
            })
            .collect())
    }
    /// Request-protection actions since `since`: (enforced, observed only).
    pub async fn security_protection_event_counts(
        &self,
        since: i64,
    ) -> Result<(i64, i64), StoreError> {
        let row = q("SELECT CAST(COALESCE(SUM(CASE WHEN enforced=1 THEN 1 ELSE 0 END),0) AS BIGINT) AS enforced, CAST(COALESCE(SUM(CASE WHEN enforced=1 THEN 0 ELSE 1 END),0) AS BIGINT) AS observed FROM request_protection_event WHERE observed_at>=?1 AND action<>'cleared'")
            .bind(since)
            .fetch_optional(&self.backend)
            .await?
            .ok_or(StoreError::NotFound)?;
        Ok((row.get_i64("enforced"), row.get_i64("observed")))
    }
    /// The latest security audit rows: the `security` category plus the policy,
    /// step-up, console-path and protection-policy actions, and every
    /// change to a `twofa.`, `session.` or `security.` setting.
    pub async fn security_recent_audit(
        &self,
        limit: i64,
    ) -> Result<Vec<SecurityAuditItem>, StoreError> {
        let rows = q("SELECT id, ts, actor, actor_kind, action, target FROM audit_log WHERE category='security' OR action IN ('twofa-policy-set','passkey-policy-refused','step-up-refused','step-up-locked','admin-console-path-changed','admin-console-path-applied','admin-console-path-generated','protection-policy-changed') OR (action='setting-changed' AND (target LIKE 'setting:twofa.%' OR target LIKE 'setting:session.%' OR target LIKE 'setting:security.%')) ORDER BY ts DESC, id DESC LIMIT ?1")
            .bind(limit.clamp(1, 50))
            .fetch_all(&self.backend)
            .await?;
        Ok(rows
            .iter()
            .map(|r| SecurityAuditItem {
                id: r.get_string("id"),
                ts: r.get_string("ts"),
                actor: r.get_string("actor"),
                actor_kind: r.get_string("actor_kind"),
                action: r.get_string("action"),
                target: r.get_opt_string("target"),
            })
            .collect())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{Credentials, ServerKey};
    #[tokio::test]
    async fn posture_counts_password_and_environment_admin_factors_accurately() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        for (id, source, password, disabled) in [
            ("db", "db", Some("hash"), 0_i64),
            ("env", "env-bootstrap", None, 0),
            ("disabled", "db", Some("hash"), 1),
        ] {
            q("INSERT INTO admin_account(id,username,display_name,password_hash,disabled,source,created_at,updated_at) VALUES(?1,?1,?1,?2,?3,?4,0,0)").bind(id).bind(password).bind(disabled).bind(source).execute(&store.backend).await.unwrap();
        }
        assert_eq!(
            store
                .security_posture_counts("2000-01-01T00:00:00Z")
                .await
                .unwrap()["adminsWithoutFactor"],
            2
        );
        q("INSERT INTO admin_webauthn_credentials(credential_id,account_id,cose_public_key,sign_count,transports,label,created_at,backup_eligible,backup_state,uv_initialized) VALUES('key','db',?1,0,'[]','fixture','2026-01-01',0,0,1)").bind(vec![1u8]).execute(&store.backend).await.unwrap();
        assert_eq!(
            store
                .security_posture_counts("2000-01-01T00:00:00Z")
                .await
                .unwrap()["adminsWithoutFactor"],
            1
        );
        q("INSERT INTO admin_totp(account_id,sealed_secret,last_step,enrolled_at) VALUES('env',?1,0,0)").bind(vec![1u8]).execute(&store.backend).await.unwrap();
        assert_eq!(
            store
                .security_posture_counts("2000-01-01T00:00:00Z")
                .await
                .unwrap()["adminsWithoutFactor"],
            0
        );
    }
    #[tokio::test]
    async fn activity_migration_keeps_old_baseline_and_rotation_cannot_extend_it() {
        let pool = sqlx::sqlite::SqlitePoolOptions::new()
            .max_connections(1)
            .connect("sqlite::memory:")
            .await
            .unwrap();
        sqlx::raw_sql("CREATE TABLE sessions(id TEXT,created_at TEXT,last_seen TEXT); INSERT INTO sessions VALUES('old','2020-01-01T00:00:00Z','2020-01-02T00:00:00Z');").execute(&pool).await.unwrap();
        sqlx::raw_sql(include_str!(
            "../migrations/0045_mailbox_session_activity.sql"
        ))
        .execute(&pool)
        .await
        .unwrap();
        let baseline: String =
            sqlx::query_scalar("SELECT activity_at FROM sessions WHERE id='old'")
                .fetch_one(&pool)
                .await
                .unwrap();
        assert_eq!(baseline, "2020-01-02T00:00:00Z");

        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let creds = Credentials {
            username: "alice".into(),
            password: "fixture".into(),
        };
        let old = store
            .create_session("alice", "alice", "engine", "engine", &creds)
            .await
            .unwrap();
        q("UPDATE sessions SET created_at='2020-01-01T00:00:00Z',activity_at='2020-01-02T00:00:00Z' WHERE id=?1").bind(&old).execute(&store.backend).await.unwrap();
        store.touch_session(&old).await.unwrap(); // background request telemetry
        assert_eq!(
            store.session_activity_clock(&old).await.unwrap().unwrap(),
            ("2020-01-01T00:00:00Z".into(), baseline)
        );
        assert!(
            store
                .record_session_activity(&old, "2020-01-03T00:00:00Z")
                .await
                .unwrap()
        );
        let new = store
            .create_session("alice", "alice", "engine", "engine", &creds)
            .await
            .unwrap();
        assert!(store.rotate_session_security(&old, &new).await.unwrap());
        assert_eq!(
            store.session_activity_clock(&new).await.unwrap().unwrap(),
            ("2020-01-01T00:00:00Z".into(), "2020-01-03T00:00:00Z".into())
        );
        assert!(
            !store
                .record_session_activity(&old, "2020-01-04T00:00:00Z")
                .await
                .unwrap()
        );
        store.delete_session(&new).await.unwrap();
        assert!(
            !store
                .record_session_activity(&new, "2020-01-04T00:00:00Z")
                .await
                .unwrap()
        );
    }

    #[tokio::test]
    async fn upgrade_revokes_legacy_mail_sessions_but_preserves_accounts_and_admin_sessions() {
        let pool = sqlx::sqlite::SqlitePoolOptions::new()
            .max_connections(1)
            .connect("sqlite::memory:")
            .await
            .unwrap();
        let mut before = sqlx::migrate!("./migrations");
        before.migrations.to_mut().retain(|m| m.version < 36);
        before.run(&pool).await.unwrap();
        sqlx::query("INSERT INTO accounts(id,kind,host,port,tls,username,sealed_creds) VALUES('a','imap','example.org',993,'implicit','alice',X'01')").execute(&pool).await.unwrap();
        sqlx::query("INSERT INTO sessions(id,account_id,username,jmap_url,api_url,sealed_creds,created_at,last_seen) VALUES('old','a','alice','engine','engine',X'01','2026-01-01','2026-01-01')").execute(&pool).await.unwrap();
        sqlx::query("INSERT INTO native_sessions(token_hash,account_id,client_type,created_at,last_seen) VALUES('hash','a','native','2026-01-01','2026-01-01')").execute(&pool).await.unwrap();
        sqlx::query("INSERT INTO admin_sessions(token_hash,admin_id,created_at,last_seen,expires_at,absolute_expires_at) VALUES('admin-hash','root','2026-01-01','2026-01-01',2000000000,2000000000)").execute(&pool).await.unwrap();
        let store = Store::init_sqlite(pool, ServerKey::generate())
            .await
            .unwrap();
        for (query, expected) in [
            ("SELECT COUNT(*) AS n FROM sessions", 0),
            ("SELECT COUNT(*) AS n FROM native_sessions", 0),
            ("SELECT COUNT(*) AS n FROM accounts", 1),
            ("SELECT COUNT(*) AS n FROM admin_sessions", 1),
        ] {
            let row = q(query)
                .fetch_optional(&store.backend)
                .await
                .unwrap()
                .unwrap();
            assert_eq!(row.get_i64("n"), expected, "{query}");
        }
    }
    #[tokio::test]
    async fn rotation_preserves_security_lifetime_and_cannot_resurrect_revoked_session() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let creds = Credentials {
            username: "alice".into(),
            password: "service-password".into(),
        };
        let old = store
            .create_session("alice", "alice", "engine", "engine", &creds)
            .await
            .unwrap();
        let new = store
            .create_session("alice", "alice", "engine", "engine", &creds)
            .await
            .unwrap();
        q("UPDATE sessions SET created_at='2020-01-01T00:00:00Z',user_agent='browser',authentication_method='header-auth' WHERE id=?1").bind(&old).execute(&store.backend).await.unwrap();
        assert!(store.rotate_session_security(&old, &new).await.unwrap());
        assert!(store.get_session(&old).await.is_err());
        assert_eq!(
            store.session_authentication(&new).await.unwrap(),
            "header-auth"
        );
        let rows = store
            .list_security_sessions(Some("alice"), 10)
            .await
            .unwrap();
        assert_eq!(rows[0].created_at, "2020-01-01T00:00:00Z");
        assert_eq!(rows[0].device.user_agent, "browser");
        assert!(!store.rotate_session_security(&old, &new).await.unwrap());
    }
    #[tokio::test]
    async fn session_cap_keeps_new_login_and_metadata_never_returns_credentials() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let creds = Credentials {
            username: "alice".into(),
            password: "secret-password".into(),
        };
        let old = store
            .create_session("alice", "alice", "engine", "engine", &creds)
            .await
            .unwrap();
        let new = store
            .create_session("alice", "alice", "engine", "engine", &creds)
            .await
            .unwrap();
        let device = SessionDevice {
            client_version: "browser/1.2.3".into(),
            ..SessionDevice::default()
        };
        assert_eq!(
            store
                .record_session_device(&new, "alice", &device, 1)
                .await
                .unwrap(),
            vec![old.clone()]
        );
        assert!(matches!(
            store.get_session(&old).await,
            Err(StoreError::NotFound)
        ));
        let rows = store
            .list_security_sessions(Some("alice"), 10)
            .await
            .unwrap();
        assert_eq!(rows.len(), 1);
        assert_eq!(rows[0].device.client_version, "browser/1.2.3");
        let json = serde_json::to_string(&rows).unwrap();
        assert!(!json.contains(&new));
        assert!(!json.contains("secret-password"));
        assert!(
            store
                .list_security_sessions(Some("bob"), 10)
                .await
                .unwrap()
                .is_empty()
        );
    }
    #[tokio::test]
    async fn remembered_tokens_are_scoped_expiring_and_not_in_listings() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let device = RememberedDevice {
            id: "d".into(),
            account_id: "alice".into(),
            label: "Laptop".into(),
            created_at: 10,
            expires_at: 20,
            last_used_at: 10,
        };
        store
            .put_remembered_device(&device, "hashed-only")
            .await
            .unwrap();
        assert!(
            !store
                .use_remembered_device("bob", "hashed-only", 11)
                .await
                .unwrap()
        );
        assert!(
            store
                .use_remembered_device("alice", "hashed-only", 11)
                .await
                .unwrap()
        );
        assert!(
            !store
                .use_remembered_device("alice", "hashed-only", 20)
                .await
                .unwrap()
        );
        assert!(
            !serde_json::to_string(&store.remembered_devices("alice", 11).await.unwrap())
                .unwrap()
                .contains("hashed-only")
        );
        assert!(!store.revoke_remembered_device("bob", "d").await.unwrap());
        assert!(store.revoke_remembered_device("alice", "d").await.unwrap());
    }
}

#[cfg(test)]
mod linked_origin_tests {
    use super::*;
    use crate::{Credentials, ServerKey};
    async fn sql(store: &Store, query: &'static str, binds: &[&str]) {
        let mut statement = q(query);
        for value in binds {
            statement = statement.bind(*value);
        }
        statement.execute(&store.backend).await.unwrap();
    }
    #[tokio::test]
    async fn a_linked_session_names_the_account_that_owns_the_link() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let creds = Credentials {
            username: "x".into(),
            password: "synthetic".into(),
        };
        let owner = store
            .create_session("acct-alice", "alice@example.test", "j", "a", &creds)
            .await
            .unwrap();
        let child = store
            .create_session("acct-bob", "bob@other.test", "j", "a", &creds)
            .await
            .unwrap();
        let plain = store
            .create_session("acct-bob", "bob@other.test", "j", "a", &creds)
            .await
            .unwrap();
        sql(
            &store,
            "INSERT INTO identity_principal(id,state,created_at) VALUES('p-alice','active',1)",
            &[],
        )
        .await;
        sql(&store, "INSERT INTO identity_binding(id,principal_id,kind,authority,subject,created_at) VALUES('b-alice','p-alice','k','a','alice',1)", &[]).await;
        sql(&store, "INSERT INTO session_principal(session_id,principal_id,binding_id,primary_account_id,auth_time,authentication_method) VALUES(?1,'p-alice','b-alice','acct-alice',1,'password')", &[&owner]).await;
        sql(&store, "UPDATE sessions SET linked_internal=1,client_type='linked',device_label='Linked mailbox access' WHERE id=?1", &[&child]).await;
        let sealed = store
            .key
            .seal_bound(
                child.as_bytes(),
                "linked-source-v1",
                &["p-alice", "link-1", "bob-subject"],
            )
            .unwrap();
        q("INSERT INTO linked_account(id,owner_principal_id,child_principal_id,child_subject,account_id,display_name,sealed_session,revision,created_at) VALUES('link-1','p-alice','p-alice','bob-subject','acct-bob','Bob',?1,'r',1700000000)")
            .bind(sealed).execute(&store.backend).await.unwrap();
        let rows = store
            .list_security_sessions(Some("acct-bob"), 10)
            .await
            .unwrap();
        let linked: Vec<_> = rows.iter().filter(|r| r.linked.is_some()).collect();
        assert_eq!(linked.len(), 1, "only the private linked session is marked");
        let origin = linked[0].linked.as_ref().unwrap();
        assert_eq!(origin.origin_email.as_deref(), Some("alice@example.test"));
        assert_eq!(origin.origin_account_id.as_deref(), Some("acct-alice"));
        assert_eq!(origin.link_created_at, Some(1_700_000_000));
        assert!(
            rows.iter()
                .any(|r| r.handle == crate::session_handle(&plain) && r.linked.is_none())
        );
        // The origin account listing never carries the child's link rows.
        assert!(
            store
                .list_security_sessions(Some("acct-alice"), 10)
                .await
                .unwrap()
                .iter()
                .all(|r| r.linked.is_none())
        );
        // The origin account goes away: unknown, not an error.
        store.delete_session(&owner).await.ok();
        sql(
            &store,
            "DELETE FROM session_principal WHERE session_id=?1",
            &[&owner],
        )
        .await;
        let rows = store
            .list_security_sessions(Some("acct-bob"), 10)
            .await
            .unwrap();
        let origin = rows.iter().find_map(|r| r.linked.as_ref()).unwrap();
        assert_eq!(origin.origin_email, None);
        assert_eq!(origin.link_created_at, Some(1_700_000_000));
    }
}
#[cfg(test)]
mod browser_recognition_tests {
    use super::*;
    use crate::identity_principal::VerifiedPrimary;
    async fn session(store: &Store, account: &str, realm: &str, subject: &str) -> String {
        let url = format!("https://{realm}.example.test/session");
        let id = store
            .create_session(
                account,
                "same@example.test",
                &url,
                &format!("https://{realm}.example.test/api"),
                &crate::Credentials {
                    username: "same".into(),
                    password: "synthetic".into(),
                },
            )
            .await
            .unwrap();
        store
            .set_session_authentication(&id, "header-auth")
            .await
            .unwrap();
        store
            .bind_verified_primary(
                &id,
                VerifiedPrimary {
                    account_id: account,
                    kind: "header",
                    authority: "trusted-header",
                    subject,
                },
                100,
            )
            .await
            .unwrap()
            .unwrap();
        id
    }
    #[tokio::test]
    async fn browser_recognition_is_atomic_and_scoped_to_verified_principals() {
        let store = Store::open_in_memory(crate::ServerKey::generate())
            .await
            .unwrap();
        let first = session(&store, "shared-upstream-id", "realm-a", "alice").await;
        let second = session(&store, "shared-upstream-id", "realm-a", "alice").await;
        let digest = "a".repeat(64);
        assert!(!store.browser_device_known(&first, &digest).await.unwrap());
        let (one, two) = tokio::join!(
            store.register_browser_device(&first, &digest, 100),
            store.register_browser_device(&second, &digest, 100)
        );
        assert_ne!(
            one.unwrap(),
            two.unwrap(),
            "concurrent first logins must classify exactly one new browser"
        );
        assert!(
            !store
                .register_browser_device(&first, &digest, 101)
                .await
                .unwrap()
        );
        let other_realm = session(&store, "shared-upstream-id", "realm-b", "alice").await;
        let other_user = session(&store, "shared-upstream-id", "realm-a", "bob").await;
        assert!(store.browser_device_known(&second, &digest).await.unwrap());
        assert!(
            !store
                .browser_device_known(&other_realm, &digest)
                .await
                .unwrap()
        );
        assert!(
            !store
                .browser_device_known(&other_user, &digest)
                .await
                .unwrap()
        );
        assert!(
            store
                .register_browser_device(&other_realm, &digest, 101)
                .await
                .unwrap()
        );
        assert!(
            store
                .register_browser_device(&other_user, &digest, 101)
                .await
                .unwrap()
        );
        let records = q("SELECT key,value FROM settings WHERE key LIKE 'recognized-browser:v1:%'")
            .fetch_all(&store.backend)
            .await
            .unwrap();
        assert_eq!(records.len(), 3);
        for row in records {
            let key = row.get_string("key");
            assert!(!key.contains(&digest) && !key.contains("shared-upstream-id"));
        }
        let device = SessionDevice {
            recognition_hash: Some(digest),
            ..SessionDevice::default()
        };
        assert!(
            !serde_json::to_string(&device)
                .unwrap()
                .contains("recognition")
        );
        assert!(
            store
                .register_browser_device(&first, "raw-cookie", 100)
                .await
                .is_err()
        );
    }
}

/// t50hp-e9: `authed_session_unit` answers exactly what the three separate
/// reads it replaces answer, for every row shape the authentication sees.
#[cfg(test)]
mod authed_session_unit_tests {
    use super::*;
    use crate::{Credentials, ServerKey};
    async fn sql(store: &Store, query: &'static str, binds: &[&str]) {
        let mut statement = q(query);
        for value in binds {
            statement = statement.bind(*value);
        }
        statement.execute(&store.backend).await.unwrap();
    }
    async fn same_as_separate_reads(store: &Store, id: &str, account: &str) -> AuthedSessionUnit {
        let unit = store.authed_session_unit(id).await.unwrap();
        let (session, last_seen) = store.get_primary_session_with_activity(id).await.unwrap();
        assert_eq!(
            (
                &unit.session.id,
                &unit.session.account_id,
                &unit.session.username,
                &unit.session.jmap_url,
                &unit.session.api_url
            ),
            (
                &session.id,
                &session.account_id,
                &session.username,
                &session.jmap_url,
                &session.api_url
            )
        );
        assert_eq!(
            unit.session.credentials.username,
            session.credentials.username
        );
        assert_eq!(
            unit.session.credentials.password,
            session.credentials.password
        );
        assert_eq!(unit.last_seen, last_seen);
        assert_eq!(
            Some(unit.clocks.clone()),
            store.session_activity_clock(id).await.unwrap()
        );
        assert_eq!(
            unit.linked_policy_required,
            store
                .linked_direct_login_policy_required(id, account)
                .await
                .unwrap()
        );
        unit
    }
    async fn exercise(store: Store) {
        let suffix = uuid::Uuid::new_v4().simple().to_string();
        let account = format!("acct-unit-{suffix}");
        let creds = Credentials {
            username: format!("unit-{suffix}@example.test"),
            password: "synthetic".into(),
        };
        let id = store
            .create_session(&account, &creds.username, "engine", "engine", &creds)
            .await
            .unwrap();
        let unit = same_as_separate_reads(&store, &id, &account).await;
        assert!(!unit.linked_policy_required);
        assert_eq!(
            unit.clocks.0, unit.clocks.1,
            "no activity yet: activity = created"
        );
        // Activity recorded: the same row's new clock, never the old one.
        assert!(
            store
                .record_session_activity(&id, "2000-01-01T00:00:00Z")
                .await
                .unwrap()
        );
        let unit = same_as_separate_reads(&store, &id, &account).await;
        assert_eq!(unit.clocks.1, "2000-01-01T00:00:00Z");
        // The account becomes a linked-mailbox target: the policy flag follows.
        let principal = format!("p-unit-{suffix}");
        let link = format!("l-unit-{suffix}");
        sql(
            &store,
            "INSERT INTO identity_principal(id,state,created_at) VALUES(?1,'active',1)",
            &[&principal],
        )
        .await;
        q("INSERT INTO linked_account(id,owner_principal_id,child_principal_id,child_subject,account_id,display_name,sealed_session,revision,created_at) VALUES(?1,?2,?2,?3,?4,'Unit',?5,'r',1)")
            .bind(link.as_str()).bind(principal.as_str()).bind(format!("subject-{suffix}")).bind(account.as_str())
            .bind(vec![0u8; 8]).execute(&store.backend).await.unwrap();
        let unit = same_as_separate_reads(&store, &id, &account).await;
        assert!(unit.linked_policy_required);
        // An internal (linked) session row is not a primary session.
        sql(
            &store,
            "UPDATE sessions SET linked_internal=1 WHERE id=?1",
            &[&id],
        )
        .await;
        assert!(matches!(
            store.authed_session_unit(&id).await,
            Err(StoreError::NotFound)
        ));
        assert!(store.get_primary_session_with_activity(&id).await.is_err());
        sql(
            &store,
            "UPDATE sessions SET linked_internal=0 WHERE id=?1",
            &[&id],
        )
        .await;
        // Signed out / revoked: no row.
        store.delete_session(&id).await.unwrap();
        assert!(matches!(
            store.authed_session_unit(&id).await,
            Err(StoreError::NotFound)
        ));
        sql(&store, "DELETE FROM linked_account WHERE id=?1", &[&link]).await;
        sql(
            &store,
            "DELETE FROM identity_principal WHERE id=?1",
            &[&principal],
        )
        .await;
    }
    #[tokio::test]
    async fn sqlite_unit_equals_the_separate_reads() {
        exercise(Store::open_in_memory(ServerKey::generate()).await.unwrap()).await;
    }
    #[tokio::test]
    async fn postgres_unit_equals_the_separate_reads() {
        let Some(url) = std::env::var("MW_TEST_PG")
            .ok()
            .filter(|url| !url.is_empty())
        else {
            eprintln!("[authed_session_unit] MW_TEST_PG unset: Postgres leg not run");
            return;
        };
        exercise(Store::open(&url, ServerKey::generate()).await.unwrap()).await;
    }
}
