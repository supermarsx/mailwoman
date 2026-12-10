//! Durable draft save claims. No operation may be replayed after uncertain APPEND.
use crate::{
    Store, StoreError,
    backend::{Dialect, Row, Tx, q},
    seal,
};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

pub const MAX_DRAFT_STATE: usize = 1024 * 1024;
pub const MAX_ACCOUNT_DRAFTS: i64 = 100;
const ABSENT_DISCARD_TTL_SECS: i64 = 120;

pub struct DraftSave<'a> {
    pub owner: &'a str,
    pub account_id: &'a str,
    pub id: &'a str,
    pub expected_revision: Option<&'a str>,
    pub operation_id: &'a str,
    pub state: &'a [u8],
    pub summary: &'a [u8],
    pub now: i64,
}
/// Sensitive editor bytes deliberately do not implement Debug.
pub struct AccountDraft {
    pub id: String,
    pub account_id: String,
    pub revision: Option<String>,
    pub email_id: Option<String>,
    pub state: Vec<u8>,
    pub summary: Vec<u8>,
    pub updated_at: i64,
    pub operation_id: String,
    pub operation_message_id: Option<String>,
    pub status: String,
    pub cleanup_email_id: Option<String>,
}
pub enum DraftClaim {
    Claimed,
    Saved(Box<AccountDraft>),
    Conflict,
    Uncertain,
    Refused,
    CleanupPending,
    Limit,
    Invalid,
}
pub enum DraftDiscard {
    Ready(Box<AccountDraft>),
    Gone,
    Conflict,
    Uncertain,
    CleanupPending,
}
fn identifier(value: &str) -> bool {
    !value.is_empty()
        && value.len() <= 128
        && value
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
}

#[derive(Deserialize, Serialize)]
struct AbsentDiscard {
    account: String,
    draft: String,
    operation: String,
    expires: i64,
}

async fn lock_draft_owner(tx: &mut Tx, owner: &str) -> Result<(), StoreError> {
    let lock = format!("draft-owner:{owner}");
    q("INSERT INTO settings(key,value) VALUES(?1,'0') ON CONFLICT(key) DO NOTHING")
        .bind(&lock)
        .execute_tx(tx)
        .await?;
    q("UPDATE settings SET value=value WHERE key=?1")
        .bind(&lock)
        .execute_tx(tx)
        .await?;
    Ok(())
}

fn absent_discard_key(owner: &str) -> String {
    format!("draft-absent-discard:{owner}")
}

async fn active_absent_discards(
    tx: &mut Tx,
    key: &str,
    now: i64,
) -> Result<Vec<AbsentDiscard>, StoreError> {
    let rows = q("SELECT value FROM settings WHERE key=?1")
        .bind(key)
        .fetch_all_tx(tx)
        .await?;
    let Some(row) = rows.first() else {
        return Ok(Vec::new());
    };
    let mut discards: Vec<AbsentDiscard> = serde_json::from_str(&row.get_string("value"))
        .map_err(|_| StoreError::Corrupt("invalid draft discard fence state".into()))?;
    discards.retain(|entry| entry.expires > now);
    Ok(discards)
}

