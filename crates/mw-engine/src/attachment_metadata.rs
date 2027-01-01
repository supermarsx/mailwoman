//! Version the persisted MIME attachment projection independently of raw mail.
use crate::backend::{EngineError, Result};
use serde_json::{Value, json};
use std::{
    collections::HashMap,
    sync::{Arc, Mutex, atomic::Ordering},
};

const MAX_BACKGROUND_REPAIRS: usize = 4;
const MAX_BACKGROUND_REPAIR_BYTES: usize = 32 * 1024 * 1024;
static BACKGROUND_REPAIRS: tokio::sync::Semaphore =
    tokio::sync::Semaphore::const_new(MAX_BACKGROUND_REPAIRS);
static BACKGROUND_REPAIR_BYTES: tokio::sync::Semaphore =
    tokio::sync::Semaphore::const_new(MAX_BACKGROUND_REPAIR_BYTES);

// A list or reader can still be releasing its SQL connection when the repair
// starts. Retry briefly within the work and byte caps so a single-connection
// store does not defer every attempt behind the request that triggered it.
async fn repair_database_permit(
    store: &mw_store::Store,
) -> Option<tokio::sync::OwnedSemaphorePermit> {
    let mut permit = store.try_database_background_permit().await;
    for millis in [2, 8, 32, 128] {
        if permit.is_some() {
            break;
        }
        tokio::time::sleep(std::time::Duration::from_millis(millis)).await;
        permit = store.try_database_background_permit().await;
    }
    permit
}

#[derive(Clone, Copy)]
enum RepairKind {
    Attachment,
    ListProjection,
}

impl RepairKind {
    fn flag(self, work: &crate::engine::ReaderBodyWork) -> &std::sync::atomic::AtomicBool {
        match self {
            Self::Attachment => &work.attachment_repair,
            Self::ListProjection => &work.list_projection_repair,
        }
    }
}
struct RepairGuard(Arc<crate::engine::ReaderBodyWork>, RepairKind);
impl Drop for RepairGuard {
    fn drop(&mut self) {
        self.1.flag(&self.0).store(false, Ordering::Release);
    }
}

#[derive(Clone)]
pub(crate) struct AttachmentCorrection {
    pub(crate) blob: String,
    pub(crate) has_attachment: bool,
}

#[derive(Default)]
struct PendingRepairs {
    generation: u64,
    accounts: HashMap<String, HashMap<String, AttachmentCorrection>>,
}

#[derive(Clone, Default)]
pub(crate) struct AttachmentRepairs(Arc<Mutex<PendingRepairs>>);

struct PendingCorrection {
    repairs: AttachmentRepairs,
    account: String,
    id: String,
}

impl AttachmentRepairs {
    fn begin(
        &self,
        source: &mw_store::Message,
        correction: AttachmentCorrection,
    ) -> PendingCorrection {
        let mut pending = self
            .0
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        pending.generation = pending.generation.wrapping_add(1);
        pending
            .accounts
            .entry(source.account_id.clone())
            .or_default()
            .insert(source.stable_id.clone(), correction);
        PendingCorrection {
            repairs: self.clone(),
            account: source.account_id.clone(),
            id: source.stable_id.clone(),
        }
    }

    pub(crate) fn pending(&self, account: &str) -> bool {
        self.0
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
            .accounts
            .contains_key(account)
    }

    pub(crate) fn snapshot(&self, account: &str) -> (u64, HashMap<String, AttachmentCorrection>) {
        let pending = self
            .0
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        (
            pending.generation,
            pending.accounts.get(account).cloned().unwrap_or_default(),
        )
    }
}

impl Drop for PendingCorrection {
    fn drop(&mut self) {
        let mut pending = self
            .repairs
            .0
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        pending.generation = pending.generation.wrapping_add(1);
        if let Some(account) = pending.accounts.get_mut(&self.account) {
            account.remove(&self.id);
            if account.is_empty() {
                pending.accounts.remove(&self.account);
            }
        }
    }
}

/// Part descriptors survive cache expiry, but their full values do not. This is
/// inspected only for an actual reader request, never for header/prefetch work.
pub(crate) fn missing_body_values(email: &Value) -> bool {
    let Some(values) = email.get("bodyValues").and_then(Value::as_object) else {
        return true;
    };
    ["textBody", "htmlBody"].iter().any(|name| {
        email
            .get(*name)
            .and_then(Value::as_array)
            .is_some_and(|parts| {
                parts.iter().any(|part| {
                    part.get("partId").and_then(Value::as_str).is_none_or(|id| {
                        !values
                            .get(id)
                            .and_then(|value| value.get("value"))
                            .is_some_and(Value::is_string)
                    })
                })
            })
    })
}

