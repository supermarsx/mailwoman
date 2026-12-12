//! MCP server mount (SPEC §20.3, plan §3 e11). Backs `mw_mcp`'s abstract
//! [`McpBackend`] with the REAL engine (driving the JMAP surface, never raw
//! protocol) and nests the Streamable-HTTP transport at `/mcp`.
//!
//! Per-call scope enforcement uses [`mw_mcp::OAuthAuthorizer`] (verify + expiry +
//! `Scope::allows` + audit) — NOT `mw_oauth::require_scope`, whose future is
//! non-`Send` (it borrows a `&dyn AuditSink` across an await) and so cannot sit in
//! the axum `Send` path.
//!
//! **The two sends are different operations** (26.20 t28-e12). `mw_mcp::gate_send`
//! picks one; what each does is decided here:
//!
//! * [`McpBackend::enqueue_outbox`] — every key without unattended send. It creates
//!   the draft and a submission **held until the mailbox owner releases it**
//!   ([`Engine::submit_held`]). Nothing is handed to SMTP by the call, and the
//!   dispatcher never sends a held row. The owner sees it in the Outbox, with the
//!   key that created it, and releases or discards it there.
//! * [`McpBackend::send_now`] — a key with unattended send and its countersign
//!   flag. It creates the draft and an ordinary submission, which the engine
//!   transmits before the call returns.
//!
//! Until 26.20 the two had the same body, so both transmitted, while the tool
//! description said the first waited for a person (t26 audit OH-5).
//!
//! **Countersign.** The flag is the `api_keys.unattended_send` column, read from
//! the store on each call ([`StoreCountersign`]). There is no snapshot: a flag set
//! or cleared while the server runs applies to the next call, and revoking a key
//! clears it. This module does not decide who may set that column.

use std::sync::Arc;

use async_trait::async_trait;
use serde_json::{Value, json};

use mw_engine::Engine;
use mw_mcp::{
    BackendError, Caller, CountersignSource, DraftInput, DraftRef, Folder, MailBody, McpBackend,
    McpServer, OAuthAuthorizer, SearchHit, WorkspaceTool, mcp_router,
};
#[path = "mcp_workspace.rs"]
mod workspace;

use crate::stores_v6::{AdminOAuthAudit, OAuthStoreAdapter};

/// The real engine-backed MCP backend. Each tool call maps to the engine's JMAP
/// surface (`handle_jmap`), never a raw IMAP/SMTP command (§20.3 prompt-injection
/// posture). Mail content the tool returns is wrapped untrusted by the tool layer.
pub struct McpEngineBackend {
    engine: Arc<Engine>,
    state: crate::AppState,
}

impl McpEngineBackend {
    fn new(engine: Arc<Engine>, state: crate::AppState) -> Self {
        Self { engine, state }
    }

    async fn jmap(&self, account: &str, request: Value) -> Result<Value, BackendError> {
        Ok(self.engine.handle_jmap(account, &request).await)
    }
}

/// Extract a named method-call's arguments from a JMAP response envelope by call id.
fn method_args<'a>(resp: &'a Value, call_id: &str) -> Option<&'a Value> {
    resp.get("methodResponses")?
        .as_array()?
        .iter()
        .find_map(|e| {
            let arr = e.as_array()?;
            if arr.len() == 3
                && arr[2].as_str() == Some(call_id)
                && arr[0].as_str() != Some("error")
            {
                Some(&arr[1])
            } else {
                None
            }
        })
}

fn first_address(v: &Value, field: &str) -> String {
    v.get(field)
        .and_then(Value::as_array)
        .and_then(|a| a.first())
        .and_then(|e| e.get("email").or_else(|| e.get("name")))
        .and_then(Value::as_str)
        .unwrap_or_default()
        .to_string()
}

const EMAIL_PROPS: &[&str] = &[
    "id",
    "subject",
    "from",
    "to",
    "preview",
    "receivedAt",
    "mailboxIds",
    "bodyValues",
    "textBody",
];

