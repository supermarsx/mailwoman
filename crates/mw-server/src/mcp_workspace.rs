use super::{McpEngineBackend, PIM_USING, method_args};
use crate::{features, notification_center, notification_policy, settings_routes};
use base64::Engine as _;
use mw_mcp::{BackendError, McpBackend, WorkspaceTool};
use serde_json::{Value, json};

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

fn unavailable(reason: &str) -> BackendError {
    BackendError::new(reason)
}

fn store_error(error: mw_store::StoreError) -> BackendError {
    tracing::warn!(%error, "MCP workspace store request failed");
    unavailable("Account data is unavailable")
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

impl McpEngineBackend {
    pub(super) async fn run_workspace_tool(
        &self,
        account: &str,
        tool: WorkspaceTool,
        args: &Value,
    ) -> Result<Value, BackendError> {
        use WorkspaceTool::*;

        let store = self.engine.store();
        let owner = notification_policy::account_subject(store, account)
            .await
            .map_err(store_error)?
            .ok_or_else(|| unavailable("Account is unavailable"))?;
        let subject = owner.as_subject();
        let feature = match tool {
            ContactBooks | ContactsWrite => Some("contacts"),
            CalendarsList => Some("calendar"),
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
                let session = crate::scope_mw::rest_session(
                    &self.state,
                    &axum::http::HeaderMap::new(),
                    crate::scope_mw::RestSessionSource::Key {
                        account_id: account.to_owned(),
                    },
                )
                .await
                .map_err(|_| unavailable("Account is unavailable"))?;
                let part = crate::attachment_policy::read_owned_part(
                    &self.state,
                    &session,
                    text(args, "message_id")?,
                    text(args, "blob_id")?,
                    512 * 1024,
                    false,
                )
                .await
                .map_err(|_| {
                    unavailable("Attachment is unavailable under the mailbox download policy")
                })?
                .ok_or_else(|| unavailable("Attachment is unavailable"))?;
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
            ContactsWrite | NotesWrite => {
                let method = if tool == ContactsWrite {
                    "ContactCard/set"
                } else {
                    "Note/set"
                };
                let mut record = args["record"]
                    .as_object()
                    .cloned()
                    .ok_or_else(|| unavailable("Expected a record"))?;
                match record.remove("id") {
                    None => {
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
            TemplatesList => {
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
                for key in ["mail.templates.shared", "mail.templates.personal"] {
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