/// Restore only derived body values (and missing part descriptors) from the
/// existing MIME parser, retaining unknown envelope/part metadata. On failure
/// the caller's envelope is unchanged and never marked as hydrated.
fn restore_body_values(email: &mut Value, raw: &[u8]) -> Result<bool> {
    if !missing_body_values(email) {
        return Ok(false);
    }
    let parsed = mw_mime::parse(raw)
        .map_err(|_| EngineError::Protocol("cached message body cannot be parsed".into()))?;
    let fresh = serde_json::to_value(parsed.email)
        .map_err(|_| EngineError::Protocol("cached body projection cannot be encoded".into()))?;
    let fresh_values = fresh
        .get("bodyValues")
        .and_then(Value::as_object)
        .ok_or_else(|| EngineError::Protocol("cached body projection has no values".into()))?;
    let mut hydrated = email.clone();
    let object = hydrated
        .as_object_mut()
        .ok_or_else(|| EngineError::Protocol("cached message envelope is not an object".into()))?;
    for name in ["textBody", "htmlBody"] {
        if object.get(name).is_none_or(Value::is_null) {
            object.insert(name.into(), fresh[name].clone());
        }
        let parts = object
            .get(name)
            .and_then(Value::as_array)
            .ok_or_else(|| EngineError::Protocol("cached body descriptors are invalid".into()))?;
        if parts.iter().any(|part| {
            part.get("partId")
                .and_then(Value::as_str)
                .is_none_or(|id| !fresh_values.contains_key(id))
        }) {
            return Err(EngineError::Protocol(
                "cached body descriptors do not match the raw source".into(),
            ));
        }
    }
    let mut values = object
        .get("bodyValues")
        .and_then(Value::as_object)
        .cloned()
        .unwrap_or_default();
    for (id, value) in fresh_values {
        let mut entry = values
            .get(id)
            .and_then(Value::as_object)
            .cloned()
            .unwrap_or_default();
        if let Some(fields) = value.as_object() {
            for (key, value) in fields {
                entry.insert(key.clone(), value.clone());
            }
        }
        values.insert(id.clone(), Value::Object(entry));
    }
    object.insert("bodyValues".into(), Value::Object(values));
    *email = hydrated;
    Ok(true)
}

pub(crate) const SCHEMA_KEY: &str = "_mailwomanAttachmentSchema";
pub(crate) const SCHEMA_VERSION: u64 = 1;
pub(crate) fn missing_attachment_parts(email: &Value) -> bool {
    let parts = email.get("attachments").and_then(Value::as_array);
    (email.get("hasAttachment").and_then(Value::as_bool) == Some(true)
        && parts.is_none_or(Vec::is_empty))
        || parts.is_some_and(|parts| {
            parts.iter().any(|part|
            // Native envelopes hold a MIME part ID. JMAP adds its download
            // blob ID when serializing the message for the client.
            ["partId", "blobId"].iter().all(|key|
                part.get(*key).and_then(Value::as_str).is_none_or(str::is_empty)))
        })
}
pub(crate) fn needs_repair(email: &Value) -> bool {
    email
        .get(SCHEMA_KEY)
        .and_then(Value::as_u64)
        .is_none_or(|version| version < SCHEMA_VERSION)
        || !email.get("attachments").is_some_and(Value::is_array)
        || !email.get("hasAttachment").is_some_and(Value::is_boolean)
}
pub(crate) fn stamp(email: &mut Value) {
    email[SCHEMA_KEY] = json!(SCHEMA_VERSION);
}
/// Encode the internal MIME envelope for sealed storage, using the same projections
/// for production ingestion and faithful integration fixtures.
pub fn encode_message_envelope(email: &mw_jmap::Email, raw: &[u8]) -> Vec<u8> {
    let mut value = serde_json::to_value(email).unwrap_or_else(|_| json!({}));
    stamp(&mut value);
    crate::header_projection::stamp(&mut value, raw);
    serde_json::to_vec(&value).unwrap_or_default()
}
/// Keep unrelated envelope fields, and never erase metadata when parsing fails.
pub(crate) fn repair(email: &mut Value, raw: &[u8]) -> bool {
    let Ok(parsed) = mw_mime::parse(raw) else {
        return false;
    };
    let Ok(fresh) = serde_json::to_value(parsed.email) else {
        return false;
    };
    if !email.is_object() || email.as_object().is_some_and(|o| o.is_empty()) {
        *email = fresh;
    } else {
        email["attachments"] = fresh["attachments"].clone();
        email["hasAttachment"] = fresh["hasAttachment"].clone();
    }
    stamp(email);
    true
}