#[async_trait]
impl McpBackend for McpEngineBackend {
    async fn mail_search(
        &self,
        account: &str,
        query: &str,
        limit: usize,
    ) -> Result<Vec<SearchHit>, BackendError> {
        let mut query_args = json!({
            "accountId": account,
            "sort": [{ "property": "receivedAt", "isAscending": false }],
            "limit": limit,
        });
        if !query.is_empty() {
            query_args["filter"] = json!({ "text": query });
        }
        let req = json!({
            "using": ["urn:ietf:params:jmap:core", "urn:ietf:params:jmap:mail"],
            "methodCalls": [
                ["Email/query", query_args, "q"],
                ["Email/get", {
                    "accountId": account,
                    "#ids": { "resultOf": "q", "name": "Email/query", "path": "/ids" },
                    "properties": ["id", "subject", "from", "preview", "receivedAt", "mailboxIds"],
                }, "g"],
            ],
        });
        let resp = self.jmap(account, req).await?;
        let list = method_args(&resp, "g")
            .and_then(|a| a.get("list"))
            .and_then(Value::as_array)
            .cloned()
            .unwrap_or_default();
        Ok(list
            .iter()
            .map(|m| SearchHit {
                message_id: m
                    .get("id")
                    .and_then(Value::as_str)
                    .unwrap_or_default()
                    .into(),
                folder: m
                    .get("mailboxIds")
                    .and_then(|v| v.as_object())
                    .and_then(|o| o.keys().next().cloned())
                    .unwrap_or_default(),
                from: first_address(m, "from"),
                subject: m
                    .get("subject")
                    .and_then(Value::as_str)
                    .unwrap_or_default()
                    .into(),
                snippet: m
                    .get("preview")
                    .and_then(Value::as_str)
                    .unwrap_or_default()
                    .into(),
                date: m
                    .get("receivedAt")
                    .and_then(Value::as_str)
                    .unwrap_or_default()
                    .into(),
            })
            .collect())
    }

    async fn mail_read(&self, account: &str, message_id: &str) -> Result<MailBody, BackendError> {
        let req = json!({
            "using": ["urn:ietf:params:jmap:core", "urn:ietf:params:jmap:mail"],
            "methodCalls": [
                ["Email/get", {
                    "accountId": account,
                    "ids": [message_id],
                    "properties": EMAIL_PROPS,
                    "fetchTextBodyValues": true,
                }, "g"],
            ],
        });
        let resp = self.jmap(account, req).await?;
        let msg = method_args(&resp, "g")
            .and_then(|a| a.get("list"))
            .and_then(Value::as_array)
            .and_then(|l| l.first())
            .cloned()
            .ok_or_else(|| BackendError::new("message not found"))?;
        let body_text = msg
            .get("bodyValues")
            .and_then(|v| v.as_object())
            .and_then(|o| o.values().next())
            .and_then(|b| b.get("value"))
            .and_then(Value::as_str)
            .unwrap_or_default()
            .to_string();
        let to = msg
            .get("to")
            .and_then(Value::as_array)
            .map(|a| {
                a.iter()
                    .filter_map(|e| e.get("email").and_then(Value::as_str).map(String::from))
                    .collect()
            })
            .unwrap_or_default();
        Ok(MailBody {
            message_id: message_id.to_string(),
            from: first_address(&msg, "from"),
            to,
            subject: msg
                .get("subject")
                .and_then(Value::as_str)
                .unwrap_or_default()
                .into(),
            date: msg
                .get("receivedAt")
                .and_then(Value::as_str)
                .unwrap_or_default()
                .into(),
            body_text,
            body_html: None,
        })
    }

