use super::{McpEngineBackend, PIM_USING, method_args};
use crate::{features, notification_center, notification_policy, settings_routes};
use base64::Engine as _;
use mw_mcp::{BackendError, Caller, McpBackend, WorkspaceTool};
use mw_store::settings_policy::SettingScope;
use serde_json::{Value, json};
use std::collections::BTreeMap;

const MAIL_USING: &[&str] = &[
    "urn:ietf:params:jmap:core",
    "urn:ietf:params:jmap:mail",
    "urn:ietf:params:jmap:submission",
];
const MESSAGE_FIELDS: &[&str] = &[
    "id",
    "threadId",
    "subject",
    "from",
    "to",
    "receivedAt",
    "preview",
    "keywords",
    "hasAttachment",
    "mailboxIds",
];
const PERSONAL_TEMPLATES: &str = "mail.templates.personal";
const MAILBOX_SETTINGS: &[&str] = &[
    "mail.quoteStyle",
    "mail.afterMove",
    "mail.conversations.enabled",
    "mail.messageListPreview",
    "mail.messageListPreviewLines",
    "mail.templates.showInSidebar",
    "mail.smartArchive.enabled",
    "mail.smartArchive.replaceArchive",
    "mail.smartArchive.strategy",
    "mail.smartArchive.multipleFolders",
    "mail.smartArchive.confirmation",
    "mail.smartArchive.fallback",
    "mail.smartArchive.historyLimit",
    "mail.smartArchive.historyDays",
    "mail.smartArchive.includeSubdomains",
    "mail.smartArchive.excludedFolders",
];

fn unavailable(reason: &str) -> BackendError {
    BackendError::new(reason)
}

fn store_error(error: mw_store::StoreError) -> BackendError {
    tracing::warn!(%error, "MCP workspace store request failed");
    unavailable("Account data is unavailable")
}

fn setting_error(response: axum::response::Response) -> BackendError {
    match response.status().as_u16() {
        403 => unavailable("This preference is locked or disabled by policy"),
        422 => unavailable("The preference value does not match the setting schema"),
        _ => unavailable("The preference could not be saved"),
    }
}

fn page(args: &Value) -> (usize, usize) {
    (
        args["position"].as_u64().unwrap_or(0) as usize,
        args["limit"].as_u64().unwrap_or(25).clamp(1, 100) as usize,
    )
}

fn paged<T: serde::Serialize>(rows: Vec<T>, args: &Value) -> Value {
    let (position, limit) = page(args);
    let total = rows.len();
    json!({"items": rows.into_iter().skip(position).take(limit).collect::<Vec<_>>(), "position": position, "total": total})
}

fn text<'a>(args: &'a Value, name: &str) -> Result<&'a str, BackendError> {
    args[name]
        .as_str()
        .ok_or_else(|| unavailable("Missing required argument"))
}

fn list<'a>(args: &'a Value, name: &str) -> Result<&'a [Value], BackendError> {
    args[name]
        .as_array()
        .map(Vec::as_slice)
        .ok_or_else(|| unavailable("Missing required list"))
}

