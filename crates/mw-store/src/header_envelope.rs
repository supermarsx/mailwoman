//! Optional bounded list metadata. Full envelopes remain the source of truth.
use crate::{
    ServerKey, Store, StoreError,
    backend::{Dialect, Tx},
    q,
};
use serde::de::IgnoredAny;
use serde_json::{Map, Value};
use std::collections::HashMap;

pub const MAX_HEADER_ENVELOPE_BYTES: usize = 128 * 1024;
/// Bump when the metadata whitelist or encoding semantics change. Cache users
/// include this version independently of the full message's cache revision.
pub const HEADER_ENVELOPE_VERSION: u64 = 1;
// SQLite may prefer the account index to IN(json_each(...)) before ANALYZE.
// Unary + disqualifies only that index. Both account IDs are TEXT (including
// the bound &str), so the ownership check remains an exact string comparison.
const LIGHT_SQLITE: &str = "SELECT m.stable_id,m.cache_revision,CASE WHEN length(h.sealed_envelope)<=?3 THEN h.sealed_envelope ELSE NULL END AS light FROM messages m LEFT JOIN message_list_envelope h ON h.stable_id=m.stable_id AND h.account_id=m.account_id WHERE +m.account_id=?2 AND m.stable_id IN(SELECT value FROM json_each(?1))";
const LIGHT_POSTGRES: &str = "SELECT m.stable_id,m.cache_revision,CASE WHEN length(h.sealed_envelope)<=?3 THEN h.sealed_envelope ELSE NULL END AS light FROM messages m LEFT JOIN message_list_envelope h ON h.stable_id=m.stable_id AND h.account_id=m.account_id WHERE m.account_id=?2 AND m.stable_id IN(SELECT value FROM json_array_elements_text(?1::json))";
const PURPOSE: &str = "message-list-envelope-v1";
const KEYS: &[&str] = &[
    "id",
    "blobId",
    "threadId",
    "mailboxIds",
    "keywords",
    "from",
    "to",
    "cc",
    "bcc",
    "replyTo",
    "messageId",
    "inReplyTo",
    "references",
    "subject",
    "receivedAt",
    "sentAt",
    "preview",
    "mailwomanPriority",
    "hasAttachment",
    "size",
    "attachments",
    "_mailwomanAttachmentSchema",
    "_mailwomanHeaderProjection",
];
const PART_KEYS: &[&str] = &[
    "partId",
    "blobId",
    "size",
    "type",
    "charset",
    "name",
    "cid",
    "disposition",
];
const READABLE_HEADERS: &[&str] = &[
    "delivered-to",
    "x-original-to",
    "envelope-to",
    "x-envelope-to",
    "x-forwarded-to",
    "resent-to",
    "expires",
    "expiry-date",
    "reply-by",
    "sensitivity",
    "supersedes",
];

#[derive(Clone)]
pub struct HeaderEnvelope {
    pub envelope: Vec<u8>,
    pub cache_revision: String,
    /// True only when the stored compact projection supplied the envelope.
    pub projected: bool,
    /// The list derived a valid compact envelope from legacy storage.
    pub needs_projection: bool,
}
pub struct ListMessageHeaders {
    pub messages: Vec<Option<(crate::Message, Option<crate::StoredMeta>)>>,
    pub envelopes: Vec<Option<HeaderEnvelope>>,
    pub zero_access: Option<bool>,
}
impl std::fmt::Debug for HeaderEnvelope {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        formatter
            .debug_struct("HeaderEnvelope")
            .field("envelope_bytes", &self.envelope.len())
            .field("projected", &self.projected)
            .finish_non_exhaustive()
    }
}
#[cfg(test)]
#[path = "header_envelope_tests.rs"]
mod tests;
fn whitespace(bytes: &[u8], at: &mut usize) {
    while bytes.get(*at).is_some_and(u8::is_ascii_whitespace) {
        *at += 1;
    }
}
fn token_len(bytes: &[u8]) -> Option<usize> {
    let mut stream = serde_json::Deserializer::from_slice(bytes).into_iter::<IgnoredAny>();
    stream.next()?.ok()?;
    Some(stream.byte_offset())
}
#[derive(Clone, Copy)]
enum UnknownFields {
    Strip,
    Reject,
}