    async fn folders_list(&self, account: &str) -> Result<Vec<Folder>, BackendError> {
        let req = json!({
            "using": ["urn:ietf:params:jmap:core", "urn:ietf:params:jmap:mail"],
            "methodCalls": [["Mailbox/get", { "accountId": account, "ids": null }, "m"]],
        });
        let resp = self.jmap(account, req).await?;
        let list = method_args(&resp, "m")
            .and_then(|a| a.get("list"))
            .and_then(Value::as_array)
            .cloned()
            .unwrap_or_default();
        Ok(list
            .iter()
            .map(|m| Folder {
                id: m
                    .get("id")
                    .and_then(Value::as_str)
                    .unwrap_or_default()
                    .into(),
                name: m
                    .get("name")
                    .and_then(Value::as_str)
                    .unwrap_or_default()
                    .into(),
                role: m.get("role").and_then(Value::as_str).map(String::from),
                unread: m.get("unreadEmails").and_then(Value::as_u64).unwrap_or(0) as u32,
            })
            .collect())
    }

    async fn drafts_create(
        &self,
        account: &str,
        draft: DraftInput,
    ) -> Result<DraftRef, BackendError> {
        let id = self.create_draft(account, &draft).await?;
        Ok(DraftRef { draft_id: id })
    }

    async fn enqueue_outbox(
        &self,
        account: &str,
        draft: DraftInput,
        caller: &Caller,
    ) -> Result<String, BackendError> {
        // Create the draft, then a submission that is held: not sent by this
        // call, not sent by the dispatcher, sent only when the mailbox owner
        // releases it (`EmailSubmission/set` update). The caller is recorded on
        // the row so the Outbox can say which key asked. If the hold cannot be
        // created the draft stays in Drafts, unsent.
        let draft_id = self.create_draft(account, &draft).await?;
        self.engine
            .submit_held(account, &draft_id, caller.kind.as_str(), &caller.name)
            .await
            .map_err(|e| BackendError::new(format!("the message was not queued: {e}")))
    }

    async fn send_now(&self, account: &str, draft: DraftInput) -> Result<String, BackendError> {
        // Reached only when `gate_send` answered `SendNow`: the key's scope has
        // unattended send and its countersign flag is set. A submission with no
        // hold and no `sendAt` is transmitted by the engine inside the call.
        let draft_id = self.create_draft(account, &draft).await?;
        self.submit(account, &draft_id).await
    }

    async fn calendar_read(&self, account: &str, range: &str) -> Result<Vec<Value>, BackendError> {
        // Real engine call: `CalendarEvent/query` (optionally windowed by a
        // `<after>/<before>` RFC3339 range) → `CalendarEvent/get` on the returned
        // ids. An empty/unparsed range falls back to all events (`ids: null`).
        let filter = parse_range(range);
        let ids = if filter.is_some() {
            let q = json!({
                "using": PIM_USING,
                "methodCalls": [["CalendarEvent/query", {
                    "accountId": account,
                    "filter": filter,
                }, "q"]],
            });
            let resp = self.jmap(account, q).await?;
            method_args(&resp, "q")
                .and_then(|a| a.get("ids"))
                .cloned()
                .unwrap_or(Value::Null)
        } else {
            Value::Null // all events
        };
        let req = json!({
            "using": PIM_USING,
            "methodCalls": [["CalendarEvent/get", { "accountId": account, "ids": ids }, "g"]],
        });
        let resp = self.jmap(account, req).await?;
        Ok(pim_list(&resp, "g"))
    }

    async fn calendar_propose(
        &self,
        account: &str,
        proposal: Value,
    ) -> Result<String, BackendError> {
        // Create a proposed (tentative) event from the JSCalendar-shaped proposal
        // via `CalendarEvent/set`. Does not auto-accept on anyone's behalf.
        let mut spec = proposal;
        if let Some(obj) = spec.as_object_mut() {
            obj.insert("status".into(), json!("tentative"));
            if let Some(participants) = obj.get_mut("participants").and_then(Value::as_object_mut) {
                for participant in participants.values_mut().filter_map(Value::as_object_mut) {
                    participant.insert("expectReply".into(), json!(false));
                }
            }
        }
        let req = json!({
            "using": PIM_USING,
            "methodCalls": [["CalendarEvent/set", {
                "accountId": account,
                "create": { "p0": spec },
            }, "s"]],
        });
        let resp = self.jmap(account, req).await?;
        pim_created_id(&resp, "s", "p0")
            .ok_or_else(|| BackendError::new("calendar proposal was not accepted by the engine"))
    }