impl McpEngineBackend {
    pub(super) async fn run_workspace_tool(
        &self,
        account: &str,
        tool: WorkspaceTool,
        args: &Value,
        caller: &Caller,
    ) -> Result<Value, BackendError> {
        use WorkspaceTool::*;

        let store = self.engine.store();
        let owner = notification_policy::account_subject(store, account)
            .await
            .map_err(store_error)?
            .ok_or_else(|| unavailable("Account is unavailable"))?;
        let subject = owner.as_subject();
        let feature = match tool {
            ContactBooks | ContactsWrite | ContactsExport | ContactsDelete => Some("contacts"),
            CalendarsList | EventsWrite | EventsDelete => Some("calendar"),
            NotesList | NotesWrite => Some("notes"),
            PublicKeysList => Some("keys"),
            _ => None,
        };
        if let Some(feature) = feature {
            let definition =
                features::feature(feature).ok_or_else(|| unavailable("Feature is unavailable"))?;
            for setting in definition.capability_keys {
                if !notification_policy::allowed(store, &subject, setting)
                    .await
                    .map_err(store_error)?
                {
                    return Err(unavailable("Feature is disabled for this account"));
                }
            }
        }
        match tool {
            MailForward | AttachmentsForward => {
                self.forward_to_outbox(account, tool, args, caller).await
            }
            DraftsQueue => {
                let id = text(args, "message_id")?;
                let draft = self
                    .get_message(account, id, &["id", "keywords", "mailboxIds"])
                    .await?;
                let folder = self.folder_for_role(account, "drafts").await?;
                if draft["keywords"]["$draft"] != true || draft["mailboxIds"][folder] != true {
                    return Err(unavailable(
                        "Only an unsent message in Drafts can be queued",
                    ));
                }
                self.hold_draft(account, id, caller).await
            }
            OutboxRelease => {
                let id = text(args, "submission_id")?;
                let status = self
                    .engine
                    .release_manual_submission(account, id)
                    .await
                    .map_err(|error| {
                        tracing::warn!(%error, "MCP Outbox release failed");
                        unavailable("A manually held Outbox item could not be released")
                    })?;
                Ok(json!({
                    "id":id, "released":true, "undoStatus":status["undoStatus"],
                    "failed":status["mailwomanFailed"], "deliveryUncertain":status["mailwomanDeliveryUncertain"],
                }))
            }
            MailDelete => {
                let id = text(args, "message_id")?;
                self.destroy_one(account, "Email/set", id, MAIL_USING).await
            }
            TrashEmpty => self.empty_trash_batch(account, args).await,
            FoldersDelete => {
                let id = text(args, "folder_id")?;
                let result = self
                    .call(
                        account,
                        "Mailbox/set",
                        json!({
                            "destroy":[id], "onDestroyRemoveEmails":args["remove_emails"] == true,
                        }),
                        MAIL_USING,
                    )
                    .await?;
                deletion_result(result, id)
            }
            ContactsExport => {
                if !notification_policy::allowed(store, &subject, "cap.export")
                    .await
                    .map_err(store_error)?
                {
                    return Err(unavailable("Export is disabled for this account"));
                }
                let format = args["format"].as_str().unwrap_or("vcard");
                if !matches!(format, "vcard" | "csv") {
                    return Err(unavailable("Format must be vcard or csv"));
                }
                let ids = list(args, "contact_ids")?;
                let result = self
                    .call(
                        account,
                        "ContactCard/export",
                        json!({"ids":ids,"format":format}),
                        PIM_USING,
                    )
                    .await?;
                if result["blob"]
                    .as_str()
                    .is_none_or(|blob| blob.len() > 512 * 1024)
                {
                    return Err(unavailable("Contact export exceeds the response limit"));
                }
                Ok(result)
            }
            ContactsDelete => {
                self.destroy_one(
                    account,
                    "ContactCard/set",
                    text(args, "contact_id")?,
                    PIM_USING,
                )
                .await
            }
            EventsDelete => {
                self.destroy_one(
                    account,
                    "CalendarEvent/set",
                    text(args, "event_id")?,
                    PIM_USING,
                )
                .await
            }
            TemplatesWrite | TemplatesDelete => {
                self.edit_personal_template(&owner, tool, args).await
            }
            TemplatesReplace | SettingsWrite => {
                let (key, value) = if tool == TemplatesReplace {
                    (PERSONAL_TEMPLATES, &args["templates"])
                } else {
                    let key = text(args, "key")?;
                    if !MAILBOX_SETTINGS.contains(&key) {
                        return Err(unavailable(
                            "Setting is outside the mailbox tool’s supported preferences",
                        ));
                    }
                    (key, &args["value"])
                };
                settings_routes::write_user_value(&self.state, &owner, key, value, None)
                    .await
                    .map_err(setting_error)?;
                self.state.push.preferences_changed(Some(account));
                Ok(json!({"key":key,"updated":true}))
            }
            SettingsList => {
                let mut entries = Vec::new();
                for &key in MAILBOX_SETTINGS {
                    let entry = settings_routes::user_entry(&self.state, &owner, key)
                        .await
                        .map_err(|_| unavailable("Mailbox preferences are unavailable"))?;
                    entries.push(json!({"key":key,"value":entry.value,"writable":entry.user_may_override,
                        "schema":mw_settings::settings_registry::lookup(key).map(|def| def.kind.describe())}));
                }
                Ok(paged(entries, args))
            }
            SmartArchivePreview | SmartArchiveApply => {
                self.smart_archive(account, &owner, tool, args).await
            }
            MailMarkRead | MailFlag => {
                let id = text(args, "message_id")?;
                let (keyword, on) = if tool == MailMarkRead {
                    ("keywords/$seen", args["read"] == true)
                } else {
                    ("keywords/$flagged", args["flagged"] == true)
                };
                self.update_one(
                    account,
                    "Email/set",
                    id,
                    json!({ (keyword): if on { Some(true) } else { None } }),
                    MAIL_USING,
                )
                .await
            }
            MailMove | MailArchive | SpamMark | SpamNotSpam | DraftsDiscard | TrashMove
            | TrashRestore => self.move_message_tool(account, tool, args).await,
            SpamList | SentList | DraftsList | TrashList => {
                let role = match tool {
                    SpamList => "junk",
                    SentList => "sent",
                    DraftsList => "drafts",
                    _ => "trash",
                };
                let folder = self.folder_for_role(account, role).await?;
                self.query_page(
                    account,
                    "Email/query",
                    "Email/get",
                    json!({"inMailbox":folder}),
                    Some(MESSAGE_FIELDS),
                    args,
                    MAIL_USING,
                )
                .await
            }
            AttachmentsList => {
                let message = self
                    .get_message(account, text(args, "message_id")?, &["id", "attachments"])
                    .await?;
                let rows = message["attachments"]
                    .as_array()
                    .cloned()
                    .unwrap_or_default();
                Ok(paged(rows, args))
            }
            AttachmentsDownload => {
                let part = self.owned_attachment(account, args, 512 * 1024).await?;
                Ok(json!({
                    "filename":part.filename,"contentType":part.content_type,
                    "base64":base64::engine::general_purpose::STANDARD.encode(part.bytes),
                }))
            }
            OutboxList => {
                self.query_page(
                    account,
                    "EmailSubmission/query",
                    "EmailSubmission/get",
                    json!({"undoStatus":"pending"}),
                    None,
                    args,
                    MAIL_USING,
                )
                .await
            }
            OutboxCancel => {
                self.update_one(
                    account,
                    "EmailSubmission/set",
                    text(args, "submission_id")?,
                    json!({"undoStatus":"canceled"}),
                    MAIL_USING,
                )
                .await
            }
            FoldersCreate => {
                self.create_one(
                    account,
                    "Mailbox/set",
                    json!({"name":text(args,"name")?, "parentId":args["parent_id"]}),
                    MAIL_USING,
                )
                .await
            }
            FoldersRename => {
                let id = text(args, "folder_id")?;
                let folders = self.folders_list(account).await?;
                if !folders
                    .iter()
                    .any(|folder| folder.id == id && folder.role.is_none())
                {
                    return Err(unavailable("User folder is unavailable"));
                }
                self.update_one(
                    account,
                    "Mailbox/set",
                    id,
                    json!({"name":text(args,"name")?}),
                    MAIL_USING,
                )
                .await
            }
            ContactBooks | CalendarsList => {
                let method = if tool == ContactBooks {
                    "AddressBook/get"
                } else {
                    "Calendar/get"
                };
                let result = self
                    .call(account, method, json!({"ids":null}), PIM_USING)
                    .await?;
                Ok(paged(
                    result["list"].as_array().cloned().unwrap_or_default(),
                    args,
                ))
            }
            NotesList => {
                self.query_page(
                    account,
                    "Note/query",
                    "Note/get",
                    Value::Null,
                    None,
                    args,
                    PIM_USING,
                )
                .await
            }
            ContactsWrite | NotesWrite | EventsWrite => {
                let method = match tool {
                    ContactsWrite => "ContactCard/set",
                    EventsWrite => "CalendarEvent/set",
                    _ => "Note/set",
                };
                let mut record = args["record"]
                    .as_object()
                    .cloned()
                    .ok_or_else(|| unavailable("Expected a record"))?;
                match record.remove("id") {
                    None => {
                        if tool == EventsWrite
                            && record
                                .get("participants")
                                .and_then(Value::as_object)
                                .is_some_and(|participants| {
                                    participants
                                        .values()
                                        .any(|entry| entry["expectReply"] == true)
                                })
                        {
                            return Err(unavailable(
                                "Create events through this tool without requesting attendee replies",
                            ));
                        }
                        self.create_one(account, method, Value::Object(record), PIM_USING)
                            .await
                    }
                    Some(Value::String(id)) if !id.is_empty() && id.len() <= 512 => {
                        self.update_one(account, method, &id, Value::Object(record), PIM_USING)
                            .await
                    }
                    _ => Err(unavailable("Invalid record ID")),
                }
            }
            NotificationsList | NotificationsRead => {
                if !notification_policy::allowed(store, &subject, "notifications.view.enabled")
                    .await
                    .map_err(store_error)?
                {
                    return Err(unavailable(
                        "Notification center is disabled for this account",
                    ));
                }
                let owner = owner
                    .record_owner
                    .as_deref()
                    .ok_or_else(|| unavailable("Notification owner is unavailable"))?;
                if tool == NotificationsList {
                    let rows = notification_center::list_for_owner(store, owner)
                        .await
                        .map_err(store_error)?;
                    Ok(paged(rows, args))
                } else {
                    let notice = notification_center::read_for_owner(
                        store,
                        owner,
                        text(args, "notification_id")?,
                    )
                    .await
                    .map_err(store_error)?;
                    Ok(json!({"id":notice.id,"read":notice.read}))
                }
            }
            TemplatesList | TemplatesPersonalList => {
                if !notification_policy::allowed(store, &subject, "mail.templates.enabled")
                    .await
                    .map_err(store_error)?
                {
                    return Err(unavailable(
                        "Response templates are disabled for this account",
                    ));
                }
                let mut templates = Vec::new();
                let personal =
                    notification_policy::allowed(store, &subject, "mail.templates.allowPersonal")
                        .await
                        .map_err(store_error)?;
                if tool == TemplatesPersonalList {
                    if !personal {
                        return Err(unavailable(
                            "Personal templates are disabled for this account",
                        ));
                    }
                    let entry =
                        settings_routes::user_entry(&self.state, &owner, PERSONAL_TEMPLATES)
                            .await
                            .map_err(|_| unavailable("Personal templates are unavailable"))?;
                    return Ok(json!({"templates":entry.value,"writable":entry.user_may_override}));
                }
                for key in ["mail.templates.shared", PERSONAL_TEMPLATES] {
                    if key.ends_with(".personal") && !personal {
                        continue;
                    }
                    let entry = settings_routes::user_entry(&self.state, &owner, key)
                        .await
                        .map_err(|_| unavailable("Response templates are unavailable"))?;
                    if let Value::Array(items) = entry.value {
                        templates.extend(items);
                    }
                }
                Ok(paged(templates, args))
            }
            KeysList => {
                let rows = store.list_api_keys().await.map_err(store_error)?.into_iter()
                    .filter(|key| key.account_id == account)
                    .map(|key| {
                        let scope = serde_json::from_str::<mw_oauth::Scope>(&key.scopes_json).ok();
                        json!({
                            "prefix":key.key_prefix, "label":key.label, "createdAt":key.created_at,
                            "lastUsedAt":key.last_used_at, "revokedAt":key.revoked_at,
                            "expiresAt":scope.as_ref().and_then(|scope| scope.expires_at.as_deref()),
                            "mcpTools":scope.as_ref().map(|scope| &scope.mcp_tools),
                        })
                    }).collect();
                Ok(paged(rows, args))
            }
            PublicKeysList => {
                let rows = store.list_crypto_keys(account).await.map_err(store_error)?.into_iter()
                    .map(|key| json!({"id":key.id,"kind":key.kind,"fingerprint":key.fingerprint,"algorithm":key.algorithm,"own":key.is_own,"expiresAt":key.expires_at,"trust":key.trust})).collect();
                Ok(paged(rows, args))
            }
        }
    }