fn allowed_fields(
    fields: &mut Map<String, Value>,
    unknown: UnknownFields,
    allowed: impl Fn(&str) -> bool,
) -> Option<()> {
    match unknown {
        UnknownFields::Strip => fields.retain(|key, _| allowed(key)),
        UnknownFields::Reject if fields.keys().any(|key| !allowed(key)) => return None,
        UnknownFields::Reject => {}
    }
    Some(())
}

fn normalize(key: &str, value: &mut Value, unknown: UnknownFields) -> Option<()> {
    match key {
        "attachments" => {
            for part in value.as_array_mut()? {
                let part = part.as_object_mut()?;
                allowed_fields(part, unknown, |key| PART_KEYS.contains(&key))?;
                if part.iter().any(|(key, value)| {
                    if key == "size" {
                        !value.is_u64()
                    } else {
                        !value.is_null() && !value.is_string()
                    }
                }) {
                    return None;
                }
            }
        }
        "from" | "to" | "cc" | "bcc" | "replyTo" => {
            if !value.is_null() {
                for address in value.as_array_mut()? {
                    let address = address.as_object_mut()?;
                    allowed_fields(address, unknown, |key| matches!(key, "email" | "name"))?;
                    if address
                        .values()
                        .any(|value| !value.is_null() && !value.is_string())
                    {
                        return None;
                    }
                }
            }
        }
        "messageId" | "inReplyTo" | "references" => {
            if !value.is_null() && value.as_array()?.iter().any(|value| !value.is_string()) {
                return None;
            }
        }
        "mailboxIds" | "keywords" => {
            if value.as_object()?.values().any(|value| !value.is_boolean()) {
                return None;
            }
        }
        "hasAttachment" => {
            if !value.is_boolean() {
                return None;
            }
        }
        "size" | "_mailwomanAttachmentSchema" => {
            if !value.is_u64() {
                return None;
            }
        }
        "_mailwomanHeaderProjection" => {
            let fields = value.as_object()?;
            if fields.len() != 2
                || value["version"] != 1
                || serde_json::to_vec(value).ok()?.len() > 64 * 1024
            {
                return None;
            }
            for pair in value.get("pairs")?.as_array()? {
                let pair = pair.as_array()?;
                if pair.len() != 2
                    || !READABLE_HEADERS.contains(&pair[0].as_str()?)
                    || !pair[1].is_string()
                {
                    return None;
                }
            }
        }
        _ => {
            if !value.is_null() && !value.is_string() {
                return None;
            }
        }
    }
    Some(())
}
/// Skip unneeded JSON values without allocating their (possibly multi-MiB) strings.
fn project(bytes: &[u8]) -> Option<Vec<u8>> {
    let mut at = 0;
    whitespace(bytes, &mut at);
    if bytes.get(at) != Some(&b'{') {
        return None;
    }
    at += 1;
    let mut fields = Map::new();
    let mut budget = 0usize;
    loop {
        whitespace(bytes, &mut at);
        if bytes.get(at) == Some(&b'}') {
            at += 1;
            break;
        }
        let key_len = token_len(bytes.get(at..)?)?;
        if key_len > 256 {
            return None;
        }
        let key: String = serde_json::from_slice(&bytes[at..at + key_len]).ok()?;
        at += key_len;
        whitespace(bytes, &mut at);
        if bytes.get(at) != Some(&b':') {
            return None;
        }
        at += 1;
        whitespace(bytes, &mut at);
        let length = token_len(bytes.get(at..)?)?;
        if KEYS.contains(&key.as_str()) {
            budget = budget.checked_add(key_len + length + 2)?;
            if budget > MAX_HEADER_ENVELOPE_BYTES {
                return None;
            }
            let mut value: Value = serde_json::from_slice(&bytes[at..at + length]).ok()?;
            normalize(&key, &mut value, UnknownFields::Strip)?;
            fields.insert(key, value);
        }
        at += length;
        whitespace(bytes, &mut at);
        match bytes.get(at) {
            Some(b',') => {
                at += 1;
                let mut next = at;
                whitespace(bytes, &mut next);
                if bytes.get(next) == Some(&b'}') {
                    return None;
                }
            }
            Some(b'}') => {
                at += 1;
                break;
            }
            _ => return None,
        }
    }
    whitespace(bytes, &mut at);
    if at != bytes.len() {
        return None;
    }
    let result = serde_json::to_vec(&Value::Object(fields)).ok()?;
    (result.len() <= MAX_HEADER_ENVELOPE_BYTES).then_some(result)
}
pub(crate) fn seal_projection(
    key: &ServerKey,
    account: &str,
    id: &str,
    envelope: &[u8],
) -> Result<Option<Vec<u8>>, StoreError> {
    let Some(projected) = project(envelope) else {
        return Ok(None);
    };
    let payload=serde_json::to_vec(&serde_json::json!({"version":HEADER_ENVELOPE_VERSION,"email":serde_json::from_slice::<Value>(&projected).unwrap()})).unwrap();
    if payload.len() > MAX_HEADER_ENVELOPE_BYTES {
        return Ok(None);
    }
    Ok(Some(key.seal_bound(&payload, PURPOSE, &[account, id])?))
}
fn open_projection(key: &ServerKey, account: &str, id: &str, sealed: &[u8]) -> Option<Vec<u8>> {
    if sealed.len() > MAX_HEADER_ENVELOPE_BYTES + 44 {
        return None;
    }
    let bytes = key.open_bound(sealed, PURPOSE, &[account, id]).ok()?;
    if bytes.len() > MAX_HEADER_ENVELOPE_BYTES {
        return None;
    }
    let mut value: Value = serde_json::from_slice(&bytes).ok()?;
    if value["version"] != HEADER_ENVELOPE_VERSION {
        return None;
    }
    let email = value.get_mut("email")?.as_object_mut()?;
    // The writer projects away unrecognized fields. A sealed projection only
    // passes validation if it already conforms, including nested fields.
    for (field, value) in email.iter_mut() {
        if !KEYS.contains(&field.as_str()) {
            return None;
        }
        normalize(field, value, UnknownFields::Reject)?;
    }
    let encoded = serde_json::to_vec(email).ok()?;
    (encoded.len() <= MAX_HEADER_ENVELOPE_BYTES).then_some(encoded)
}