    async fn tasks_read(&self, account: &str) -> Result<Vec<Value>, BackendError> {
        let req = json!({
            "using": PIM_USING,
            "methodCalls": [["Task/get", { "accountId": account, "ids": null }, "g"]],
        });
        let resp = self.jmap(account, req).await?;
        Ok(pim_list(&resp, "g"))
    }

    async fn tasks_write(&self, account: &str, task: Value) -> Result<String, BackendError> {
        // Update when the task carries an `id`; otherwise create. Returns the id.
        let existing = task.get("id").and_then(Value::as_str).map(String::from);
        let set_args = if let Some(id) = &existing {
            json!({ "accountId": account, "update": { id: task } })
        } else {
            json!({ "accountId": account, "create": { "t0": task } })
        };
        let req = json!({
            "using": PIM_USING,
            "methodCalls": [["Task/set", set_args, "s"]],
        });
        let resp = self.jmap(account, req).await?;
        if let Some(id) = existing {
            // Confirm the update was applied (id present in `updated`).
            method_args(&resp, "s")
                .and_then(|a| a.get("updated"))
                .and_then(|u| u.as_object())
                .filter(|u| u.contains_key(&id))
                .map(|_| id.clone())
                .ok_or_else(|| BackendError::new("task update was not accepted by the engine"))
        } else {
            pim_created_id(&resp, "s", "t0")
                .ok_or_else(|| BackendError::new("task creation was not accepted by the engine"))
        }
    }

    async fn contacts_read(&self, account: &str) -> Result<Vec<Value>, BackendError> {
        let req = json!({
            "using": PIM_USING,
            "methodCalls": [["ContactCard/get", { "accountId": account, "ids": null }, "g"]],
        });
        let resp = self.jmap(account, req).await?;
        Ok(pim_list(&resp, "g"))
    }

    async fn workspace_tool(
        &self,
        account: &str,
        tool: WorkspaceTool,
        arguments: &Value,
        caller: &Caller,
    ) -> Result<Value, BackendError> {
        self.run_workspace_tool(account, tool, arguments, caller)
            .await
    }
}

/// The Mailwoman-native PIM capability URNs (frozen §2.2) advertised in `using` for
/// the calendar/task/contact method families. Dispatch keys on the method name, but
/// the request declares the capabilities it exercises.
const PIM_USING: &[&str] = &[
    "urn:ietf:params:jmap:core",
    "urn:mailwoman:calendars",
    "urn:mailwoman:tasks",
    "urn:mailwoman:contacts",
    "urn:mailwoman:notes",
];

/// A `<after>/<before>` RFC3339 window → a `CalendarEvent/query` filter, or `None`
/// when `range` is empty or not a two-part `start/end` string.
fn parse_range(range: &str) -> Option<Value> {
    let (after, before) = range.split_once('/')?;
    let (after, before) = (after.trim(), before.trim());
    if after.is_empty() || before.is_empty() {
        return None;
    }
    Some(json!({ "after": after, "before": before }))
}

/// Extract the `list` array from a PIM `*/get` response envelope by call id.
fn pim_list(resp: &Value, call_id: &str) -> Vec<Value> {
    method_args(resp, call_id)
        .and_then(|a| a.get("list"))
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default()
}

/// The server-assigned id of a `*/set` create, by call id + create id.
fn pim_created_id(resp: &Value, call_id: &str, create_id: &str) -> Option<String> {
    method_args(resp, call_id)?
        .get("created")?
        .get(create_id)?
        .get("id")?
        .as_str()
        .map(String::from)
}

