use mw_engine::mapping::is_compose_label_id;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct EditorState {
    pub version: u8,
    #[serde(default)]
    pub identity_id: String,
    /// Editable intent only; never grants sender authority or enters draft MIME.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub from_override: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub importance: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub tag_ids: Vec<String>,
    #[serde(default)]
    pub to: String,
    #[serde(default)]
    pub cc: String,
    #[serde(default)]
    pub bcc: String,
    #[serde(default)]
    pub subject: String,
    pub body_format: String,
    /// Editor choice only; both modes project the same HTML MIME body.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub editor_mode: Option<String>,
    #[serde(default)]
    pub body_html: String,
    #[serde(default)]
    pub body_text: String,
    #[serde(default)]
    pub inserted_signatures: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub notice_mode: Option<String>,
    #[serde(default)]
    pub notice_ids: Vec<String>,
    #[serde(default)]
    pub in_reply_to: Vec<String>,
    #[serde(default)]
    pub references: Vec<String>,
    /// Draft navigation metadata only; saving never marks the source message.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub source: Option<Source>,
    #[serde(default)]
    pub attachments: Vec<File>,
    #[serde(default)]
    pub inline: Vec<Inline>,
    #[serde(default)]
    pub request_receipt: bool,
    #[serde(default)]
    pub attach_public_key: bool,
    #[serde(default)]
    pub include_file_hashes: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub sent_mailbox_id: Option<String>,
    #[serde(default)]
    pub request_delivery_receipt: bool,
    #[serde(default)]
    pub open_tracking: bool,
    #[serde(default)]
    pub protected_content: bool,
    /// The Reply-To the user typed in the composer (editor intent; complete
    /// addresses also enter the unsent MIME as `replyTo`).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub reply_to: Option<String>,
    /// Message options (Sensitivity, Reply-By, Expires, Supersedes, receipts,
    /// threading, custom headers) as the composer's JSON text. Kept as editor
    /// state and restored; the send path writes the headers.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub message_options: Option<String>,
}
#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Source {
    pub email_id: String,
    pub keyword: SourceKeyword,
}
#[derive(Clone, Deserialize, Serialize)]
pub enum SourceKeyword {
    #[serde(rename = "$answered")]
    Answered,
    #[serde(rename = "$forwarded")]
    Forwarded,
}
#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct File {
    pub blob_id: String,
    pub name: String,
    pub size: u64,
    pub content_type: Option<String>,
}
#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Inline {
    pub blob_id: String,
    pub name: String,
    pub size: u64,
    pub cid: String,
    #[serde(rename = "type")]
    pub content_type: String,
}
fn header(value: &str, max: usize) -> bool {
    value.len() <= max && !value.chars().any(char::is_control)
}
fn ids(values: &[String], max: usize) -> bool {
    values.len() <= max && values.iter().all(|s| header(s, 512))
}
impl EditorState {
    /// Convert the account-scoped reader response to editable draft state.
    pub fn from_upstream(
        email: &Value,
        identity_id: &str,
        from_override: Option<&str>,
    ) -> Result<Self, &'static str> {
        // The MIME reader may list a single plain or HTML part under both
        // representations for display fallback. Honor the actual MIME type.
        let body = |kind: &str, content_type: &str| -> Result<(bool, String), &'static str> {
            let mut chunks = Vec::new();
            let parts = email[kind].as_array().into_iter().flatten().filter(|part| {
                part["type"]
                    .as_str()
                    .is_none_or(|value| value.eq_ignore_ascii_case(content_type))
            });
            for part in parts {
                let part_id = part["partId"].as_str().ok_or("draftStateUnavailable")?;
                let value = &email["bodyValues"][part_id];
                if value["isTruncated"].as_bool() == Some(true) {
                    return Err("invalidDraftState");
                }
                chunks.push(value["value"].as_str().ok_or("draftStateUnavailable")?);
            }
            Ok((!chunks.is_empty(), chunks.join("\n")))
        };
        let (html, body_html) = body("htmlBody", "text/html")?;
        let (_, body_text) = body("textBody", "text/plain")?;
        let inline = email["mailwomanInlineParts"]
            .as_array()
            .ok_or("draftStateUnavailable")?;
        let attachments = email["attachments"]
            .as_array()
            .ok_or("draftStateUnavailable")?;
        // The reader lists inline images among attachments too. Match those
        // to the CID descriptors while keeping explicit downloadable files.
        let downloadable: std::collections::HashSet<&str> = attachments
            .iter()
            .filter(|part| {
                part["disposition"].as_str() == Some("attachment")
                    || part["type"]
                        .as_str()
                        .is_none_or(|value| !value.starts_with("image/"))
            })
            .filter_map(|part| part["blobId"].as_str())
            .collect();
        let inline = inline
            .iter()
            .filter(|part| {
                part["blobId"]
                    .as_str()
                    .is_none_or(|blob| !downloadable.contains(blob))
            })
            .collect::<Vec<_>>();
        let inline_blobs: std::collections::HashSet<&str> = inline
            .iter()
            .filter_map(|part| part["blobId"].as_str())
            .collect();
        let attachments = attachments
            .iter()
            .filter(|part| {
                part["blobId"]
                    .as_str()
                    .is_none_or(|blob| !inline_blobs.contains(blob))
            })
            .map(|part| {
                json!({"blobId":part["blobId"],"name":part["name"].as_str().unwrap_or("Attachment"),
                "size":part["size"],"contentType":part["type"]})
            })
            .collect::<Vec<_>>();
        let inline = inline
            .iter()
            .map(|part| {
                json!({"blobId":part["blobId"],"cid":part["cid"],
            "name":part["name"].as_str().or_else(|| part["cid"].as_str()).unwrap_or("Image"),
            "size":part["size"],"type":part["type"]})
            })
            .collect::<Vec<_>>();
        let reply_to = draft_addresses(&email["replyTo"]);
        let tag_ids: Vec<_> = email["keywords"]
            .as_object()
            .into_iter()
            .flatten()
            .filter(|(id, value)| value.as_bool() == Some(true) && is_compose_label_id(id))
            .map(|(id, _)| id)
            .take(100)
            .collect();
        // Keep the existing message body when the composer resumes, including
        // drafts that deliberately omit the current automatic signature.
        let state: Self = serde_json::from_value(json!({
            "version":1,"identityId":identity_id,"fromOverride":from_override,
            "to":draft_addresses(&email["to"]),"cc":draft_addresses(&email["cc"]),
            "bcc":draft_addresses(&email["bcc"]),"replyTo":(!reply_to.is_empty()).then_some(reply_to),
            "subject":email["subject"].as_str().unwrap_or_default(),
            "bodyFormat":if html {"html"} else {"plain"},"editorMode":html.then_some("html"),
            "bodyHtml":body_html,"bodyText":body_text,
            "inReplyTo":email["inReplyTo"].as_array().map(Vec::as_slice).unwrap_or_default(),
            "references":email["references"].as_array().map(Vec::as_slice).unwrap_or_default(),
            "importance":email["mailwomanPriority"].as_str().filter(|value| matches!(*value,"high"|"normal"|"low")),
            "tagIds":tag_ids,
            "insertedSignatures":[identity_id],"noticeMode":"none","attachments":attachments,"inline":inline,
        })).map_err(|_| "draftStateUnavailable")?;
        state.validate()?;
        Ok(state)
    }

    pub fn validate(&self) -> Result<(), &'static str> {
        if self.protected_content {
            return Err("protectedDraftUnsupported");
        }
        if self.version != 1
            || !matches!(self.body_format.as_str(), "plain" | "html")
            || self
                .editor_mode
                .as_deref()
                .is_some_and(|value| !matches!(value, "rich" | "html"))
            || !header(&self.subject, 4096)
            || !header(&self.identity_id, 512)
            || self
                .sent_mailbox_id
                .as_ref()
                .is_some_and(|value| value.is_empty() || !header(value, 512))
            || self
                .importance
                .as_deref()
                .is_some_and(|value| !matches!(value, "high" | "normal" | "low"))
            || self
                .from_override
                .as_ref()
                .is_some_and(|value| !header(value, 254))
            || self
                .reply_to
                .as_ref()
                .is_some_and(|value| value.len() > 16384 || value.chars().any(|c| c.is_control()))
            || self.message_options.as_ref().is_some_and(|value| {
                value.len() > 16384
                    || !serde_json::from_str::<Value>(value).is_ok_and(|v| v.is_object())
            })
            || [&self.to, &self.cc, &self.bcc]
                .iter()
                .any(|s| s.len() > 16384)
            || self.body_html.len() > 786432
            || self.body_text.len() > 786432
            || self
                .notice_mode
                .as_deref()
                .is_some_and(|mode| !matches!(mode, "auto" | "none" | "manual"))
            || !ids(&self.notice_ids, 20)
            || self.tag_ids.len() > 100
            || self.tag_ids.iter().any(|id| !is_compose_label_id(id))
            || !ids(&self.inserted_signatures, 128)
            || !ids(&self.in_reply_to, 100)
            || !ids(&self.references, 100)
            || self
                .source
                .as_ref()
                .is_some_and(|source| source.email_id.is_empty() || !header(&source.email_id, 512))
            || self.attachments.len() > 100
            || self.inline.len() > 32
        {
            return Err("invalidDraftState");
        }
        if self.attachments.iter().any(|file| {
            file.blob_id.is_empty()
                || !header(&file.blob_id, 512)
                || !header(&file.name, 512)
                || file.size > 32 * 1024 * 1024
                || file.content_type.as_ref().is_some_and(|s| !header(s, 128))
        }) || self.inline.iter().any(|file| {
            file.blob_id.is_empty()
                || !header(&file.blob_id, 512)
                || !header(&file.name, 512)
                || !header(&file.cid, 256)
                || !header(&file.content_type, 128)
                || file.size > 32 * 1024 * 1024
        }) {
            return Err("invalidDraftAttachments");
        }
        Ok(())
    }
    pub fn summary(&self) -> Value {
        let mut summary = json!({"subject":self.subject,"bodyFormat":self.body_format});
        if let Some(source) = &self.source {
            summary["source"] = json!(source);
        }
        summary
    }
    pub fn compose_spec(&self) -> Value {
        let mut spec = json!({"keywords":{"$draft":true,"$seen":true},"to":recipients(&self.to),"cc":recipients(&self.cc),"bcc":recipients(&self.bcc),"subject":self.subject,"inReplyTo":self.in_reply_to,"references":self.references});
        for id in &self.tag_ids {
            spec["keywords"][id] = Value::Bool(true);
        }
        let importance = self.importance.as_deref().unwrap_or("normal");
        spec["header:Importance:asText"] = json!(importance);
        spec["header:X-Priority:asText"] = json!(match importance {
            "high" => "1",
            "low" => "5",
            _ => "3",
        });
        let reply_to = recipients(self.reply_to.as_deref().unwrap_or_default());
        if !reply_to.is_empty() {
            spec["replyTo"] = json!(reply_to);
        }
        let plain = self.body_format == "plain";
        spec[if plain { "textBody" } else { "htmlBody" }] =
            json!([{"partId":"body","type":if plain{"text/plain"}else{"text/html"}}]);
        spec["bodyValues"] =
            json!({"body":{"value":if plain{&self.body_text}else{&self.body_html}}});
        let mut attachments:Vec<Value>=self.attachments.iter().map(|file|json!({"blobId":file.blob_id,"name":file.name,"size":file.size,"type":file.content_type,"disposition":"attachment"})).collect();
        attachments.extend(self.inline.iter().map(|file|json!({"blobId":file.blob_id,"name":file.name,"size":file.size,"type":file.content_type,"cid":file.cid,"disposition":"inline"})));
        if !attachments.is_empty() {
            spec["attachments"] = json!(attachments)
        }
        // Receipt/tracking intent remains editor state. Saving must not mint a
        // tracking token or create an outbound disposition request on its own.
        spec
    }
}
fn draft_addresses(values: &Value) -> String {
    values
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|address| {
            let email = address["email"].as_str()?;
            let name: String = address["name"]
                .as_str()
                .unwrap_or_default()
                .chars()
                .filter(|character| !character.is_control())
                .collect();
            if name.trim().is_empty() {
                Some(email.to_owned())
            } else {
                let name = name.replace('\\', "\\\\").replace('"', "\\\"");
                Some(format!("\"{name}\" <{email}>"))
            }
        })
        .collect::<Vec<_>>()
        .join(", ")
}
/// Preserve partial recipient text in sealed editor state. Only complete valid
/// mailbox tokens enter the unsent MIME projection; names are intentionally not
/// guessed from an incomplete token. No raw text becomes a header value.
fn recipients(value: &str) -> Vec<Value> {
    let mut tokens = Vec::new();
    let (mut quoted, mut escaped, mut start) = (false, false, 0);
    for (at, c) in value.char_indices() {
        if escaped {
            escaped = false;
            continue;
        }
        if c == '\\' && quoted {
            escaped = true;
            continue;
        }
        if c == '"' {
            quoted = !quoted;
        }
        if !quoted && matches!(c, ',' | ';' | '\r' | '\n') {
            tokens.push(&value[start..at]);
            start = at + c.len_utf8();
        }
    }
    if !quoted && !escaped {
        tokens.push(&value[start..]);
    }
    tokens
        .into_iter()
        .filter_map(|token| {
            let address = crate::prefs_routes::mailbox_list_address(token)?;
            Some(json!({"name":null,"email":address}))
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn adopted_editor_keeps_both_body_formats_and_inline_identity() {
        let email = json!({
            "to":[{"name":"Doe, Jane","email":"jane@example.org"}],
            "bcc":[{"email":"private@example.org"}],
            "subject":"Existing upstream draft",
            "htmlBody":[{"partId":"html"}],
            "textBody":[{"partId":"text"}],
            "bodyValues":{"html":{"value":"<p>Draft <img src=\"cid:picture@example.org\"></p>"},"text":{"value":"Draft"}},
            "attachments":[{"blobId":"old.3","name":"notes.txt","type":"text/plain","size":9,"disposition":"attachment"},
                {"blobId":"old.4","name":"pic.png","type":"image/png","size":20,"disposition":"inline"}],
            "mailwomanInlineParts":[{"blobId":"old.3","cid":"file@example.org","type":"text/plain","size":9},
                {"blobId":"old.4","cid":"picture@example.org","type":"image/png","size":20}],
            "inReplyTo":["original@example.org"],
        });
        let state = EditorState::from_upstream(&email, "identity-id", None).unwrap();
        assert_eq!(state.to, "\"Doe, Jane\" <jane@example.org>");
        assert_eq!(state.bcc, "private@example.org");
        assert_eq!(state.body_format, "html");
        assert_eq!(state.body_text, "Draft");
        assert_eq!(state.inserted_signatures, ["identity-id"]);
        assert!(state.body_html.contains("cid:picture@example.org"));
        assert_eq!(state.in_reply_to, ["original@example.org"]);
        assert_eq!(state.attachments[0].blob_id, "old.3");
        assert_eq!(state.inline[0].blob_id, "old.4");
        assert_eq!(state.inline[0].cid, "picture@example.org");
    }

    #[test]
    fn adopted_plain_editor_ignores_the_html_display_alias() {
        let part = json!({"partId":"1","type":"text/plain"});
        let email = json!({"htmlBody":[part],"textBody":[part],"attachments":[],
            "bodyValues":{"1":{"value":"This is plain <text>"}}, "mailwomanInlineParts":[]});
        let state = EditorState::from_upstream(&email, "", None).unwrap();
        assert_eq!(state.body_format, "plain");
        assert_eq!(state.body_text, "This is plain <text>");
        assert!(state.body_html.is_empty());
    }

    #[test]
    fn notices_choices_roundtrip_without_entering_draft_mime() {
        let mut state:EditorState=serde_json::from_value(json!({"version":1,"bodyFormat":"plain","bodyText":"Unsent","noticeMode":"manual","noticeIds":["legal"]})).unwrap();
        state.validate().unwrap();
        assert_eq!(
            serde_json::to_value(&state).unwrap()["noticeIds"],
            json!(["legal"])
        );
        assert!(state.compose_spec().get("noticeIds").is_none());
        state.notice_mode = Some("unknown".into());
        assert!(state.validate().is_err());
    }
    #[test]
    fn quoted_utf8_draft_recipients_remain_complete_and_separate() {
        let raw = "Name <\"jörg,a<>@x\"@bücher.example>, unfinished";
        assert_eq!(
            recipients(raw),
            vec![json!({"name":null,"email":"\"jörg,a<>@x\"@bücher.example"})]
        );
        assert_eq!(
            recipients("a@example.org\r\nBcc: victim@example.org"),
            vec![json!({"name":null,"email":"a@example.org"})]
        );
        assert!(recipients("\"a\r\nBcc: victim\"@example.org").is_empty());
    }
    #[test]
    fn partial_recipients_are_preserved_but_never_injected_into_mime() {
        let state:EditorState=serde_json::from_value(json!({"version":1,"bodyFormat":"plain","to":"unfinished, Person <valid@example.test>\r\nBcc: injected@example.test","bcc":"private@example.test","subject":"draft","bodyText":"unsent"})).unwrap();
        state.validate().unwrap();
        let spec = state.compose_spec();
        assert_eq!(
            spec["to"],
            json!([{"name":null,"email":"valid@example.test"}])
        );
        assert_eq!(spec["bcc"][0]["email"], "private@example.test");
        assert!(state.to.contains("unfinished"));
        assert!(spec.get("htmlBody").is_none());
    }
    #[test]
    fn outgoing_options_roundtrip_without_affecting_unsent_mime() {
        let mut state: EditorState = serde_json::from_value(json!({"version":1,"bodyFormat":"plain","attachPublicKey":true,"includeFileHashes":true,"sentMailboxId":"archive"})).unwrap();
        state.validate().unwrap();
        let encoded = serde_json::to_value(&state).unwrap();
        assert_eq!(encoded["attachPublicKey"], true);
        assert_eq!(encoded["includeFileHashes"], true);
        assert_eq!(encoded["sentMailboxId"], "archive");
        assert!(state.compose_spec().get("sentMailboxId").is_none());
        for invalid in ["".to_string(), "x".repeat(513), "bad\r\nfield".into()] {
            state.sent_mailbox_id = Some(invalid);
            assert_eq!(state.validate(), Err("invalidDraftState"));
        }
    }
    #[test]
    fn reply_to_and_message_options_roundtrip_in_editor_state() {
        let options = r#"{"sensitivity":"private","replyBy":"2026-12-01T10:00:00.000Z","expires":"2026-12-24T10:00:00.000Z","supersedes":"<old@example.org>","custom":[{"name":"X-Ticket","value":"42"}]}"#;
        let mut state: EditorState = serde_json::from_value(json!({
            "version":1,"bodyFormat":"plain","replyTo":"Support <help@example.org>, half","messageOptions":options
        })).unwrap();
        state.validate().unwrap();
        let encoded = serde_json::to_value(&state).unwrap();
        assert_eq!(encoded["replyTo"], "Support <help@example.org>, half");
        assert_eq!(encoded["messageOptions"], options);
        // Only the complete address enters the unsent MIME; the options stay editor state.
        let spec = state.compose_spec();
        assert_eq!(
            spec["replyTo"],
            json!([{"name":null,"email":"help@example.org"}])
        );
        assert!(spec.get("header:Sensitivity:asText").is_none());
        // Refused: control characters in Reply-To, and options that are not a JSON object.
        state.reply_to = Some("a@example.org\r\nBcc: x@example.org".into());
        assert_eq!(state.validate(), Err("invalidDraftState"));
        state.reply_to = None;
        for bad in ["not json", "[1]", "\"text\""] {
            state.message_options = Some(bad.into());
            assert_eq!(state.validate(), Err("invalidDraftState"));
        }
        state.message_options = Some("x".repeat(16385));
        assert_eq!(state.validate(), Err("invalidDraftState"));
        let none: EditorState =
            serde_json::from_value(json!({"version":1,"bodyFormat":"plain"})).unwrap();
        assert!(none.compose_spec().get("replyTo").is_none());
    }
    #[test]
    fn protected_content_and_header_injection_are_refused() {
        let mut state: EditorState = serde_json::from_value(
            json!({"version":1,"bodyFormat":"html","protectedContent":true}),
        )
        .unwrap();
        assert_eq!(state.validate(), Err("protectedDraftUnsupported"));
        state.protected_content = false;
        state.subject = "draft\r\nBcc: victim@example.test".into();
        assert_eq!(state.validate(), Err("invalidDraftState"));
    }
    #[test]
    fn from_override_roundtrips_as_editor_intent_without_mime_authority() {
        let mut state: EditorState = serde_json::from_value(
            json!({"version":1,"bodyFormat":"plain","fromOverride":"alias@example.test"}),
        )
        .unwrap();
        state.validate().unwrap();
        assert_eq!(
            serde_json::to_value(&state).unwrap()["fromOverride"],
            "alias@example.test"
        );
        assert!(state.compose_spec().get("from").is_none());
        state.from_override = Some(String::new());
        state.validate().unwrap();
        for invalid in [
            "x".repeat(255),
            "alias@example.test\r\nBcc: victim@example.test".into(),
        ] {
            state.from_override = Some(invalid);
            assert_eq!(state.validate(), Err("invalidDraftState"));
        }
    }
    #[test]
    fn draft_importance_is_bounded_and_uses_matching_headers() {
        let mut state: EditorState =
            serde_json::from_value(json!({"version":1,"bodyFormat":"plain"})).unwrap();
        assert_eq!(state.compose_spec()["header:X-Priority:asText"], "3");
        for (importance, priority) in [("high", "1"), ("normal", "3"), ("low", "5")] {
            state.importance = Some(importance.into());
            state.validate().unwrap();
            let spec = state.compose_spec();
            assert_eq!(spec["header:Importance:asText"], importance);
            assert_eq!(spec["header:X-Priority:asText"], priority);
        }
        state.importance = Some("high\r\nBcc: victim@example.test".into());
        assert_eq!(state.validate(), Err("invalidDraftState"));
    }
}
