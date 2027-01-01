//! Strict account Drafts persistence. Unlike composition staging, no local-only
//! fallback and no provider `submit` operation is permitted here.
use super::*;
use crate::backend::DraftAppendError;
use std::sync::Arc;

// Why a send that names a saved draft is refused. Each text completes
// "The server refused to send this message: …. Nothing was sent."
// Only these two remain (t130, user decision 2026-12-07 "drafts state and
// sending are different"): the state of the saved copy (a newer save
// elsewhere, a save not yet confirmed, a discard or an old-copy removal not
// finished) never refuses a send; it only decides what the cleanup after the
// send may remove (`cleanup_account_draft_after_send`). A draft that no longer
// exists may already have been sent from another window, so that one still
// refuses: it is what keeps the same draft from going out twice.
const DRAFT_SEND_GONE: &str = "the saved copy of this draft no longer exists, so it may already have been sent or discarded elsewhere; check Sent, and copy the text into a new message if it still has to go out";
const DRAFT_SEND_OTHER_ACCOUNT: &str = "this draft was saved under a different account than the one sending it; copy the text into a new message and send that";

/// Why the saved draft was kept after its message was sent: the code (stable,
/// for the Outbox to show) and the sentence of the submission's note. The
/// send stands in every case.
pub(super) struct DraftKept {
    pub(super) code: &'static str,
    pub(super) why: String,
}
impl DraftKept {
    fn new(code: &'static str, why: impl Into<String>) -> Self {
        Self {
            code,
            why: why.into(),
        }
    }
    /// The submission note: "sent, but …", with the code in brackets.
    pub(super) fn note(&self) -> String {
        format!(
            "sent, but the saved draft was kept [{}]: {}; inspect Drafts",
            self.code, self.why
        )
    }
}

/// Attachment and inline bytes one draft may carry: the bound the send path
/// puts on a message's attachments (`compose_from_spec`), so a message that
/// can be sent can also be saved.
const DRAFT_ATTACHMENT_BYTES: usize = 32 * 1024 * 1024;
/// Rendered size of a saved draft. Base64 with line breaks turns
/// [`DRAFT_ATTACHMENT_BYTES`] into about 43.8 MiB; the rest covers the
/// bodies (two of at most 768 KiB before encoding) and the headers. Before
/// t129 this was 32 MiB, which refused every draft with more than about
/// 24 MiB of attachments although the same message could be sent.
const DRAFT_RENDERED_BYTES: usize = 48 * 1024 * 1024;

pub struct PreparedAccountDraft {
    account_id: String,
    runtime: AccountRuntime,
    mailbox: mw_store::Mailbox,
    raw: Vec<u8>,
    flags: Vec<Flag>,
    message_id: String,
    received_at: String,
}

fn is_backing_draft(
    row: &mw_store::Message,
    account_id: &str,
    mailbox: &mw_store::Mailbox,
) -> bool {
    row.account_id == account_id
        && row.mailbox_id == mailbox.id
        && row.uidvalidity == mailbox.uidvalidity
        && row.uidvalidity > 0
        && row.uid > 0
        && flags_from_json(&row.flags_json).contains(&Flag::Draft)
}

impl PreparedAccountDraft {
    pub fn message_id(&self) -> &str {
        self.message_id.trim_matches(['<', '>'])
    }
}