    async fn edit_personal_template(
        &self,
        owner: &settings_routes::UserSubject,
        tool: WorkspaceTool,
        args: &Value,
    ) -> Result<Value, BackendError> {
        let account = &owner.account_id;
        let store = self.engine.store();
        let prior = store
            .get_setting_value(SettingScope::User, account, PERSONAL_TEMPLATES)
            .await
            .map_err(store_error)?;
        let expected = prior.as_ref().map(|row| row.value.as_str());
        let current = settings_routes::user_entry(&self.state, owner, PERSONAL_TEMPLATES)
            .await
            .map_err(setting_error)?;
        let mut templates = current
            .value
            .as_array()
            .cloned()
            .ok_or_else(|| unavailable("Personal templates are unavailable"))?;
        let record = &args["record"];
        let deleting = tool == WorkspaceTool::TemplatesDelete;
        let id = if deleting {
            text(args, "template_id")?
        } else {
            text(record, "id")?
        };
        match templates.iter().position(|template| template["id"] == id) {
            Some(index) if deleting => {
                templates.remove(index);
            }
            Some(index) => templates[index] = record.clone(),
            None if deleting => return Err(unavailable("Personal template is unavailable")),
            None => templates.push(record.clone()),
        }
        let value = settings_routes::validate_user_value(
            &self.state,
            owner,
            PERSONAL_TEMPLATES,
            &json!(templates),
        )
        .await
        .map_err(setting_error)?;
        if !store
            .compare_user_setting_value(
                account,
                PERSONAL_TEMPLATES,
                expected,
                &value.to_string(),
                chrono::Utc::now().timestamp(),
            )
            .await
            .map_err(store_error)?
        {
            return Err(unavailable(
                "Personal templates changed while saving. Read the current templates before retrying.",
            ));
        }
        self.state.push.preferences_changed(Some(account));
        Ok(json!({"id":id,"deleted":deleting,"updated":!deleting}))
    }