impl crate::engine::Engine {
    fn claim_background_repair(
        &self,
        account: &str,
        id: &str,
        kind: RepairKind,
    ) -> Option<(tokio::sync::SemaphorePermit<'static>, RepairGuard)> {
        let permit = BACKGROUND_REPAIRS.try_acquire().ok()?;
        let work = self.reader_body_work(account, id);
        if kind.flag(&work).swap(true, Ordering::AcqRel) {
            return None;
        }
        Some((permit, RepairGuard(work, kind)))
    }

    /// Regenerate an absent compact envelope off the list request. The Store
    /// validates the source revision at the write.
    pub(crate) fn queue_list_envelope_projection(&self, account: &str, id: &str) {
        let Some((permit, guard)) =
            self.claim_background_repair(account, id, RepairKind::ListProjection)
        else {
            return;
        };
        let store = self.store().clone();
        let posture = self.v6_hooks().publication_posture_source();
        let (account, id) = (account.to_owned(), id.to_owned());
        tokio::spawn(async move {
            let (_permit, _guard) = (permit, guard);
            let Some(_database_permit) = repair_database_permit(&store).await else {
                return;
            };
            if posture.posture_live(&account).await == crate::v6::AccountPosture::Standard
                && let Err(error) = store.get_account_header_envelope(&account, &id).await
            {
                tracing::debug!(%error, "compact envelope repair deferred");
            }
        });
    }

    /// The list has its last stored attachment flag already. Fix legacy flags
    /// and MIME metadata in the background without loading a body on the list
    /// request. An explicit reader can still repair synchronously.
    pub(crate) fn queue_legacy_list_attachment_repair(&self, message: &mw_store::Message) {
        let Some(blob) = message.blob_ref.as_ref() else {
            return;
        };
        let limit = self
            .index_publisher
            .max_source_bytes()
            .min(MAX_BACKGROUND_REPAIR_BYTES);
        let budget = usize::try_from(message.size)
            .unwrap_or_default()
            .max(limit.min(MAX_BACKGROUND_REPAIR_BYTES / MAX_BACKGROUND_REPAIRS));
        if budget == 0 || budget > limit {
            return;
        }
        let Some((permit, guard)) = self.claim_background_repair(
            &message.account_id,
            &message.stable_id,
            RepairKind::Attachment,
        ) else {
            return;
        };
        let Ok(bytes) = BACKGROUND_REPAIR_BYTES.try_acquire_many(budget as u32) else {
            return;
        };
        let store = self.store().clone();
        let posture = self.v6_hooks().publication_posture_source();
        let publisher = self.index_publisher.clone();
        let pending_repairs = self.attachment_repairs.clone();
        let (account, id, blob, revision) = (
            message.account_id.clone(),
            message.stable_id.clone(),
            blob.clone(),
            message.cache_revision.clone(),
        );
        tokio::spawn(async move {
            let (_permit, _guard, _bytes) = (permit, guard, bytes);
            let Some(_database_permit) = repair_database_permit(&store).await else {
                return;
            };
            let result: Result<()> = async {
                if posture.posture_live(&account).await != crate::v6::AccountPosture::Standard {
                    return Ok(());
                }
                let (source, envelope) = store
                    .get_account_message_with_envelope(&account, &id)
                    .await?;
                if source.cache_revision != revision
                    || source.blob_ref.as_deref() != Some(blob.as_str())
                {
                    return Ok(());
                }
                if envelope.as_ref().is_some_and(|value| value.len() > budget) {
                    return Ok(());
                }
                let mut email = envelope
                    .and_then(|bytes| serde_json::from_slice::<Value>(&bytes).ok())
                    .filter(Value::is_object)
                    .unwrap_or_else(|| json!({}));
                if !needs_repair(&email) {
                    return Ok(());
                }
                let slot = crate::engine::mime_permit().await;
                let Some(raw) = store.get_body_limited(&account, &blob, budget).await? else {
                    return Ok(());
                };
                let repaired = tokio::task::spawn_blocking(move || {
                    let _slot = slot;
                    repair(&mut email, &raw).then(|| {
                        if crate::header_projection::read(&email).is_none() {
                            crate::header_projection::stamp(&mut email, &raw);
                        }
                        (
                            email.get("hasAttachment").and_then(Value::as_bool),
                            serde_json::to_vec(&email).ok(),
                        )
                    })
                })
                .await
                .map_err(|error| {
                    EngineError::Protocol(format!("list MIME repair failed: {error}"))
                })?;
                let Some((Some(has_attachment), Some(encoded))) = repaired else {
                    return Ok(());
                };
                if encoded.len() > budget
                    || posture.posture_live(&account).await != crate::v6::AccountPosture::Standard
                {
                    return Ok(());
                }
                let _pending = pending_repairs.begin(
                    &source,
                    AttachmentCorrection {
                        blob,
                        has_attachment,
                    },
                );
                persist_attachment_repair(&publisher, &store, &source, &encoded).await
            }
            .await;
            if let Err(error) = result {
                tracing::debug!(%error, "list attachment metadata repair deferred");
            }
        });
    }