pub(crate) async fn refresh_tx(
    tx: &mut Tx,
    key: &ServerKey,
    account: &str,
    id: &str,
    envelope: Option<&[u8]>,
) -> Result<(), StoreError> {
    let Some(envelope) = envelope else {
        return Ok(());
    };
    let Some(sealed) = seal_projection(key, account, id, envelope)? else {
        q("DELETE FROM message_list_envelope WHERE stable_id=?1 AND account_id=?2")
            .bind(id)
            .bind(account)
            .execute_tx(tx)
            .await?;
        return Ok(());
    };
    q("INSERT INTO message_list_envelope(stable_id,account_id,sealed_envelope) VALUES(?1,?2,?3) ON CONFLICT(stable_id) DO UPDATE SET account_id=excluded.account_id,sealed_envelope=excluded.sealed_envelope")
        .bind(id).bind(account).bind(sealed).execute_tx(tx).await?;
    Ok(())
}
pub(crate) async fn lock_parent(tx: &mut Tx, account: &str) -> Result<(), StoreError> {
    if matches!(tx, Tx::Postgres(_))
        && q("SELECT id FROM accounts WHERE id=?1 FOR KEY SHARE")
            .bind(account)
            .fetch_all_tx(tx)
            .await?
            .is_empty()
    {
        return Err(StoreError::NotFound);
    }
    Ok(())
}