    async fn owned_attachment(
        &self,
        account: &str,
        args: &Value,
        max_bytes: usize,
    ) -> Result<crate::attachment_policy::AuthorizedAttachment, BackendError> {
        let session = crate::scope_mw::rest_session(
            &self.state,
            &axum::http::HeaderMap::new(),
            crate::scope_mw::RestSessionSource::Key {
                account_id: account.to_owned(),
            },
        )
        .await
        .map_err(|_| unavailable("Account is unavailable"))?;
        crate::attachment_policy::read_owned_part(
            &self.state,
            &session,
            text(args, "message_id")?,
            text(args, "blob_id")?,
            max_bytes,
            false,
        )
        .await
        .map_err(|_| unavailable("Attachment is unavailable under the mailbox download policy"))?
        .ok_or_else(|| unavailable("Attachment is unavailable"))
    }

    async fn forward_to_outbox(
        &self,
        account: &str,
        tool: WorkspaceTool,
        args: &Value,
        caller: &Caller,
    ) -> Result<Value, BackendError> {
        let recipients = list(args, "to")?
            .iter()
            .filter_map(Value::as_str)
            .map(|address| {
                mw_smtp::validate_mailbox(address)
                    .map_err(|_| unavailable("Invalid recipient address"))?;
                Ok(json!({"email":address}))
            })
            .collect::<Result<Vec<_>, BackendError>>()?;
        let original_id = text(args, "message_id")?;
        let introductory_text = args["body"].as_str().unwrap_or("");
        let (subject, body, attachments) = if tool == WorkspaceTool::MailForward {
            let original = self.mail_read(account, original_id).await?;
            let body = format!(
                "{introductory_text}\n\n---------- Forwarded message ----------\nFrom: {}\nDate: {}\nSubject: {}\n\n{}",
                original.from, original.date, original.subject, original.body_text
            );
            (original.subject, body, json!([]))
        } else {
            let message = self
                .get_message(account, original_id, &["id", "subject"])
                .await?;
            let part = self
                .owned_attachment(account, args, 8 * 1024 * 1024)
                .await?;
            // Compose with the exact bytes that passed attachment policy.
            let blob_id = self
                .engine
                .store_upload(account, &part.content_type, &part.bytes)
                .await
                .map_err(|_| unavailable("The attachment could not be staged"))?;
            (
                message["subject"].as_str().unwrap_or("").to_owned(),
                introductory_text.to_owned(),
                json!([{"blobId":blob_id,"type":part.content_type,"name":part.filename}]),
            )
        };
        let draft = self.create_one(account, "Email/set", json!({
            "to":recipients, "subject":format!("Fwd: {subject}"), "keywords":{"$draft":true},
            "bodyStructure":{"type":"text/plain","partId":"text"},
            "bodyValues":{"text":{"value":body}}, "attachments":attachments,
        }), MAIL_USING).await?;
        self.hold_draft(account, text(&draft, "id")?, caller).await
    }