    /// Reader-only restoration after expiry. Fresh source and revision fences
    /// prevent a derived body projection from overwriting concurrent metadata.
    pub(crate) async fn hydrate_reader_body_values(&self, account: &str, id: &str) -> Result<()> {
        // The reader already saw a missing projection. Recheck after joining
        // the repair lock so a concurrent reader can reuse the restored copy.
        let work = self.reader_body_work(account, id);
        let _hydration = work.hydrate.lock().await;
        for _ in 0..2 {
            let (message, envelope) = self
                .store()
                .get_account_message_with_envelope(account, id)
                .await?;
            let mut envelope = match envelope {
                Some(bytes) => serde_json::from_slice(&bytes).map_err(|_| {
                    EngineError::Protocol("cached message envelope cannot be parsed".into())
                })?,
                None => json!({}),
            };
            if !missing_body_values(&envelope) {
                return Ok(());
            }
            let Some(blob) = message.blob_ref.as_deref() else {
                if self.message_raw(account, id).await?.is_none() {
                    return Err(EngineError::Protocol(
                        "message body is unavailable for this reader".into(),
                    ));
                }
                continue;
            };
            // Admit distinct cold messages before loading their raw bytes.
            // The blocking job keeps its CPU slot if its reader disconnects.
            let slot = crate::engine::mime_permit().await;
            let Some(raw) = self.cached_body_for_message(&message).await? else {
                drop(slot);
                if self.message_raw(account, id).await?.is_none() {
                    return Err(EngineError::Protocol(
                        "message body is unavailable for this reader".into(),
                    ));
                }
                continue;
            };
            let encoded = tokio::task::spawn_blocking(move || {
                let _slot = slot;
                restore_body_values(&mut envelope, &raw)?;
                serde_json::to_vec(&envelope).map_err(|_| {
                    EngineError::Protocol("cached body projection cannot be encoded".into())
                })
            })
            .await
            .map_err(|e| EngineError::Protocol(format!("reader MIME worker failed: {e}")))??;
            if self
                .store()
                .repair_message_envelope_revision(
                    account,
                    id,
                    blob,
                    &message.cache_revision,
                    &encoded,
                )
                .await?
            {
                self.invalidate_message_cache(id).await;
                return Ok(());
            }
        }
        Err(EngineError::Protocol(
            "message changed during body restoration; retry the read".into(),
        ))
    }
    /// The reader has the corrected MIME metadata already. Persistence and
    /// search publication run off the response path with bounded admission.
    pub(crate) fn queue_attachment_repair(&self, message: &mw_store::Message, email: &Value) {
        let (Some(blob), Some(has_attachment)) = (
            &message.blob_ref,
            email.get("hasAttachment").and_then(Value::as_bool),
        ) else {
            return;
        };
        let Some((permit, guard)) = self.claim_background_repair(
            &message.account_id,
            &message.stable_id,
            RepairKind::Attachment,
        ) else {
            return;
        };
        let Ok(encoded) = serde_json::to_vec(email) else {
            return;
        };
        if encoded.len()
            > self
                .index_publisher
                .max_source_bytes()
                .min(MAX_BACKGROUND_REPAIR_BYTES)
        {
            return;
        }
        let Ok(bytes) = BACKGROUND_REPAIR_BYTES.try_acquire_many(encoded.len() as u32) else {
            return;
        };
        let publisher = self.index_publisher.clone();
        let store = self.store().clone();
        let source = message.clone();
        let pending = self.attachment_repairs.begin(
            message,
            AttachmentCorrection {
                blob: blob.clone(),
                has_attachment,
            },
        );
        tokio::spawn(async move {
            let (_pending, _permit, _bytes, _guard) = (pending, permit, bytes, guard);
            let Some(_database_permit) = repair_database_permit(&store).await else {
                return;
            };
            if let Err(error) =
                persist_attachment_repair(&publisher, &store, &source, &encoded).await
            {
                tracing::debug!(%error, "attachment metadata repair deferred");
            }
        });
    }
}

