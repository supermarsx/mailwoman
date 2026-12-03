//! Strict account Drafts persistence. Unlike composition staging, no local-only
//! fallback and no provider `submit` operation is permitted here.
use super::*;
use crate::backend::DraftAppendError;
use std::sync::Arc;

pub struct PreparedAccountDraft {
    account_id: String,
    runtime: AccountRuntime,
    mailbox: mw_store::Mailbox,
    raw: Vec<u8>,
    message_id: String,
    received_at: String,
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
        let drafts = view.mailboxes.iter().find(|mailbox| mailbox.role.as_deref() == Some("drafts"))
            .ok_or_else(|| EngineError::Store(mw_store::StoreError::NotFound))?;
        for _ in 0..2 {
            let source = self.store().get_message(email_id).await?;
            if source.account_id != account_id || source.mailbox_id != drafts.id
                || source.uid == 0 || source.uidvalidity == 0 || source.uidvalidity != drafts.uidvalidity
                || !flags_from_json(&source.flags_json).contains(&Flag::Draft)
            {
                return Err(EngineError::Store(mw_store::StoreError::NotFound));
            }
            if source.size > 32 * 1024 * 1024 {
                return Err(EngineError::Unsupported("draft exceeds editor size limits".into()));
            }
            if source.blob_ref.is_none() {
                self.message_raw(account_id, email_id).await?
                    .ok_or_else(|| EngineError::Store(mw_store::StoreError::NotFound))?;
            }
            let result = self.email_get(account_id, &json!({
                "ids": [email_id],
                "properties": ["id","from","to","cc","bcc","replyTo","subject","inReplyTo","references",
                    "htmlBody","textBody","bodyValues","attachments","mailwomanInlineParts","mailwomanPriority"],
                "fetchAllBodyValues": true
            })).await;
            let after = self.store().get_message(email_id).await?;
            if source != after {
                // A cold read may have just hydrated the source. Fetch the
                // editor data again against that new source revision.
                continue;
            }
            let email = result.get("list").and_then(Value::as_array).and_then(|list| list.first())
                .filter(|email| email["id"] == email_id && email["mailwomanInlineParts"].is_array())
                .cloned()
                .ok_or_else(|| EngineError::Protocol("draft editor source unavailable".into()))?;
            return Ok((source, email));
        }
        Err(EngineError::Store(mw_store::StoreError::SourceChanged))
    }

    pub async fn account_draft_support(&self, account_id: &str) -> Result<()> {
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
        if view.problems.iter().any(|p| p.role == "drafts")
            || !view
                .mailboxes
                .iter()
                .any(|m| m.role.as_deref() == Some("drafts") && m.uidvalidity > 0)
        {
            return Err(EngineError::Unsupported(
                "map an existing upstream Drafts folder before saving".into(),
            ));
        }
        Ok(())
    }
    /// Resolve current identity, attachments and role without performing an upstream write.
    /// This method performs no APPEND and never transmits a message.
    pub async fn prepare_account_draft(
        &self,
        account_id: &str,
        spec: &Value,
        identity_id: Option<&str>,
    ) -> Result<PreparedAccountDraft> {
        self.account_draft_support(account_id).await?;
        let runtime = self
            .runtime(account_id)
            .ok_or_else(|| EngineError::Unsupported("account is not connected".into()))?;
        let message_id = gen_message_id();
        let raw = self.render_draft_mime(account_id, spec, identity_id, &message_id).await?;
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
        self.render_draft_mime(account_id, spec, identity_id, &gen_message_id()).await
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
        let (name, email) = if let Some(id) = identity_id.filter(|id| !id.is_empty()) {
            let row = self
                .store()
                .get_native_personal_identity(account_id, id)
                .await?
                .filter(|row| row.account_id == account_id)
                .ok_or_else(|| {
                    EngineError::Protocol("the selected identity is unavailable".into())
                })?;
            if !crate::identity::sender_address_allowed(
                self.store(),
                account_id,
                &runtime.identity,
                &row.email,
            )
            .await?
            {
                return Err(EngineError::Protocol(
                    "the selected identity is no longer authorized".into(),
                ));
            }
            (row.name, row.email)
        } else {
            (String::new(), runtime.identity.clone())
        };
        spec["from"] = json!([{"name":name,"email":email}]);
        check_compose_spec(&spec)
            .map_err(|_| EngineError::Protocol("invalid draft content".into()))?;
        // Bound actual immutable blobs before the general MIME composer reads
        // them, including inline parts (client-declared sizes are not trusted).
        let mut remaining = 32 * 1024 * 1024;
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
                self.fetch_blob_limited(account_id, id, 32 * 1024 * 1024, remaining)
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
        if raw.len() > 32 * 1024 * 1024 {
            return Err(EngineError::Protocol(
                "draft exceeds the 32 MiB limit".into(),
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
            reference,
            MessageRef::Imap {
                uid: 1..,
                uidvalidity: 1..,
                ..
            }
        ) {
            return Err(DraftAppendError::Uncertain(EngineError::Protocol(
                "APPEND completed without durable coordinates".into(),
            )));
        }
        self.ingest_import(
            &prepared.account_id,
            &prepared.mailbox.id,
            RawMessage {
                message_ref: reference,
                raw: prepared.raw,
                flags: vec![Flag::Draft],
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
            .ok_or_else(|| EngineError::Protocol("account draft no longer exists".into()))?;
        if row.account_id != account_id
            || row.revision.as_deref() != Some(revision)
            || row.status != "saved"
            || row.cleanup_email_id.is_some()
        {
            return Err(EngineError::Protocol(
                "account draft changed or needs cleanup; reopen it before sending".into(),
            ));
        }
        Ok(Some(json!({"owner":owner,"id":id,"revision":revision})))
    }
    pub(super) async fn cleanup_account_draft_after_send(
        &self,
        account_id: &str,
        value: &Value,
    ) -> Result<()> {
        use mw_store::account_drafts::DraftDiscard;
        let owner = self
            .store()
            .native_personal_subject(account_id)
            .await?
            .ok_or_else(|| EngineError::Unsupported("draft owner unavailable".into()))?;
        if value.get("owner").and_then(Value::as_str) != Some(owner.as_str()) {
            return Err(EngineError::Protocol(
                "draft owner changed; saved copy retained".into(),
            ));
        }
        let id = value["id"]
            .as_str()
            .ok_or_else(|| EngineError::Protocol("draft reference unavailable".into()))?;
        let revision = value["revision"]
            .as_str()
            .ok_or_else(|| EngineError::Protocol("draft revision unavailable".into()))?;
        let row = match self
            .store()
            .claim_account_draft_discard(&owner, id, Some(revision))
            .await?
        {
            DraftDiscard::Gone => return Ok(()),
            DraftDiscard::Ready(row) => row,
            _ => {
                return Err(EngineError::Protocol(
                    "saved draft changed or cleanup is pending; copy retained".into(),
                ));
            }
        };
        let email = row
            .email_id
            .as_deref()
            .ok_or_else(|| EngineError::Protocol("draft message unavailable".into()))?;
        self.cleanup_account_draft(account_id, email).await?;
        if !self
            .store()
            .complete_account_draft_discard(&owner, id, revision, email)
            .await?
        {
            return Err(EngineError::Protocol(
                "draft cleanup confirmation unavailable".into(),
            ));
        }
        Ok(())
    }
    pub async fn account_draft_parts(&self, account_id: &str, email_id: &str) -> Result<Value> {
        let result = self
            .email_get(
                account_id,
                &json!({"ids":[email_id],"properties":["id","attachments","mailwomanInlineParts"]}),
            )
            .await;
        result
            .get("list")
            .and_then(Value::as_array)
            .and_then(|list| list.first())
            .filter(|email| email["id"] == email_id)
            .cloned()
            .ok_or_else(|| EngineError::Protocol("saved draft parts could not be confirmed".into()))
    }
    /// Recover a single upstream Drafts copy by its generated Message-ID.
    pub async fn confirmed_account_draft_append(
        &self,
        account_id: &str,
        message_id: &str,
    ) -> Result<Option<String>> {
        let view = self.mailbox_role_view(account_id).await?;
        let Some(mailbox) = view.mailboxes.iter().find(|mailbox| mailbox.role.as_deref() == Some("drafts")) else {
            return Ok(None);
        };
        let mut ids = self.store().draft_append_candidates(account_id, &mailbox.id, message_id).await?;
        if ids.is_empty() {
            self.refresh_mailbox(account_id, Some(&mailbox.id)).await?;
            // Re-read the effective role and UIDVALIDITY after the upstream refresh.
            let view = self.mailbox_role_view(account_id).await?;
            let Some(current) = view.mailboxes.iter().find(|row| row.role.as_deref() == Some("drafts")) else {
                return Ok(None);
            };
            if current.id != mailbox.id || current.uidvalidity != mailbox.uidvalidity {
                return Ok(None);
            }
            ids = self.store().draft_append_candidates(account_id, &mailbox.id, message_id).await?;
        }
        let [id] = ids.as_slice() else { return Ok(None); };
        let row = self.store().get_message(id).await?;
        if row.account_id != account_id || row.mailbox_id != mailbox.id || row.uidvalidity != mailbox.uidvalidity
            || row.uid == 0 || !flags_from_json(&row.flags_json).contains(&Flag::Draft)
        {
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
        if row.uid == 0
            || row.uidvalidity == 0
            || !flags_from_json(&row.flags_json).contains(&Flag::Draft)
        {
            return Err(EngineError::Unsupported(
                "old draft is no longer an upstream draft".into(),
            ));
        }
        let view = self.mailbox_role_view(account_id).await?;
        let mailbox = view
            .mailboxes
            .iter()
            .find(|m| m.id == row.mailbox_id && m.role.as_deref() == Some("drafts"))
            .ok_or_else(|| {
                EngineError::Unsupported("old draft was moved; retain it for review".into())
            })?;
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
        match self.remove_local_email(account_id, email_id, &row.mailbox_id).await {
            Err(EngineError::Store(mw_store::StoreError::NotFound))
                if matches!(self.store().get_message(email_id).await, Err(mw_store::StoreError::NotFound)) => Ok(()),
            result => result,
        }
    }
}