impl McpEngineBackend {
    async fn create_draft(
        &self,
        account: &str,
        draft: &DraftInput,
    ) -> Result<String, BackendError> {
        let req = json!({
            "using": ["urn:ietf:params:jmap:core", "urn:ietf:params:jmap:mail"],
            "methodCalls": [["Email/set", {
                "accountId": account,
                "create": { "d0": {
                    "to": draft.to.iter().map(|a| json!({ "email": a })).collect::<Vec<_>>(),
                    "subject": draft.subject,
                    "keywords": { "$draft": true },
                    "bodyStructure": { "type": "text/plain", "partId": "b0" },
                    "bodyValues": { "b0": { "value": draft.body_text } },
                }},
            }, "s"]],
        });
        let resp = self.jmap(account, req).await?;
        method_args(&resp, "s")
            .and_then(|a| a.get("created"))
            .and_then(|c| c.get("d0"))
            .and_then(|e| e.get("id"))
            .and_then(Value::as_str)
            .map(String::from)
            .ok_or_else(|| BackendError::new("draft creation was not accepted by the engine"))
    }

    /// Submit `email_id` with nothing to delay it and return the submission id
    /// once the engine reports it `final`, i.e. SMTP accepted the message. A
    /// create the engine refused, or one that did not end `final`, is an error:
    /// the tool layer reports `sent: true` for an `Ok` here.
    async fn submit(&self, account: &str, email_id: &str) -> Result<String, BackendError> {
        let req = json!({
            "using": ["urn:ietf:params:jmap:core", "urn:ietf:params:jmap:mail", "urn:ietf:params:jmap:submission"],
            "methodCalls": [["EmailSubmission/set", {
                "accountId": account,
                "create": { "sub0": { "emailId": email_id } },
            }, "sub"]],
        });
        let resp = self.jmap(account, req).await?;
        let args = method_args(&resp, "sub");
        let created = args
            .and_then(|a| a.get("created"))
            .and_then(|c| c.get("sub0"));
        match created.and_then(|e| e.get("id")).and_then(Value::as_str) {
            Some(id) if created.and_then(|e| e.get("undoStatus")) == Some(&json!("final")) => {
                Ok(id.to_string())
            }
            Some(id) => Err(BackendError::new(format!(
                "submission {id} was created but has not been sent"
            ))),
            None => Err(BackendError::new(format!(
                "the message was not sent: {}",
                args.and_then(|a| a.get("notCreated"))
                    .and_then(|n| n.get("sub0"))
                    .and_then(|e| e.get("description"))
                    .and_then(Value::as_str)
                    .unwrap_or("the engine did not accept the submission")
            ))),
        }
    }
}

/// The concrete MCP server type mounted at `/mcp`.
pub(crate) type Server =
    McpServer<McpEngineBackend, OAuthAuthorizer<OAuthStoreAdapter, AdminOAuthAudit>>;

/// The countersign flag of an API key, read from the `api_keys` row (0007) each
/// time it is asked for. A revoked key, an unknown prefix and a store error all
/// answer `false`.
struct StoreCountersign {
    engine: Arc<Engine>,
}

#[async_trait]
impl CountersignSource for StoreCountersign {
    async fn is_countersigned(&self, key_prefix: &str) -> bool {
        match self.engine.store().get_api_key(key_prefix).await {
            Ok(Some(key)) => key.unattended_send && key.revoked_at.is_none(),
            Ok(None) => false,
            Err(e) => {
                tracing::warn!("countersign read for key {key_prefix} failed: {e}");
                false
            }
        }
    }
}

/// Build the `/mcp` router: the real engine backend + an `OAuthAuthorizer` over the
/// mounted `AuthServer` + audit sink, with the countersign flag read from the
/// engine's store on each call.
pub(crate) fn build_tool_server(state: &crate::AppState) -> Option<Server> {
    let engine = state.engine.clone()?;
    let auth = state.v6.auth.clone();
    let audit = AdminOAuthAudit::new(state.v6.admin.clone());
    let countersign = Arc::new(StoreCountersign {
        engine: engine.clone(),
    });
    let backend = Arc::new(McpEngineBackend::new(engine, state.clone()));
    let authorizer: Arc<OAuthAuthorizer<OAuthStoreAdapter, AdminOAuthAudit>> =
        Arc::new(OAuthAuthorizer::new(auth, audit, countersign));
    Some(McpServer::new(backend, authorizer))
}