async fn persist_attachment_repair(
    publisher: &crate::index_publication::Publisher,
    store: &mw_store::Store,
    source: &mw_store::Message,
    encoded: &[u8],
) -> Result<()> {
    let account = &source.account_id;
    let id = &source.stable_id;
    let Some(blob) = source.blob_ref.as_deref() else {
        return Ok(());
    };
    let mut pending: Value = serde_json::from_slice(encoded)
        .map_err(|error| EngineError::Protocol(error.to_string()))?;
    let Some(fields) = pending.as_object_mut() else {
        return Ok(());
    };
    fields.remove(SCHEMA_KEY);
    let pending =
        serde_json::to_vec(&pending).map_err(|error| EngineError::Protocol(error.to_string()))?;

    // Keep an old version until the index acknowledges the new attachment flag.
    let mut ticket = publisher.reserve(account, 1).await?;
    ticket.track_attachment_ids(vec![id.clone()])?;
    if !store
        .repair_message_envelope_revision(account, id, blob, &source.cache_revision, &pending)
        .await?
    {
        ticket.track_attachment_ids(Vec::new())?;
        return Ok(());
    }
    ticket
        .submit(
            vec![id.clone()],
            crate::index_publication::PublicationMode::AttachmentMetadata,
        )?
        .await?;
    let current = store.get_message(id).await?;
    if current.account_id == *account
        && store.get_account_envelope(account, id).await?.as_deref() == Some(pending.as_slice())
    {
        // Another body or header repair may legitimately win during publication.
        // Only stamp the staged bytes under their still-current source revision.
        store
            .repair_message_envelope_revision(account, id, blob, &current.cache_revision, encoded)
            .await?;
    }
    // Header and body cache keys include source revisions; obsolete entries
    // now expire normally in their bounded tiers.
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn reader_restores_only_body_projection_and_preserves_unknown_metadata() {
        let raw = b"From: sender@example.invalid\r\nContent-Type: text/plain\r\n\r\nRecovered content.\r\n";
        let mut email = serde_json::to_value(mw_mime::parse(raw).unwrap().email).unwrap();
        let values = email["bodyValues"].clone();
        let descriptors = email["textBody"].clone();
        email.as_object_mut().unwrap().remove("bodyValues");
        email["futureMetadata"] = json!({"keep": true});
        assert!(restore_body_values(&mut email, raw).unwrap());
        assert_eq!(email["bodyValues"], values);
        assert_eq!(email["textBody"], descriptors);
        assert_eq!(email["futureMetadata"], json!({"keep":true}));
        assert!(
            !restore_body_values(&mut email, b"").unwrap(),
            "complete values avoid reparsing"
        );
    }
    #[test]
    fn reader_projection_failure_never_erases_or_reseals_metadata() {
        let mut email =
            json!({"textBody":[{"partId":"not-in-source"}],"htmlBody":[],"futureMetadata":true});
        let before = email.clone();
        assert!(
            restore_body_values(&mut email, b"From: sender@example.invalid\r\n\r\nBody.\r\n")
                .is_err()
        );
        assert_eq!(email, before);
        assert!(restore_body_values(&mut email, b"").is_err());
        assert_eq!(email, before);
    }
    #[test]
    fn malformed_current_projection_retries_but_newer_valid_versions_are_not_downgraded() {
        let mut email = json!({"hasAttachment":false,"attachments":[]});
        stamp(&mut email);
        assert!(!needs_repair(&email));
        email["attachments"] = Value::Null;
        assert!(needs_repair(&email));
        email["attachments"] = json!([]);
        email[SCHEMA_KEY] = json!(SCHEMA_VERSION + 1);
        assert!(!needs_repair(&email));
    }
    #[test]
    fn invalid_raw_never_erases_metadata_or_marks_it_repaired() {
        let mut email = json!({"hasAttachment":true,"attachments":[{"name":"remember.pdf"}]});
        let before = email.clone();
        assert!(!repair(&mut email, b""));
        assert_eq!(email, before);
        assert!(needs_repair(&email));
    }
}