    async fn hold_draft(
        &self,
        account: &str,
        id: &str,
        caller: &Caller,
    ) -> Result<Value, BackendError> {
        let submission = self
            .engine
            .submit_held(account, id, caller.kind.as_str(), &caller.name)
            .await
            .map_err(|error| {
                tracing::warn!(%error, "MCP draft queue request failed");
                unavailable(
                    "The message could not be queued. The draft is still available in Drafts.",
                )
            })?;
        Ok(json!({"draftId":id,"outboxId":submission,"queued":true,"sent":false}))
    }

    async fn empty_trash_batch(&self, account: &str, args: &Value) -> Result<Value, BackendError> {
        let ids = list(args, "message_ids")?;
        let preview = self
            .call(
                account,
                "Email/get",
                json!({
                    "ids":ids, "properties":["id","mailboxIds"], "mailwomanBodyUse":false,
                }),
                MAIL_USING,
            )
            .await?;
        let state = text(&preview, "state")?;
        let result = self
            .call(
                account,
                "Email/set",
                json!({
                    "destroy":ids, "ifInState":state, "mailwomanRequireMailboxRole":"trash",
                }),
                MAIL_USING,
            )
            .await?;
        let destroyed = result["destroyed"].as_array().cloned().unwrap_or_default();
        let refused = ids
            .iter()
            .filter(|id| !destroyed.contains(id))
            .collect::<Vec<_>>();
        Ok(json!({"deleted":destroyed, "notDeleted":refused, "complete":refused.is_empty()}))
    }