fn list_snapshot_sql(dialect: Dialect) -> &'static str {
    const SNAPSHOT: &str = "SELECT m.stable_id,m.account_id,m.mailbox_id,m.uid,m.uidvalidity,m.message_id,
            m.thread_id,m.internaldate,m.size,m.flags_json,m.blob_ref,m.cache_revision,
            mm.stable_id AS meta_stable_id,mm.pinned,mm.snoozed_until,mm.follow_up_at,
            CAST(CASE WHEN z.account_id IS NULL OR z.enabled=0 THEN 0 ELSE 1 END AS BIGINT) AS zero_access,
            CASE WHEN length(h.sealed_envelope)<=?3 THEN h.sealed_envelope ELSE NULL END AS light
            FROM messages m LEFT JOIN message_meta mm ON mm.stable_id=m.stable_id
            LEFT JOIN zeroaccess_accounts z ON z.account_id=m.account_id
            LEFT JOIN message_list_envelope h ON h.stable_id=m.stable_id AND h.account_id=m.account_id
            WHERE ";
    static SQL: std::sync::OnceLock<[String; 2]> = std::sync::OnceLock::new();
    &SQL.get_or_init(|| {
            [
                format!("{SNAPSHOT}+m.account_id=?2 AND m.stable_id IN (SELECT value FROM json_each(?1))"),
                format!("{SNAPSHOT}m.account_id=?2 AND m.stable_id IN (SELECT value FROM json_array_elements_text(?1::json))"),
            ]
        })[usize::from(dialect == Dialect::Postgres)]
}

impl Store {
    pub async fn get_account_header_envelope(
        &self,
        account: &str,
        id: &str,
    ) -> Result<Option<HeaderEnvelope>, StoreError> {
        Ok(self
            .get_account_header_envelopes(account, &[id.to_owned()])
            .await?
            .pop()
            .flatten())
    }
    /// Current light rows never SELECT the full envelope or raw message body.
    /// Missing/invalid rows receive bounded source-CAS lazy repair, not a backfill sweep.
    pub async fn get_account_header_envelopes(
        &self,
        account: &str,
        ids: &[String],
    ) -> Result<Vec<Option<HeaderEnvelope>>, StoreError> {
        let (mut result, missing) = self.read_header_projections(account, ids).await?;
        for id in missing {
            if let Some(envelope) = self.header_fallback(account, &id).await? {
                result.insert(id, envelope);
            }
        }
        Ok(crate::cache::project_in_order(ids, result))
    }

    /// Fetch current compact projections, with one additional scoped read when
    /// legacy rows need their stored full envelopes. The inbox never writes a
    /// compact projection or requests a raw message as part of this batch.
    pub async fn get_account_list_header_envelopes(
        &self,
        account: &str,
        ids: &[String],
    ) -> Result<Vec<Option<HeaderEnvelope>>, StoreError> {
        let (mut found, missing) = self.read_header_projections(account, ids).await?;
        self.add_legacy_list_headers(account, &missing, &mut found)
            .await?;
        Ok(crate::cache::project_in_order(ids, found))
    }