pub(crate) fn build_mcp_router(state: &crate::AppState) -> Option<axum::Router> {
    let server = Arc::new(build_tool_server(state)?);
    // RFC 8707 (A3 / L6): this endpoint's canonical resource identifier — the
    // audience a bearer token must be bound to. Audience enforcement is now ON BY
    // DEFAULT: a bearer token issued for a different resource is rejected as a
    // wrong-audience token before it can reach a tool. See [`mcp_resource`] for how
    // the resource is resolved (explicit override, else derived from the deployment's
    // configured public origin).
    Some(mcp_router(server, mcp_resource()))
}

/// The canonical RFC 8707 resource identifier for the `/mcp` endpoint (L6).
///
/// Resolution order:
/// 1. `MW_MCP_RESOURCE` — an explicit override; authoritative whenever set (non-empty).
/// 2. otherwise the deployment's configured public origin (`MW_WEBAUTHN_ORIGIN`, the
///    server's existing public-origin signal — the same value the WebAuthn ceremony
///    uses), yielding `<origin>/mcp`.
///
/// So audience enforcement is **on by default** for any deployment that has
/// configured its public origin (or set `MW_MCP_RESOURCE`); `None` — no override and
/// no configured origin — leaves enforcement off, so such a deployment must set one
/// of the two to enforce.
fn mcp_resource() -> Option<String> {
    let explicit = std::env::var("MW_MCP_RESOURCE").ok();
    let public_origin = std::env::var("MW_WEBAUTHN_ORIGIN").ok();
    resolve_mcp_resource(explicit.as_deref(), public_origin.as_deref())
}

/// Pure resolution of the MCP resource from its two config inputs, factored out of
/// [`mcp_resource`] so it is unit-testable without mutating process-global env.
fn resolve_mcp_resource(explicit: Option<&str>, public_origin: Option<&str>) -> Option<String> {
    if let Some(r) = explicit.map(str::trim).filter(|s| !s.is_empty()) {
        return Some(r.to_string());
    }
    let origin = public_origin.map(str::trim).filter(|s| !s.is_empty())?;
    Some(format!("{}/mcp", origin.trim_end_matches('/')))
}

/// The `mailwoman mcp-stdio` bridge body (wired from `main.rs` by e11). Proxies
/// stdin/stdout JSON-RPC to a configured remote `/mcp` endpoint.
pub async fn run_stdio(url: &str, token: Option<String>) -> anyhow::Result<()> {
    mw_mcp::run_stdio_http(url, token)
        .await
        .map_err(|e| anyhow::anyhow!("mcp-stdio: {e}"))
}

#[cfg(test)]
mod tests {
    use super::resolve_mcp_resource;

    #[test]
    fn explicit_resource_overrides_derivation() {
        // MW_MCP_RESOURCE is authoritative and ignores the public origin entirely.
        assert_eq!(
            resolve_mcp_resource(Some("https://mcp.example/mcp"), Some("https://ignored")),
            Some("https://mcp.example/mcp".to_string()),
        );
    }

    #[test]
    fn resource_is_derived_from_public_origin_by_default() {
        // Default-on (L6): no explicit resource → derive `<origin>/mcp` so a
        // wrong-audience token is rejected without any explicit MCP config.
        assert_eq!(
            resolve_mcp_resource(None, Some("https://mail.example.com")),
            Some("https://mail.example.com/mcp".to_string()),
        );
        // A trailing slash on the origin does not double up.
        assert_eq!(
            resolve_mcp_resource(None, Some("https://mail.example.com/")),
            Some("https://mail.example.com/mcp".to_string()),
        );
    }

    #[test]
    fn enforcement_off_only_when_nothing_configured() {
        // Neither configured → None (enforcement off), the sole remaining off case.
        assert_eq!(resolve_mcp_resource(None, None), None);
        // Blank values are treated as unset, not as a literal empty audience.
        assert_eq!(resolve_mcp_resource(Some("  "), Some("")), None);
        // A blank override still falls back to the configured origin.
        assert_eq!(
            resolve_mcp_resource(Some(""), Some("https://h")),
            Some("https://h/mcp".to_string()),
        );
    }
}