    async fn smart_archive(
        &self,
        account: &str,
        owner: &settings_routes::UserSubject,
        tool: WorkspaceTool,
        args: &Value,
    ) -> Result<Value, BackendError> {
        let mut policy = BTreeMap::new();
        for key in [
            "enabled",
            "rules",
            "strategy",
            "includeSubdomains",
            "excludedFolders",
            "historyDays",
            "historyLimit",
            "fallback",
            "multipleFolders",
        ] {
            let entry = settings_routes::user_entry(
                &self.state,
                owner,
                &format!("mail.smartArchive.{key}"),
            )
            .await
            .map_err(|_| unavailable("Smart Archive settings are unavailable"))?;
            policy.insert(key, entry.value);
        }
        if policy["enabled"] != true {
            return Err(unavailable("Smart Archive is disabled for this account"));
        }
        if policy["strategy"] == "ai-context"
            || policy["rules"].as_array().is_some_and(|rules| {
                rules
                    .iter()
                    .any(|rule| rule["enabled"] == true && rule["accountId"] == account)
            })
        {
            return Err(unavailable(
                "This account’s Smart Archive strategy or active rules require review in Mailwoman",
            ));
        }
        let id = text(args, "message_id")?;
        let current = self.call(account, "Email/get", json!({
            "ids":[id], "properties":["id","from","threadId","mailboxIds"], "mailwomanBodyUse":false,
        }), MAIL_USING).await?;
        let message = current["list"]
            .as_array()
            .and_then(|list| list.iter().find(|row| row["id"] == id))
            .ok_or_else(|| unavailable("Message is unavailable"))?;
        let mailboxes = self
            .call(
                account,
                "Mailbox/get",
                json!({
                    "ids":null, "properties":["id","name","role","myRights","mailwomanSearchQuery"],
                }),
                MAIL_USING,
            )
            .await?;
        let exclusions = policy["excludedFolders"]
            .as_array()
            .map(Vec::as_slice)
            .unwrap_or_default();
        let mut folders = BTreeMap::new();
        let mut archive = None;
        for folder in list(&mailboxes, "list")? {
            let folder_id = text(folder, "id")?;
            if folder["myRights"]["mayAddItems"] == false
                || !folder["mailwomanSearchQuery"].is_null()
                || message["mailboxIds"][folder_id] == true
                || exclusions
                    .iter()
                    .any(|value| value == &format!("id:{folder_id}"))
            {
                continue;
            }
            if folder["role"].is_null() {
                folders.insert(folder_id, folder);
            } else if folder["role"] == "archive"
                && !exclusions.iter().any(|value| value == "role:archive")
            {
                archive = Some(folder);
            }
        }
        let history_limit = policy["historyLimit"].as_u64().unwrap_or(100).clamp(1, 100);
        let mut candidates = Vec::new();
        let mut history_limited = false;
        if !folders.is_empty() {
            let mut filter = json!({"operator":"OR", "conditions":folders.keys().map(|id| json!({"inMailbox":id})).collect::<Vec<_>>()});
            if let Some(days) = policy["historyDays"].as_i64().filter(|days| *days > 0) {
                let after = chrono::Utc::now() - chrono::Duration::days(days);
                filter =
                    json!({"operator":"AND","conditions":[filter,{"after":after.to_rfc3339()}]});
            }
            let query = self
                .call(
                    account,
                    "Email/query",
                    json!({
                        "filter":filter, "sort":[{"property":"receivedAt","isAscending":false}],
                        "limit":history_limit, "calculateTotal":true,
                    }),
                    MAIL_USING,
                )
                .await?;
            let ids = list(&query, "ids")?;
            history_limited = query["total"]
                .as_u64()
                .map_or(ids.len() as u64 == history_limit, |total| {
                    total > ids.len() as u64
                });
            if !ids.is_empty() {
                let history = self.call(account, "Email/get", json!({
                    "ids":ids, "properties":["id","from","threadId","mailboxIds","receivedAt"], "mailwomanBodyUse":false,
                }), MAIL_USING).await?;
                let mut counts = BTreeMap::<&str, (usize, &str)>::new();
                for historical in list(&history, "list")? {
                    if historical["id"] == id
                        || !archive_history_matches(
                            message,
                            historical,
                            policy["strategy"].as_str().unwrap_or("sender"),
                            policy["includeSubdomains"] == true,
                        )
                    {
                        continue;
                    }
                    for folder_id in folders
                        .keys()
                        .filter(|id| historical["mailboxIds"][**id] == true)
                    {
                        let (count, latest) = counts.entry(folder_id).or_default();
                        *count += 1;
                        *latest = (*latest).max(historical["receivedAt"].as_str().unwrap_or(""));
                    }
                }
                let frequency = policy["strategy"] == "sender-frequency"
                    || policy["multipleFolders"] == "most-used";
                let mut matches: Vec<_> = counts.into_iter().collect();
                matches.sort_by(|(a, (count_a, date_a)), (b, (count_b, date_b))| {
                    let by_count = if frequency {
                        count_b.cmp(count_a)
                    } else {
                        std::cmp::Ordering::Equal
                    };
                    by_count
                        .then_with(|| date_b.cmp(date_a))
                        .then_with(|| a.cmp(b))
                });
                candidates.extend(matches.into_iter().map(|(id, (count, _))| {
                    json!({"folderId":id, "name":folders[id]["name"], "matchingMessages":count})
                }));
            }
        }
        if candidates.is_empty() {
            match policy["fallback"].as_str() {
                Some("archive") if let Some(folder) = archive => {
                    candidates.push(
                        json!({"folderId":folder["id"],"name":folder["name"],"fallback":true}),
                    );
                }
                Some("choose") => candidates.extend(folders.values().map(
                    |folder| json!({"folderId":folder["id"],"name":folder["name"],"fallback":true}),
                )),
                _ => {}
            }
        }
        if tool == WorkspaceTool::SmartArchivePreview {
            let mut result = paged(candidates, args);
            result["historyLimited"] = json!(history_limited);
            return Ok(result);
        }
        let target = text(args, "folder_id")?;
        if !candidates.iter().any(|folder| folder["folderId"] == target) {
            return Err(unavailable(
                "The chosen folder is no longer a Smart Archive destination",
            ));
        }
        let updated = self
            .call(
                account,
                "Email/set",
                json!({
                    "ifInState":text(&current, "state")?,
                    "update":{(id):{"mailboxIds":{(target):true}}},
                }),
                MAIL_USING,
            )
            .await?;
        if updated["updated"].get(id).is_none() {
            return Err(unavailable("The message changed or could not be archived"));
        }
        Ok(json!({"id":id,"folderId":target,"updated":true}))
    }