    /// With no header cache to probe, read the owned rows and compact envelopes
    /// in one snapshot. A legacy fallback may still need a separate batch.
    pub async fn get_account_list_message_headers(
        &self,
        account: &str,
        ids: &[String],
    ) -> Result<ListMessageHeaders, StoreError> {
        if ids.len() > 5000 {
            return Err(StoreError::Invalid(
                "message projection batch exceeds 5000 IDs",
            ));
        }
        let sql = list_snapshot_sql(self.backend.dialect());
        let rows = if ids.is_empty() {
            Vec::new()
        } else {
            q(sql)
                .bind(crate::cache::id_list_json(ids))
                .bind(account)
                .bind((MAX_HEADER_ENVELOPE_BYTES + 44) as i64)
                .fetch_all(&self.backend)
                .await?
        };
        let zero_access =
            (!rows.is_empty()).then(|| rows.iter().any(|row| row.get_i64("zero_access") != 0));
        let mut messages = HashMap::with_capacity(rows.len());
        let mut headers = HashMap::with_capacity(rows.len());
        let mut missing = Vec::new();
        for row in &rows {
            let (id, message) = Self::message_with_meta_from_row(row);
            if let Some(envelope) = row
                .opt_blob_slice("light")
                .and_then(|sealed| open_projection(&self.key, account, &id, sealed))
            {
                headers.insert(
                    id.clone(),
                    HeaderEnvelope {
                        envelope,
                        cache_revision: message.0.cache_revision.clone(),
                        projected: true,
                        needs_projection: false,
                    },
                );
            } else {
                missing.push(id.clone());
            }
            messages.insert(id, message);
        }
        self.add_legacy_list_headers(account, &missing, &mut headers)
            .await?;
        Ok(ListMessageHeaders {
            messages: crate::cache::project_in_order(ids, messages),
            envelopes: crate::cache::project_in_order(ids, headers),
            zero_access,
        })
    }

    async fn add_legacy_list_headers(
        &self,
        account: &str,
        ids: &[String],
        found: &mut HashMap<String, HeaderEnvelope>,
    ) -> Result<(), StoreError> {
        if ids.is_empty() {
            return Ok(());
        }
        let sql = match self.backend.dialect() {
            Dialect::Sqlite => {
                "SELECT stable_id,cache_revision,envelope_json FROM messages WHERE +account_id=?2 AND stable_id IN (SELECT value FROM json_each(?1))"
            }
            Dialect::Postgres => {
                "SELECT stable_id,cache_revision,envelope_json FROM messages WHERE account_id=?2 AND stable_id IN (SELECT value FROM json_array_elements_text(?1::json))"
            }
        };
        for row in q(sql)
            .bind(crate::cache::id_list_json(ids))
            .bind(account)
            .fetch_all(&self.backend)
            .await?
        {
            if let Some(sealed) = row.opt_blob_slice("envelope_json") {
                let full = self.key.open(sealed)?;
                let compact = project(&full);
                let needs_projection = compact.is_some();
                found.insert(
                    row.get_string("stable_id"),
                    HeaderEnvelope {
                        envelope: compact.unwrap_or(full),
                        cache_revision: row.get_string("cache_revision"),
                        projected: false,
                        needs_projection,
                    },
                );
            }
        }
        Ok(())
    }

    /// Bounded publication preparation only. Unlike the normal lazy getter,
    /// missing/corrupt/legacy rows NEVER fetch the full envelope or raw body.
    /// Existing readers retain their unchanged lazy source-repair behavior.
    pub async fn get_account_projected_header_envelopes(
        &self,
        account: &str,
        ids: &[String],
    ) -> Result<Vec<Option<HeaderEnvelope>>, StoreError> {
        if account.is_empty()
            || account.len() > 1024
            || ids.len() > 50
            || ids.iter().any(|id| id.is_empty() || id.len() > 1024)
        {
            return Err(StoreError::Invalid("prepared header input limit exceeded"));
        }
        let (found, _) = self.read_header_projections(account, ids).await?;
        Ok(crate::cache::project_in_order(ids, found))
    }