async fn reserve_absent_discard(
    tx: &mut Tx,
    owner: &str,
    account: &str,
    draft: &str,
    operation: &str,
    now: i64,
) -> Result<bool, StoreError> {
    let key = absent_discard_key(owner);
    let mut pending = active_absent_discards(tx, &key, now).await?;
    if pending.iter().any(|entry| {
        entry.account == account && entry.draft == draft && entry.operation == operation
    }) {
        return Ok(true);
    }
    if pending.len() >= MAX_ACCOUNT_DRAFTS as usize {
        return Ok(false);
    }
    pending.push(AbsentDiscard {
        account: account.into(),
        draft: draft.into(),
        operation: operation.into(),
        expires: now.saturating_add(ABSENT_DISCARD_TTL_SECS),
    });
    let value = serde_json::to_string(&pending)
        .map_err(|_| StoreError::Corrupt("invalid draft discard fence state".into()))?;
    q("INSERT INTO settings(key,value) VALUES(?1,?2) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
        .bind(key)
        .bind(value)
        .execute_tx(tx)
        .await?;
    Ok(true)
}

fn fingerprint(input: &DraftSave<'_>) -> String {
    let mut hash = Sha256::new();
    for bytes in [
        input.expected_revision.unwrap_or("").as_bytes(),
        input.state,
        input.summary,
    ] {
        hash.update((bytes.len() as u64).to_be_bytes());
        hash.update(bytes);
    }
    hash.finalize().iter().map(|b| format!("{b:02x}")).collect()
}
impl Store {
    fn decode_account_draft(
        &self,
        owner: &str,
        row: &Row,
        include_state: bool,
    ) -> Result<AccountDraft, StoreError> {
        let id = row.get_string("id");
        let operation = row.get_string("operation_id");
        let revision = row.get_opt_string("revision");
        let status = row.get_string("operation_state");
        let pending = matches!(status.as_str(), "claimed" | "uncertain");
        let context = if pending {
            operation.as_str()
        } else {
            revision.as_deref().unwrap_or("")
        };
        let purpose = if pending {
            "account-draft-pending"
        } else {
            "account-draft"
        };
        let open = |field: &str, kind: &str| -> Result<Vec<u8>, StoreError> {
            match row.get_opt_blob(field) {
                Some(bytes) => {
                    Ok(self
                        .key
                        .open_bound(&bytes, purpose, &[owner, &id, context, kind])?)
                }
                None => Ok(Vec::new()),
            }
        };
        let state = if include_state {
            open(
                if pending {
                    "sealed_pending_state"
                } else {
                    "sealed_state"
                },
                "state",
            )?
        } else {
            Vec::new()
        };
        let summary = open(
            if pending {
                "sealed_pending_summary"
            } else {
                "sealed_summary"
            },
            "summary",
        )?;
        Ok(AccountDraft {
            id,
            account_id: row.get_string("account_id"),
            revision,
            email_id: row.get_opt_string("email_id"),
            state,
            summary,
            updated_at: row.get_i64("updated_at"),
            operation_id: operation,
            operation_message_id: row.get_opt_string("operation_message_id"),
            status: if pending { "uncertain".into() } else { status },
            cleanup_email_id: row.get_opt_string("cleanup_email_id"),
        })
    }
    pub async fn account_draft(
        &self,
        owner: &str,
        id: &str,
    ) -> Result<Option<AccountDraft>, StoreError> {
        q("SELECT * FROM account_draft WHERE owner=?1 AND id=?2 AND request_hash<>''")
            .bind(owner)
            .bind(id)
            .fetch_optional(&self.backend)
            .await?
            .map(|row| self.decode_account_draft(owner, &row, true))
            .transpose()
    }
    pub async fn account_draft_for_email(
        &self,
        owner: &str,
        email: &str,
    ) -> Result<Option<AccountDraft>, StoreError> {
        q("SELECT * FROM account_draft WHERE owner=?1 AND (email_id=?2 OR cleanup_email_id=?2) AND request_hash<>'' ORDER BY CASE WHEN email_id=?2 THEN 0 ELSE 1 END,id LIMIT 1")
            .bind(owner)
            .bind(email)
            .fetch_optional(&self.backend)
            .await?
            .map(|row| self.decode_account_draft(owner, &row, true))
            .transpose()
    }

    /// Bind an existing upstream draft to an editor record without another APPEND.
    /// The caller verifies the effective Drafts role and draft flag. The insert
    /// checks that the same source revision, location and flags still exist.
    pub async fn adopt_account_draft(
        &self,
        owner: &str,
        source: &crate::Message,
        state: &[u8],
        summary: &[u8],
        now: i64,
    ) -> Result<AccountDraft, StoreError> {
        if owner.is_empty()
            || owner.len() > 256
            || source.uid == 0
            || source.uidvalidity == 0
            || state.is_empty()
            || state.len() > MAX_DRAFT_STATE
            || summary.len() > 8192
        {
            return Err(StoreError::Invalid("invalidDraftState"));
        }
        let mut tx = self.backend.begin().await?;
        // Share the owner lock used by normal saves. A second adoption reuses
        // the first saved record, including edits made before this request.
        lock_draft_owner(&mut tx, owner).await?;
        if let Some(row) = q("SELECT * FROM account_draft WHERE owner=?1 AND account_id=?2 AND (email_id=?3 OR cleanup_email_id=?3) AND request_hash<>'' ORDER BY CASE WHEN email_id=?3 THEN 0 ELSE 1 END,id LIMIT 1")
            .bind(owner).bind(&source.account_id).bind(&source.stable_id)
            .fetch_all_tx(&mut tx).await?.into_iter().next()
        {
            return self.decode_account_draft(owner, &row, true);
        }
        let count =
            q("SELECT COUNT(*) AS n FROM account_draft WHERE owner=?1 AND request_hash<>''")
                .bind(owner)
                .fetch_all_tx(&mut tx)
                .await?;
        if count[0].get_i64("n") >= MAX_ACCOUNT_DRAFTS {
            return Err(StoreError::Invalid("draftLimit"));
        }
        let id = uuid::Uuid::new_v4().simple().to_string();
        let revision = seal::random_token();
        let state =
            self.key
                .seal_bound(state, "account-draft", &[owner, &id, &revision, "state"])?;
        let summary = self.key.seal_bound(
            summary,
            "account-draft",
            &[owner, &id, &revision, "summary"],
        )?;
        let rows = q("INSERT INTO account_draft(owner,id,account_id,revision,email_id,sealed_state,sealed_summary,updated_at,operation_id,request_hash,operation_state)
            SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?2,'adopted','saved'
            WHERE EXISTS(SELECT 1 FROM messages WHERE stable_id=?5 AND account_id=?3 AND mailbox_id=?9 AND uid=?10 AND uidvalidity=?11 AND cache_revision=?12 AND flags_json=?13)
            AND NOT EXISTS(SELECT 1 FROM zeroaccess_accounts WHERE account_id=?3 AND (enabled<>0 OR enabled IS NULL))
            RETURNING *")
            .bind(owner).bind(&id).bind(&source.account_id).bind(&revision).bind(&source.stable_id)
            .bind(state).bind(summary).bind(now).bind(&source.mailbox_id).bind(i64::from(source.uid))
            .bind(i64::from(source.uidvalidity)).bind(&source.cache_revision).bind(&source.flags_json)
            .fetch_all_tx(&mut tx).await?;
        let saved =
            self.decode_account_draft(owner, rows.first().ok_or(StoreError::SourceChanged)?, true)?;
        tx.commit().await?;
        Ok(saved)
    }
    pub async fn account_drafts(&self, owner: &str) -> Result<Vec<AccountDraft>, StoreError> {
        // Do not read megabytes of editor bodies for the list projection.
        let rows=q("SELECT id,account_id,revision,email_id,sealed_summary,updated_at,operation_id,operation_message_id,operation_state,sealed_pending_summary,cleanup_email_id FROM account_draft WHERE owner=?1 AND request_hash<>'' ORDER BY updated_at DESC,id LIMIT 100").bind(owner).fetch_all(&self.backend).await?;
        rows.iter()
            .map(|row| self.decode_account_draft(owner, row, false))
            .collect()
    }
    pub async fn claim_account_draft(
        &self,
        input: &DraftSave<'_>,
    ) -> Result<DraftClaim, StoreError> {
        if input.owner.is_empty()
            || input.owner.len() > 256
            || input.account_id.is_empty()
            || input.account_id.len() > 512
            || !identifier(input.id)
            || !identifier(input.operation_id)
            || input.state.is_empty()
            || input.state.len() > MAX_DRAFT_STATE
            || input.summary.len() > 8192
        {
            return Ok(DraftClaim::Invalid);
        }
        let hash = fingerprint(input);
        let mut tx = self.backend.begin().await?;
        lock_draft_owner(&mut tx, input.owner).await?;
        if input.expected_revision.is_none()
            && active_absent_discards(&mut tx, &absent_discard_key(input.owner), input.now)
                .await?
                .iter()
                .any(|entry| {
                    entry.account == input.account_id
                        && entry.draft == input.id
                        && entry.operation == input.operation_id
                })
        {
            return Ok(DraftClaim::Conflict);
        }
        let old = q("SELECT * FROM account_draft WHERE owner=?1 AND id=?2")
            .bind(input.owner)
            .bind(input.id)
            .fetch_all_tx(&mut tx)
            .await?
            .into_iter()
            .next();
        if let Some(row) = &old {
            if row.get_string("request_hash").is_empty() {
                return Ok(DraftClaim::Conflict);
            }
            if row.get_string("account_id") != input.account_id {
                return Ok(DraftClaim::Conflict);
            }
            let status = row.get_string("operation_state");
            if row.get_string("operation_id") == input.operation_id {
                if row.get_string("request_hash") != hash {
                    return Ok(DraftClaim::Conflict);
                }
                return Ok(match status.as_str() {
                    "saved" => DraftClaim::Saved(Box::new(self.decode_account_draft(
                        input.owner,
                        row,
                        true,
                    )?)),
                    "refused" => DraftClaim::Refused,
                    _ => DraftClaim::Uncertain,
                });
            }
            if matches!(status.as_str(), "claimed" | "uncertain") {
                return Ok(DraftClaim::Uncertain);
            }
            if row.get_opt_string("revision").as_deref() != input.expected_revision {
                return Ok(DraftClaim::Conflict);
            }
            if row.get_opt_string("cleanup_email_id").is_some() {
                return Ok(DraftClaim::CleanupPending);
            }
        } else {
            if input.expected_revision.is_some() {
                return Ok(DraftClaim::Conflict);
            }
            let rows =
                q("SELECT COUNT(*) AS n FROM account_draft WHERE owner=?1 AND request_hash<>''")
                    .bind(input.owner)
                    .fetch_all_tx(&mut tx)
                    .await?;
            if rows[0].get_i64("n") >= MAX_ACCOUNT_DRAFTS {
                return Ok(DraftClaim::Limit);
            }
        }
        let state = self.key.seal_bound(
            input.state,
            "account-draft-pending",
            &[input.owner, input.id, input.operation_id, "state"],
        )?;
        let summary = self.key.seal_bound(
            input.summary,
            "account-draft-pending",
            &[input.owner, input.id, input.operation_id, "summary"],
        )?;
        q("INSERT INTO account_draft(owner,id,account_id,updated_at,operation_id,request_hash,operation_state,sealed_pending_state,sealed_pending_summary) VALUES(?1,?2,?3,?4,?5,?6,'claimed',?7,?8) ON CONFLICT(owner,id) DO UPDATE SET updated_at=excluded.updated_at,operation_id=excluded.operation_id,request_hash=excluded.request_hash,operation_state='claimed',operation_message_id=NULL,sealed_pending_state=excluded.sealed_pending_state,sealed_pending_summary=excluded.sealed_pending_summary")
            .bind(input.owner).bind(input.id).bind(input.account_id).bind(input.now).bind(input.operation_id).bind(hash).bind(state).bind(summary).execute_tx(&mut tx).await?;
        tx.commit().await?;
        Ok(DraftClaim::Claimed)
    }
    /// Record the generated Message-ID before any upstream write.
    pub async fn record_account_draft_append_id(
        &self,
        owner: &str,
        id: &str,
        operation: &str,
        message_id: &str,
    ) -> Result<bool, StoreError> {
        Ok(q("UPDATE account_draft SET operation_message_id=?1 WHERE owner=?2 AND id=?3 AND operation_id=?4 AND operation_state='claimed' AND operation_message_id IS NULL")
            .bind(message_id).bind(owner).bind(id).bind(operation).execute(&self.backend).await? > 0)
    }

    pub async fn draft_append_candidates(
        &self,
        account_id: &str,
        mailbox_id: &str,
        message_id: &str,
    ) -> Result<Vec<String>, StoreError> {
        let rows = q("SELECT stable_id FROM messages WHERE account_id=?1 AND mailbox_id=?2 AND message_id=?3 LIMIT 2")
            .bind(account_id).bind(mailbox_id).bind(message_id).fetch_all(&self.backend).await?;
        Ok(rows.iter().map(|row| row.get_string("stable_id")).collect())
    }

    /// Fetch flags for the requested messages in the current upstream Drafts
    /// mailbox epoch. A row from an old UIDVALIDITY is not a backing copy.
    pub async fn account_draft_backing_flags(
        &self,
        account_id: &str,
        mailbox_id: &str,
        email_ids: &[String],
    ) -> Result<std::collections::HashMap<String, String>, StoreError> {
        if email_ids.is_empty() {
            return Ok(std::collections::HashMap::new());
        }
        if email_ids.len() > MAX_ACCOUNT_DRAFTS as usize {
            return Err(StoreError::Invalid("draft backing lookup exceeds limit"));
        }
        macro_rules! select_flags {
            ($ids:literal) => {
                concat!(
                    "SELECT m.stable_id,m.flags_json FROM messages m
                     JOIN mailboxes b ON b.id=m.mailbox_id AND b.account_id=m.account_id
                     WHERE m.account_id=?1 AND m.mailbox_id=?2 AND m.uid>0 AND b.uidvalidity>0
                       AND m.uidvalidity=b.uidvalidity AND m.stable_id IN (",
                    $ids,
                    ")"
                )
            };
        }
        let query = match self.backend.dialect() {
            Dialect::Sqlite => select_flags!("SELECT value FROM json_each(?3)"),
            Dialect::Postgres => {
                select_flags!("SELECT jsonb_array_elements_text(CAST(?3 AS JSONB))")
            }
        };
        let ids = serde_json::to_string(email_ids)
            .map_err(|_| StoreError::Invalid("invalid draft backing lookup"))?;
        Ok(q(query)
            .bind(account_id)
            .bind(mailbox_id)
            .bind(ids)
            .fetch_all(&self.backend)
            .await?
            .into_iter()
            .map(|row| (row.get_string("stable_id"), row.get_string("flags_json")))
            .collect())
    }
    /// Rebind temporary upload references to the confirmed message's owned parts.
    pub async fn rebind_account_draft_state(
        &self,
        owner: &str,
        id: &str,
        operation: &str,
        state: &[u8],
    ) -> Result<bool, StoreError> {
        if state.len() > MAX_DRAFT_STATE {
            return Ok(false);
        }
        let sealed = self.key.seal_bound(
            state,
            "account-draft-pending",
            &[owner, id, operation, "state"],
        )?;
        Ok(q("UPDATE account_draft SET sealed_pending_state=?1 WHERE owner=?2 AND id=?3 AND operation_id=?4 AND operation_state IN ('claimed','uncertain')").bind(sealed).bind(owner).bind(id).bind(operation).execute(&self.backend).await?>0)
    }
    /// Called only after confirmed upstream persistence and local message indexing.
    pub async fn complete_account_draft(
        &self,
        owner: &str,
        id: &str,
        operation: &str,
        email_id: &str,
        now: i64,
    ) -> Result<Option<AccountDraft>, StoreError> {
        let mut tx = self.backend.begin().await?;
        q("UPDATE account_draft SET updated_at=updated_at WHERE owner=?1 AND id=?2")
            .bind(owner)
            .bind(id)
            .execute_tx(&mut tx)
            .await?;
        let Some(row)=q("SELECT * FROM account_draft WHERE owner=?1 AND id=?2 AND operation_id=?3 AND operation_state IN ('claimed','uncertain')").bind(owner).bind(id).bind(operation).fetch_all_tx(&mut tx).await?.into_iter().next()else{return Ok(None)};
        let pending = self.decode_account_draft(owner, &row, true)?;
        let revision = seal::random_token();
        let state = self.key.seal_bound(
            &pending.state,
            "account-draft",
            &[owner, id, &revision, "state"],
        )?;
        let summary = self.key.seal_bound(
            &pending.summary,
            "account-draft",
            &[owner, id, &revision, "summary"],
        )?;
        q("UPDATE account_draft SET revision=?1,cleanup_email_id=email_id,email_id=?2,sealed_state=?3,sealed_summary=?4,updated_at=?5,operation_state='saved',operation_message_id=NULL,sealed_pending_state=NULL,sealed_pending_summary=NULL WHERE owner=?6 AND id=?7 AND operation_id=?8 AND operation_state IN ('claimed','uncertain')")
            .bind(&revision).bind(email_id).bind(state).bind(summary).bind(now).bind(owner).bind(id).bind(operation).execute_tx(&mut tx).await?;
        let saved = q("SELECT * FROM account_draft WHERE owner=?1 AND id=?2")
            .bind(owner)
            .bind(id)
            .fetch_all_tx(&mut tx)
            .await?
            .into_iter()
            .next()
            .ok_or(StoreError::NotFound)?;
        let saved = self.decode_account_draft(owner, &saved, true)?;
        tx.commit().await?;
        Ok(Some(saved))
    }
    /// Only call when the request never attempted APPEND or the backend
    /// confirmed that APPEND created no copy.
    pub async fn refuse_account_draft_save(
        &self,
        owner: &str,
        id: &str,
        operation: &str,
    ) -> Result<bool, StoreError> {
        Ok(q("UPDATE account_draft SET operation_state='refused',operation_message_id=NULL,sealed_pending_state=NULL,sealed_pending_summary=NULL WHERE owner=?1 AND id=?2 AND operation_id=?3 AND operation_state='claimed'").bind(owner).bind(id).bind(operation).execute(&self.backend).await?>0)
    }

    /// Recover a cancelled request before it reserved the right to APPEND.
    /// The marker write and this update compete on the same row.
    pub async fn refuse_stale_account_draft_claim(
        &self,
        owner: &str,
        id: &str,
        operation: &str,
        cutoff: i64,
    ) -> Result<bool, StoreError> {
        Ok(q("UPDATE account_draft SET operation_state='refused',sealed_pending_state=NULL,sealed_pending_summary=NULL WHERE owner=?1 AND id=?2 AND operation_id=?3 AND operation_state='claimed' AND operation_message_id IS NULL AND updated_at<=?4")
            .bind(owner).bind(id).bind(operation).bind(cutoff).execute(&self.backend).await? > 0)
    }
    pub async fn uncertain_account_draft(
        &self,
        owner: &str,
        id: &str,
        operation: &str,
    ) -> Result<bool, StoreError> {
        Ok(q("UPDATE account_draft SET operation_state='uncertain' WHERE owner=?1 AND id=?2 AND operation_id=?3 AND operation_state='claimed'").bind(owner).bind(id).bind(operation).execute(&self.backend).await?>0)
    }
    /// Reserve the exact saved revision for disposal before any upstream delete.
    /// A current-email cleanup marker blocks concurrent replacements.
    pub async fn claim_account_draft_discard(
        &self,
        owner: &str,
        id: &str,
        revision: Option<&str>,
    ) -> Result<DraftDiscard, StoreError> {
        self.claim_account_draft_discard_checked(owner, id, revision, None, None, 0)
            .await
    }

    /// Also fence mutations by the originating mailbox and, when supplied, the
    /// exact operation the editor confirmed for discard.
    pub async fn claim_account_draft_discard_checked(
        &self,
        owner: &str,
        id: &str,
        revision: Option<&str>,
        account_id: Option<&str>,
        operation: Option<&str>,
        now: i64,
    ) -> Result<DraftDiscard, StoreError> {
        if operation.is_some_and(|operation| !identifier(operation)) {
            return Ok(DraftDiscard::Conflict);
        }
        let absent_fence = match (revision, account_id, operation) {
            (None, Some(account), Some(operation)) => {
                if owner.is_empty()
                    || owner.len() > 256
                    || account.is_empty()
                    || account.len() > 512
                    || !identifier(id)
                {
                    return Ok(DraftDiscard::Conflict);
                }
                Some((account, operation))
            }
            _ => None,
        };
        let mut tx = self.backend.begin().await?;
        if absent_fence.is_some() {
            // Same lock order as PUT: the fence and first claim cannot pass
            // one another between reading a missing row and writing it.
            lock_draft_owner(&mut tx, owner).await?;
        }
        q("UPDATE account_draft SET updated_at=updated_at WHERE owner=?1 AND id=?2")
            .bind(owner)
            .bind(id)
            .execute_tx(&mut tx)
            .await?;
        let row = q("SELECT * FROM account_draft WHERE owner=?1 AND id=?2")
            .bind(owner)
            .bind(id)
            .fetch_all_tx(&mut tx)
            .await?
            .into_iter()
            .next();
        let Some(row) = row else {
            if let Some((account, operation)) = absent_fence {
                if !reserve_absent_discard(&mut tx, owner, account, id, operation, now).await? {
                    return Ok(DraftDiscard::Uncertain);
                }
                tx.commit().await?;
            }
            return Ok(DraftDiscard::Gone);
        };
        if row.get_string("request_hash").is_empty() {
            return Ok(DraftDiscard::Gone);
        }
        if row.get_opt_string("revision").as_deref() != revision
            || account_id.is_some_and(|id| row.get_string("account_id") != id)
            || operation.is_some_and(|id| row.get_string("operation_id") != id)
        {
            return Ok(DraftDiscard::Conflict);
        }
        if matches!(
            row.get_string("operation_state").as_str(),
            "claimed" | "uncertain"
        ) {
            return Ok(DraftDiscard::Uncertain);
        }
        let email = row.get_opt_string("email_id");
        if email.is_none() {
            q("UPDATE account_draft SET request_hash='',operation_state='refused',sealed_state=NULL,sealed_summary=NULL,sealed_pending_state=NULL,sealed_pending_summary=NULL,cleanup_email_id=NULL WHERE owner=?1 AND id=?2")
                .bind(owner)
                .bind(id)
                .execute_tx(&mut tx)
                .await?;
            tx.commit().await?;
            return Ok(DraftDiscard::Gone);
        }
        if row
            .get_opt_string("cleanup_email_id")
            .is_some_and(|old| Some(old) != email)
        {
            return Ok(DraftDiscard::CleanupPending);
        }
        q("UPDATE account_draft SET cleanup_email_id=email_id WHERE owner=?1 AND id=?2")
            .bind(owner)
            .bind(id)
            .execute_tx(&mut tx)
            .await?;
        let mut result = self.decode_account_draft(owner, &row, true)?;
        result.cleanup_email_id = email;
        tx.commit().await?;
        Ok(DraftDiscard::Ready(Box::new(result)))
    }
    pub async fn complete_account_draft_discard(
        &self,
        owner: &str,
        id: &str,
        revision: &str,
        email: &str,
    ) -> Result<bool, StoreError> {
        Ok(q("UPDATE account_draft SET request_hash='',operation_state='refused',email_id=NULL,sealed_state=NULL,sealed_summary=NULL,sealed_pending_state=NULL,sealed_pending_summary=NULL,cleanup_email_id=NULL WHERE owner=?1 AND id=?2 AND revision=?3 AND email_id=?4 AND cleanup_email_id=?4 AND operation_state IN ('saved','refused')").bind(owner).bind(id).bind(revision).bind(email).execute(&self.backend).await?>0)
    }
    pub async fn account_draft_cleanup_done(
        &self,
        owner: &str,
        id: &str,
        email_id: &str,
    ) -> Result<bool, StoreError> {
        Ok(q("UPDATE account_draft SET cleanup_email_id=NULL WHERE owner=?1 AND id=?2 AND cleanup_email_id=?3 AND email_id<>?3").bind(owner).bind(id).bind(email_id).execute(&self.backend).await?>0)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[tokio::test]
    async fn concurrent_adoption_reuses_the_existing_email_and_rejects_a_changed_source() {
        let store = Store::open_in_memory(crate::ServerKey::generate())
            .await
            .unwrap();
        let account_id = store
            .create_account(
                &crate::NewAccount {
                    kind: crate::AccountKind::Imap,
                    host: "localhost",
                    port: 143,
                    tls: "plaintext",
                    username: "drafts@example.org",
                    sync_policy_json: "{}",
                },
                &crate::Credentials {
                    username: "drafts@example.org".into(),
                    password: "example".into(),
                },
            )
            .await
            .unwrap();
        let mailbox_id = store
            .upsert_mailbox(&crate::MailboxUpsert {
                account_id: &account_id,
                name: "Drafts",
                role: Some("drafts"),
                uidvalidity: 11,
                uidnext: 2,
                highestmodseq: 0,
                total: 0,
                unread: 0,
                parent_id: None,
            })
            .await
            .unwrap();
        let id = store
            .upsert_message(&crate::MessageUpsert {
                account_id: &account_id,
                mailbox_id: &mailbox_id,
                uid: 1,
                uidvalidity: 11,
                message_id: None,
                thread_id: None,
                internaldate: None,
                size: 12,
                flags_json: r#"["Draft"]"#,
                envelope: None,
                blob_ref: None,
            })
            .await
            .unwrap();
        let source = store.get_message(&id).await.unwrap();
        let mut stale = source.clone();
        stale.cache_revision = "stale".into();
        assert!(matches!(
            store
                .adopt_account_draft("realm", &stale, b"draft", b"subject", 1)
                .await,
            Err(StoreError::SourceChanged)
        ));
        let (first, retry) = tokio::join!(
            store.adopt_account_draft("realm", &source, b"draft", b"subject", 1),
            store.adopt_account_draft("realm", &source, b"draft", b"subject", 2),
        );
        let first = first.unwrap();
        let retry = retry.unwrap();
        assert_eq!(first.id, retry.id);
        assert_eq!(first.revision, retry.revision);
        assert_eq!(first.email_id.as_deref(), Some(id.as_str()));
        assert_eq!(store.account_drafts("realm").await.unwrap().len(), 1);
        assert!(
            store
                .account_draft_for_email("other-realm", &id)
                .await
                .unwrap()
                .is_none()
        );
        assert_eq!(
            store
                .account_draft_backing_flags(&account_id, &mailbox_id, std::slice::from_ref(&id))
                .await
                .unwrap()
                .get(&id)
                .map(String::as_str),
            Some(r#"["Draft"]"#)
        );
        q("UPDATE mailboxes SET uidvalidity=12 WHERE id=?1")
            .bind(&mailbox_id)
            .execute(&store.backend)
            .await
            .unwrap();
        assert!(
            store
                .account_draft_backing_flags(&account_id, &mailbox_id, &[id])
                .await
                .unwrap()
                .is_empty()
        );
    }

    fn input<'a>(owner: &'a str, op: &'a str, revision: Option<&'a str>) -> DraftSave<'a> {
        DraftSave {
            owner,
            account_id: "same-wire-id",
            id: "draft-1",
            expected_revision: revision,
            operation_id: op,
            state: b"private editor body",
            summary: b"private subject",
            now: 1,
        }
    }
    #[tokio::test]
    async fn absent_discard_fences_only_the_exact_first_save_and_expires() {
        let store = Store::open_in_memory(crate::ServerKey::generate())
            .await
            .unwrap();
        let draft = input("realm-one", "operation-delayed", None);
        assert!(matches!(
            store
                .claim_account_draft_discard_checked(
                    draft.owner,
                    draft.id,
                    None,
                    Some(draft.account_id),
                    Some(draft.operation_id),
                    1,
                )
                .await
                .unwrap(),
            DraftDiscard::Gone
        ));
        assert!(
            store
                .account_draft(draft.owner, draft.id)
                .await
                .unwrap()
                .is_none()
        );
        assert!(matches!(
            store.claim_account_draft(&draft).await.unwrap(),
            DraftClaim::Conflict
        ));
        let expired = DraftSave {
            now: 1 + ABSENT_DISCARD_TTL_SECS,
            ..draft
        };
        assert!(matches!(
            store.claim_account_draft(&expired).await.unwrap(),
            DraftClaim::Claimed
        ));

        let contested = input("another-realm", "operation-in-race", None);
        let (save, discard) = tokio::join!(
            store.claim_account_draft(&contested),
            store.claim_account_draft_discard_checked(
                contested.owner,
                contested.id,
                None,
                Some(contested.account_id),
                Some(contested.operation_id),
                contested.now,
            )
        );
        assert!(matches!(
            (save.unwrap(), discard.unwrap()),
            (DraftClaim::Claimed, DraftDiscard::Uncertain)
                | (DraftClaim::Conflict, DraftDiscard::Gone)
        ));
    }

    #[tokio::test]
    async fn absent_discard_limits_unexpired_fences_per_owner() {
        let store = Store::open_in_memory(crate::ServerKey::generate())
            .await
            .unwrap();
        for index in 0..MAX_ACCOUNT_DRAFTS {
            assert!(matches!(
                store
                    .claim_account_draft_discard_checked(
                        "realm",
                        &format!("draft-{index}"),
                        None,
                        Some("mailbox"),
                        Some("operation"),
                        1,
                    )
                    .await
                    .unwrap(),
                DraftDiscard::Gone
            ));
        }
        assert!(matches!(
            store
                .claim_account_draft_discard_checked(
                    "realm",
                    "overflow",
                    None,
                    Some("mailbox"),
                    Some("operation"),
                    1,
                )
                .await
                .unwrap(),
            DraftDiscard::Uncertain
        ));
        assert!(matches!(
            store
                .claim_account_draft_discard_checked(
                    "realm",
                    "overflow",
                    None,
                    Some("mailbox"),
                    Some("operation"),
                    1 + ABSENT_DISCARD_TTL_SECS,
                )
                .await
                .unwrap(),
            DraftDiscard::Gone
        ));
    }

    #[tokio::test]
    async fn claims_are_atomic_realm_scoped_and_never_replay_uncertainty() {
        let store = Store::open_in_memory(crate::ServerKey::generate())
            .await
            .unwrap();
        let first = input("realm-one", "operation-one", None);
        let second = input("realm-one", "operation-two", None);
        let (a, b) = tokio::join!(
            store.claim_account_draft(&first),
            store.claim_account_draft(&second)
        );
        assert_ne!(
            matches!(a.unwrap(), DraftClaim::Claimed),
            matches!(b.unwrap(), DraftClaim::Claimed)
        );
        assert!(
            store
                .account_draft("realm-two", "draft-1")
                .await
                .unwrap()
                .is_none()
        );
        assert!(matches!(
            store
                .claim_account_draft(&input("realm-two", "operation-one", None))
                .await
                .unwrap(),
            DraftClaim::Claimed
        ));
        assert!(matches!(
            store
                .claim_account_draft(&input("realm-one", "operation-three", None))
                .await
                .unwrap(),
            DraftClaim::Uncertain
        ));
        let raw = q("SELECT sealed_pending_state FROM account_draft WHERE owner='realm-one'")
            .fetch_one(&store.backend)
            .await
            .unwrap()
            .get_blob("sealed_pending_state");
        assert!(!raw.windows(7).any(|bytes| bytes == b"private"));
    }
    #[tokio::test]
    async fn saved_replay_and_replacement_preserve_old_until_confirmed() {
        let store = Store::open_in_memory(crate::ServerKey::generate())
            .await
            .unwrap();
        let first = input("realm", "operation-one", None);
        assert!(matches!(
            store.claim_account_draft(&first).await.unwrap(),
            DraftClaim::Claimed
        ));
        let saved = store
            .complete_account_draft("realm", "draft-1", "operation-one", "email-old", 2)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(saved.state, b"private editor body");
        assert!(matches!(
            store.claim_account_draft(&first).await.unwrap(),
            DraftClaim::Saved(_)
        ));
        let mut changed = input("realm", "operation-one", None);
        changed.state = b"different";
        assert!(matches!(
            store.claim_account_draft(&changed).await.unwrap(),
            DraftClaim::Conflict
        ));
        let next = input("realm", "operation-two", saved.revision.as_deref());
        assert!(matches!(
            store.claim_account_draft(&next).await.unwrap(),
            DraftClaim::Claimed
        ));
        assert_eq!(
            store
                .account_draft("realm", "draft-1")
                .await
                .unwrap()
                .unwrap()
                .email_id
                .as_deref(),
            Some("email-old")
        );
        let replaced = store
            .complete_account_draft("realm", "draft-1", "operation-two", "email-new", 3)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(replaced.cleanup_email_id.as_deref(), Some("email-old"));
        let old_alias = store
            .account_draft_for_email("realm", "email-old")
            .await
            .unwrap()
            .unwrap();
        assert_eq!(old_alias.id, replaced.id);
        assert_eq!(old_alias.email_id, replaced.email_id);
        assert!(matches!(
            store
                .claim_account_draft(&input(
                    "realm",
                    "operation-three",
                    replaced.revision.as_deref()
                ))
                .await
                .unwrap(),
            DraftClaim::CleanupPending
        ));
        assert!(
            !store
                .account_draft_cleanup_done("other", "draft-1", "email-old")
                .await
                .unwrap()
        );
        assert!(
            store
                .account_draft_cleanup_done("realm", "draft-1", "email-old")
                .await
                .unwrap()
        );
    }
}