    async fn destroy_one(
        &self,
        account: &str,
        method: &str,
        id: &str,
        using: &[&str],
    ) -> Result<Value, BackendError> {
        let result = self
            .call(account, method, json!({"destroy":[id]}), using)
            .await?;
        deletion_result(result, id)
    }

    async fn call(
        &self,
        account: &str,
        method: &str,
        mut args: Value,
        using: &[&str],
    ) -> Result<Value, BackendError> {
        args["accountId"] = json!(account);
        let response = self
            .jmap(
                account,
                json!({"using":using,"methodCalls":[[method,args,"tool"]]}),
            )
            .await?;
        method_args(&response, "tool")
            .cloned()
            .ok_or_else(|| unavailable("The mailbox rejected the request"))
    }

    async fn get_message(
        &self,
        account: &str,
        id: &str,
        properties: &[&str],
    ) -> Result<Value, BackendError> {
        let response = self
            .call(
                account,
                "Email/get",
                json!({"ids":[id],"properties":properties,"mailwomanBodyUse":false}),
                MAIL_USING,
            )
            .await?;
        response["list"]
            .as_array()
            .and_then(|list| list.iter().find(|row| row["id"] == id))
            .cloned()
            .ok_or_else(|| unavailable("Message is unavailable"))
    }

    async fn folder_for_role(&self, account: &str, role: &str) -> Result<String, BackendError> {
        self.folders_list(account)
            .await?
            .into_iter()
            .find(|box_| box_.role.as_deref() == Some(role))
            .map(|box_| box_.id)
            .ok_or_else(|| unavailable("The mailbox role is unavailable"))
    }

    async fn update_one(
        &self,
        account: &str,
        method: &str,
        id: &str,
        patch: Value,
        using: &[&str],
    ) -> Result<Value, BackendError> {
        let response = self
            .call(account, method, json!({"update":{(id):patch}}), using)
            .await?;
        if response["updated"].get(id).is_none() {
            return Err(unavailable("The requested update was refused"));
        }
        Ok(json!({"id":id,"updated":true}))
    }

    async fn create_one(
        &self,
        account: &str,
        method: &str,
        record: Value,
        using: &[&str],
    ) -> Result<Value, BackendError> {
        let response = self
            .call(account, method, json!({"create":{"new":record}}), using)
            .await?;
        let id = response["created"]["new"]["id"]
            .as_str()
            .ok_or_else(|| unavailable("The requested creation was refused"))?;
        Ok(json!({"id":id,"created":true}))
    }