    async fn read_header_projections(
        &self,
        account: &str,
        ids: &[String],
    ) -> Result<(HashMap<String, HeaderEnvelope>, Vec<String>), StoreError> {
        let mut found = HashMap::with_capacity(ids.len());
        let mut missing = Vec::new();
        if ids.is_empty() {
            return Ok((found, missing));
        }
        let sql = match self.backend.dialect() {
            Dialect::Sqlite => LIGHT_SQLITE,
            Dialect::Postgres => LIGHT_POSTGRES,
        };
        let rows = q(sql)
            .bind(crate::cache::id_list_json(ids))
            .bind(account)
            .bind((MAX_HEADER_ENVELOPE_BYTES + 44) as i64)
            .fetch_all(&self.backend)
            .await?;
        for row in rows {
            let id = row
                .try_get_opt_string("stable_id")?
                .ok_or_else(|| StoreError::Corrupt("prepared header ID missing".into()))?;
            let revision = row
                .try_get_opt_string("cache_revision")?
                .ok_or_else(|| StoreError::Corrupt("prepared header revision missing".into()))?;
            if let Some(sealed) = row.opt_blob_slice("light")
                && let Some(envelope) = open_projection(&self.key, account, &id, sealed)
            {
                found.insert(
                    id,
                    HeaderEnvelope {
                        envelope,
                        cache_revision: revision,
                        projected: true,
                        needs_projection: false,
                    },
                );
            } else {
                missing.push(id);
            }
        }
        Ok((found, missing))
    }
    async fn header_fallback(
        &self,
        account: &str,
        id: &str,
    ) -> Result<Option<HeaderEnvelope>, StoreError> {
        for attempt in 0..2 {
            let row=q("SELECT envelope_json,cache_revision,blob_ref FROM messages WHERE account_id=?1 AND stable_id=?2")
                .bind(account).bind(id).fetch_optional(&self.backend).await?;
            let Some(row) = row else { return Ok(None) };
            let Some(sealed) = row.opt_blob_slice("envelope_json") else {
                return Ok(None);
            };
            let envelope = self.key.open(sealed)?;
            let revision = row.get_string("cache_revision");
            let original_blob = row.get_opt_string("blob_ref");
            let Some(projected) = seal_projection(&self.key, account, id, &envelope)? else {
                return Ok(Some(HeaderEnvelope {
                    envelope,
                    cache_revision: revision,
                    projected: false,
                    needs_projection: false,
                }));
            };
            let mut tx = self.backend.begin().await?;
            crate::background_maintenance::lock_body_account(&mut tx, account).await?;
            lock_parent(&mut tx, account).await?;
            let source_sql = if matches!(tx, Tx::Postgres(_)) {
                "SELECT stable_id FROM messages WHERE account_id=?1 AND stable_id=?2 AND cache_revision=?3 AND (blob_ref=?4 OR (blob_ref IS NULL AND ?4 IS NULL)) FOR NO KEY UPDATE"
            } else {
                "SELECT stable_id FROM messages WHERE account_id=?1 AND stable_id=?2 AND cache_revision=?3 AND (blob_ref=?4 OR (blob_ref IS NULL AND ?4 IS NULL))"
            };
            if q(source_sql)
                .bind(account)
                .bind(id)
                .bind(&revision)
                .bind(original_blob)
                .fetch_all_tx(&mut tx)
                .await?
                .is_empty()
            {
                tx.commit().await?;
                if attempt == 0 {
                    continue;
                }
                return Err(StoreError::SourceChanged);
            }
            q("INSERT INTO message_list_envelope(stable_id,account_id,sealed_envelope) VALUES(?1,?2,?3) ON CONFLICT(stable_id) DO UPDATE SET account_id=excluded.account_id,sealed_envelope=excluded.sealed_envelope")
                .bind(id).bind(account).bind(&projected).execute_tx(&mut tx).await?;
            tx.commit().await?;
            return Ok(Some(HeaderEnvelope {
                envelope: open_projection(&self.key, account, id, &projected).unwrap(),
                cache_revision: revision,
                projected: true,
                needs_projection: false,
            }));
        }
        Err(StoreError::SourceChanged)
    }
}