impl Engine {
    /// Fetch editor input for a still-owned upstream draft without modifying
    /// the upstream mailbox. The returned source is checked again by the
    /// editor record's insert.
    pub async fn upstream_draft_editor_source(
        &self,
        account_id: &str,
        email_id: &str,
    ) -> Result<(mw_store::Message, Value)> {
        self.account_draft_support(account_id).await?;
        let view = self.mailbox_role_view(account_id).await?;
        let drafts = view
            .mailboxes
            .iter()
            .find(|mailbox| mailbox.role.as_deref() == Some("drafts"))
            .ok_or_else(|| EngineError::Store(mw_store::StoreError::NotFound))?;
        for _ in 0..2 {
            let source = self.store().get_message(email_id).await?;
            if source.account_id != account_id
                || source.mailbox_id != drafts.id
                || source.uid == 0
                || source.uidvalidity == 0
                || source.uidvalidity != drafts.uidvalidity
                || !flags_from_json(&source.flags_json).contains(&Flag::Draft)
            {
                return Err(EngineError::Store(mw_store::StoreError::NotFound));
            }
            if source.size > DRAFT_RENDERED_BYTES as u64 {
                return Err(EngineError::Unsupported(
                    "draft exceeds editor size limits".into(),
                ));
            }
            if source.blob_ref.is_none() {
                self.message_raw(account_id, email_id)
                    .await?
                    .ok_or_else(|| EngineError::Store(mw_store::StoreError::NotFound))?;
            }
            let result = self.email_get(account_id, &json!({
                "ids": [email_id],
                "properties": ["id","from","to","cc","bcc","replyTo","subject","inReplyTo","references",
                    "htmlBody","textBody","bodyValues","attachments","mailwomanInlineParts","mailwomanPriority","keywords"],
                "fetchAllBodyValues": true
            })).await;
            let after = self.store().get_message(email_id).await?;
            if source != after {
                // A cold read may have just hydrated the source. Fetch the
                // editor data again against that new source revision.
                continue;
            }
            let email = result
                .get("list")
                .and_then(Value::as_array)
                .and_then(|list| list.first())
                .filter(|email| email["id"] == email_id && email["mailwomanInlineParts"].is_array())
                .cloned()
                .ok_or_else(|| EngineError::Protocol("draft editor source unavailable".into()))?;
            return Ok((source, email));
        }
        Err(EngineError::Store(mw_store::StoreError::SourceChanged))
    }

    pub async fn account_draft_support(&self, account_id: &str) -> Result<()> {
        self.account_draft_mailbox_id(account_id).await.map(|_| ())
    }