    async fn query_page(
        &self,
        account: &str,
        query: &str,
        get: &str,
        filter: Value,
        fields: Option<&[&str]>,
        args: &Value,
        using: &[&str],
    ) -> Result<Value, BackendError> {
        let (position, limit) = page(args);
        let query = self
            .call(
                account,
                query,
                json!({"filter":filter,"position":position,"limit":limit,"calculateTotal":true}),
                using,
            )
            .await?;
        let ids = query["ids"]
            .as_array()
            .ok_or_else(|| unavailable("The mailbox did not return a result page"))?;
        let mut request = json!({"ids":ids.iter().take(limit).collect::<Vec<_>>()});
        if let Some(fields) = fields {
            request["properties"] = json!(fields);
            request["mailwomanBodyUse"] = json!(false);
        }
        let items = if ids.is_empty() {
            json!([])
        } else {
            self.call(account, get, request, using).await?["list"].clone()
        };
        Ok(json!({"items":items, "position":position, "total":query["total"]}))
    }

    async fn move_message_tool(
        &self,
        account: &str,
        tool: WorkspaceTool,
        args: &Value,
    ) -> Result<Value, BackendError> {
        use WorkspaceTool::*;
        let id = text(args, "message_id")?;
        let (target_role, required_role) = match tool {
            MailMove => (None, None),
            MailArchive => (Some("archive"), None),
            TrashMove => (Some("trash"), None),
            TrashRestore => (Some("inbox"), Some("trash")),
            DraftsDiscard => (Some("trash"), Some("drafts")),
            SpamMark => (Some("junk"), None),
            SpamNotSpam => (Some("inbox"), None),
            _ => return Err(unavailable("Invalid move operation")),
        };
        let target = match target_role {
            Some(role) => self.folder_for_role(account, role).await?,
            None => text(args, "folder_id")?.to_owned(),
        };
        let mut patch = json!({"mailboxIds":{(target):true}});
        if let Some(role) = required_role {
            let source = self.folder_for_role(account, role).await?;
            let message = self.get_message(account, id, &["id", "mailboxIds"]).await?;
            if message["mailboxIds"][source] != true {
                return Err(unavailable("Message is outside the required folder"));
            }
        }
        if matches!(tool, SpamMark | SpamNotSpam) {
            let message = self.get_message(account, id, &["id", "keywords"]).await?;
            if let Some(keywords) = message["keywords"].as_object() {
                for name in keywords.keys().filter(|name| {
                    name.eq_ignore_ascii_case("$junk") || name.eq_ignore_ascii_case("$notjunk")
                }) {
                    patch[format!("keywords/{name}")] = Value::Null;
                }
            }
            patch[if tool == SpamMark {
                "keywords/$junk"
            } else {
                "keywords/$notjunk"
            }] = json!(true);
        }
        self.update_one(account, "Email/set", id, patch, MAIL_USING)
            .await
    }
}

fn deletion_result(result: Value, id: &str) -> Result<Value, BackendError> {
    if result["destroyed"]
        .as_array()
        .is_some_and(|ids| ids.iter().any(|entry| entry == id))
    {
        return Ok(json!({"id":id,"deleted":true}));
    }
    Err(unavailable(
        match result["notDestroyed"][id]["type"].as_str() {
            Some("mailboxHasEmail") => "The folder still contains messages",
            Some("mailboxHasChild") => "The folder still contains child folders",
            Some("forbidden") => "This item cannot be deleted",
            _ => "The requested deletion was refused",
        },
    ))
}

fn archive_sender(message: &Value) -> String {
    message["from"][0]["email"]
        .as_str()
        .unwrap_or_default()
        .trim()
        .to_ascii_lowercase()
}

fn archive_history_matches(
    message: &Value,
    other: &Value,
    strategy: &str,
    subdomains: bool,
) -> bool {
    if strategy == "conversation" {
        return message["threadId"]
            .as_str()
            .is_some_and(|thread| !thread.is_empty() && other["threadId"] == thread);
    }
    let sender = archive_sender(message);
    let other = archive_sender(other);
    if strategy != "domain" {
        return !sender.is_empty() && sender == other;
    }
    match (sender.rsplit_once('@'), other.rsplit_once('@')) {
        (Some((_, domain)), Some((_, candidate))) if !domain.is_empty() => {
            candidate == domain
                || subdomains
                    && candidate
                        .strip_suffix(domain)
                        .is_some_and(|prefix| prefix.ends_with('.'))
        }
        _ => false,
    }
}