    /// The effective upstream Drafts folder after verifying save support.
    pub async fn account_draft_mailbox_id(&self, account_id: &str) -> Result<String> {
        if self
            .store()
            .get_zeroaccess(account_id)
            .await?
            .is_some_and(|row| row.enabled)
        {
            return Err(EngineError::Unsupported(
                "protected accounts cannot upload plaintext drafts".into(),
            ));
        }
        let runtime = self
            .runtime(account_id)
            .ok_or_else(|| EngineError::Unsupported("account is not connected".into()))?;
        if self.is_plugin_backed(account_id) || !runtime.backend.supports_dated_import() {
            return Err(EngineError::Unsupported(
                "this backend cannot save drafts to an upstream folder".into(),
            ));
        }
        let caps = runtime.backend.capabilities().await?;
        if !caps.uidplus && !caps.imap4rev2 {
            return Err(EngineError::Unsupported(
                "draft saving requires confirmed APPENDUID".into(),
            ));
        }
        let view = self.mailbox_role_view(account_id).await?;
        if !view.problems.iter().any(|p| p.role == "drafts")
            && let Some(mailbox) = view
                .mailboxes
                .into_iter()
                .find(|m| m.role.as_deref() == Some("drafts") && m.uidvalidity > 0)
        {
            return Ok(mailbox.id);
        }
        Err(EngineError::Unsupported(
            "map an existing upstream Drafts folder before saving".into(),
        ))
    }
    /// Resolve current identity, attachments and role without performing an upstream write.
    /// This method performs no APPEND and never transmits a message.
    pub async fn prepare_account_draft(
        &self,
        account_id: &str,
        spec: &Value,
        identity_id: Option<&str>,
    ) -> Result<PreparedAccountDraft> {
        // The caller answers every failure with one code, so the reason is
        // recorded here; none of these texts carries message content.
        let refused = |error: EngineError| {
            tracing::warn!("account draft save refused before any upstream write: {error}");
            error
        };
        self.account_draft_support(account_id)
            .await
            .map_err(refused)?;
        let runtime = self
            .runtime(account_id)
            .ok_or_else(|| EngineError::Unsupported("account is not connected".into()))?;
        let message_id = gen_message_id();
        let raw = self
            .render_draft_mime(account_id, spec, identity_id, &message_id)
            .await
            .map_err(refused)?;
        let mut flags = vec![Flag::Draft];
        flags.extend(
            spec["keywords"]
                .as_object()
                .into_iter()
                .flatten()
                .filter(|(id, value)| {
                    value.as_bool() == Some(true) && crate::mapping::is_compose_label_id(id)
                })
                .take(100)
                .map(|(id, _)| Flag::Keyword(id.clone())),
        );
        let view = self.mailbox_role_view(account_id).await?;
        let mailbox = view
            .mailboxes
            .into_iter()
            .find(|m| m.role.as_deref() == Some("drafts") && m.uidvalidity > 0)
            .ok_or_else(|| {
                EngineError::Unsupported("upstream Drafts folder is unavailable".into())
            })?;
        Ok(PreparedAccountDraft {
            account_id: account_id.into(),
            runtime,
            mailbox,
            raw,
            flags,
            message_id,
            received_at: chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Secs, true),
        })
    }

    /// Render RFC822 bytes for an unsent draft without requiring a Drafts folder.
    pub async fn render_draft_message(
        &self,
        account_id: &str,
        spec: &Value,
        identity_id: Option<&str>,
    ) -> Result<Vec<u8>> {
        self.render_draft_mime(account_id, spec, identity_id, &gen_message_id())
            .await
    }

    async fn render_draft_mime(
        &self,
        account_id: &str,
        spec: &Value,
        identity_id: Option<&str>,
        message_id: &str,
    ) -> Result<Vec<u8>> {
        let runtime = self
            .runtime(account_id)
            .ok_or_else(|| EngineError::Unsupported("account is not connected".into()))?;
        let mut spec = spec.clone();
        if !spec.is_object() {
            return Err(EngineError::Protocol(
                "draft specification must be an object".into(),
            ));
        }
        // The editor record keeps the selected profile and any From override.
        // Only a currently authorized identity can appear in the backing MIME.
        // An unavailable choice must not prevent saving an unsent draft.
        let mut from = (String::new(), runtime.identity.clone());
        if let Some(id) = identity_id.filter(|id| !id.is_empty())
            && let Some(row) = self
                .store()
                .get_native_personal_identity(account_id, id)
                .await?
            && row.account_id == account_id
            && crate::identity::sender_address_allowed(
                self.store(),
                account_id,
                &runtime.identity,
                &row.email,
            )
            .await?
        {
            from = (row.name, row.email);
        }
        spec["from"] = json!([{"name":from.0,"email":from.1}]);
        check_compose_spec(&spec)
            .map_err(|_| EngineError::Protocol("invalid draft content".into()))?;
        // Bound actual immutable blobs before the general MIME composer reads
        // them, including inline parts (client-declared sizes are not trusted).
        let mut remaining = DRAFT_ATTACHMENT_BYTES;
        for attachment in spec
            .get("attachments")
            .and_then(Value::as_array)
            .into_iter()
            .flatten()
        {
            let id = attachment
                .get("blobId")
                .and_then(Value::as_str)
                .ok_or_else(|| EngineError::Protocol("draft attachment needs a blob ID".into()))?;
            let bytes = if id.starts_with('U') {
                self.store()
                    .get_upload_limited(account_id, id, remaining)
                    .await?
                    .map(|upload| upload.bytes)
            } else if id.contains('.') {
                // The part may belong to an earlier save of this draft, which
                // is a message of up to the rendered limit.
                self.fetch_blob_limited(account_id, id, DRAFT_RENDERED_BYTES, remaining)
                    .await?
                    .map(|blob| blob.bytes)
            } else {
                self.stored_raw_limited(account_id, id, remaining).await?
            };
            let bytes = bytes.ok_or_else(|| {
                EngineError::Protocol(
                    "draft attachment is unavailable or exceeds the bounded size".into(),
                )
            })?;
            remaining = remaining
                .checked_sub(bytes.len())
                .ok_or_else(|| EngineError::Protocol("draft attachments exceed 32 MiB".into()))?;
        }
        let extras = self
            .compose_extras(account_id, &spec, &runtime.identity)
            .await
            .map_err(|error| match error {
                ComposeRefusal::Engine(error) => error,
                ComposeRefusal::Invalid(_) => {
                    EngineError::Protocol("invalid draft attachments or headers".into())
                }
            })?;
        let request = self
            .compose_from_spec(account_id, &spec, &runtime.identity, message_id)
            .await?;
        let raw = if request
            .from
            .as_ref()
            .is_none_or(|from| mw_smtp::validate_mailbox(&from.email).is_ok())
        {
            mw_mime::build_with(&request, &extras)
        } else if extras.inline_parts.is_empty() && extras.receipt_to.is_none() {
            mw_mime::build(&request)
        } else {
            return Err(EngineError::Protocol(
                "inline attachments require a valid From address".into(),
            ));
        }
        .map_err(|_| EngineError::Protocol("draft MIME could not be composed".into()))?;
        if raw.len() > DRAFT_RENDERED_BYTES {
            return Err(EngineError::Protocol(
                "draft exceeds the size limit for a saved message".into(),
            ));
        }
        Ok(raw)
    }
    /// Distinguish an upstream refusal from a lost acknowledgement or failed indexing.
    pub async fn persist_account_draft(
        &self,
        prepared: PreparedAccountDraft,
    ) -> std::result::Result<String, DraftAppendError> {
        let current = self
            .runtime(&prepared.account_id)
            .ok_or(DraftAppendError::Refused)?;
        if !Arc::ptr_eq(&current.backend, &prepared.runtime.backend) {
            return Err(DraftAppendError::Refused);
        }
        let reference = prepared
            .runtime
            .backend
            .append_draft(
                &RawMailboxRef {
                    name: prepared.mailbox.name.clone(),
                    uidvalidity: prepared.mailbox.uidvalidity,
                },
                &prepared.raw,
                &prepared.flags,
                &prepared.received_at,
            )
            .await?;
        if self
            .runtime(&prepared.account_id)
            .is_none_or(|current| !Arc::ptr_eq(&current.backend, &prepared.runtime.backend))
        {
            return Err(DraftAppendError::Uncertain(EngineError::Unsupported(
                "account backend changed while saving; upstream acceptance is uncertain".into(),
            )));
        }
        if !matches!(
            &reference,
            MessageRef::Imap {
                mailbox,
                uid: 1..,
                uidvalidity,
            } if mailbox.name == prepared.mailbox.name
                && *uidvalidity == prepared.mailbox.uidvalidity
        ) {
            return Err(DraftAppendError::Uncertain(EngineError::Protocol(
                "APPEND did not confirm the expected Drafts folder and UIDVALIDITY".into(),
            )));
        }
        // Returns before the search index has the draft (user decision
        // 2026-12-08); the index update is journaled in the ingest commit.
        self.ingest_draft_import(
            &prepared.account_id,
            &prepared.mailbox.id,
            RawMessage {
                message_ref: reference,
                raw: prepared.raw,
                flags: prepared.flags,
                internaldate: Some(prepared.received_at),
            },
            None,
        )
        .await
        .map_err(DraftAppendError::Uncertain)
    }
    pub(super) async fn account_draft_submission_reference(
        &self,
        account_id: &str,
        value: Option<&Value>,
    ) -> Result<Option<Value>> {
        let Some(value) = value else { return Ok(None) };
        let id = value
            .get("id")
            .and_then(Value::as_str)
            .filter(|s| s.len() <= 128)
            .ok_or_else(|| EngineError::Protocol("invalid account draft reference".into()))?;
        let revision = value
            .get("revision")
            .and_then(Value::as_str)
            .filter(|s| s.len() <= 128)
            .ok_or_else(|| EngineError::Protocol("invalid account draft revision".into()))?;
        let owner = self
            .store()
            .native_personal_subject(account_id)
            .await?
            .ok_or_else(|| {
                EngineError::Unsupported("verified account draft owner unavailable".into())
            })?;
        let row = self
            .store()
            .account_draft(&owner, id)
            .await?
            .ok_or_else(|| EngineError::Protocol(DRAFT_SEND_GONE.into()))?;
        // A stale revision, an unconfirmed save, a discard or an old-copy
        // removal still pending do not refuse the send (t130): the composer's
        // text is what goes out, and the cleanup after the send decides from
        // the row as it is then what may be removed. Nothing here queues a
        // second submission; the refusals below queue nothing at all.
        if row.account_id != account_id {
            return Err(EngineError::Protocol(DRAFT_SEND_OTHER_ACCOUNT.into()));
        }
        Ok(Some(json!({"owner":owner,"id":id,"revision":revision})))
    }
    /// After the message was sent: remove the saved draft it was sent from,
    /// when that is still the revision the composer held. `Err` says why the
    /// draft was kept; the send stands either way. Never removes a revision
    /// saved after the one sent (another window's newer text), and never a
    /// draft whose save may still be writing a copy.
    pub(super) async fn cleanup_account_draft_after_send(
        &self,
        account_id: &str,
        value: &Value,
    ) -> std::result::Result<(), DraftKept> {
        use mw_store::account_drafts::DraftDiscard;
        let failed = |e: EngineError| DraftKept::new("draftCleanupFailed", e.to_string());
        let owner = self
            .store()
            .native_personal_subject(account_id)
            .await
            .map_err(|e| failed(e.into()))?
            .ok_or_else(|| DraftKept::new("draftOwnerChanged", "the draft owner is unavailable"))?;
        if value.get("owner").and_then(Value::as_str) != Some(owner.as_str()) {
            return Err(DraftKept::new(
                "draftOwnerChanged",
                "the draft owner changed",
            ));
        }
        let (Some(id), Some(revision)) = (value["id"].as_str(), value["revision"].as_str()) else {
            return Err(DraftKept::new(
                "draftCleanupFailed",
                "the draft reference is incomplete",
            ));
        };
        // An old copy left by a save is removed first, then the claim is
        // tried again once: that marker alone does not keep the draft.
        let mut attempt = 0;
        let row = loop {
            attempt += 1;
            match self
                .store()
                .claim_account_draft_discard(&owner, id, Some(revision))
                .await
                .map_err(|e| failed(e.into()))?
            {
                DraftDiscard::Gone => return Ok(()),
                DraftDiscard::Ready(row) => break row,
                DraftDiscard::Conflict => {
                    return Err(DraftKept::new(
                        "draftStale",
                        "it was saved again after the sent version, for example in another window",
                    ));
                }
                DraftDiscard::Uncertain => {
                    return Err(DraftKept::new(
                        "draftSaveUnconfirmed",
                        "a save of it had not been confirmed when the message was sent",
                    ));
                }
                DraftDiscard::CleanupPending if attempt == 1 => {
                    self.finish_old_draft_copy(account_id, &owner, id)
                        .await
                        .map_err(|e| DraftKept::new("draftCleanupPending", e.to_string()))?;
                }
                _ => {
                    return Err(DraftKept::new(
                        "draftCleanupPending",
                        "an earlier copy of it is still being removed",
                    ));
                }
            }
        };
        let email = row.email_id.as_deref().ok_or_else(|| {
            DraftKept::new("draftCleanupFailed", "the draft message is unavailable")
        })?;
        self.cleanup_account_draft(account_id, email)
            .await
            .map_err(failed)?;
        if !self
            .store()
            .complete_account_draft_discard(&owner, id, revision, email)
            .await
            .map_err(|e| failed(e.into()))?
        {
            return Err(DraftKept::new(
                "draftCleanupFailed",
                "the removal could not be confirmed",
            ));
        }
        Ok(())
    }

    /// Remove the old copy a save left behind and clear its marker.
    async fn finish_old_draft_copy(&self, account_id: &str, owner: &str, id: &str) -> Result<()> {
        let row = self.store().account_draft(owner, id).await?;
        let Some(old) = row.and_then(|row| {
            row.cleanup_email_id
                .filter(|old| Some(old) != row.email_id.as_ref())
        }) else {
            return Ok(());
        };
        self.cleanup_account_draft(account_id, &old).await?;
        if !self
            .store()
            .account_draft_cleanup_done(owner, id, &old)
            .await?
        {
            return Err(EngineError::Protocol(
                "the earlier copy's removal could not be confirmed".into(),
            ));
        }
        Ok(())
    }
    pub async fn account_draft_parts(&self, account_id: &str, email_id: &str) -> Result<Value> {
        self.account_draft_parts_for_rebind(account_id, email_id, true)
            .await
    }

    /// Regular attachments already have ordered blob IDs in the stored envelope.
    /// Only CID rebinding needs the raw message and its reconnect fallback.
    pub async fn account_draft_parts_for_rebind(
        &self,
        account_id: &str,
        email_id: &str,
        include_inline: bool,
    ) -> Result<Value> {
        let properties = if include_inline {
            json!(["id", "attachments", "mailwomanInlineParts"])
        } else {
            json!(["id", "attachments"])
        };
        let result = self
            .email_get(
                account_id,
                &json!({"ids":[email_id],"properties":properties}),
            )
            .await;
        let mut email = result
            .get("list")
            .and_then(Value::as_array)
            .and_then(|list| list.first())
            .filter(|email| email["id"] == email_id)
            .cloned()
            .ok_or_else(|| {
                EngineError::Protocol("saved draft parts could not be confirmed".into())
            })?;
        if include_inline && !email["mailwomanInlineParts"].is_array() {
            // Listing raw-derived properties alone uses the sealed cache. A
            // reconnect may leave only the metadata; resume from the same
            // upstream copy instead of repeatedly failing to rebind its CIDs.
            let source = self.store().get_message(email_id).await?;
            if source.account_id != account_id || source.size > DRAFT_RENDERED_BYTES as u64 {
                return Err(EngineError::Protocol(
                    "draft part source is unavailable".into(),
                ));
            }
            let raw = self
                .message_raw(account_id, email_id)
                .await?
                .filter(|raw| raw.len() <= DRAFT_RENDERED_BYTES)
                .ok_or_else(|| EngineError::Protocol("draft part source is unavailable".into()))?;
            email["mailwomanInlineParts"] = crate::jmap::inline_parts_json(&raw, email_id);
        }
        Ok(email)
    }
    /// Confirm a saved email still names a draft in the account's effective
    /// Drafts folder. Query failures are distinct from a missing backing copy.
    pub async fn account_draft_backing_present(
        &self,
        account_id: &str,
        email_id: &str,
    ) -> Result<bool> {
        let view = self.mailbox_role_view(account_id).await?;
        if view.problems.iter().any(|problem| problem.role == "drafts") {
            return Err(EngineError::Protocol(
                "Drafts folder could not be resolved".into(),
            ));
        }
        let Some(mailbox) = view
            .mailboxes
            .iter()
            .find(|row| row.role.as_deref() == Some("drafts"))
        else {
            return Ok(false);
        };
        match self.store().get_message(email_id).await {
            Ok(row) => Ok(is_backing_draft(&row, account_id, mailbox)),
            Err(mw_store::StoreError::NotFound) => Ok(false),
            Err(error) => Err(error.into()),
        }
    }
    /// Recover a single upstream Drafts copy by its generated Message-ID.
    pub async fn confirmed_account_draft_append(
        &self,
        account_id: &str,
        message_id: &str,
    ) -> Result<Option<String>> {
        let view = self.mailbox_role_view(account_id).await?;
        let Some(mailbox) = view
            .mailboxes
            .iter()
            .find(|mailbox| mailbox.role.as_deref() == Some("drafts"))
        else {
            return Ok(None);
        };
        let mut ids = self
            .store()
            .draft_append_candidates(account_id, &mailbox.id, message_id)
            .await?;
        if ids.is_empty() {
            self.refresh_mailbox(account_id, Some(&mailbox.id)).await?;
            // Re-read the effective role and UIDVALIDITY after the upstream refresh.
            let view = self.mailbox_role_view(account_id).await?;
            let Some(current) = view
                .mailboxes
                .iter()
                .find(|row| row.role.as_deref() == Some("drafts"))
            else {
                return Ok(None);
            };
            if current.id != mailbox.id || current.uidvalidity != mailbox.uidvalidity {
                return Ok(None);
            }
            ids = self
                .store()
                .draft_append_candidates(account_id, &mailbox.id, message_id)
                .await?;
        }
        let [id] = ids.as_slice() else {
            return Ok(None);
        };
        let row = self.store().get_message(id).await?;
        if !is_backing_draft(&row, account_id, mailbox) {
            return Ok(None);
        }
        Ok(Some(id.clone()))
    }
    /// Delete only the old, still-owned Drafts copy after replacement committed.
    /// Moving or editing its flags elsewhere refuses cleanup instead of deleting
    /// a message the user now treats as ordinary mail.
    pub async fn cleanup_account_draft(&self, account_id: &str, email_id: &str) -> Result<()> {
        let row = match self.store().get_message(email_id).await {
            Ok(row) if row.account_id == account_id => row,
            Err(mw_store::StoreError::NotFound) => return Ok(()),
            Ok(_) => {
                return Err(EngineError::Unsupported(
                    "draft belongs to another account".into(),
                ));
            }
            Err(error) => return Err(error.into()),
        };
        if row.uid == 0 || row.uidvalidity == 0 {
            return Err(EngineError::Unsupported(
                "old draft is no longer an upstream draft".into(),
            ));
        }
        // Moved out of Drafts or no longer flagged \Draft (here or in another
        // mail program): the user now treats it as ordinary mail. It is left
        // where it is and the removal counts as done, so the marker does not
        // block that draft for good (t130, cause 5).
        if !flags_from_json(&row.flags_json).contains(&Flag::Draft) {
            tracing::info!("draft copy {email_id} is no longer flagged as a draft; left in place");
            return Ok(());
        }
        let view = self.mailbox_role_view(account_id).await?;
        let Some(mailbox) = view
            .mailboxes
            .iter()
            .find(|m| m.id == row.mailbox_id && m.role.as_deref() == Some("drafts"))
        else {
            tracing::info!("draft copy {email_id} was moved out of Drafts; left in place");
            return Ok(());
        };
        let runtime = self
            .runtime(account_id)
            .ok_or_else(|| EngineError::Unsupported("account is not connected".into()))?;
        let at = MessageRef::Imap {
            mailbox: RawMailboxRef {
                name: mailbox.name.clone(),
                uidvalidity: row.uidvalidity,
            },
            uidvalidity: row.uidvalidity,
            uid: row.uid,
        };
        runtime.backend.expunge_messages(&[at]).await?;
        match self
            .remove_local_email(account_id, email_id, &row.mailbox_id)
            .await
        {
            Err(EngineError::Store(mw_store::StoreError::NotFound))
                if matches!(
                    self.store().get_message(email_id).await,
                    Err(mw_store::StoreError::NotFound)
                ) =>
            {
                Ok(())
            }
            result => result,
        }
    }
}
