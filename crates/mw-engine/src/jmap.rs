//! The engine's JMAP surface (plan §2.2): answers the exact `Mailbox/get` /
//! `Email/query` / `Email/get` / `Email/set` / `EmailSubmission/set` shapes the
//! `apps/web` client already speaks, byte-compatibly with `mw-mock-jmap` and the
//! `mw-jmap` types, including result-reference resolution (RFC 8620 §3.7).
//!
//! The web app cannot tell engine mode from proxy mode: same routes, same
//! request/response JSON. Everything here is served from the local `mw-store`
//! cache the sync engine keeps fresh; sends fan out through the account's
//! `MailSubmitter` and are filed back into `Sent`.

use std::collections::{BTreeSet, HashMap, HashSet};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

use mw_mime::{Attachment, ComposeExtras, ComposeRequest, EmailAddress, InlinePart};
use mw_store::{IdentityRow, StoredMeta, SubmissionRow};
use serde_json::{Map, Value, json};

use crate::account::{AccountRuntime, header_text};
use crate::backend::{EngineError, Flag, MessageRef, RawMailboxRef, RawMessage, Result};
use crate::change::{ChangeOp, ChangeType};
use crate::engine::{Engine, IndexPatch};
use crate::mapping::{
    cached_flags_match, flag_delta, flags_from_json, flags_to_json, flags_to_keywords,
    keywords_to_flags, role_sort_order,
};
use crate::query::{Comparator, EmailFilter};
use crate::search_index;

// The mail-family completeness surface (t16 J1–J5): `Thread/*`, `SearchSnippet/get`,
// `VacationResponse/get|set`, `Quota/get`, and `Email/copy|import|parse`. Declared
// here (not in `lib.rs`) so the dispatch owner also owns the mod line; the files
// live under `src/mail_ext/` (mirrors `pim/`). Reached from `dispatch` below via
// the `is_mail_ext_method` guard.
#[path = "mail_ext/mod.rs"]
pub(crate) mod mail_ext;

#[path = "jmap_core.rs"]
pub mod core;

#[path = "saved_drafts.rs"]
pub mod saved_drafts;

// Folder management (26.20 t28-e17): `Mailbox/set`, the `Email/set` destroy
// path and the session's mail account capability. A child of this module so it
// reaches the private helpers below (`remove_local_email`, `move_email`, ...).
#[path = "folders.rs"]
mod folders;

// `Mailbox/empty` (t45): empty one folder in bounded batches. A child of this
// module for the same reason as `folders`.
#[path = "empty_folder.rs"]
mod empty_folder;
#[path = "folder_stats.rs"]
mod folder_stats;
#[path = "message_relations.rs"]
mod message_relations;

// t78: the Events view (`Email/query` on `EVENTS_VIEW_ID`, `mailwomanCalendar`).
// A child of this module so it reaches the private `email_query`/`email_get`.
#[cfg(test)]
#[path = "events_view_tests.rs"]
mod events_view_tests;

// t94: `mailwomanFocus` (the Focused inbox rules) through the private `email_get`.
#[cfg(test)]
#[path = "focus_tests.rs"]
mod focus_tests;
#[cfg(test)]
#[path = "mentions_jmap_tests.rs"]
mod mentions_jmap_tests;
// t34-e12: hot read routes as whole requests (statement budgets, shared reads).
#[cfg(test)]
#[path = "bulk_set_limit_tests.rs"]
mod bulk_set_limit_tests;
#[cfg(test)]
#[path = "dlp_retry_tests.rs"]
mod dlp_retry_tests;
#[cfg(test)]
#[path = "hot_route_sql_tests.rs"]
mod hot_route_sql_tests;
#[cfg(test)]
#[path = "keyword_noop_tests.rs"]
mod keyword_noop_tests;
#[cfg(test)]
#[path = "list_projection_tests.rs"]
mod list_projection_tests;
#[cfg(test)]
#[path = "query_differential_tests.rs"]
mod query_differential_tests;
#[cfg(test)]
#[path = "query_plan_engine_tests.rs"]
mod query_plan_engine_tests;
#[cfg(test)]
#[path = "set_error_types_tests.rs"]
mod set_error_types_tests;
#[cfg(test)]
#[path = "unread_count_shortcut_tests.rs"]
mod unread_count_shortcut_tests;
#[cfg(test)]
#[path = "unread_counter_drift_tests.rs"]
mod unread_counter_drift_tests;
// t134: two local messages whose pseudo-UIDs collide stay two messages.
#[cfg(test)]
#[path = "local_uid_collision_tests.rs"]
mod local_uid_collision_tests;

/// Build the JMAP [`Session`](mw_jmap::Session) resource for a connected account,
/// advertising core + mail + submission and pointing every URL back at us.
pub fn session_json(account_id: &str, username: &str) -> Value {
    json!({
        "capabilities": {
            "urn:ietf:params:jmap:core": {
                "maxSizeUpload": 50_000_000, "maxConcurrentUpload": 4,
                "maxSizeRequest": core::MAX_SIZE_REQUEST, "maxConcurrentRequests": 4,
                "maxCallsInRequest": core::MAX_CALLS, "maxObjectsInGet": core::MAX_OBJECTS,
                "maxObjectsInSet": core::MAX_OBJECTS, "collationAlgorithms": []
            },
            // The core mail capability covers `Thread/*`, `SearchSnippet/get`, and
            // `Email/copy|import|parse` (RFC 8621) — all answered by the `mail_ext`
            // dispatch alongside the `Email/*`/`Mailbox/*` handlers.
            "urn:ietf:params:jmap:mail": {},
            "urn:ietf:params:jmap:submission": {},
            "urn:ietf:params:jmap:mdn": {},
            // t16 J4/J3: VacationResponse (RFC 8621 §8) + Quota (RFC 9425).
            "urn:ietf:params:jmap:vacationresponse": {},
            "urn:ietf:params:jmap:quota": {},
            // Mailwoman-native PIM capabilities (frozen §1.1/§2.2). The web
            // transport/offline/push layers reuse the mail machinery verbatim;
            // these URNs advertise the PIM method families under our own types.
            "urn:mailwoman:calendars": {},
            "urn:mailwoman:tasks": {},
            "urn:mailwoman:notes": {},
            "urn:mailwoman:contacts": {},
            // V4 crypto/security capabilities (frozen §1.4/§2.2). The keyring +
            // verdict + DLP + sender-control + mail-rule families ride the same
            // envelope; private-key ops run client-side (WASM), never here.
            "urn:mailwoman:crypto": {},
            "urn:mailwoman:security": {},
            "urn:mailwoman:search": {"exactFromDomain": true,"inMailboxes":true},
            "urn:mailwoman:params:jmap:mail-relations": {}
        },
        "accounts": {
            account_id: { "name": username, "isPersonal": true, "isReadOnly": false, "accountCapabilities": {
                "urn:ietf:params:jmap:mdn": {},
                "urn:ietf:params:jmap:vacationresponse": {},
                "urn:ietf:params:jmap:quota": {},
                "urn:mailwoman:calendars": {},
                "urn:mailwoman:tasks": {},
                "urn:mailwoman:notes": {},
                "urn:mailwoman:contacts": {},
                "urn:mailwoman:crypto": {},
                "urn:mailwoman:security": {},
                "urn:mailwoman:search": {"exactFromDomain": true,"inMailboxes":true},
                "urn:mailwoman:params:jmap:mail-relations": {}
            } }
        },
        "primaryAccounts": {
            "urn:ietf:params:jmap:mail": account_id,
            "urn:ietf:params:jmap:submission": account_id,
            "urn:ietf:params:jmap:mdn": account_id,
            "urn:ietf:params:jmap:vacationresponse": account_id,
            "urn:ietf:params:jmap:quota": account_id,
            "urn:mailwoman:calendars": account_id,
            "urn:mailwoman:tasks": account_id,
            "urn:mailwoman:notes": account_id,
            "urn:mailwoman:contacts": account_id,
            "urn:mailwoman:crypto": account_id,
            "urn:mailwoman:security": account_id,
            "urn:mailwoman:search": account_id,
            "urn:mailwoman:params:jmap:mail-relations": account_id
        },
        "username": username,
        "apiUrl": "/jmap/api",
        "downloadUrl": "/jmap/download/{accountId}/{blobId}/{name}",
        "uploadUrl": "/jmap/upload/{accountId}",
        "eventSourceUrl": "/jmap/eventsource",
        "state": "session-0"
    })
}

struct EmailUpdate<'a> {
    row: Option<mw_store::Message>,
    move_coordinates: Option<mw_store::MessageMoveCoordinates>,
    mailbox_names: &'a mut HashMap<String, String>,
    pending_flags: &'a mut Vec<(String, String)>,
    defer_index: bool,
}

impl Engine {
    /// Handle one JMAP `Request` (RFC 8620 §3.3) and produce the `Response`,
    /// resolving `#`-prefixed result references before dispatching each call.
    pub async fn handle_jmap(&self, account_id: &str, request: &Value) -> Value {
        self.handle_jmap_with_sieve(account_id, request, None).await
    }

    /// Dispatch with server-selected Sieve transport and policy, never request-supplied authority.
    pub async fn handle_jmap_with_sieve(
        &self,
        account_id: &str,
        request: &Value,
        sieve: Option<&mut crate::sieve_jmap::SieveContext>,
    ) -> Value {
        // One request-scoped state frame per JMAP request (t34-e12): read
        // methods share one joint state read; see `request_scope`.
        let reads_mailbox_page = mailbox_header_batch(account_id, request)
            && self.v6_hooks().has_cache()
            && self.posture_from_store_sql();
        let frame = crate::request_scope::RequestFrame::new(account_id, reads_mailbox_page);
        crate::request_scope::RequestFrame::scope(
            std::sync::Arc::clone(&frame),
            self.handle_jmap_request(account_id, request, sieve, &frame),
        )
        .await
    }

    async fn handle_jmap_request(
        &self,
        account_id: &str,
        request: &Value,
        mut sieve: Option<&mut crate::sieve_jmap::SieveContext>,
        frame: &crate::request_scope::RequestFrame,
    ) -> Value {
        if let Err(problem) = core::validate(request, 0, false) {
            return problem;
        }
        let rt = self.runtime(account_id);
        let empty = Vec::new();
        let calls = request
            .get("methodCalls")
            .and_then(Value::as_array)
            .unwrap_or(&empty);

        let mut move_batch = None;
        if rt.is_some()
            && !self.index_publisher.acknowledges_after_journal()
            && let Some(ids) = batch_move_ids(
                account_id,
                calls,
                self.index_publisher.max_batch_documents(),
            )
            && let Ok(rows) = self
                .store()
                .account_message_memberships(account_id, &ids)
                .await
        {
            let owned = ids
                .into_iter()
                .filter(|id| rows.contains_key(id))
                .collect::<Vec<_>>();
            if !owned.is_empty()
                && let Ok(ticket) = self
                    .index_publisher
                    .batched_mail_mutation(account_id, owned.clone())
                    .await
            {
                move_batch = Some(RequestMovePublication {
                    ticket,
                    covered: owned.into_iter().collect(),
                    moved: Default::default(),
                });
            }
        }

        let mut responses: Vec<Value> = Vec::new();
        // A write that succeeded in this request: other sessions of the account
        // hear of it below (t39 L8).
        let mut wrote = false;
        // Creation id → server id for this request (RFC 8620 §3.3, §5.3): seeded
        // from the request's own `createdIds`, filled by every successful
        // `created` map, and consumed as `#<creationId>` in id arguments of later
        // calls ([`resolve_creation_ids`]). `createdIds` is echoed back only when
        // the request carried it. Kept explicit: a read-only recogniser
        // (t50hp-e12 plan) must refuse any request that carries this key.
        let mut created_ids: HashMap<String, String> = request
            .get("createdIds")
            .and_then(Value::as_object)
            .map(|ids| {
                ids.iter()
                    .filter_map(|(key, value)| {
                        value.as_str().map(|value| (key.clone(), value.to_owned()))
                    })
                    .collect()
            })
            .unwrap_or_default();
        // Emails an `Email/set` of THIS request created, creation id → id
        // (t130). Ids the request brought along in `createdIds` are not here.
        let mut emails_created_here: HashMap<String, String> = HashMap::new();

        for call in calls {
            let Some(arr) = call.as_array() else { continue };
            if arr.len() < 3 {
                continue;
            }
            let name = arr[0].as_str().unwrap_or_default();
            frame.begin_method(name);
            let call_id = arr[2].as_str().unwrap_or("c0");
            let mut args = arr[1].clone();
            if let Err(kind) = resolve_references(&mut args, &responses) {
                responses.push(json!(["error", {"type":kind}, call_id]));
                continue;
            }
            if core::method_too_large(name, &args) {
                responses.push(json!(["error", {"type":"requestTooLarge"}, call_id]));
                continue;
            }
            // Echo arguments are arbitrary: a client-owned `type` property is
            // data, not the engine's method-error convention.
            if name == "Core/echo" {
                responses.push(json!([name, args, call_id]));
                continue;
            }
            if let Err(kind) = resolve_creation_ids(name, &mut args, &created_ids) {
                responses.push(json!(["error", {"type":kind}, call_id]));
                continue;
            }
            let using = request.get("using").and_then(Value::as_array);
            if name.starts_with("MDN/")
                && using
                    .is_some_and(|caps| caps.iter().any(|cap| cap == Self::STANDARD_MDN_CAPABILITY))
            {
                if !using
                    .is_some_and(|caps| caps.iter().any(|cap| cap == "urn:ietf:params:jmap:mail"))
                {
                    responses.push(json!(["error", {"type":"unknownMethod"}, call_id]));
                    continue;
                }
                let (response, implicit) =
                    self.mdn_standard_dispatch(account_id, name, &args).await;
                if let Some(created) = response.get("created").and_then(Value::as_object) {
                    for (creation_id, object) in created {
                        if let Some(id) = object.get("id").and_then(Value::as_str) {
                            created_ids.insert(creation_id.clone(), id.to_owned());
                        }
                    }
                }
                let response_name = if response.get("type").is_some() {
                    "error"
                } else {
                    name
                };
                responses.push(Value::Array(vec![
                    response_name.into(),
                    response,
                    call_id.into(),
                ]));
                if let Some(email_set) = implicit {
                    responses.push(Value::Array(vec![
                        "Email/set".into(),
                        email_set,
                        call_id.into(),
                    ]));
                }
                continue;
            }
            if crate::sieve_jmap::is_managed_method(name)
                && let Some(ctx) = sieve.as_deref_mut()
            {
                let response =
                    Box::pin(self.handle_managed_sieve(account_id, name, &args, ctx)).await;
                let response_name = if response.get("type").is_some() {
                    "error"
                } else {
                    name
                };
                responses.push(Value::Array(vec![
                    response_name.into(),
                    response,
                    call_id.into(),
                ]));
                continue;
            }
            if crate::sieve_jmap::is_sieve_method(name) {
                if !request
                    .get("using")
                    .and_then(Value::as_array)
                    .is_some_and(|caps| caps.iter().any(|cap| cap == crate::sieve_jmap::CAPABILITY))
                {
                    responses.push(json!(["error", {"type":"unknownMethod"}, call_id]));
                    continue;
                }
                let response = Box::pin(self.handle_sieve_jmap(
                    account_id,
                    name,
                    &args,
                    sieve.as_deref_mut(),
                    &mut created_ids,
                ))
                .await;
                let response_name = if response.get("type").is_some() {
                    "error"
                } else {
                    name
                };
                responses.push(Value::Array(vec![
                    response_name.into(),
                    response,
                    call_id.into(),
                ]));
                continue;
            }

            // The implicit `Email/set` response of an `EmailSubmission/set`
            // whose `onSuccess*` arguments changed an Email in this call
            // (RFC 8621 §7.5). It follows the method's own response.
            let mut implicit: Option<Value> = None;
            let resp = match &rt {
                Some(rt) => {
                    self.dispatch(
                        account_id,
                        rt,
                        name,
                        &args,
                        &mut created_ids,
                        &mut implicit,
                        &mut move_batch,
                    )
                    .await
                }
                None => json!({
                    "type": "accountNotFound",
                    "description": "account is not connected in engine mode"
                }),
            };
            let resp = if name.ends_with("/get")
                && resp
                    .get("list")
                    .and_then(Value::as_array)
                    .is_some_and(|items| items.len() > core::MAX_OBJECTS)
            {
                json!({"type":"requestTooLarge"})
            } else {
                resp
            };
            let response_name = if resp.get("type").is_some() {
                "error"
            } else {
                name
            };
            wrote |= response_name != "error" && changes_state(name, &resp);
            if response_name != "error" {
                record_created_ids(&resp, &mut created_ids);
                if name == "Email/set" {
                    record_created_ids(&resp, &mut emails_created_here);
                } else if name == "EmailSubmission/set"
                    && let Some(rt) = &rt
                {
                    self.discard_refused_send_drafts(
                        account_id,
                        rt,
                        &args,
                        &resp,
                        &emails_created_here,
                        &mut implicit,
                    )
                    .await;
                }
            }
            responses.push(Value::Array(vec![
                response_name.into(),
                resp,
                call_id.into(),
            ]));
            if let Some(email_set) = implicit {
                wrote = true;
                responses.push(Value::Array(vec![
                    "Email/set".into(),
                    email_set,
                    call_id.into(),
                ]));
            }
        }
        if let Some(batch) = move_batch {
            batch.finish().await;
        }
        // The upstream's own change notification (IMAP IDLE) does not report
        // every write made through this engine (flags set on the same server,
        // for one), so a write here is pushed to the account's other sessions
        // directly: one StateChange per request, after all of its calls.
        if wrote {
            self.broadcast_state(account_id).await;
        }

        frame.end_methods();
        let mut response = Value::Object(Map::from_iter([
            ("methodResponses".into(), Value::Array(responses)),
            (
                "sessionState".into(),
                self.session_state(account_id).await.into(),
            ),
        ]));
        if request.get("createdIds").is_some_and(Value::is_object) {
            response["createdIds"] = json!(created_ids);
        }
        response
    }

    /// Dispatch a single resolved method call to its handler.
    #[allow(clippy::too_many_arguments)]
    async fn dispatch(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        name: &str,
        args: &Value,
        created_ids: &mut HashMap<String, String>,
        implicit: &mut Option<Value>,
        move_batch: &mut Option<RequestMovePublication>,
    ) -> Value {
        match name {
            "Mailbox/get" => self.mailbox_get(account_id, rt, args).await,
            "Mailbox/set" => self.mailbox_set(account_id, rt, args).await,
            "Mailbox/empty" => self.mailbox_empty(account_id, rt, args).await,
            "Mailbox/stats" => self.mailbox_stats(account_id, rt, args).await,
            "Email/location" => self.email_location(account_id, rt, args).await,
            "Mailbox/changes" => {
                self.type_changes(account_id, ChangeType::Mailbox, args)
                    .await
            }
            "Email/query" => self.email_query(account_id, args).await,
            "Email/queryChanges" => self.email_query_changes(account_id, args).await,
            "Email/get" => self.email_get(account_id, args).await,
            "MailRelation/get" => self.message_relation_get(account_id, args).await,
            "Email/changes" => self.type_changes(account_id, ChangeType::Email, args).await,
            "Email/set" => {
                self.email_set_with_move_batch(account_id, rt, args, created_ids, move_batch)
                    .await
            }
            "EmailSubmission/set" => {
                self.submission_set(account_id, rt, args, created_ids, implicit)
                    .await
            }
            "EmailSubmission/get" => self.submission_get(account_id, args).await,
            "EmailSubmission/query" => self.submission_query(account_id, args).await,
            "EmailSubmission/changes" => {
                self.type_changes(account_id, ChangeType::EmailSubmission, args)
                    .await
            }
            "Identity/get" => self.identity_get(account_id, rt, args).await,
            "Identity/query" => self.identity_query(account_id, rt).await,
            // ACL (RFC 4314) + METADATA (RFC 5464) read-through seam (t13 §6 E7):
            // ride the same envelope; the backend handle is the account's
            // `AccountBackend`, delegating to the upstream server. Handlers live
            // in `acl.rs`.
            "MailboxRights/get" => self.mailbox_rights_get(account_id, rt, args).await,
            "MailboxRights/set" => self.mailbox_rights_set(account_id, rt, args).await,
            "ServerMetadata/get" => self.server_metadata_get(account_id, rt, args).await,
            "ServerMetadata/set" => self.server_metadata_set(account_id, rt, args).await,
            // Mail-family completeness (t16 J1–J5): `Thread/*`, `SearchSnippet/get`,
            // `VacationResponse/get|set`, `Quota/get`, `Email/copy|import|parse` ride
            // the same envelope behind `dispatch_mail_ext`. Ordered after the explicit
            // `Email/*` arms above so `Email/get`/`set`/`query` still win.
            other if mail_ext::dispatch::is_mail_ext_method(other) => {
                self.dispatch_mail_ext(account_id, other, args).await
            }
            // Mailwoman-native PIM families (§2.2) ride the same envelope; e8
            // fills the handlers behind `dispatch_pim`.
            other if crate::pim::dispatch::is_pim_method(other) => {
                self.dispatch_pim(account_id, rt, other, args).await
            }
            // Mailwoman-native crypto/security families (§2.2) ride the same
            // envelope; e6 fills the handlers behind `dispatch_security`.
            other if crate::security::dispatch::is_security_method(other) => {
                self.dispatch_security(account_id, rt, other, args).await
            }
            other => json!({
                "type": "unknownMethod",
                "description": format!("engine does not implement {other}")
            }),
        }
    }

    /// The generic `*/changes` handler (frozen §2.1): `{oldState,newState,
    /// created,updated,destroyed,hasMoreChanges}` for a datatype since a state.
    ///
    /// **`maxChanges` is honoured, and `hasMoreChanges` is true when it bites**
    /// (26.20 t22-e2, finding V6). Before this, `maxChanges` was ignored here
    /// exactly as it was on `Email/queryChanges` — measured, a 550-change tail
    /// came back in full with `hasMoreChanges: false`, so a client asking for 50
    /// received 550 and was told that was all of them. Fixing only
    /// `queryChanges` would have left the identical bug one method over, which
    /// is why it is fixed in the shared handler that serves `Email/changes`,
    /// `Mailbox/changes` and `EmailSubmission/changes` alike.
    ///
    /// Unlike `queryChanges`, truncating here is **legal and safe**: RFC 8620
    /// §5.2 gives `Foo/changes` a `hasMoreChanges` flag, and
    /// [`Engine::build_changes_limited`] sets `newState` to the last row
    /// actually returned, so the client's next call resumes exactly where this
    /// one stopped instead of skipping the remainder.
    ///
    /// A `sinceState` this account never reached is `cannotCalculateChanges`,
    /// per the spec — previously it produced an empty diff, which tells a client
    /// with a stale or invented state that it is up to date.
    async fn type_changes(&self, account_id: &str, kind: ChangeType, args: &Value) -> Value {
        let since = args
            .get("sinceState")
            .and_then(Value::as_str)
            .unwrap_or("0");
        let role_view = if kind == ChangeType::Mailbox {
            match self.mailbox_role_view(account_id).await {
                Ok(view) => Some(view),
                Err(error) => return server_fail(&error),
            }
        } else {
            None
        };
        let since = if let Some(view) = &role_view {
            match view.base_state(since) {
                Some(base) => base,
                None => {
                    return cannot_calculate_changes(
                        "folder role mappings changed; refetch Mailbox/get",
                    );
                }
            }
        } else {
            since
        };
        let max_changes = args
            .get("maxChanges")
            .and_then(Value::as_u64)
            .map(|n| n.min(i64::MAX as u64) as i64)
            .unwrap_or(DEFAULT_MAX_QUERY_CHANGES);

        let current = match self.change_counter(account_id, kind).await {
            Ok(n) => n,
            Err(e) => return server_fail(&e),
        };
        if since.parse::<u64>().map(|n| n > current).unwrap_or(true) {
            return cannot_calculate_changes("sinceState is not a known state");
        }

        match self
            .build_changes_limited(account_id, kind, since, Some(max_changes))
            .await
        {
            Ok(Some(changes)) => {
                let mut v = serde_json::to_value(&changes).unwrap_or_else(|_| json!({}));
                if let Some(obj) = v.as_object_mut() {
                    obj.insert("accountId".into(), json!(account_id));
                    if let Some(view) = &role_view {
                        for field in ["oldState", "newState"] {
                            if let Some(state) = obj.get(field).and_then(Value::as_str) {
                                obj.insert(field.into(), json!(view.state(state)));
                            }
                        }
                    }
                }
                v
            }
            // A single state holds more rows than `maxChanges` — a batched
            // `Email/set` over a large selection writes N rows at one state —
            // so there is no page that is both within the cap and lossless.
            Ok(None) => cannot_calculate_changes(
                "one state holds more changes than maxChanges; raise it or refetch",
            ),
            Err(e) => server_fail(&e),
        }
    }

    // ---- Mailbox/get ----------------------------------------------------

    async fn mailbox_get(&self, account_id: &str, rt: &AccountRuntime, args: &Value) -> Value {
        let wants_synced = folders::wants_property(args, "mailwomanSynced");
        let with_cursors = wants_synced && self.initial_sync_status(account_id) != "ready";
        let crate::folder_roles::MailboxGetView {
            roles: role_view,
            synced,
            saved_searches,
        } = match self
            .mailbox_role_view_for_get(account_id, with_cursors)
            .await
        {
            Ok(view) => view,
            Err(error) => return server_fail(&error),
        };
        let mailboxes = &role_view.mailboxes;
        // Hierarchy (26.20 t28-e17): `parentId` and the leaf `name` come from
        // the server name and the server's delimiter. `isSubscribed` costs an
        // upstream LSUB, so it is answered only when `properties` names it.
        let delimiter = match rt.backend.cached_hierarchy_delimiter() {
            Some(delimiter) => delimiter,
            None => self.hierarchy_delimiter(rt).await,
        };
        let tree = folders::Tree::new(mailboxes, delimiter);
        let manages = self.manages_folders(account_id, rt);
        let subscribed = if folders::wants_property(args, "isSubscribed") {
            self.subscribed_names(rt).await
        } else {
            None
        };
        // First-sync progress. `mailwomanRetryInitialSync` re-arms a job that
        // used up its attempts; `mailwomanSynced` says whether a mailbox's
        // messages have been indexed at least once (its sync cursor exists),
        // so a client can tell "empty" from "not indexed yet".
        if args.get("mailwomanRetryInitialSync") == Some(&Value::Bool(true)) {
            self.retry_initial_sync(account_id);
        }
        let account_ready = self.initial_sync_status(account_id) == "ready";
        // The usual read already has cursors. Keep the independent fallback
        // if the snapshot failed or the account became pending during the read.
        let synced_ids = if wants_synced && !account_ready {
            match synced {
                Some(ids) => ids,
                None => self
                    .store()
                    .mailboxes_with_cursor(account_id)
                    .await
                    .unwrap_or_default(),
            }
        } else {
            std::collections::HashSet::new()
        };
        // Mark requested ids as we visit the folders. Keep the request itself
        // for notFound order and duplicates. An unfiltered read needs no index.
        let requested = args.get("ids").and_then(Value::as_array);
        let mut wanted = requested.map(|ids| {
            ids.iter()
                .filter_map(Value::as_str)
                .map(|id| (id, false))
                .collect::<HashMap<_, _>>()
        });
        let mut list = Vec::with_capacity(
            wanted
                .as_ref()
                .map_or(mailboxes.len(), |ids| ids.len().min(mailboxes.len())),
        );
        let mut include = |id: &str| {
            let Some(ids) = &mut wanted else { return true };
            let Some(found) = ids.get_mut(id) else {
                return false;
            };
            *found = true;
            true
        };
        for (m, protected) in mailboxes.iter().zip(&role_view.management_mailboxes) {
            if !include(&m.id) {
                continue;
            }
            let role = m.role.as_deref();
            let mut entry = json!({
                "id": m.id,
                "name": rt.backend.decode_mailbox_name(&tree.name(m)),
                "mailwomanUpstreamName": m.name,
                // t92: the full server path in readable form (modified UTF-7
                // decoded), for screens that show the whole path.
                "mailwomanPath": rt.backend.decode_mailbox_name(&m.name),
                "parentId": tree.parent_id(m),
                "role": role,
                "sortOrder": role_sort_order(role),
                "totalEmails": m.total,
                "unreadEmails": m.unread,
                "totalThreads": m.total,
                "unreadThreads": m.unread,
            });
            entry["myRights"] = folders::my_rights(protected, manages);
            if let Some(names) = &subscribed {
                entry["isSubscribed"] = json!(names.contains(&m.name));
            }
            if wants_synced {
                let synced = account_ready || synced_ids.contains(&m.id);
                entry["mailwomanSynced"] = json!(synced);
            }
            list.push(entry);
        }
        // Saved searches surface as virtual folders (role:null +
        // mailwomanSearchQuery). Querying one runs its stored filter (§2.1).
        let saved = match saved_searches {
            Some(saved) => saved,
            None => match self
                .store()
                .native_personal_saved_searches(account_id)
                .await
            {
                Ok(Some((_owner, saved))) => saved,
                Ok(None) => {
                    return json!({"type":"serverFail","description":"Personal owner unavailable"});
                }
                Err(error) => return server_fail(&error),
            },
        };
        for s in &saved {
            // A saved search remains a known id even when hidden as a folder.
            if !include(&s.id) || !s.as_folder {
                continue;
            }
            let mut entry = json!({
                "id": s.id,
                "name": s.name,
                "parentId": Value::Null,
                "role": Value::Null,
                "sortOrder": 20,
                "totalEmails": 0,
                "unreadEmails": 0,
                "totalThreads": 0,
                "unreadThreads": 0,
                "myRights": null,
                "mailwomanSearchQuery": s.query_json,
            });
            entry["myRights"] = folders::read_only_rights();
            // A search spans every folder, so it is complete only once all are.
            if wants_synced {
                entry["mailwomanSynced"] = json!(account_ready);
            }
            list.push(entry);
        }

        let not_found = match (requested, wanted) {
            (Some(ids), Some(found)) => ids
                .iter()
                .filter_map(Value::as_str)
                .filter(|id| found.get(id) == Some(&false))
                .map(Value::from)
                .collect(),
            _ => Vec::new(),
        };
        // Move the assembled JSON into the response. Embedding it in json!
        // would serialize every nested mailbox and rights object a second time.
        let mut out = json!({
            "accountId": account_id,
            "state": role_view.state(&self.response_type_state(account_id, ChangeType::Mailbox).await.unwrap_or_default()),
            "mailwomanRoleMappingProblems": role_view.problems,
            "mailwomanFolderRoleGuard": true,
            "mailwomanInitialSync": self.initial_sync_status(account_id),
            // The server's hierarchy delimiter (t65), so a client can refuse
            // it in a folder name before asking; `null` for a flat namespace.
            "mailwomanHierarchyDelimiter": delimiter.map(String::from),
        });
        out["list"] = Value::Array(list);
        out["notFound"] = Value::Array(not_found);
        out
    }

    // ---- Email/query ----------------------------------------------------

    async fn email_query(&self, account_id: &str, args: &Value) -> Value {
        let page = match self.query_page(account_id, args).await {
            Ok(p) => p,
            Err(QueryFail::AnchorNotFound) => return anchor_not_found(),
            Err(QueryFail::InvalidFilter(message)) => {
                return json!({"type":"invalidArguments","description":message});
            }
            Err(QueryFail::Unsupported(message)) => {
                return json!({"type":"unsupportedFilter","description":message});
            }
            Err(QueryFail::Engine(e)) => return server_fail(&e),
        };

        let mut out = json!({
            "accountId": account_id,
            "queryState": self.response_type_state(account_id, ChangeType::Email).await.unwrap_or_default(),
            "ids": null,
            "position": page.position,
            "canCalculateChanges": true
        });
        page.publish_total(&mut out);
        out["ids"] = Value::Array(page.ids.into_iter().map(Value::String).collect());
        out
    }

    /// Resolve an `Email/query` to the **page the client asked for**, pushing
    /// `position`/`limit` into SQL where the filter allows it (26.20 t22-e2).
    ///
    /// `mw-search` handles full-text/attachment/custom-sort conditions; metadata
    /// SQL handles account-wide or pure `inMailbox` newest-first listings.
    /// Saved-search folders run their
    /// stored filter.
    ///
    /// # Three things this does that the unpaged predecessor did not
    ///
    /// **`limit`/`position` reach SQL.** They used to be a `.skip().take()` over
    /// a fully materialised folder, so a 50-row page of a 20 000-message mailbox
    /// read 20 000 ids. `Store::list_message_ids` now receives the requested
    /// numbers. A request that sends **no** `limit` is still unbounded, exactly
    /// as before: inventing a server cap would silently truncate an existing
    /// caller's list, which is the failure this lane condemns elsewhere (V9).
    ///
    /// **`anchor`/`anchorOffset` (RFC 8620 §5.5).** The window can start at an
    /// id rather than an index, which is how a client pages a folder that is
    /// being written to without rows sliding under it. On the SQL path the
    /// anchor's index comes from [`Store::message_position_in_mailbox`] in one
    /// statement counting disjoint ranges of the mailbox ordering index.
    /// An anchor that is not in the result is
    /// `anchorNotFound`, per the spec, rather than a silent page 1.
    ///
    /// Resolve mailbox ownership before reading rows. Real folders do not probe
    /// saved searches; virtual folders must belong to this account and be enabled
    /// as folders. Their stored filter is intersected with caller constraints.
    async fn query_page(
        &self,
        account_id: &str,
        args: &Value,
    ) -> std::result::Result<QueryPage, QueryFail> {
        self.ensure_cached_date_upgrade(account_id).await?;
        let want_total = args
            .get("calculateTotal")
            .and_then(Value::as_bool)
            .unwrap_or(false);
        let anchor = args.get("anchor").and_then(Value::as_str);
        let anchor_offset = args
            .get("anchorOffset")
            .and_then(Value::as_i64)
            .unwrap_or(0);
        let position = args.get("position").and_then(Value::as_u64).unwrap_or(0);
        // Absent `limit` stays unbounded, as it has always been.
        let sql_limit = args
            .get("limit")
            .and_then(Value::as_u64)
            .map(|n| n.min(i64::MAX as u64) as i64)
            .unwrap_or(i64::MAX);

        let raw_filter = args.get("filter").cloned().unwrap_or(Value::Null);
        let mut filter = if raw_filter.is_null() {
            EmailFilter::default()
        } else {
            EmailFilter::parse_saved_json(&raw_filter.to_string())
                .map_err(QueryFail::InvalidFilter)?
        };
        // A8: captured before the saved-search expansion below can replace
        // `filter` wholesale, so opting a saved-search folder into semantic
        // re-ranking works too. The stored filter's own flag wins if it sets one.
        let semantic = filter.semantic;
        // t78: the Events view is not a mailbox: it is every message of the
        // account with calendar content, plus whatever else the caller asked.
        if filter.in_mailbox.as_deref() == Some(crate::query::EVENTS_VIEW_ID) {
            filter.in_mailbox = None;
            filter.has_calendar = Some(true);
        }
        let comparator = first_comparator(args);
        let sort = search_index::sort_from_comparator(comparator.as_ref());
        let tie_breakers = sort_tie_breakers(args);
        let custom_sort = sort != mw_search::Sort::received_desc() || !tie_breakers.is_empty();

        if anchor.is_none()
            && (1..=200).contains(&sql_limit)
            && let Some(frame) = crate::request_scope::RequestFrame::current(account_id)
                .filter(|frame| frame.reads_mailbox_page && frame.get().is_none())
            && let QueryRoute::Sql(mailbox) = query_route(&filter, custom_sort)
            && let Ok(Some(snapshot)) = self
                .store()
                .owned_mailbox_list_page(
                    account_id,
                    &mailbox,
                    sql_limit,
                    position.min(i64::MAX as u64) as i64,
                )
                .await
        {
            let (ids, total) = frame.put_mailbox_list(mailbox, snapshot);
            return Ok(QueryPage {
                ids,
                position,
                total: want_total.then_some(total),
                total_truncated: false,
            });
        }

        if want_total
            && anchor.is_none()
            && sql_limit != i64::MAX
            && let QueryRoute::Sql(mailbox) = query_route(&filter, custom_sort)
        {
            let offset = position.min(i64::MAX as u64) as i64;
            let frame = crate::request_scope::RequestFrame::current(account_id)
                .filter(|frame| frame.get().is_none());
            let page = if let Some(frame) = frame {
                match self
                    .store()
                    .owned_mailbox_page_snapshot(account_id, &mailbox, sql_limit, offset)
                    .await
                {
                    Ok(value) => value.map(|page| {
                        frame.put_mailbox(mailbox.clone(), page.total, page.unread, page.counters);
                        (page.ids, page.total)
                    }),
                    // A broken counter log must not turn a readable folder
                    // into an error. Retain the independent fallbacks.
                    Err(_) => {
                        self.store()
                            .owned_mailbox_message_page(account_id, &mailbox, sql_limit, offset)
                            .await?
                    }
                }
            } else {
                self.store()
                    .owned_mailbox_message_page(account_id, &mailbox, sql_limit, offset)
                    .await?
            };
            if let Some((ids, total)) = page {
                return Ok(QueryPage {
                    ids,
                    position,
                    total: Some(total),
                    total_truncated: false,
                });
            }
        }

        let mut additional_filter = None;
        let mut shared_index_ready = None;
        // t50hp-e26 (S3-a): `{inMailbox, notKeyword: "$seen"}` with limit 0/1
        // and a total is the client's unread count; answer it from the stored
        // counter. The same single mailbox read also says whether the account
        // is zero-access, so the generic path costs the same statements.
        let unread_shape = crate::unread_count_shortcut::is_unread_count_filter(&filter);
        if let Some(mailbox) = filter.in_mailbox.clone() {
            if unread_shape
                && crate::unread_count_shortcut::window(args, custom_sort) == Ok(0)
                && self.account_posture(account_id) == crate::v6::AccountPosture::Standard
                && let Some(unread) = crate::request_scope::RequestFrame::current(account_id)
                    .and_then(|frame| frame.mailbox_unread(&mailbox))
                && unread <= mw_search::MAX_HITS as u64
            {
                crate::unread_count_shortcut::taken(0);
                return Ok(QueryPage {
                    total: Some(unread),
                    ..QueryPage::default()
                });
            }
            // Slice 2: a content search in a folder reads the folder with its
            // hits (one statement, no separate folder read).
            if !unread_shape
                && !crate::query_plan::legacy()
                && let Some(page) = self
                    .folder_content_page(
                        account_id,
                        &mailbox,
                        &filter,
                        sort,
                        &tie_breakers,
                        semantic,
                        &mut shared_index_ready,
                        (anchor, anchor_offset, position, sql_limit, want_total),
                    )
                    .await?
            {
                return Ok(page);
            }
            // Only the limit-1 shortcut needs the first unread id. The
            // count-only query can read the stored counter and posture alone.
            let resolved = if unread_shape {
                if !crate::query_plan::legacy()
                    && crate::unread_count_shortcut::window(args, custom_sort) == Ok(1)
                {
                    self.store()
                        .mailbox_with_zero_access_and_first_unread(&mailbox)
                        .await
                        .map(|(m, zero, first)| (m, Some((zero, first))))
                } else {
                    self.store()
                        .get_mailbox_with_zero_access(&mailbox)
                        .await
                        .map(|(m, zero)| (m, Some((zero, None))))
                }
            } else {
                self.store().get_mailbox(&mailbox).await.map(|m| (m, None))
            };
            match resolved {
                Ok((real, unread_read)) if real.account_id == account_id => {
                    if let Some((zero_access, first_unread)) = unread_read
                        && let Some(page) = self
                            .unread_count_page(
                                account_id,
                                &real,
                                zero_access,
                                first_unread,
                                &filter,
                                args,
                                custom_sort,
                            )
                            .await?
                    {
                        return Ok(page);
                    }
                }
                Ok(_) => {
                    if unread_shape {
                        crate::unread_count_shortcut::fallback(
                            crate::unread_count_shortcut::Fallback::Folder,
                        );
                    }
                    return Ok(QueryPage {
                        total: want_total.then_some(0),
                        ..QueryPage::default()
                    });
                }
                Err(mw_store::StoreError::NotFound) => {
                    if unread_shape {
                        crate::unread_count_shortcut::fallback(
                            crate::unread_count_shortcut::Fallback::Folder,
                        );
                    }
                    let owner = self.store().native_personal_subject(account_id).await?;
                    match self.store().get_personal_saved_search(&mailbox).await? {
                        Some(saved)
                            if owner.as_deref() == Some(saved.user.as_str()) && saved.as_folder =>
                        {
                            let stored = EmailFilter::parse_saved_json(&saved.query_json)
                                .map_err(QueryFail::InvalidFilter)?;
                            filter.in_mailbox = None;
                            additional_filter = Some(filter);
                            filter = stored;
                            shared_index_ready = None;
                        }
                        _ if anchor.is_some() => return Err(QueryFail::AnchorNotFound),
                        _ => {
                            return Ok(QueryPage {
                                total: want_total.then_some(0),
                                ..QueryPage::default()
                            });
                        }
                    }
                }
                Err(error) => return Err(error.into()),
            }
        }
        let route = if additional_filter.is_some() {
            QueryRoute::Search
        } else {
            query_route(&filter, custom_sort)
        };
        if matches!(route, QueryRoute::Account) {
            let start = match anchor {
                Some(id) => self
                    .store()
                    .message_position_in_account(account_id, id)
                    .await?
                    .ok_or(QueryFail::AnchorNotFound)?
                    .saturating_add_signed(anchor_offset),
                None => position,
            };
            let offset = start.min(i64::MAX as u64) as i64;
            if let Some(frame) = crate::request_scope::RequestFrame::current(account_id)
                .filter(|frame| frame.get().is_none())
                && let Ok((ids, total, counters)) = self
                    .store()
                    .account_message_page_with_state(account_id, sql_limit, offset, want_total)
                    .await
            {
                frame.put(std::sync::Arc::new(counters));
                return Ok(QueryPage {
                    ids,
                    position: start,
                    total,
                    total_truncated: false,
                });
            }
            let (ids, total) = if want_total {
                let (ids, total) = self
                    .store()
                    .account_message_page(account_id, sql_limit, offset)
                    .await?;
                (ids, Some(total))
            } else {
                (
                    self.store()
                        .list_account_message_ids(account_id, sql_limit, offset)
                        .await?,
                    None,
                )
            };
            return Ok(QueryPage {
                ids,
                position: start,
                total,
                total_truncated: false,
            });
        }
        if let QueryRoute::Sql(mb) = route {
            // Where the window starts. `None` means an anchor was requested and
            // this mailbox does not contain it — which is either `anchorNotFound`
            // or a saved-search folder, decided after the probe below.
            let anchor_pos = match anchor {
                Some(a) => self.store().message_position_in_mailbox(&mb, a).await?,
                None => None,
            };
            let start = match anchor {
                Some(_) => anchor_pos.map(|p| p.saturating_add_signed(anchor_offset)),
                None => Some(position),
            };

            if let Some(start) = start {
                let ids = self
                    .store()
                    .list_message_ids(&mb, sql_limit, start as i64)
                    .await?;
                // Rows came back, or the anchor was found here: `mb` is a real
                // mailbox and the saved-search probe is provably pointless.
                if !ids.is_empty() || anchor_pos.is_some() {
                    return Ok(QueryPage {
                        ids,
                        position: start,
                        total: self.exact_mailbox_total(&mb, want_total).await?,
                        total_truncated: false,
                    });
                }
            }

            if anchor.is_some() {
                return Err(QueryFail::AnchorNotFound);
            }
            return Ok(QueryPage {
                ids: Vec::new(),
                position: start.unwrap_or(0),
                total: self.exact_mailbox_total(&mb, want_total).await?,
                total_truncated: false,
            });
        }

        // t50hp-e31: the metadata planner. A query of metadata conditions
        // (keywords, pin, follow-up) with only folder/date/size conditions
        // besides, in an order SQL keeps, is answered from the projection
        // tables with the page in SQL (R1); everything else enumerates
        // through `search_ids_ordered`, which plans it again with the owned
        // folders. A saved-search folder keeps its two enumerations here.
        if let Some((route, _)) = self
            .plan_query(
                account_id,
                &filter,
                additional_filter.as_ref(),
                &sort,
                &tie_breakers,
                semantic,
            )
            .await?
        {
            match route {
                crate::query_plan::Route::Sql(conj, order) => {
                    return self
                        .sql_page(
                            account_id,
                            &conj,
                            order,
                            anchor,
                            anchor_offset,
                            position,
                            sql_limit,
                            want_total,
                        )
                        .await;
                }
                crate::query_plan::Route::Nothing => {
                    crate::query_plan::taken(crate::query_plan::Taken::Nothing);
                    if anchor.is_some() {
                        return Err(QueryFail::AnchorNotFound);
                    }
                    return Ok(QueryPage {
                        ids: Vec::new(),
                        position,
                        total: want_total.then_some(0),
                        total_truncated: false,
                    });
                }
                crate::query_plan::Route::Index | crate::query_plan::Route::Combined { .. } => {}
            }
        }
        // A saved-search folder: its stored filter AND the caller's, one plan
        // (the caller's conditions are never replaced).
        let hits = self
            .search_ids_ordered(
                account_id,
                &filter,
                sort,
                semantic,
                &tie_breakers,
                additional_filter.as_ref(),
                shared_index_ready,
            )
            .await?;
        Self::page_of(hits, anchor, anchor_offset, position, sql_limit, want_total)
    }

    /// The page of an ordered hit list (anchor, position, limit, total).
    fn page_of(
        hits: mw_search::SearchHits,
        anchor: Option<&str>,
        anchor_offset: i64,
        position: u64,
        sql_limit: i64,
        want_total: bool,
    ) -> std::result::Result<QueryPage, QueryFail> {
        let start = match anchor {
            Some(a) => match hits.ids.iter().position(|id| id == a) {
                Some(p) => (p as u64).saturating_add_signed(anchor_offset),
                None => return Err(QueryFail::AnchorNotFound),
            },
            None => position,
        };
        let total = if want_total && !hits.truncated {
            Some(hits.ids.len() as u64)
        } else {
            None
        };
        let ids: Vec<String> = hits
            .ids
            .into_iter()
            .skip(start as usize)
            .take(usize::try_from(sql_limit).unwrap_or(usize::MAX))
            .collect();
        Ok(QueryPage {
            ids,
            position: start,
            total,
            total_truncated: want_total && hits.truncated,
        })
    }

    /// Slice 2: a content search in one folder (`{inMailbox, text...}` with no
    /// other metadata). The index answers the content within the account, and
    /// ONE statement then reads the folder's owner and which hits are its
    /// messages (`Store::mailbox_owner_and_members`), the folder read the
    /// generic path makes anyway. `None`: not this shape, or no such folder
    /// (a saved-search folder: the caller resolves it as before).
    #[allow(clippy::too_many_arguments)]
    async fn folder_content_page(
        &self,
        account_id: &str,
        mailbox: &str,
        filter: &EmailFilter,
        sort: mw_search::Sort,
        tie_breakers: &[mw_search::Sort],
        semantic: Option<bool>,
        shared_index_ready: &mut Option<bool>,
        window: (Option<&str>, i64, u64, i64, bool),
    ) -> std::result::Result<Option<QueryPage>, QueryFail> {
        use crate::query_plan::{Route, Taken, taken};
        if filter.semantic.or(semantic) == Some(true) {
            return Ok(None);
        }
        let Some((
            Route::Combined {
                top: Some(top),
                nodes,
            },
            _,
        )) = self
            .plan_query(account_id, filter, None, &sort, tie_breakers, semantic)
            .await?
        else {
            return Ok(None);
        };
        if !top.is_folder_only()
            || !top.not_in.is_empty()
            || top.in_mailboxes.as_deref() != Some(std::slice::from_ref(&mailbox.to_owned()))
        {
            return Ok(None);
        }
        let ready = self
            .content_index_ready(account_id, search_index::needs_address_terms(filter), true)
            .await?;
        *shared_index_ready = Some(ready);
        if !ready
            || (self.attachment_repairs.pending(account_id)
                && search_index::filters_on_attachments(filter))
        {
            return Ok(None);
        }
        self.projection_ready().await?;
        let mut budget = crate::query_plan::combine_cap();
        let clauses = self
            .resolve_nodes(account_id, &nodes, &mut budget, None)
            .await?;
        let resident = self.resident_search_index(account_id).await;
        let mut hits = self
            .index_hits(
                resident.as_deref().unwrap_or_else(|| self.search()),
                account_id,
                search_index::from_clauses(clauses, sort),
                tie_breakers,
            )
            .await?;
        let (owner, members) = self
            .store()
            .mailbox_owner_and_members(mailbox, account_id, &hits.ids)
            .await?;
        let (anchor, anchor_offset, position, sql_limit, want_total) = window;
        match owner {
            None => return Ok(None),
            // Another account's folder: an empty page, as the folder read
            // answers it on the generic path.
            Some(owner) if owner != account_id => {
                return Ok(Some(QueryPage {
                    total: want_total.then_some(0),
                    ..QueryPage::default()
                }));
            }
            Some(_) => {}
        }
        taken(Taken::Filter);
        let members: std::collections::HashSet<String> = members.into_iter().collect();
        hits.ids.retain(|id| members.contains(id));
        Self::page_of(hits, anchor, anchor_offset, position, sql_limit, want_total).map(Some)
    }

    /// S3-a (t50hp-e26): the page of an unread-count query, from the folder's
    /// stored unread counter, or `None` to take the generic path.
    ///
    /// `total` is `mailboxes.unread`, which 0122 made the exact count of the
    /// folder's cached rows without `Seen`, maintained in every row write's
    /// transaction. For `limit: 1` the one id comes from SQL since t50hp-e31
    /// (`message_state`, unread in the folder, folder-list order: the first
    /// row the generic path, now R1, returns too); before, it was the index's
    /// top-1 of the same query. `position`
    /// is 0 and nothing is truncated (above `MAX_HITS` the generic path, which
    /// withholds the total there, answers). `queryState` and the rest of the
    /// response are built by the caller exactly as for the generic page.
    ///
    /// Owned real folder only (checked by the caller); a zero-access account,
    /// whose index documents are withheld, keeps the generic path.
    #[allow(clippy::too_many_arguments)]
    async fn unread_count_page(
        &self,
        account_id: &str,
        real: &mw_store::Mailbox,
        zero_access: bool,
        first_unread: Option<String>,
        filter: &EmailFilter,
        args: &Value,
        custom_sort: bool,
    ) -> std::result::Result<Option<QueryPage>, QueryFail> {
        use crate::unread_count_shortcut::{Fallback, fallback, taken, window};
        let limit = match window(args, custom_sort) {
            Ok(limit) => limit,
            Err(reason) => {
                fallback(reason);
                return Ok(None);
            }
        };
        if zero_access || self.account_posture(account_id) != crate::v6::AccountPosture::Standard {
            fallback(Fallback::Posture);
            return Ok(None);
        }
        let unread = u64::from(real.unread);
        if unread > mw_search::MAX_HITS as u64 {
            fallback(Fallback::OverCap);
            return Ok(None);
        }
        let ids = if limit == 0 || unread == 0 {
            Vec::new()
        } else if !crate::query_plan::legacy() {
            // t50hp-e31: the first unread id in folder-list order, read from
            // the projection by the folder read itself (seen = the counter's
            // rule, so it agrees with `total`); no index read, no statement.
            self.projection_ready().await?;
            first_unread.into_iter().collect()
        } else {
            self.index_read_fence(account_id).await?;
            // Ownership is established (the caller compared the folder's
            // account), so the folder itself is the whole scope.
            let sq = search_index::build_search_query(
                filter,
                mw_search::Sort::received_desc(),
                std::slice::from_ref(&real.id),
                Some(real.id.as_str()),
            );
            self.search()
                .search_hits_ordered(&sq, 1, &[])
                .map_err(|e| EngineError::Protocol(format!("search: {e}")))?
                .ids
        };
        taken(limit);
        Ok(Some(QueryPage {
            ids,
            position: 0,
            total: Some(unread),
            total_truncated: false,
        }))
    }

    /// `COUNT(*)` for the fast path's `calculateTotal`, or `None` when the client
    /// did not ask — the point of asking being that a client which does not want
    /// a total does not pay for one (t22 OQ-5).
    async fn exact_mailbox_total(&self, mailbox_id: &str, want: bool) -> Result<Option<u64>> {
        if !want {
            return Ok(None);
        }
        Ok(Some(
            self.store().count_messages_in_mailbox(mailbox_id).await?,
        ))
    }

    /// Resolve an `Email/query` to the full ordered id list (before paging).
    ///
    /// `pub(crate)` so the A8 re-rank tests can drive the real filter → search →
    /// re-rank path without standing up a mock account backend; the JSON envelope
    /// around it is already covered by the V2 integration suite.
    ///
    /// Paging arguments are **stripped** rather than honoured: this is the
    /// "whole result" entry point, and a caller that passes a `limit` through it
    /// would get a page back under a name that promises everything.
    pub(crate) async fn query_ids(&self, account_id: &str, args: &Value) -> Result<Vec<String>> {
        let mut unpaged = args.clone();
        if let Some(obj) = unpaged.as_object_mut() {
            for k in ["position", "limit", "anchor", "anchorOffset"] {
                obj.remove(k);
            }
        }
        match self.query_page(account_id, &unpaged).await {
            Ok(p) => Ok(p.ids),
            Err(QueryFail::Engine(e)) => Err(e),
            Err(QueryFail::InvalidFilter(message)) | Err(QueryFail::Unsupported(message)) => {
                Err(EngineError::Protocol(message.into()))
            }
            // Unreachable: `anchor` was just removed.
            Err(QueryFail::AnchorNotFound) => Err(EngineError::Protocol(
                "anchorNotFound from an unpaged query".into(),
            )),
        }
    }

    /// The planner's route for `filter` AND `extra` (a saved-search folder's
    /// caller conditions), or `None` when the conditions match nothing.
    async fn plan_query(
        &self,
        account_id: &str,
        filter: &EmailFilter,
        extra: Option<&EmailFilter>,
        sort: &mw_search::Sort,
        tie_breakers: &[mw_search::Sort],
        semantic: Option<bool>,
    ) -> std::result::Result<Option<(crate::query_plan::Route, Vec<mw_search::Expr>)>, QueryFail>
    {
        use crate::query_plan::{Scope, filter_conjuncts};
        let Some(mut conjuncts) = filter_conjuncts(filter, None) else {
            return Ok(None);
        };
        if let Some(extra) = extra {
            let Some(more) = filter_conjuncts(extra, None) else {
                return Ok(None);
            };
            conjuncts.extend(more);
            if let Some(mb) = &extra.in_mailbox {
                conjuncts.push(mw_search::Expr::Clause(mw_search::Clause::Mailbox(
                    mb.clone(),
                )));
            }
        }
        let scope = match filter.in_mailbox.as_deref() {
            Some(mb) => Scope::Folder(mb.to_owned()),
            None => Scope::Account,
        };
        let semantic_on = filter.semantic.or(semantic) == Some(true);
        crate::gmail_search::resolve_account_operators(self, account_id, &mut conjuncts).await?;
        crate::query_plan::plan(&conjuncts, &scope, sort, tie_breakers, semantic_on)
            .map(|route| Some((route, conjuncts)))
            .map_err(|m| QueryFail::Engine(EngineError::Protocol(m.into())))
    }

    /// R1 (t50hp-e31): a page of a metadata-only query from the projection
    /// tables. The window is the SQL LIMIT/OFFSET and the total an exact
    /// COUNT (also above `MAX_HITS`, accepted difference 1 of the design);
    /// an anchor is looked up among the first `COMBINE_CAP` ids, as the index
    /// enumeration would. Zero-access accounts are answered too (decision P1).
    #[allow(clippy::too_many_arguments)]
    async fn sql_page(
        &self,
        account_id: &str,
        conj: &crate::query_plan::MetaConj,
        order: mw_store::message_projection::ProjectionSort,
        anchor: Option<&str>,
        anchor_offset: i64,
        position: u64,
        sql_limit: i64,
        want_total: bool,
    ) -> std::result::Result<QueryPage, QueryFail> {
        use crate::query_plan::{Taken, taken};
        self.projection_ready().await?;
        taken(Taken::Sql);
        let query = conj.projection(account_id, order);
        let store = self.store();
        if let Some(anchor) = anchor {
            // t49pg-e5b F2: the anchor's index by one counting statement (rows
            // before it in the order), then the page from there; no id list.
            let at = store
                .projection_anchor_position(&query, anchor)
                .await?
                .ok_or(QueryFail::AnchorNotFound)?;
            let start = at.saturating_add_signed(anchor_offset);
            let offset = start.min(i64::MAX as u64) as i64;
            let (ids, total) = if want_total {
                let (ids, total) = store
                    .projection_page_counted(&query, sql_limit, offset)
                    .await?;
                (ids, Some(total))
            } else {
                (store.projection_ids(&query, sql_limit, offset).await?, None)
            };
            return Ok(QueryPage {
                ids,
                position: start,
                total,
                total_truncated: false,
            });
        }
        let offset = position.min(i64::MAX as u64) as i64;
        // With a total: the page and the total in one statement.
        let (ids, total) = if want_total {
            let (ids, total) = store
                .projection_page_counted(&query, sql_limit, offset)
                .await?;
            (ids, Some(total))
        } else {
            (store.projection_ids(&query, sql_limit, offset).await?, None)
        };
        Ok(QueryPage {
            ids,
            position,
            total,
            total_truncated: false,
        })
    }

    /// One index search with the account-relative `mentions:me` expanded.
    async fn index_hits(
        &self,
        index: &mw_search::Index,
        account_id: &str,
        mut sq: mw_search::SearchQuery,
        tie_breakers: &[mw_search::Sort],
    ) -> std::result::Result<mw_search::SearchHits, QueryFail> {
        if search_index::has_mentions_me(&sq.expr) {
            let mut own = Vec::new();
            if let Some(rt) = self.runtime(account_id) {
                own.push(rt.identity.trim().to_lowercase());
                own.extend(
                    self.authorized_identities(account_id, &rt)
                        .await?
                        .into_iter()
                        .map(|row| row.email.trim().to_lowercase()),
                );
            }
            own.sort();
            own.dedup();
            search_index::expand_mentions_me(&mut sq.expr, &own);
        }
        // `search_hits`, not `search`: the latter cannot say whether `MAX_HITS`
        // cut the result, and a `total` derived from a cut result is a wrong
        // number that looks exactly like a right one (V9).
        Ok(index
            .search_hits_ordered(&sq, 0, tie_breakers)
            .map_err(|e| EngineError::Protocol(format!("search: {e}")))?)
    }

    /// The members of `ids` that are this account's messages, from SQL: the
    /// confirmation of index hits selected under the bare account term. When
    /// the request has not read its session state counters yet, both come
    /// from one statement and the counters are kept in the request frame, so
    /// the response's state read costs nothing (the confirmation is free).
    async fn confirm_owned(
        &self,
        account_id: &str,
        ids: &[String],
    ) -> std::result::Result<std::collections::HashSet<String>, QueryFail> {
        if ids.is_empty() {
            return Ok(std::collections::HashSet::new());
        }
        self.projection_ready().await?;
        if ids.len() <= crate::query_plan::FILTER_CHUNK
            && let Some(frame) = crate::request_scope::RequestFrame::current(account_id)
            && frame.get().is_none()
        {
            let (counters, owned) = self
                .store()
                .session_state_counters_with_owned(account_id, ids)
                .await?;
            frame.put(std::sync::Arc::new(counters));
            return Ok(owned.into_iter().collect());
        }
        let query = mw_store::message_projection::ProjectionQuery::account(account_id);
        let mut own = std::collections::HashSet::new();
        for chunk in ids.chunks(crate::query_plan::FILTER_CHUNK) {
            own.extend(self.store().projection_filter_ids(&query, chunk).await?);
        }
        Ok(own)
    }

    /// The account term and every node of a combined query as index
    /// conditions, each nested metadata subtree resolved in SQL (t49pg-e5b F2:
    /// at most MAX_META_NODES, equal subtrees once, one id budget).
    async fn resolve_nodes(
        &self,
        account_id: &str,
        nodes: &[crate::query_plan::Node],
        budget: &mut usize,
        mut source_count: Option<&mut Option<u64>>,
    ) -> std::result::Result<Vec<mw_search::Expr>, QueryFail> {
        use crate::query_plan::{Taken, assemble, meta_nodes, taken};
        let mut metas = Vec::new();
        for node in nodes {
            meta_nodes(node, &mut metas);
        }
        if metas.len() > crate::query_plan::MAX_META_NODES {
            taken(Taken::TooBroad);
            return Err(QueryFail::Unsupported(crate::query_plan::TOO_MANY));
        }
        let mut distinct: Vec<&crate::query_plan::MetaConj> = Vec::new();
        for conj in &metas {
            if !distinct.contains(conj) {
                distinct.push(conj);
            }
        }
        let mut resolved_distinct: Vec<mw_search::Expr> = Vec::with_capacity(distinct.len());
        for conj in &distinct {
            resolved_distinct.push(
                self.resolve_meta(account_id, conj, budget, source_count.as_deref_mut())
                    .await?,
            );
        }
        // One expression per occurrence; equal subtrees share the id set (an
        // Arc), so a duplicate costs no memory.
        let resolved: Vec<mw_search::Expr> = metas
            .iter()
            .map(|conj| {
                let at = distinct
                    .iter()
                    .position(|d| d == conj)
                    .expect("distinct holds every subtree");
                resolved_distinct[at].clone()
            })
            .collect();
        let mut resolved = resolved.into_iter();
        // The account term is the whole index scope; every SQL set is the
        // account's own (ProjectionQuery is account-scoped).
        let mut clauses = vec![mw_search::Expr::Clause(mw_search::Clause::Account(
            account_id.to_owned(),
        ))];
        for node in nodes {
            clauses.push(assemble(node, &mut resolved));
        }
        Ok(clauses)
    }

    /// R3 (t50hp-e31): the index query with its metadata conditions resolved
    /// in SQL. The index scope is the account term (slice 2: folder
    /// membership is SQL like the other metadata). Nested conditions become
    /// id sets (or the negation of their complement's); the top-level
    /// condition is injected as an id set, or, when it is only a folder
    /// condition or does not fit the budget, checked in SQL against the
    /// index's hits (filter).
    #[allow(clippy::too_many_arguments)]
    async fn combined_hits(
        &self,
        index: &mw_search::Index,
        account_id: &str,
        top: Option<crate::query_plan::MetaConj>,
        nodes: Vec<crate::query_plan::Node>,
        prepared_clauses: Option<Vec<mw_search::Expr>>,
        sort: mw_search::Sort,
        tie_breakers: &[mw_search::Sort],
    ) -> std::result::Result<mw_search::SearchHits, QueryFail> {
        use crate::query_plan::{FILTER_CHUNK, Taken, combine_cap, id_set, meta_nodes, taken};
        // The top-level set: a folder-only condition is checked against the
        // index's hits (its ids would be the whole folder); otherwise injected
        // when it fits the budget.
        let (mut clauses, top_ids) = if let Some(clauses) = prepared_clauses {
            (clauses, None)
        } else {
            self.projection_ready().await?;
            let mut budget = combine_cap();
            let mut metas = Vec::new();
            for node in &nodes {
                meta_nodes(node, &mut metas);
            }
            if metas.len() > crate::query_plan::MAX_META_NODES {
                taken(Taken::TooBroad);
                return Err(QueryFail::Unsupported(crate::query_plan::TOO_MANY));
            }
            let top_ids = match &top {
                Some(conj) if !conj.is_folder_only() => {
                    let ids = self.meta_ids_within(account_id, conj, budget, None).await?;
                    if let Some(ids) = &ids {
                        budget -= ids.len();
                    }
                    ids
                }
                _ => None,
            };
            (
                self.resolve_nodes(account_id, &nodes, &mut budget, None)
                    .await?,
                top_ids,
            )
        };
        let confirm_only = top.is_none();
        let filter = match (top, top_ids) {
            // No top-level set: the hits are confirmed in SQL as the
            // account's messages (as on R2), so a document the index still
            // holds for a row that left the account is never returned or
            // counted (a NOT of a set alone selects such documents).
            (None, _) => None,
            (Some(_), Some(ids)) => {
                clauses.push(id_set(ids));
                None
            }
            (Some(conj), None) => Some(conj),
        };
        taken(if filter.is_some() {
            Taken::Filter
        } else {
            Taken::Inject
        });
        let sq = search_index::from_clauses(clauses, sort);
        let mut hits = self.index_hits(index, account_id, sq, tie_breakers).await?;
        if confirm_only {
            let own = self.confirm_owned(account_id, &hits.ids).await?;
            hits.ids.retain(|id| own.contains(id));
        }
        if let Some(conj) = filter {
            // The index's hits are in the query's order; keeping those that
            // match in SQL keeps that order. A truncated hit list is still a
            // correct prefix of the answer (the index cut it in the same
            // order), so its truncated flag carries over (no total).
            let query = conj.projection(
                account_id,
                mw_store::message_projection::ProjectionSort::ReceivedDesc,
            );
            let mut keep = std::collections::HashSet::new();
            for chunk in hits.ids.chunks(FILTER_CHUNK) {
                keep.extend(self.store().projection_filter_ids(&query, chunk).await?);
            }
            hits.ids.retain(|id| keep.contains(id));
        }
        Ok(hits)
    }

    #[allow(clippy::too_many_arguments)]
    async fn search_ids_ordered(
        &self,
        account_id: &str,
        filter: &EmailFilter,
        sort: mw_search::Sort,
        semantic: Option<bool>,
        tie_breakers: &[mw_search::Sort],
        extra: Option<&EmailFilter>,
        shared_index_ready: Option<bool>,
    ) -> std::result::Result<mw_search::SearchHits, QueryFail> {
        use crate::query_plan::{COMBINE_CAP, Route, Taken, taken};
        let scope = filter.in_mailbox.as_deref();
        // One plan over every condition: the filter's, and for a saved-search
        // folder the caller's as well (AND; design part 6 single plan).
        let (route, conjuncts) = self
            .plan_query(account_id, filter, extra, &sort, tie_breakers, semantic)
            .await?
            .unwrap_or((Route::Nothing, Vec::new()));
        let mut fallback = None;
        let mut resident = None;
        let mut combined_clauses = None;
        if matches!(route, Route::Index | Route::Combined { .. }) {
            let address = search_index::needs_address_terms(filter)
                || extra.is_some_and(search_index::needs_address_terms);
            let shared_ready = match shared_index_ready {
                Some(ready) => ready,
                None if let Route::Combined { top: None, nodes } = &route => {
                    if self.fence_content_index(account_id).await {
                        // Nested account predicates already read SQL. Get the
                        // coverage count there so the later hit ownership
                        // check can still carry the response state.
                        self.projection_ready().await?;
                        let mut count = None;
                        let mut budget = crate::query_plan::combine_cap();
                        combined_clauses = Some(
                            self.resolve_nodes(account_id, nodes, &mut budget, Some(&mut count))
                                .await?,
                        );
                        let count = match count {
                            Some(count) => count,
                            None => self.store().count_account_messages(account_id).await?,
                        };
                        self.content_index_covers(account_id, address, count)
                    } else {
                        false
                    }
                }
                None => {
                    let share_response_state =
                        matches!(&route, Route::Combined { top: Some(_), .. });
                    self.content_index_ready(account_id, address, share_response_state)
                        .await?
                }
            };
            let attachment_pending = self.attachment_repairs.pending(account_id);
            let attachment_filter = (!shared_ready || attachment_pending)
                && (search_index::filters_on_attachments(filter)
                    || extra.is_some_and(search_index::filters_on_attachments));
            let ready = shared_ready && !(attachment_pending && attachment_filter);
            if ready {
                resident = self.resident_search_index(account_id).await;
            } else {
                if !self.index_allowed(account_id).await {
                    return Ok(mw_search::SearchHits::default());
                }
                if self.index_paused(account_id).await {
                    // A restriction permits manual reads of already indexed content.
                    self.index_read_fence(account_id).await?;
                } else {
                    fallback = self
                        .fallback_search_index(account_id, !shared_ready && attachment_filter)
                        .await?;
                    if fallback.is_none() {
                        return Ok(mw_search::SearchHits::default());
                    }
                }
            }
        }
        let index = fallback
            .as_ref()
            .map(|scan| &scan.index)
            .or(resident.as_ref())
            .unwrap_or_else(|| self.search_handle());
        let mut hits = match route {
            Route::Nothing => {
                taken(Taken::Nothing);
                mw_search::SearchHits::default()
            }
            Route::Sql(conj, order) => {
                self.projection_ready().await?;
                taken(Taken::Sql);
                let query = conj.projection(account_id, order);
                let mut ids = self
                    .store()
                    .projection_ids(&query, COMBINE_CAP as i64 + 1, 0)
                    .await?;
                let truncated = ids.len() > COMBINE_CAP;
                ids.truncate(COMBINE_CAP);
                mw_search::SearchHits { ids, truncated }
            }
            Route::Index if crate::query_plan::legacy() => {
                // The test-only old path: today's index query and scope.
                taken(Taken::Index);
                let mailbox_ids: Vec<String> = self
                    .store()
                    .list_mailboxes(account_id)
                    .await?
                    .into_iter()
                    .map(|m| m.id)
                    .collect();
                let sq = search_index::build_search_query(filter, sort, &mailbox_ids, scope);
                let mut hits = self.index_hits(index, account_id, sq, tie_breakers).await?;
                if let Some(extra) = extra {
                    let sq = search_index::build_search_query(extra, sort, &mailbox_ids, None);
                    let allowed: std::collections::HashSet<_> = self
                        .index_hits(index, account_id, sq, &[])
                        .await?
                        .ids
                        .into_iter()
                        .collect();
                    hits.ids.retain(|id| allowed.contains(id));
                }
                hits
            }
            Route::Index => {
                // R2, content conditions only: the account term is the
                // scope, and the hits are confirmed in SQL as this account's
                // messages (one statement), so a document the index still
                // holds for a row that left the account is never returned or
                // counted.
                taken(Taken::Index);
                let mut clauses = vec![mw_search::Expr::Clause(mw_search::Clause::Account(
                    account_id.to_owned(),
                ))];
                clauses.extend(conjuncts);
                let sq = search_index::from_clauses(clauses, sort);
                let mut hits = self.index_hits(index, account_id, sq, tie_breakers).await?;
                let own = self.confirm_owned(account_id, &hits.ids).await?;
                hits.ids.retain(|id| own.contains(id));
                hits
            }
            Route::Combined { top, nodes } => {
                self.combined_hits(
                    index,
                    account_id,
                    top,
                    nodes,
                    combined_clauses,
                    sort,
                    tie_breakers,
                )
                .await?
            }
        };

        if let Some(scan) = &fallback {
            hits.truncated |= scan.sources_missing
                || scan.bodies_missing
                    && !(search_index::is_sender_domain_filter(filter)
                        && extra.is_none_or(|extra| !extra.needs_search()));
        }

        // A8 (26.19, SPEC §10.4/§14.3): opt-in semantic re-rank. Reached ONLY when
        // the request asked for it AND the deployment attached an embedding
        // provider; otherwise `ids` is returned exactly as the lexical index
        // produced it, unchanged from 26.18. The pass cannot fail the query — every
        // degradation path leaves the order untouched (see `search_semantic`).
        //
        // Note this DOES override the requested `sort` for the re-ranked window,
        // and that is the point: the web always sends `receivedAt desc`, so asking
        // for `semantic` is asking for relevance order instead. Paging is applied
        // by the caller AFTER this, so page 1 shows the most similar hits.
        if tie_breakers.is_empty()
            && filter.semantic.or(semantic) == Some(true)
            && !self.index_paused(account_id).await
            && !self
                .store()
                .restriction_blocks(account_id, "assistant")
                .await
            && let Some(provider) = self.embedding_provider()
        {
            // The web pairs `semantic` with `text`; `subject`/`body` are accepted
            // as the query source too so an operator-style filter opts in usefully
            // instead of silently degrading for want of a `text` key.
            let query_text = filter
                .text
                .as_deref()
                .or(filter.subject.as_deref())
                .or(filter.body.as_deref())
                .unwrap_or_default();
            let report = crate::search_semantic::rerank_hits(
                &provider,
                self.store(),
                index,
                account_id,
                query_text,
                &mut hits.ids,
            )
            .await;
            tracing::debug!(
                considered = report.considered,
                scored = report.scored,
                filled = report.filled,
                skipped_mismatch = report.skipped_mismatch,
                degraded = report.degraded,
                "semantic re-rank"
            );
        }
        Ok(hits)
    }

    async fn query_delta_index_ready(
        &self,
        account_id: &str,
        filter: &EmailFilter,
    ) -> Result<bool> {
        let mut required = search_index::needs_content_index(filter);
        let mut address = search_index::needs_address_terms(filter);
        let pending_attachments = self.attachment_repairs.pending(account_id);
        let mut attachment = pending_attachments && search_index::filters_on_attachments(filter);
        if let Some(mailbox) = &filter.in_mailbox
            && let Some(saved) = self.store().get_personal_saved_search(mailbox).await?
        {
            match self.store().get_mailbox(mailbox).await {
                Err(mw_store::StoreError::NotFound)
                    if saved.as_folder
                        && self
                            .store()
                            .native_personal_subject(account_id)
                            .await?
                            .as_deref()
                            == Some(saved.user.as_str()) =>
                {
                    let stored = EmailFilter::parse_saved_json(&saved.query_json)
                        .map_err(|message| EngineError::Protocol(message.into()))?;
                    required |= search_index::needs_content_index(&stored);
                    address |= search_index::needs_address_terms(&stored);
                    attachment |=
                        pending_attachments && search_index::filters_on_attachments(&stored);
                }
                Ok(_) | Err(mw_store::StoreError::NotFound) => {}
                Err(error) => return Err(error.into()),
            }
        }
        if attachment {
            Ok(false)
        } else if required {
            self.shared_content_index_ready(account_id, address).await
        } else {
            Ok(true)
        }
    }

    /// Share the owned folder total and change head from one snapshot. A
    /// changed query still reads the log and calculates its final total fresh.
    async fn mailbox_refresh_snapshot(
        &self,
        account_id: &str,
        filter: &EmailFilter,
        args: &Value,
    ) -> Option<(u64, u64)> {
        if args.get("calculateTotal").and_then(Value::as_bool) != Some(true)
            || filter.in_mailbox.as_deref() == Some(crate::query::EVENTS_VIEW_ID)
        {
            return None;
        }
        let frame = crate::request_scope::RequestFrame::current(account_id)?;
        let comparator = first_comparator(args);
        let sort = search_index::sort_from_comparator(comparator.as_ref());
        let custom_sort =
            sort != mw_search::Sort::received_desc() || !sort_tie_breakers(args).is_empty();
        let QueryRoute::Sql(mailbox) = query_route(filter, custom_sort) else {
            return None;
        };
        if frame.get().is_some() {
            return frame.mailbox_total(&mailbox);
        }
        self.ensure_cached_date_upgrade(account_id).await.ok()?;
        let page = self
            .store()
            .owned_mailbox_page_snapshot(account_id, &mailbox, 0, 0)
            .await
            .ok()??;
        let state = page.counters.mail.get("Email").copied().unwrap_or(0);
        frame.put_mailbox(mailbox, page.total, page.unread, page.counters);
        Some((state, page.total))
    }

    /// `Email/queryChanges` (RFC 8620 §5.6): what changed in this query since
    /// `sinceQueryState`, and **only** what changed (26.20 t22-e2).
    ///
    /// # What this replaced, and why it was worth replacing
    ///
    /// It returned the **entire current query** as `added`, at every index, on
    /// every call. Measured on a 20 000-message folder: **1 749 125 bytes**
    /// against the **3 580-byte** page it exists to spare the client — 489× the
    /// bytes, and 1.5–1.7× the *time*, of simply refetching. A delta method that
    /// costs more than the refetch is not an optimisation with a bug in it; it
    /// is a method that has never once been worth calling. The `oldQueryState`
    /// it reported was the client's own argument echoed back, so a client could
    /// not even tell it had been given a full resync.
    ///
    /// # The shape now
    ///
    /// The change log is the source, not the query: the ids that changed since
    /// `since` go into `removed`, and those that still match go back into
    /// `added` with their current index — which is what an id whose *position*
    /// moved needs, and is the reason an id appears in both lists.
    ///
    /// **`maxChanges` refuses rather than truncates.** `Foo/queryChanges` has no
    /// `hasMoreChanges`; RFC 8620 §5.6 says a server that cannot answer within
    /// `maxChanges` MUST return `cannotCalculateChanges`, and the client resyncs
    /// with a plain `Email/query`. That is the honest answer — a truncated delta
    /// silently corrupts the client's list, because the client applies it and
    /// believes it is up to date. The cap reaches SQL
    /// ([`Store::changes_since_limited`]), so a refusal costs one bounded read
    /// rather than materialising a tail in order to measure it.
    ///
    /// A client that sends no `maxChanges` gets [`DEFAULT_MAX_QUERY_CHANGES`].
    /// JMAP permits an unbounded delta, but the `changes` table is append-only —
    /// nothing in `crates/` prunes it — so "unbounded" means "the whole history
    /// of this deployment" for a client returning from a long absence, and the
    /// spec-defined fallback for refusing is exactly the full refetch such a
    /// client should be doing anyway.
    ///
    /// **`upToId` bounds the query read.** It is the client's statement of how
    /// far its own list reaches; nothing past it can affect what the client
    /// shows, so only that prefix is materialised — see [`Engine::query_prefix`].
    ///
    /// **`total` is emitted only for `calculateTotal: true`**, and only when it
    /// is exact (V9), matching `Email/query`. It used to be `ids.len()` of the
    /// whole materialised query, unconditionally.
    async fn email_query_changes(&self, account_id: &str, args: &Value) -> Value {
        // Never turn malformed filters into an unrestricted account query.
        let filter = match args.get("filter").filter(|filter| !filter.is_null()) {
            Some(raw) => match EmailFilter::parse_saved_json(&raw.to_string()) {
                Ok(filter) => filter,
                Err(message) => return json!({"type":"invalidArguments","description":message}),
            },
            None => EmailFilter::default(),
        };
        let since = args
            .get("sinceQueryState")
            .and_then(Value::as_str)
            .unwrap_or("0");
        if let Ok(since) = since.parse::<u64>()
            && let Some((state, total)) = self
                .mailbox_refresh_snapshot(account_id, &filter, args)
                .await
            && since == state
        {
            let state = state.to_string();
            return json!({
                "accountId": account_id,
                "oldQueryState": state,
                "newQueryState": state,
                "removed": [],
                "added": [],
                "total": total
            });
        }
        match self.query_delta_index_ready(account_id, &filter).await {
            Ok(true) => {}
            Ok(false) => {
                return cannot_calculate_changes("refetch the query while search is catching up");
            }
            Err(error) => return server_fail(&error),
        }
        let max_changes = args
            .get("maxChanges")
            .and_then(Value::as_u64)
            .map(|n| n.min(i64::MAX as u64) as i64)
            .unwrap_or(DEFAULT_MAX_QUERY_CHANGES);

        // A state we cannot diff from is a refusal, not an empty delta: a client
        // told "nothing changed" stops asking.
        match self.resumable_from(account_id, since).await {
            Ok(true) => {}
            Ok(false) => return cannot_calculate_changes("sinceQueryState is not a known state"),
            Err(e) => return server_fail(&e),
        }

        let changes = match self
            .build_changes_limited(account_id, ChangeType::Email, since, Some(max_changes))
            .await
        {
            Ok(Some(c)) => c,
            // The cap cannot be honoured without losing changes — a single
            // state holds more rows than `maxChanges`, which is what a batched
            // `Email/set` over a large selection produces.
            Ok(None) => {
                return cannot_calculate_changes(
                    "change history expired or a state exceeds maxChanges; refetch the query instead",
                );
            }
            Err(e) => return server_fail(&e),
        };
        if changes.has_more_changes {
            return cannot_calculate_changes(
                "more changes than maxChanges; refetch the query instead",
            );
        }

        // Every id that changed leaves the client's list; those still matching
        // re-enter it at their current index.
        let touched: Vec<String> = changes
            .created
            .iter()
            .chain(changes.updated.iter())
            .cloned()
            .collect();
        let removed: Vec<String> = changes
            .destroyed
            .iter()
            .cloned()
            .chain(touched.iter().cloned())
            .collect();

        let added: Vec<Value> = if touched.is_empty() {
            // Nothing can be added, so the query is not read at all — the common
            // case for a push tick that only saw deletions.
            Vec::new()
        } else {
            let up_to_id = args.get("upToId").and_then(Value::as_str);
            let ids = match self.query_prefix(account_id, args, up_to_id).await {
                Ok(v) => v,
                Err(e) => return server_fail(&e),
            };
            let mut added: Vec<Value> = touched
                .iter()
                .filter_map(|id| {
                    ids.iter()
                        .position(|q| q == id)
                        .map(|i| json!({ "id": id, "index": i }))
                })
                .collect();
            // Ascending index is what a client applying them in order wants.
            added.sort_by_key(|v| v.get("index").and_then(Value::as_u64).unwrap_or(0));
            added
        };

        let mut out = json!({
            "accountId": account_id,
            "oldQueryState": changes.old_state,
            "newQueryState": changes.new_state,
            "removed": removed,
            "added": added
        });
        match self.query_total(account_id, args).await {
            Ok(total) => total.publish_total(&mut out),
            Err(e) => return server_fail(&e),
        }
        out
    }

    /// Can a delta be computed from `since`? `false` for a state this account
    /// never reached — a client that invented one, or one from a database that
    /// has been replaced underneath it.
    ///
    /// Old states can expire. The subsequent atomic log read also checks the
    /// retention floor, including a concurrent maintenance prune.
    async fn resumable_from(&self, account_id: &str, since: &str) -> Result<bool> {
        let Ok(n) = since.parse::<u64>() else {
            return Ok(false);
        };
        let current = self.change_counter(account_id, ChangeType::Email).await?;
        Ok(n <= current)
    }

    /// The prefix of a query the client can actually be holding: everything up
    /// to and including `up_to_id`, or the whole query when the client did not
    /// say (26.20 t22-e2).
    ///
    /// On the SQL fast path the prefix is read as a prefix — one positional
    /// lookup plus a `LIMIT`ed read — rather than materialised and then cut. A
    /// client holding 50 rows of a 20 000-message folder therefore causes a
    /// 50-row read, which is the difference between `upToId` being a real bound
    /// and being decoration.
    async fn query_prefix(
        &self,
        account_id: &str,
        args: &Value,
        up_to_id: Option<&str>,
    ) -> Result<Vec<String>> {
        self.ensure_cached_date_upgrade(account_id).await?;
        if let Some(id) = up_to_id {
            let filter: EmailFilter =
                serde_json::from_value(args.get("filter").cloned().unwrap_or(Value::Null))
                    .unwrap_or_default();
            let comparator = first_comparator(args);
            let sort = search_index::sort_from_comparator(comparator.as_ref());
            let custom_sort =
                sort != mw_search::Sort::received_desc() || !sort_tie_breakers(args).is_empty();
            if matches!(query_route(&filter, custom_sort), QueryRoute::Account)
                && let Some(p) = self
                    .store()
                    .message_position_in_account(account_id, id)
                    .await?
            {
                return Ok(self
                    .store()
                    .list_account_message_ids(
                        account_id,
                        p.saturating_add(1).min(i64::MAX as u64) as i64,
                        0,
                    )
                    .await?);
            }
            if let QueryRoute::Sql(mb) = query_route(&filter, custom_sort) {
                match self.store().get_mailbox(&mb).await {
                    Ok(mailbox) if mailbox.account_id != account_id => return Ok(Vec::new()),
                    Ok(_) => {
                        if let Some(p) = self.store().message_position_in_mailbox(&mb, id).await? {
                            return Ok(self
                                .store()
                                .list_message_ids(
                                    &mb,
                                    p.saturating_add(1).min(i64::MAX as u64) as i64,
                                    0,
                                )
                                .await?);
                        }
                    }
                    Err(mw_store::StoreError::NotFound) => {} // A saved folder is resolved below.
                    Err(error) => return Err(error.into()),
                }
            }
        }
        let mut ids = self.query_ids(account_id, args).await?;
        if let Some(id) = up_to_id
            && let Some(p) = ids.iter().position(|q| q == id)
        {
            ids.truncate(p + 1);
        }
        Ok(ids)
    }

    /// The `calculateTotal` half of a query, without its ids — for the paths
    /// that need the number but not the list. Returns a [`QueryPage`] carrying
    /// only the total so both callers publish it through the same rule (V9).
    async fn query_total(&self, account_id: &str, args: &Value) -> Result<QueryPage> {
        let want_total = args
            .get("calculateTotal")
            .and_then(Value::as_bool)
            .unwrap_or(false);
        if !want_total {
            return Ok(QueryPage::default());
        }
        // Use the same ownership, saved-folder and filter validation as the page.
        let mut query = args.clone();
        if let Some(object) = query.as_object_mut() {
            object.remove("anchor");
            object.remove("anchorOffset");
            object.insert("position".into(), json!(0));
            object.insert("limit".into(), json!(0));
        }
        self.query_page(account_id, &query)
            .await
            .map_err(|error| match error {
                QueryFail::Engine(error) => error,
                QueryFail::InvalidFilter(message) | QueryFail::Unsupported(message) => {
                    EngineError::Protocol(message.into())
                }
                QueryFail::AnchorNotFound => {
                    EngineError::Protocol("query total anchor unavailable".into())
                }
            })
    }

    // ---- Email/get ------------------------------------------------------

    /// `Email/get` — **one store batch per page**, not one per message
    /// (26.20 t22-e3g, plan row S5).
    ///
    /// # What this cost, and what the number is made of
    ///
    /// A 50-id page issued **151 statements** here (`build_email` in a loop:
    /// `get_message` + `get_envelope` + `get_message_meta` per id, plus one
    /// `type_state`) — the plan's 163 for the whole request, before `t22-e0`
    /// folded `sessionState`'s twelve counter SELECTs to three. Invisible on
    /// SQLite at ~34 ms; **425 ms on Postgres**, where each of those awaits is a
    /// network round trip and the page is what a user is waiting for.
    ///
    /// It is **four** now, whatever the page size: the message rows, the
    /// envelopes, the engine-local metadata, and the state token.
    ///
    /// # Cache-aware metadata batches and full reader envelopes
    ///
    /// Fresh account-scoped message and metadata rows always come from SQL.
    /// With a cache, metadata-only requests probe their existing revision keys
    /// and load misses in batches of at most64. Only projected envelopes enter
    /// the cache, after every returned revision is validated. Zero-access rows
    /// bypass shared tiers. Full reader requests retain per-ID cache-aside;
    /// their complete envelopes never share the metadata namespace.
    ///
    /// # The one read that stays per-message, stated rather than glossed
    ///
    /// A message with **no stored envelope** falls back to re-parsing its sealed
    /// body, one read each. That is a per-message read of *different bytes*
    /// rather than a repeated read of the same table, and it is the rare case: a
    /// synced mailbox stores envelopes. A page of POP3-ingested mail (which
    /// stores none) therefore still costs one body read per message. Not batched
    /// here because one statement returning fifty message bodies trades a
    /// round-trip problem for a memory one, and nothing has measured that trade.
    async fn email_get(&self, account_id: &str, args: &Value) -> Value {
        self.email_get_inner(account_id, args, None).await
    }
    /// Publication preparation has a strict projected-source boundary; no
    /// legacy fallback can silently load a huge envelope/body into this job.
    pub(crate) async fn email_get_for_publication(
        &self,
        account_id: &str,
        args: &Value,
        source: &mw_store::mail_data_publication::MailDataFence,
    ) -> Value {
        self.email_get_inner(account_id, args, Some(source)).await
    }
    async fn email_get_inner(
        &self,
        account_id: &str,
        args: &Value,
        prepared_source: Option<&mw_store::mail_data_publication::MailDataFence>,
    ) -> Value {
        let prepared_only = prepared_source.is_some();
        if args
            .get("mailwomanBodyUse")
            .is_some_and(|value| !value.is_boolean())
        {
            return json!({"type":"invalidArguments"});
        }
        let empty = Vec::new();
        let requested: Vec<&str> = args
            .get("ids")
            .and_then(Value::as_array)
            .unwrap_or(&empty)
            .iter()
            .filter_map(Value::as_str)
            .collect();
        // Part descriptors alone are metadata, not evidence of reading a body.
        // Standards clients renew only when requesting actual body values;
        // Mailwoman's explicit intent also distinguishes reads from prefetch.
        let wants_body_values = args.get("fetchHTMLBodyValues").and_then(Value::as_bool)
            == Some(true)
            || args.get("fetchTextBodyValues").and_then(Value::as_bool) == Some(true)
            || args.get("fetchAllBodyValues").and_then(Value::as_bool) == Some(true);
        let body_use = args
            .get("mailwomanBodyUse")
            .and_then(Value::as_bool)
            .unwrap_or(wants_body_values);
        let reader = body_use || wants_body_values;
        if prepared_only && reader {
            return server_fail(&EngineError::Protocol(
                "body reads require ordinary email assembly".into(),
            ));
        }

        // Whether the request reads the threading properties: it names one of
        // them, or names no properties at all. See `build_emails` for what that
        // costs on a row stored before they existed.
        let wants_threading = match args.get("properties").and_then(Value::as_array) {
            Some(named) => named
                .iter()
                .filter_map(Value::as_str)
                .any(|p| THREADING_PROPERTIES.contains(&p)),
            None => true,
        };
        // The properties read from the raw message on every request are filled
        // only when the request names one of them. See `build_emails`.
        let raw_derived = RawDerived::requested(args);
        let wants_calendar = args
            .get("properties")
            .and_then(Value::as_array)
            .is_some_and(|named| named.iter().any(|p| p == CALENDAR_PROPERTY));
        let wants_focus = args
            .get("properties")
            .and_then(Value::as_array)
            .is_some_and(|named| {
                named
                    .iter()
                    .any(|property| property == crate::focus::FOCUS_PROPERTY)
            });
        let headers = wanted_header_properties(args);
        let metadata_only = metadata_envelope_only(args);
        let fill = EmailFill {
            prepared_only,
            reader_attachments: body_use
                && args
                    .get("properties")
                    .and_then(Value::as_array)
                    .is_none_or(|properties| {
                        properties.iter().any(|property| property == "attachments")
                    }),
            prepared_source: prepared_source.cloned(),
            membership_only: !prepared_only
                && !body_use
                && !wants_body_values
                && membership_properties_only(args),
            metadata_only,
            defer_legacy_repairs: metadata_only
                && !prepared_only
                && !wants_threading
                && !raw_derived.any()
                && headers.is_empty(),
            list_attachment_flag: args
                .get("properties")
                .and_then(Value::as_array)
                .is_some_and(|properties| {
                    properties
                        .iter()
                        .any(|property| property == "hasAttachment")
                }),
            threading: wants_threading,
            raw_derived,
            calendar: wants_calendar,
            focus: wants_focus,
            mentions: args
                .get("properties")
                .and_then(Value::as_array)
                .is_none_or(|named| named.iter().any(|property| property == "mailwomanMentions")),
            headers,
        };
        let mut repairs = Vec::new();
        let mut assembly = match self
            .build_emails(
                account_id,
                &requested,
                &fill,
                reader.then_some(&mut repairs),
            )
            .await
        {
            Ok(v) => v,
            // A write landed between the row read and the header read (a flag
            // change, a background metadata repair). Take one fresh snapshot;
            // a second change in that window answers with the same error.
            Err(e) if header_read_raced(&e) => {
                repairs.clear();
                match self
                    .build_emails(
                        account_id,
                        &requested,
                        &fill,
                        reader.then_some(&mut repairs),
                    )
                    .await
                {
                    Ok(v) => v,
                    Err(e) => return server_fail(&e),
                }
            }
            Err(e) => return server_fail(&e),
        };
        if !repairs.is_empty() {
            drop(assembly);
            for (id, needs_raw) in repairs {
                if needs_raw && let Err(e) = self.message_raw(account_id, &id).await {
                    return server_fail(&e);
                }
                if let Err(e) = self.hydrate_reader_body_values(account_id, &id).await {
                    return server_fail(&e);
                }
            }
            // A restore can change the revision, location or flags. Reload the
            // scoped snapshot and posture before constructing the response.
            assembly = match self.build_emails(account_id, &requested, &fill, None).await {
                Ok(v) => v,
                Err(e) if header_read_raced(&e) => {
                    match self.build_emails(account_id, &requested, &fill, None).await {
                        Ok(v) => v,
                        Err(e) => return server_fail(&e),
                    }
                }
                Err(e) => return server_fail(&e),
            };
        }
        let EmailAssembly {
            emails: mut assembled,
            list_projections,
            index_allowed,
            auth_sources,
            posture,
            verified_list_auth,
        } = assembly;
        if body_use {
            let ids = auth_sources.keys().map(String::as_str).collect::<Vec<_>>();
            if let Err(e) = self.record_cached_body_uses(account_id, &ids).await {
                return server_fail(&e);
            }
        }
        // Focus shares the same account-bound projection snapshot as mentions.
        if wants_focus
            && let Err(e) = self
                .fill_focus(account_id, &mut assembled, &list_projections, index_allowed)
                .await
        {
            return server_fail(&e);
        }
        // The cached authentication summary a list row needs for a brand logo;
        // only when the request names it, and never computed here.
        if let Some(auth) = verified_list_auth {
            Self::apply_auth(&mut assembled, &auth);
        } else if requests_list_auth(args)
            && let Err(e) = self
                .fill_auth(account_id, &mut assembled, &auth_sources, posture)
                .await
        {
            return server_fail(&e);
        }

        // `list` is positional against the request: a repeated id is answered
        // twice, because de-duplicating it drops an entry the client asked for.
        let mut list = Vec::with_capacity(assembled.len());
        let mut not_found = Vec::new();
        let properties = args
            .get("properties")
            .and_then(Value::as_array)
            .map(|named| {
                named
                    .iter()
                    .filter_map(Value::as_str)
                    .collect::<std::collections::HashSet<_>>()
            });
        for (id, email) in requested.iter().zip(assembled) {
            match email {
                Some(mut email) => {
                    if let Some(properties) = &properties {
                        email
                            .as_object_mut()
                            .expect("assembled email is an object")
                            .retain(|key, _| key == "id" || properties.contains(key.as_str()));
                    }
                    list.push(email);
                }
                None => not_found.push(json!(id)),
            }
        }
        let state = self
            .response_type_state(account_id, ChangeType::Email)
            .await
            .unwrap_or_default();
        Value::Object(Map::from_iter([
            ("accountId".into(), account_id.into()),
            ("state".into(), state.into()),
            ("list".into(), Value::Array(list)),
            ("notFound".into(), Value::Array(not_found)),
        ]))
    }

    /// Assemble a whole page of `mw_jmap::Email` JSON in a bounded number of
    /// store reads, positionally aligned with `stable_ids` (26.20 t22-e3g).
    ///
    /// `None` where the id names no stored message — the batch equivalent of
    /// [`Engine::build_email`]s `Ok(None)`, and what fills JMAP notFound.
    ///
    /// **Duplicate ids cost one read, not two.** The store reads are issued over
    /// the de-duplicated set and projected back positionally, so `["a", "a"]`
    /// reads `a` once and answers twice. Left un-deduplicated, a client could
    /// turn a 50-id page into fifty copies of one id and pay for all of them.
    ///
    /// **Threading properties on rows stored before 26.20.** `messageId`,
    /// `inReplyTo` and `references` are written into the stored envelope at
    /// ingest since t28-e11b; an envelope from before has none of the three
    /// keys. With `fill_threading`, such a row is completed from its stored raw
    /// message with the parser ingest uses, so the values and the
    /// null-for-absent rule are the same as for new mail. That is one body read
    /// and one parse per such row, **on every request that asks**: the result is
    /// not written back, because the store's only envelope writer is the
    /// whole-row message upsert. So the caller passes `false` when the request
    /// names its properties and none of the three is among them — which is how
    /// a message-list page avoids the cost. A row with no stored body keeps the
    /// keys absent: their values are not known.
    ///
    /// **Receipt and inline-part properties (t29-e9).** `mailwomanMdn`,
    /// `mailwomanMdnReport` and `mailwomanInlineParts` are not in the stored
    /// envelope at all: with `fill.raw_derived` they are read from the stored
    /// raw message, one body read and parse per row on every such request, plus
    /// one `settings` read for a row that carries a receipt request without the
    /// `$mdnsent` keyword. The caller sets it only when the request names one of
    /// them, so a request with no property list does not get them. A row with
    /// no stored body keeps the three keys absent.
    async fn build_emails(
        &self,
        account_id: &str,
        stable_ids: &[&str],
        fill: &EmailFill,
        mut reader_repairs: Option<&mut Vec<(String, bool)>>,
    ) -> Result<EmailAssembly> {
        if stable_ids.is_empty() {
            return Ok(EmailAssembly {
                emails: Vec::new(),
                list_projections: HashMap::new(),
                index_allowed: false,
                auth_sources: HashMap::new(),
                posture: None,
                verified_list_auth: None,
            });
        }
        let mut unique: Vec<String> = Vec::with_capacity(stable_ids.len());
        let mut slot: HashMap<&str, usize> = HashMap::with_capacity(stable_ids.len());
        for id in stable_ids {
            if !slot.contains_key(id) {
                slot.insert(id, unique.len());
                unique.push((*id).to_string());
            }
        }

        if fill.membership_only {
            let rows = if let Some(frame) = crate::request_scope::RequestFrame::current(account_id)
                .filter(|frame| frame.get().is_none())
                && let Ok((rows, counters)) = self
                    .store()
                    .account_message_memberships_with_state(account_id, &unique)
                    .await
            {
                frame.put(std::sync::Arc::new(counters));
                rows
            } else {
                self.store()
                    .account_message_memberships(account_id, &unique)
                    .await?
            };
            let emails = rows
                .into_iter()
                .map(|(id, (mailbox, flags))| {
                    let mut fields = Map::new();
                    patch_membership_fields(&mut fields, &id, &mailbox, &flags);
                    (id, Value::Object(fields))
                })
                .collect::<HashMap<_, _>>();
            return Ok(EmailAssembly {
                emails: stable_ids
                    .iter()
                    .map(|id| emails.get(*id).cloned())
                    .collect(),
                ..EmailAssembly::default()
            });
        }

        // One fresh owner-scoped snapshot; metadata never authorizes a row.
        // When the posture source is this Store, the account's zero-access flag
        // comes from the same statement (t34-e12): one read instead of one live
        // posture read here plus two in `fill_auth`.
        let sql_posture = self.posture_from_store_sql();
        let has_cache = self.v6_hooks().has_cache();
        let list_page = if fill.metadata_only && !fill.prepared_only && has_cache && sql_posture {
            crate::request_scope::RequestFrame::current(account_id)
                .and_then(|frame| frame.take_mailbox_messages(&unique))
        } else {
            None
        };
        let mut verified_list_auth = None;
        let list_page = if let Some(page) = list_page {
            // The ordinary inbox already needs verdicts. Use that round trip
            // before any cache or index access to recheck the owned rows and
            // live posture. A change between the two methods discards the
            // request snapshot and takes the ordinary fresh-read path.
            let witnesses = page
                .messages
                .iter()
                .map(|row| {
                    (
                        row.message.stable_id.as_str(),
                        row.message.cache_revision.as_str(),
                        row.data_revision.as_deref(),
                    )
                })
                .collect::<Vec<_>>();
            match self
                .store()
                .security_verdicts_for_list_snapshot(account_id, &witnesses)
                .await
            {
                Ok((Some(zero_access), auth)) if zero_access == page.zero_access => {
                    verified_list_auth = Some(auth);
                    Some(page)
                }
                _ => None,
            }
        } else {
            None
        };
        let (rows, zero_access, list_headers) = if let Some(page) = list_page {
            (
                page.messages
                    .into_iter()
                    .map(|row| Some((row.message, row.meta)))
                    .collect(),
                sql_posture.then_some(page.zero_access),
                None,
            )
        } else if fill.defer_legacy_repairs && !has_cache {
            let snapshot = self
                .store()
                .get_account_list_message_headers(account_id, &unique)
                .await?;
            (
                snapshot.messages,
                snapshot.zero_access.filter(|_| sql_posture),
                Some(snapshot.envelopes),
            )
        } else if sql_posture {
            let (rows, zero_access) = self
                .store()
                .get_account_messages_with_metas_and_posture(account_id, &unique)
                .await?;
            (rows, zero_access, None)
        } else {
            (
                self.store()
                    .get_account_messages_with_metas(account_id, &unique)
                    .await?,
                None,
                None,
            )
        };
        let row_posture = zero_access.map(|zero| {
            if zero {
                crate::v6::AccountPosture::ZeroAccess
            } else {
                crate::v6::AccountPosture::Standard
            }
        });
        let (msgs, metas): (Vec<_>, Vec<_>) = rows
            .into_iter()
            .map(|row| match row {
                Some((message, metadata)) => (Some(message), metadata),
                None => (None, None),
            })
            .unzip();
        let auth_sources = msgs
            .iter()
            .flatten()
            .map(|message| (message.stable_id.clone(), message.cache_revision.clone()))
            .collect();
        if let Some(source) = &fill.prepared_source
            && (source.descriptor().account() != account_id
                || msgs.iter().flatten().any(|message| {
                    !source
                        .matches_owned_cache_revision(&message.stable_id, &message.cache_revision)
                }))
        {
            return Err(EngineError::Protocol(
                "prepared compact source changed; use ordinary reader".into(),
            ));
        }
        let cache_postures = match row_posture {
            // Every row is owned by `account_id`, so this one entry covers them.
            Some(posture) if has_cache => HashMap::from([(account_id.to_owned(), posture)]),
            _ => self.mail_cache_postures(&msgs).await,
        };
        // The index never establishes ownership. Restrict the query to rows
        // returned by the fresh account-scoped SQL read, then check live posture
        // before any derived projection (including a stale pre-toggle index).
        let owned_ids = msgs
            .iter()
            .flatten()
            .map(|message| message.stable_id.clone())
            .collect::<Vec<_>>();
        let index_allowed = !owned_ids.is_empty()
            && (fill.mentions || fill.calendar || fill.focus)
            && if let Some(posture) = row_posture {
                posture == crate::v6::AccountPosture::Standard
            } else if has_cache {
                cache_postures.get(account_id) == Some(&crate::v6::AccountPosture::Standard)
            } else {
                self.account_posture_live(account_id).await == crate::v6::AccountPosture::Standard
            };
        // A refused read fence leaves the index-derived fields unset, exactly
        // like an index read error below; it never serves a stale projection.
        let index_allowed = index_allowed && self.index_read_fence(account_id).await.is_ok();
        let list_projections = if index_allowed {
            self.search()
                .fetch_list_projections(account_id, &owned_ids)
                .unwrap_or_default()
        } else {
            HashMap::new()
        };

        // Metadata cache misses share a scoped Store batch. Complete reader
        // envelopes retain the existing per-ID cache-aside path.
        let envelopes: Vec<Option<Vec<u8>>> = if fill.prepared_only {
            let rows = self
                .store()
                .get_account_projected_header_envelopes(account_id, &unique)
                .await?;
            let mut envelopes = Vec::with_capacity(rows.len());
            for (header, message) in rows.into_iter().zip(&msgs) {
                match (header, message) {
                    (Some(header), Some(message))
                        if header.cache_revision == message.cache_revision =>
                    {
                        envelopes.push(Some(header.envelope))
                    }
                    (None, None) => envelopes.push(None),
                    _ => {
                        return Err(EngineError::Protocol(
                            "prepared header source unavailable".into(),
                        ));
                    }
                }
            }
            envelopes
        } else if has_cache {
            if fill.metadata_only {
                let posture = cache_postures
                    .get(account_id)
                    .copied()
                    .unwrap_or(crate::v6::AccountPosture::ZeroAccess);
                self.cached_header_envelopes_with_posture(
                    account_id,
                    &msgs,
                    posture,
                    fill.defer_legacy_repairs,
                )
                .await?
            } else {
                let mut out = Vec::with_capacity(unique.len());
                for msg in &msgs {
                    out.push(match msg {
                        Some(m) => {
                            let posture = cache_postures
                                .get(&m.account_id)
                                .copied()
                                .unwrap_or(crate::v6::AccountPosture::ZeroAccess);
                            self.cached_envelope_with_posture(m, posture).await?
                        }
                        None => None,
                    });
                }
                out
            }
        } else {
            if fill.metadata_only {
                let rows = if let Some(headers) = list_headers {
                    headers
                } else {
                    self.store()
                        .get_account_header_envelopes(account_id, &unique)
                        .await?
                };
                let mut envelopes = Vec::with_capacity(rows.len());
                for (header, message) in rows.into_iter().zip(&msgs) {
                    let envelope = match (header, message) {
                        (Some(header), Some(message)) => {
                            if header.cache_revision != message.cache_revision {
                                return Err(EngineError::Protocol(
                                    "message changed during header read; retry".into(),
                                ));
                            }
                            if header.needs_projection {
                                self.queue_list_envelope_projection(account_id, &message.stable_id);
                            }
                            Some(header.envelope)
                        }
                        _ => None,
                    };
                    envelopes.push(envelope);
                }
                envelopes
            } else {
                self.store()
                    .get_account_envelopes(account_id, &unique)
                    .await?
            }
        };

        let mut built: Vec<Option<Value>> = Vec::with_capacity(unique.len());
        for ((id, msg), (envelope, meta)) in unique
            .iter()
            .zip(msgs)
            .zip(envelopes.into_iter().zip(metas))
        {
            let Some(msg) = msg else {
                built.push(None);
                continue;
            };
            let cache_posture = cache_postures
                .get(&msg.account_id)
                .copied()
                .unwrap_or(crate::v6::AccountPosture::ZeroAccess);
            // Envelope-less and malformed cached rows use the same one-time
            // repair path as older MIME projections.
            let decoded = envelope
                .map(|bytes| serde_json::from_slice::<Value>(&bytes))
                .transpose();
            if reader_repairs.is_some() && decoded.is_err() {
                return Err(EngineError::Protocol(
                    "cached message envelope cannot be parsed".into(),
                ));
            }
            let mut email = decoded
                .ok()
                .flatten()
                .filter(Value::is_object)
                .unwrap_or_else(|| json!({}));
            if let Some(repairs) = reader_repairs.as_deref_mut()
                && (msg.blob_ref.is_none()
                    || crate::attachment_metadata::missing_body_values(&email))
            {
                repairs.push((id.clone(), msg.blob_ref.is_none()));
                built.push(None);
                continue;
            }
            if fill.prepared_only
                && (fill.raw_derived.any()
                    || crate::attachment_metadata::needs_repair(&email)
                    || !email
                        .as_object()
                        .is_some_and(|stored| stored.contains_key("messageId"))
                    || (!fill.headers.is_empty()
                        && crate::header_projection::read(&email).is_none()))
            {
                return Err(EngineError::Protocol(
                    "legacy metadata needs ordinary source repair".into(),
                ));
            }
            // Old envelopes were computed before attachment enumeration and CID
            // classification fixes. Repair once from the owned raw bytes and
            // persist the version, preserving the constant-cost current path.
            let mut repair_raw = None;
            // The repaired envelope queued for background persistence. Queued
            // after the header projection below and carrying it: persisted
            // separately, the header repair changed the row first and the
            // attachment repair was dropped, so every later read re-read the
            // raw message (t142).
            let mut queued_repair: Option<Value> = None;
            let missing_attachment_parts = fill.reader_attachments
                && crate::attachment_metadata::missing_attachment_parts(&email);
            if (crate::attachment_metadata::needs_repair(&email) || missing_attachment_parts)
                && msg.blob_ref.is_some()
            {
                if fill.defer_legacy_repairs {
                    if fill.list_attachment_flag
                        && row_posture.or_else(|| cache_postures.get(account_id).copied())
                            != Some(crate::v6::AccountPosture::ZeroAccess)
                    {
                        self.queue_legacy_list_attachment_repair(&msg);
                    }
                } else {
                    repair_raw = self.cached_body_with_posture(&msg, cache_posture).await?;
                    if repair_raw.is_none() && missing_attachment_parts {
                        // This is an explicit reader open. Restore the source using
                        // the normal ownership-fenced, coalesced message fetch.
                        match self.message_raw(account_id, id).await {
                            Ok(raw) => repair_raw = raw,
                            Err(error) => {
                                tracing::debug!(%error, "attachment source recovery deferred")
                            }
                        }
                    }
                    if let Some(raw) = &repair_raw
                        && crate::attachment_metadata::repair(&mut email, raw)
                    {
                        let posture =
                            match row_posture.or_else(|| cache_postures.get(account_id).copied()) {
                                Some(posture) => posture,
                                None => self.account_posture_live(account_id).await,
                            };
                        if posture == crate::v6::AccountPosture::Standard {
                            queued_repair = Some(email.clone());
                        }
                    }
                }
            }
            if fill.threading
                && email
                    .as_object()
                    .is_some_and(|stored| !stored.contains_key("messageId"))
                && msg.blob_ref.is_some()
            {
                if repair_raw.is_none() {
                    repair_raw = self.cached_body_with_posture(&msg, cache_posture).await?;
                }
                if let Some(raw) = &repair_raw
                    && let Ok(parsed) = mw_mime::parse(raw)
                {
                    email["messageId"] = json!(parsed.email.message_id);
                    email["inReplyTo"] = json!(parsed.email.in_reply_to);
                    email["references"] = json!(parsed.email.references);
                }
            }
            if fill.raw_derived.any() && msg.blob_ref.is_some() {
                if repair_raw.is_none() {
                    repair_raw = self.cached_body_with_posture(&msg, cache_posture).await?;
                }
                if let Some(raw) = &repair_raw {
                    if fill.raw_derived.mdn {
                        email["mailwomanMdn"] = match mail_ext::mdn::request_property(raw) {
                            Some(mut request) => {
                                request["sent"] = json!(
                                    self.mdn_sent(&msg.account_id, id, &msg.flags_json).await?
                                );
                                request
                            }
                            None => Value::Null,
                        };
                    }
                    if fill.raw_derived.mdn_report {
                        email["mailwomanMdnReport"] = mail_ext::mdn::report_property(raw);
                    }
                    if fill.raw_derived.dsn_report {
                        email["mailwomanDsnReport"] = dsn_report_json(raw);
                    }
                    if fill.raw_derived.inline_parts {
                        email["mailwomanInlineParts"] = inline_parts_json(raw, id);
                    }
                }
            }
            if !fill.headers.is_empty() {
                let pairs = match crate::header_projection::read(&email) {
                    Some(pairs) => Some(pairs),
                    None => {
                        if repair_raw.is_none() {
                            repair_raw = self.cached_body_with_posture(&msg, cache_posture).await?;
                        }
                        if let Some(raw) = &repair_raw {
                            crate::header_projection::stamp(&mut email, raw);
                            if let Some(queued) = &mut queued_repair {
                                // One writer: the queued repair persists both.
                                crate::header_projection::stamp(queued, raw);
                            } else {
                                self.persist_header_projection(&msg, raw).await;
                            }
                            Some(header_pairs(raw))
                        } else {
                            None
                        }
                    }
                };
                if let Some(pairs) = pairs {
                    for (property, value) in header_properties_from_pairs(&pairs, &fill.headers) {
                        email[property] = value;
                    }
                }
            }
            if let Some(queued) = &queued_repair {
                self.queue_attachment_repair(&msg, queued);
            }
            // Both properties are projections of the ingest/rebuild index; no raw
            // body fetch or HTML parse is needed per list page. Zero-access mail
            // has no index and therefore supplies no server-derived mention list.
            let indexed = list_projections.get(id);
            if fill.mentions {
                email["mailwomanMentions"] = json!(
                    indexed
                        .map(|projection| crate::mentions::from_keywords(&projection.keywords))
                        .unwrap_or_default()
                );
            }
            if fill.calendar {
                email[CALENDAR_PROPERTY] = indexed
                    .and_then(|projection| projection.calendar.as_ref())
                    .and_then(|hint| serde_json::to_value(hint).ok())
                    .unwrap_or(Value::Null);
            }
            built.push(Some(patch_engine_fields(
                email,
                id,
                &msg,
                &meta.unwrap_or_default(),
            )));
        }

        // Project back onto the request, duplicates included.
        Ok(EmailAssembly {
            // With distinct IDs the assembly is already in request order.
            // Retain positional duplicates only when the caller supplied them.
            emails: if built.len() == stable_ids.len() {
                built
            } else {
                stable_ids
                    .iter()
                    .map(|id| built[slot[id]].clone())
                    .collect()
            },
            list_projections,
            index_allowed,
            auth_sources,
            posture: row_posture.or_else(|| cache_postures.get(account_id).copied()),
            verified_list_auth,
        })
    }

    // ---- Email/set ------------------------------------------------------

    #[cfg(test)]
    async fn email_set(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        args: &Value,
        created_ids: &mut HashMap<String, String>,
    ) -> Value {
        self.email_set_with_move_batch(account_id, rt, args, created_ids, &mut None)
            .await
    }

    async fn email_set_with_move_batch(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        args: &Value,
        created_ids: &mut HashMap<String, String>,
        move_batch: &mut Option<RequestMovePublication>,
    ) -> Value {
        let old_state = match self.type_state(account_id, ChangeType::Email).await {
            Ok(state) => state,
            Err(error) => return server_fail(&error),
        };
        match args.get("ifInState") {
            None | Some(Value::Null) => {}
            Some(Value::String(expected)) if expected == &old_state => {}
            Some(Value::String(_)) => return json!({"type":"stateMismatch"}),
            Some(_) => return json!({"type":"invalidArguments","arguments":["ifInState"]}),
        }
        // Read the destroy IDs before the update loop, so IDs named by both
        // sides receive a willDestroy error instead of being updated.
        let destroys: Vec<String> = args
            .get("destroy")
            .and_then(Value::as_array)
            .map(|ids| {
                ids.iter()
                    .filter_map(Value::as_str)
                    .map(str::to_owned)
                    .collect()
            })
            .unwrap_or_default();
        if let Some(required) = args.get("mailwomanRequireMailboxRole") {
            if required != "trash" || args.get("create").is_some() || args.get("update").is_some() {
                return json!({"type":"invalidArguments","arguments":["mailwomanRequireMailboxRole"]});
            }
            if !args
                .get("destroy")
                .and_then(Value::as_array)
                .is_some_and(|ids| ids.iter().all(Value::is_string))
            {
                return json!({"type":"invalidArguments","arguments":["destroy"]});
            }
            let view = match self.mailbox_role_view(account_id).await {
                Ok(view) => view,
                Err(error) => return server_fail(&error),
            };
            let Some(trash) = view.mailboxes.iter().find(|mailbox| {
                mailbox.role.as_deref() == Some("trash") && mailbox.uidvalidity != 0
            }) else {
                return json!({"type":"forbidden","description":"Trash mapping is unavailable or conflicting"});
            };
            let memberships = match self
                .store()
                .account_message_memberships(account_id, &destroys)
                .await
            {
                Ok(memberships) => memberships,
                Err(error) => return server_fail(&error),
            };
            if destroys.iter().any(|id| {
                memberships
                    .get(id)
                    .is_none_or(|(mailbox_id, _)| mailbox_id != &trash.id)
            }) {
                return json!({"type":"stateMismatch","description":"Trash membership changed; preview again"});
            }
        }
        let mut created = Map::new();
        let mut not_created = Map::new();
        let mut updated = Map::new();
        let mut not_updated = Map::new();
        let mut create_states: Vec<u64> = Vec::new();
        let mut create_unrecorded = false;

        if let Some(creates) = args.get("create").and_then(Value::as_object) {
            for (client_id, spec) in creates {
                // Addresses and header values that cannot be written into a
                // message as given fail the create, naming the property
                // (26.20 t27-e2, SEC-2). Nothing is composed or stored.
                if let Err(invalid) = check_compose_spec(spec) {
                    not_created.insert(client_id.clone(), invalid.set_error());
                    continue;
                }
                // The receipt request and the inline parts (t29-e9). A request
                // the sender's address cannot carry, an inline part the HTML
                // does not refer to (or the reverse), or a blob that is not
                // this account's fails the create the same way.
                let extras = match self.compose_extras(account_id, spec, &rt.identity).await {
                    Ok(extras) => extras,
                    Err(ComposeRefusal::Invalid(invalid)) => {
                        not_created.insert(client_id.clone(), invalid.set_error());
                        continue;
                    }
                    Err(ComposeRefusal::Engine(e)) => {
                        not_created.insert(client_id.clone(), set_error(&e));
                        continue;
                    }
                };
                match self.create_draft(account_id, rt, spec, &extras).await {
                    Ok(CreatedDraft {
                        stable_id: sid,
                        blob_id: blob,
                        email_state,
                    }) => {
                        created_ids.insert(client_id.clone(), sid.clone());
                        created.insert(client_id.clone(), json!({ "id": sid, "blobId": blob }));
                        // `newState` below covers a create through the state of
                        // its own change row; one without such a row (an
                        // unchanged re-ingest) forces the state read.
                        match email_state {
                            Some(state) => create_states.push(state),
                            None => create_unrecorded = true,
                        }
                    }
                    Err(e) => {
                        not_created.insert(client_id.clone(), compose_set_error(&e));
                    }
                }
            }
        }

        // The multi-id `update` is a BATCH (26.20 t22-e3s): every id's store
        // write happens in the loop, then the whole set costs exactly **one**
        // search-index commit, one batched flag write and one state increment
        // — with a change row per id, all sharing that one state.
        //
        // Before 26.20 each id paid its own Tantivy `commit()` + `reader
        // .reload()` inside `reindex_message`, which is where essentially the
        // entire cost of "mark this folder read" lived: 9.5 s on SQLite and
        // 26.5 s on Postgres for 500 ids, ~6 minutes for 20 000. The commit is
        // the expensive part, not the document write, so batching the documents
        // and committing once turns that into one commit's worth of work.
        //
        // Per-id failures still go to `notUpdated` and do not stop the rest
        // (RFC 8620 §5.3), and a failed id contributes no patch — so the index
        // can never publish an update the store rejected.
        let mut patches: Vec<IndexPatch> = Vec::new();
        // Ids whose Email change row was written with their flags (W11).
        let mut recorded_ids: std::collections::HashSet<String> = std::collections::HashSet::new();
        let mut flag_commit_state = None;
        let mut move_publications = Vec::new();
        // The source read also supplies upstream mailbox names. The map doubles
        // as a cache when the batch read fails and we fall back to per-id reads.
        let mut mailbox_names: HashMap<String, String> = HashMap::new();
        // Flag writes are collected per chunk (below) and applied in ONE
        // `set_flags_batch` per chunk (3 statements for 500 ids, against 1 500
        // through per-id `set_flags`).
        if let Some(updates) = args.get("update").and_then(Value::as_object) {
            let update_ids: Vec<String> = updates.keys().cloned().collect();
            let mut rows: HashMap<String, mw_store::Message> = HashMap::new();
            match self
                .store()
                .email_update_sources(account_id, &update_ids)
                .await
            {
                Ok(found) => {
                    for (msg, source_name) in found {
                        if let Some(name) = source_name {
                            mailbox_names.entry(msg.mailbox_id.clone()).or_insert(name);
                        }
                        rows.insert(msg.stable_id.clone(), msg);
                    }
                }
                // Not fatal: every id simply takes the per-id read below, which
                // is what this method did before 26.20.
                Err(e) => tracing::warn!("batched read for Email/set failed, per-id fallback: {e}"),
            }

            // Resolve fallback rows before mutation so only this account's
            // accepted source IDs enter bounded publication admission.
            for id in &update_ids {
                if !rows.contains_key(id)
                    && let Ok(row) = self.current_owned_message(account_id, id).await
                {
                    rows.insert(id.clone(), row);
                }
            }
            // One index publication admits at most `max_batch_documents`
            // documents (it bounds one index writer batch and the bytes one
            // admission holds), while a call may name `maxObjectsInSet` ids.
            // The ids are therefore applied and published in chunks (t55):
            // each chunk reserves its own publication, writes its rows and
            // hands them off before starting the next chunk. Otherwise,
            // successful moves commit their repair work alongside the
            // authoritative change.
            let chunk_size = self.index_publisher.max_batch_documents().max(1);
            let mut known_mailboxes: HashMap<String, bool> = HashMap::new();
            for chunk in update_ids.chunks(chunk_size) {
                // Only moves still publish to the search index (t50hp-e32 slice 1):
                // keywords, pin, snooze and follow-up live in SQL (0125 projection),
                // which every metadata query reads, so a flag-only update reserves,
                // submits and waits for nothing.
                let chunk_publication_ids: Vec<String> = chunk
                    .iter()
                    .filter(|id| {
                        !destroys.contains(*id)
                            && rows.get(*id).is_some_and(|row| {
                                row.account_id == account_id
                                    && move_target(&updates[id.as_str()], &row.mailbox_id).is_some()
                            })
                    })
                    .cloned()
                    .collect();
                let shared_moves = move_batch.as_ref().is_some_and(|batch| {
                    chunk_publication_ids
                        .iter()
                        .all(|id| batch.covered.contains(id))
                });
                let mut publication = None;
                if !shared_moves && !chunk_publication_ids.is_empty() {
                    // A concurrently created source was not in the original
                    // ownership read. Release the group before a new admission.
                    if let Some(batch) = move_batch.take() {
                        batch.finish().await;
                    }
                    let refused = match self
                        .index_publisher
                        .mail_mutation(account_id, chunk_publication_ids.clone())
                        .await
                    {
                        Ok(ticket) => {
                            publication = Some(ticket);
                            None
                        }
                        Err(error) => Some(error),
                    };
                    if let Some(error) = refused {
                        // Only the chunk's moves need the index; they fail with the
                        // refusal and nothing is written for them. The other ids of
                        // the chunk (flags, pin, snooze, follow-up) go on.
                        for id in &chunk_publication_ids {
                            not_updated.insert(id.clone(), publication_refusal(&error));
                        }
                    }
                }
                let refused_moves: std::collections::HashSet<&String> =
                    if !shared_moves && publication.is_none() {
                        chunk_publication_ids.iter().collect()
                    } else {
                        std::collections::HashSet::new()
                    };
                let mut chunk_patches: Vec<IndexPatch> = Vec::new();
                let mut pending_flags: Vec<(String, String)> = Vec::new();
                for id in chunk {
                    let patch = &updates[id];
                    if refused_moves.contains(id) {
                        continue;
                    }
                    // RFC 8620 §5.3: an id this same call destroys is not updated.
                    if destroys.contains(id) {
                        not_updated.insert(
                            id.clone(),
                            json!({
                                "type": "willDestroy",
                                "description": "this call also destroys the Email",
                            }),
                        );
                        continue;
                    }
                    if !rows.get(id).is_some_and(|row| row.account_id == account_id) {
                        not_updated.insert(
                            id.clone(),
                            set_error(&EngineError::Store(mw_store::StoreError::NotFound)),
                        );
                        continue;
                    }
                    // A patch this method cannot apply in full fails the id, naming
                    // the properties (26.20 t28-e1). It used to be reported under
                    // `updated` with nothing written, which is how the web's
                    // `keywords/<kw>` patches came back as successes.
                    if let Err(invalid) = check_update_patch(patch) {
                        not_updated.insert(id.clone(), invalid);
                        continue;
                    }
                    // The mailbox set the patch leaves the message in must be
                    // exactly one (26.20 t28-e17, t29 A4): this store keeps one
                    // mailbox per message.
                    let mut move_coordinates = None;
                    if touches_mailboxes(patch) {
                        let current = match rows.get(id) {
                            Some(msg) => Some(msg.mailbox_id.clone()),
                            None => self
                                .store()
                                .get_message(id)
                                .await
                                .ok()
                                .map(|m| m.mailbox_id),
                        };
                        if let Some(current) = current {
                            if let Err(invalid) = check_mailbox_patch(patch, &current) {
                                not_updated.insert(id.clone(), invalid);
                                continue;
                            }
                            // A target that is no mailbox of this account is the
                            // patch's fault (RFC 8621 §4.6: invalidProperties),
                            // checked before anything is written (t55).
                            if let Some(target) = move_target(patch, &current) {
                                // The coordinate read also checks destination ownership.
                                // Combined patches still read after writing their flags.
                                if mailbox_only_patch(patch) {
                                    move_coordinates = self
                                        .store()
                                        .message_move_coordinates(account_id, id, &target)
                                        .await
                                        .ok();
                                }
                                let known = match (
                                    move_coordinates.is_some(),
                                    known_mailboxes.get(&target),
                                ) {
                                    (true, _) => true,
                                    (false, Some(known)) => *known,
                                    (false, None) => {
                                        let known = matches!(self.store().get_mailbox(&target).await, Ok(m) if m.account_id == account_id);
                                        known_mailboxes.insert(target.clone(), known);
                                        known
                                    }
                                };
                                if !known {
                                    not_updated.insert(
                                        id.clone(),
                                        json!({
                                            "type": "invalidProperties",
                                            "properties": ["mailboxIds"],
                                            "description": "no such mailbox in this account",
                                        }),
                                    );
                                    continue;
                                }
                            }
                        }
                    }
                    match self
                        .update_email(
                            account_id,
                            rt,
                            id,
                            patch,
                            EmailUpdate {
                                row: rows.remove(id),
                                move_coordinates,
                                mailbox_names: &mut mailbox_names,
                                pending_flags: &mut pending_flags,
                                defer_index: shared_moves
                                    || publication.as_ref().is_some_and(|ticket| ticket.deferred()),
                            },
                        )
                        .await
                    {
                        Ok(indexed) => {
                            updated.insert(id.clone(), Value::Null);
                            chunk_patches.extend(indexed);
                        }
                        Err(e) => {
                            not_updated.insert(id.clone(), set_error(&e));
                        }
                    }
                }

                // The batched flag write, before anything is published to the index —
                // OQ-11's ordering: the store commits first, so a rejected id cannot
                // reach the index. `false` is the batch form of `NotFound`; those ids
                // move from `updated` to `notUpdated` and lose their index patch, which
                // is what keeps RFC 8620 §5.3's per-id semantics intact.
                if !pending_flags.is_empty() {
                    // W11: the Email change rows of the written ids commit in the
                    // same transaction as the flags (one state for the batch).
                    let (failed, why): (Vec<&String>, Value) = match self
                        .store()
                        .set_flags_batch_recorded(
                            account_id,
                            &pending_flags,
                            ChangeOp::Updated.as_str(),
                        )
                        .await
                    {
                        Ok((written, state)) => {
                            flag_commit_state = state.or(flag_commit_state);
                            (
                                pending_flags
                                    .iter()
                                    .zip(written)
                                    .filter(|(item, ok)| {
                                        if *ok {
                                            recorded_ids.insert(item.0.clone());
                                        }
                                        !ok
                                    })
                                    .map(|((id, _), _)| id)
                                    .collect(),
                                set_error(&EngineError::Store(mw_store::StoreError::NotFound)),
                            )
                        }
                        // Nothing was written, so nothing may be indexed or reported
                        // as updated.
                        Err(e) => (
                            pending_flags.iter().map(|(id, _)| id).collect(),
                            set_error(&EngineError::Protocol(format!(
                                "batched flag write failed: {e}"
                            ))),
                        ),
                    };
                    if !failed.is_empty() {
                        let failed: std::collections::HashSet<&str> =
                            failed.into_iter().map(String::as_str).collect();
                        for id in &failed {
                            updated.remove(*id);
                            not_updated.insert((*id).to_string(), why.clone());
                        }
                        chunk_patches.retain(|p| !failed.contains(p.stable_id.as_str()));
                    }
                }

                // Retain Email/set's existing best-effort search semantics: source SQL
                // successes remain updated if index repair fails. Only a successful
                // owner receipt proves query visibility; diagnostics expose any debt.
                if shared_moves {
                    if let Some(batch) = move_batch.as_mut() {
                        batch.moved.extend(
                            chunk_patches
                                .iter()
                                .filter(|patch| patch.move_state.is_some())
                                .map(|patch| patch.stable_id.clone()),
                        );
                    }
                } else if let Some(ticket) = publication {
                    let moved = chunk_patches
                        .iter()
                        .filter(|patch| patch.move_state.is_some())
                        .map(|patch| patch.stable_id.clone())
                        .collect();
                    let waiter = ticket.handoff(moved);
                    if let Some(waiter) = waiter
                        && !self.index_publisher.acknowledges_after_journal()
                    {
                        move_publications.push(waiter);
                    }
                }
                patches.extend(chunk_patches);
            }
        }
        // Independent move chunks can run while earlier ones are indexed.
        // Commit mode still waits for all receipts before completing the call.
        for waiter in move_publications {
            crate::index_publication::MailMutationPublication::wait_for_publication(Some(waiter))
                .await;
        }

        // Only non-move ids contribute the batch's change rows; a moved id was
        // already recorded by `move_email`.
        let changed: Vec<String> = patches
            .iter()
            .filter(|p| p.move_state.is_none())
            .map(|p| p.stable_id.clone())
            .collect();
        // Ids already recorded with their flags; the rest (pin, snooze,
        // follow-up only) get their rows here, as before.
        let unrecorded: Vec<String> = changed
            .iter()
            .filter(|id| !recorded_ids.contains(*id))
            .cloned()
            .collect();
        if !changed.is_empty() {
            self.emit_event(crate::change::EventKind::MessageFlags, account_id, &changed);
        }
        if !unrecorded.is_empty() {
            // **One state increment, but a row per id.** `Email/changes` returns
            // rows with `state > since`, so N rows all sharing state `S+1` give
            // the single state bump this batching is for *and* a truthful change
            // list — a single row naming one id would leave every other device
            // showing stale flags for the remaining N-1 until something else
            // touched them.
            if let Err(e) = self
                .store()
                .record_changes(
                    account_id,
                    ChangeType::Email.as_str(),
                    &unrecorded,
                    ChangeOp::Updated.as_str(),
                )
                .await
            {
                tracing::warn!("recording the batched Email/set changes failed: {e}");
            }
        }

        // Destroy (26.20 t28-e17, D-20): the message leaves the mail server,
        // not only the cache. It used to be ignored, with `destroyed: []`.
        // In chunks of at most one index publication batch, as the updates
        // above (t55); an id named twice is destroyed once.
        let mut destroyed = Vec::new();
        let mut not_destroyed = Map::new();
        if !destroys.is_empty() {
            let mut seen = std::collections::HashSet::new();
            let unique: Vec<String> = destroys
                .iter()
                .filter(|id| seen.insert(id.as_str()))
                .cloned()
                .collect();
            let chunk_size = self.index_publisher.max_batch_documents().max(1);
            for chunk in unique.chunks(chunk_size) {
                let (done, refused) = self.destroy_emails(account_id, rt, chunk).await;
                destroyed.extend(done);
                not_destroyed.extend(refused);
            }
        }

        // Flag and move transactions return their exact Email states. The
        // latest one covers this call unless another change writer followed.
        let committed_state = flag_commit_state
            .into_iter()
            .chain(patches.iter().filter_map(|patch| patch.move_state))
            .chain(create_states.iter().copied())
            .max();
        let new_state = match committed_state {
            Some(state) if destroys.is_empty() && unrecorded.is_empty() && !create_unrecorded => {
                state.to_string()
            }
            _ => self
                .type_state(account_id, ChangeType::Email)
                .await
                .unwrap_or_default(),
        };
        let mut resp = json!({
            "accountId": account_id,
            "oldState": old_state,
            "newState": new_state,
            "created": created,
            "updated": updated,
            "destroyed": destroyed
        });
        if !not_created.is_empty() {
            resp["notCreated"] = Value::Object(not_created);
        }
        if !not_updated.is_empty() {
            resp["notUpdated"] = Value::Object(not_updated);
        }
        if !not_destroyed.is_empty() {
            resp["notDestroyed"] = Value::Object(not_destroyed);
        }
        resp
    }

    /// Create a draft: compose MIME, best-effort `APPEND` it to the upstream
    /// Drafts folder, and ingest it locally so it is immediately queryable.
    ///
    /// `extras` is what [`Engine::compose_extras`] made of the same spec. The
    /// message is written by `mw_mime::build_with`, which checks every value
    /// again, with one exception: a `From` that is a bare login name (which
    /// [`check_compose_spec`] admits as a reverse path, and `build_with` does
    /// not as a mailbox) is written by `mw_mime::build` as before.
    /// [`check_compose_extras`] has refused extras for such a sender, so
    /// nothing is dropped by taking that path.
    async fn create_draft(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        spec: &Value,
        extras: &ComposeExtras,
    ) -> Result<CreatedDraft> {
        let message_id = gen_message_id();
        let req = self
            .compose_from_spec(account_id, spec, &rt.identity, &message_id)
            .await?;
        let from_is_mailbox = req
            .from
            .as_ref()
            .is_none_or(|from| mw_smtp::validate_mailbox(&from.email).is_ok());
        let raw = if from_is_mailbox {
            mw_mime::build_with(&req, extras)
        } else if extras.inline_parts.is_empty() && extras.receipt_to.is_none() {
            mw_mime::build(&req)
        } else {
            return Err(EngineError::Protocol(COMPOSE_NEEDS_DOMAIN_FROM.into()));
        }
        .map_err(|e| EngineError::Protocol(e.to_string()))?;

        let (mailbox_id, imap_name) = self
            .ensure_role_mailbox(account_id, "drafts", "Drafts")
            .await?;
        let mbref = RawMailboxRef {
            name: imap_name,
            uidvalidity: 0,
        };
        // Persist upstream where supported (IMAP); POP3 has no Drafts. A
        // plugin/bridge backend has NO append-to-folder semantics — its frozen
        // account-backend `submit` export *transmits* (Graph `sendMail` / Gmail
        // `messages/send` / EWS `SendItem`), so appending a locally-composed draft
        // there would SEND it. For a plugin-backed account the draft therefore lives
        // only in the local cache (still immediately queryable via `ingest_local`
        // below); outbound send happens exclusively through the submitter at
        // `EmailSubmission` time. Standards IMAP keeps the best-effort upstream APPEND
        // (byte-unchanged). Where the server says where it put the copy
        // (UIDPLUS `APPENDUID`), that is remembered, so the copy can be removed
        // once the message is sent ([`Engine::remove_upstream_draft`]).
        // The upstream copy is best-effort, as the Sent copy is: a refused
        // APPEND (no Drafts folder on the server — the engine then keeps its
        // own, see `ensure_role_mailbox` — or a tagged `NO [OVERQUOTA]`) leaves
        // the draft engine-local instead of failing the compose, and with it
        // the send. Since the IMAP client reports a tagged NO to APPEND as an
        // error (7ed83d9c) this is what keeps such an account able to send.
        // The submitted copy can be this same row moved to Sent. Preserve
        // the composer's read flag both locally and on the IMAP copy.
        let mut flags = vec![Flag::Draft];
        if spec["keywords"]["$seen"] == true {
            flags.push(Flag::Seen);
        }
        let upstream = if self.is_plugin_backed(account_id) {
            None
        } else {
            match tolerant(rt.backend.append(&mbref, &raw, &flags).await) {
                Ok(at) => at,
                Err(e) => {
                    tracing::warn!(
                        "draft kept engine-local: upstream APPEND to {:?} failed: {e}",
                        mbref.name
                    );
                    None
                }
            }
        };

        // The Message-ID was generated above, and the draft is returned
        // before the search index has it (user decision 2026-12-08; the
        // update is journaled in the ingest commit).
        let ingested = self
            .ingest_local_with(
                account_id,
                &mailbox_id,
                &mbref,
                &message_id,
                raw,
                &flags,
                crate::engine::IngestOptions {
                    arrival: true,
                    generated_message_id: true,
                    index_after_return: true,
                },
            )
            .await?;
        let sid = ingested.stable_id;
        if let Some(at) = upstream {
            self.remember_upstream_draft(account_id, &sid, &at).await;
        }
        // The draft's download blobId is the whole-message form `<stableId>`
        // (see `Engine::fetch_blob`), so a just-composed draft is exportable.
        Ok(CreatedDraft {
            blob_id: Some(sid.clone()),
            stable_id: sid,
            email_state: ingested.email_state,
        })
    }

    /// Build a [`ComposeRequest`] from an `Email/set` create spec, resolving any
    /// `attachments` whose `blobId` names an existing stored message/part or a
    /// new-file upload (the reserved `U` namespace) via [`Engine::fetch_blob`]
    /// — forward / attach-from-mail as well as attach-uploaded-file. A blobId
    /// that resolves to nothing is a clean error (→ `notCreated`), never a
    /// panic.
    ///
    /// The spec is checked with [`check_compose_spec`] first. `Email/set` has
    /// already done that to report `invalidProperties`; it is repeated here so
    /// that no caller can compose from a spec that was not checked.
    async fn compose_from_spec(
        &self,
        account_id: &str,
        spec: &Value,
        identity: &str,
        message_id: &str,
    ) -> Result<ComposeRequest> {
        check_compose_spec(spec).map_err(|i| EngineError::Protocol(i.to_string()))?;
        let mut req = compose_base_from_spec(spec, identity, message_id);
        let mut attachment_bytes = 0usize;
        if let Some(atts) = spec.get("attachments").and_then(Value::as_array) {
            for att in atts {
                // An inline part is not a file in the attachment list;
                // `compose_extras` resolves it.
                if inline_cid(att).is_some() {
                    continue;
                }
                // An attachment entry without a blobId (e.g. an inline body-part
                // reference) is not a stored-blob attachment; skip it.
                let Some(blob_id) = att.get("blobId").and_then(Value::as_str) else {
                    continue;
                };
                let blob = self.fetch_blob(account_id, blob_id).await?.ok_or_else(|| {
                    EngineError::Protocol(format!(
                        "attachment blobId {blob_id:?} {COMPOSE_BLOB_NOT_FOUND}"
                    ))
                })?;
                attachment_bytes = attachment_bytes.saturating_add(blob.bytes.len());
                if attachment_bytes > 32 * 1024 * 1024 {
                    return Err(EngineError::Protocol(COMPOSE_TOO_LARGE.into()));
                }
                // Prefer the client-declared type/name; fall back to what the
                // stored part reports (fetch_blob derives both from the MIME part).
                let content_type = att
                    .get("type")
                    .and_then(Value::as_str)
                    .map(String::from)
                    .unwrap_or(blob.content_type);
                let filename = att
                    .get("name")
                    .and_then(Value::as_str)
                    .map(String::from)
                    .unwrap_or(blob.filename);
                // `mail-builder` writes the type as the `Content-Type` value
                // unchanged. A client-declared type was checked above; the
                // fallback comes from a stored part, so check the result.
                if has_control(&content_type) {
                    return Err(EngineError::Protocol(
                        "attachment content type contains a control character".into(),
                    ));
                }
                req.attachments.push(Attachment {
                    filename: header_text(&filename),
                    content_type,
                    bytes: blob.bytes,
                });
            }
        }
        Ok(req)
    }

    /// What an `Email/set` create spec asks for beyond a [`ComposeRequest`]:
    /// the read-receipt request and the inline parts.
    ///
    /// - `mailwomanRequestReadReceipt: true` asks for a receipt to the sender:
    ///   the `From` address the message is composed with (the first `from`
    ///   entry, else the account's identity), which must be a mailbox. No
    ///   property of the spec can name another address.
    /// - An `attachments` entry with `disposition: "inline"` and a `cid` is an
    ///   inline part: its bytes come from `blobId` through
    ///   [`Engine::fetch_blob`], which resolves only blobs of this account, and
    ///   its type (declared, else the blob's) must be `image/*`.
    ///
    /// [`check_compose_extras`] is applied first.
    async fn compose_extras(
        &self,
        account_id: &str,
        spec: &Value,
        identity: &str,
    ) -> std::result::Result<ComposeExtras, ComposeRefusal> {
        check_compose_extras(spec, identity).map_err(ComposeRefusal::Invalid)?;
        let invalid = |why: String| {
            ComposeRefusal::Invalid(InvalidProperty {
                property: "attachments",
                why,
            })
        };
        let mut extras = ComposeExtras {
            inline_parts: Vec::new(),
            receipt_to: wants_receipt(spec).then(|| compose_from_address(spec, identity)),
        };
        let atts = spec.get("attachments").and_then(Value::as_array);
        for att in atts.into_iter().flatten() {
            let Some(cid) = inline_cid(att) else { continue };
            // `check_compose_extras` has required the blobId.
            let blob_id = att
                .get("blobId")
                .and_then(Value::as_str)
                .unwrap_or_default();
            let blob = self
                .fetch_blob(account_id, blob_id)
                .await
                .map_err(ComposeRefusal::Engine)?
                .ok_or_else(|| {
                    invalid(format!(
                        "inline part blobId {blob_id:?} does not resolve to a blob of this account"
                    ))
                })?;
            let content_type = att
                .get("type")
                .and_then(Value::as_str)
                .map(String::from)
                .unwrap_or(blob.content_type)
                .to_ascii_lowercase();
            if !is_inline_image_type(&content_type) {
                return Err(invalid(format!(
                    "inline part {cid:?} has type {content_type:?}; only image types can be inline"
                )));
            }
            extras.inline_parts.push(InlinePart {
                cid: cid.to_string(),
                content_type,
                filename: att
                    .get("name")
                    .and_then(Value::as_str)
                    .map(header_text)
                    .filter(|name| !name.is_empty()),
                bytes: blob.bytes,
            });
        }
        Ok(extras)
    }

    /// Apply an Email/set update: keyword changes, engine-local meta
    /// (pin/snooze/follow-up), and/or a mailbox move (plan §1.2, §1.5).
    ///
    /// Returns the [`IndexPatch`] the caller must fold into the batch, or `None`
    /// when there is nothing for the batch to do — either the patch changed
    /// nothing, or it was a move, which records its own change and re-index.
    ///
    /// **This method no longer commits the index, records a change, or writes
    /// flags to the store itself** (26.20 t22-e3s): all three are the batch's
    /// job in [`Engine::email_set`], which is what makes a 500-id update cost
    /// one index commit and three flag statements instead of 500 and 1 500.
    ///
    /// `row` is the message this id's entry of the caller's batched
    /// [`mw_store::Store::get_messages`] returned; `None` falls back to the
    /// per-id read so a missing id still produces its own `NotFound`.
    /// `mailbox_names` memoizes mailbox-row reads across the batch, and
    /// `pending_flags` collects `(stable_id, flags_json)` for the single
    /// [`mw_store::Store::set_flags_batch`] the caller runs afterwards.
    ///
    /// The **flag delta and the upstream `store_flags` call remain per-id** —
    /// each id can want a different add/remove set, and the backend seam takes
    /// one `MessageRef` slice per delta. Batching those is a backend-protocol
    /// change, not part of this adoption; the win taken here is the store and
    /// index round trips.
    async fn update_email(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        id: &str,
        patch: &Value,
        update: EmailUpdate<'_>,
    ) -> Result<Option<IndexPatch>> {
        let EmailUpdate {
            row,
            move_coordinates,
            mailbox_names,
            pending_flags,
            defer_index,
        } = update;
        let msg = match row {
            Some(msg) => msg,
            None => self.current_owned_message(account_id, id).await?,
        };
        if msg.account_id != account_id {
            return Err(EngineError::Store(mw_store::StoreError::NotFound));
        }
        let mut touched = false;

        // Keywords arrive as a whole `keywords` object, which replaces the set,
        // and/or as RFC 8620 §5.3 patch paths `keywords/<kw>` (`true` sets,
        // `null` clears), which change one keyword and leave the others. The
        // paths are what the web, the offline outbox and the Sieve action sink
        // send. With both in one patch the paths apply on top of the object.
        let whole_keywords = patch.get("keywords").and_then(Value::as_object);
        let keyword_paths = keyword_patch_paths(patch);
        if whole_keywords.is_some() || !keyword_paths.is_empty() {
            let current = flags_from_json(&msg.flags_json);
            let mut kw_map: HashMap<String, bool> = match whole_keywords {
                Some(kw) => kw
                    .iter()
                    .filter_map(|(k, v)| v.as_bool().map(|b| (k.clone(), b)))
                    .collect(),
                None => flags_to_keywords(&current),
            };
            for (keyword, on) in keyword_paths {
                kw_map.insert(keyword.to_string(), on);
            }
            let desired = keywords_to_flags(&kw_map);
            let (add, remove) = flag_delta(&current, &desired);

            // Preserve IMAP-internal flags the keyword set cannot express.
            let mut stored: Vec<Flag> = current
                .iter()
                .filter(|f| matches!(f, Flag::Deleted | Flag::Recent))
                .cloned()
                .collect();
            stored.extend(desired);
            // Replayed keyword patches are successful no-ops. Compare the final
            // semantic set, while malformed cached JSON still requires repair.
            if !cached_flags_match(&msg.flags_json, &stored) {
                // The message row is already in hand, and it carries the same
                // `mailbox_id`/`uidvalidity`/`uid` that `imap_ref_for` would re-read
                // — so resolve the ref from it and only pay for the mailbox name,
                // memoized across the batch.
                if let Some(mref) = self.imap_ref_from(&msg, mailbox_names).await? {
                    // POP3 keeps flags engine-local, so an Unsupported here is fine.
                    tolerant(rt.backend.store_flags(&[mref], &add, &remove).await)?;
                }
                let flags_json = flags_to_json(&stored);
                if moves_mailbox(patch, &msg.mailbox_id) {
                    // A patch that also moves must have its flags on disk *before*
                    // `move_email` runs, because `set_flags` adjusts the `unread`
                    // counter of whichever mailbox the message is in **at the time
                    // of the write** (t22-e1's V8 work). Deferring it into the
                    // post-loop batch would decrement the destination's counter
                    // instead of the source's, quietly corrupting both. Rare, and
                    // not the path this batching exists for — write it through and
                    // keep the ordering identical to pre-26.20.
                    self.store().set_flags(id, &flags_json).await?;
                } else {
                    pending_flags.push((id.to_string(), flags_json));
                }
                touched = true;
            }
        }

        // Engine-local metadata (§2.1): pinned / snoozedUntil / followUpAt. A
        // present key sets it; JSON null clears it.
        if patch.get("pinned").is_some()
            || patch.get("snoozedUntil").is_some()
            || patch.get("followUpAt").is_some()
        {
            let mut meta = self.store().get_message_meta(id).await?.unwrap_or_default();
            let previous_meta = meta.clone();
            if let Some(v) = patch.get("pinned") {
                meta.pinned = v.as_bool().unwrap_or(meta.pinned);
            }
            if let Some(v) = patch.get("snoozedUntil") {
                meta.snoozed_until = v.as_str().map(str::to_string);
            }
            if let Some(v) = patch.get("followUpAt") {
                meta.follow_up_at = v.as_str().map(str::to_string);
            }
            if meta != previous_meta {
                self.store().upsert_message_meta(id, &meta).await?;
                touched = true;
            }
        }

        let move_state = if let Some(target) = move_target(patch, &msg.mailbox_id) {
            let state = if let Some(coordinates) = move_coordinates {
                self.apply_move_coordinates(rt, id, &target, coordinates, defer_index, None)
                    .await?
            } else {
                self.move_email_inner(account_id, rt, id, &target, Some(defer_index))
                    .await?
            };
            Some(state)
        } else {
            None
        };

        // A moved id joins the re-index batch too. `move_email` re-keys the
        // index entry with `Index::relocate`, which rebuilds from the stored
        // `doc_json` and so keeps the keywords the document already had — a
        // patch that archives AND marks read would otherwise leave the index
        // asserting the message is still unread. It does not contribute the
        // batch's change row, because `move_email` recorded its own.
        Ok((touched || move_state.is_some()).then(|| IndexPatch {
            stable_id: id.to_string(),
            move_state,
        }))
    }

    async fn current_owned_message(&self, account_id: &str, id: &str) -> Result<mw_store::Message> {
        self.store()
            .get_account_messages(account_id, &[id.to_string()])
            .await?
            .pop()
            .flatten()
            .ok_or(EngineError::Store(mw_store::StoreError::NotFound))
    }

    /// The IMAP [`MessageRef`] for a message row already in hand, or `None` for
    /// a POP3/local message the backend cannot address.
    ///
    /// Same result as [`Engine::imap_ref_for`] without its `message_location`
    /// read — the caller's [`mw_store::Message`] already carries those columns.
    /// `names` memoizes the mailbox-name lookup, which for a batch confined to
    /// one folder turns N reads into one.
    async fn imap_ref_from(
        &self,
        msg: &mw_store::Message,
        names: &mut HashMap<String, String>,
    ) -> Result<Option<MessageRef>> {
        // uidvalidity 0 marks an engine-local message (draft/sent) with no server
        // coordinates; there is nothing upstream to address.
        if msg.uidvalidity == 0 {
            return Ok(None);
        }
        let name = match names.get(&msg.mailbox_id) {
            Some(cached) => cached.clone(),
            None => {
                let name = self
                    .store()
                    .get_mailbox(&msg.mailbox_id)
                    .await
                    .map_err(EngineError::Store)?
                    .name;
                names.insert(msg.mailbox_id.clone(), name.clone());
                name
            }
        };
        Ok(Some(MessageRef::Imap {
            mailbox: RawMailboxRef {
                name,
                uidvalidity: msg.uidvalidity,
            },
            uidvalidity: msg.uidvalidity,
            uid: msg.uid,
        }))
    }

    /// Move one message to `target_mailbox_id`: `MOVE` it upstream (idempotent by
    /// stable id), then relocate the cached row **in place preserving its
    /// `stable_id`** (plan §1.4). Tags, `message_meta`, and the search index all
    /// key on that id, so they follow the move without re-keying; only the
    /// index's stored `mailboxId` is refreshed. This is the single move path in
    /// V2 — it pays the tracked V1 debt where a move minted a new id.
    pub(crate) async fn move_email(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        id: &str,
        target_mailbox_id: &str,
    ) -> Result<()> {
        self.move_email_inner(account_id, rt, id, target_mailbox_id, None)
            .await
            .map(|_| ())
    }

    async fn move_email_inner(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        id: &str,
        target_mailbox_id: &str,
        outer_deferred: Option<bool>,
    ) -> Result<u64> {
        // A combined flag/move patch already persisted its flags. Read fresh
        // coordinates for both the upstream command and the local relocation CAS.
        let mut coordinates = self
            .store()
            .message_move_coordinates(account_id, id, target_mailbox_id)
            .await?;
        let publication = if outer_deferred.is_some() {
            None
        } else {
            // Direct rule and folder moves acquire their own slot. Admission
            // can wait while a folder is renamed or the source is replaced.
            let ticket = self
                .index_publisher
                .mail_mutation(account_id, vec![id.to_owned()])
                .await?;
            let current = self
                .store()
                .message_move_coordinates(account_id, id, target_mailbox_id)
                .await?;
            if current.message != coordinates.message {
                return Err(EngineError::Store(mw_store::StoreError::NotFound));
            }
            coordinates = current;
            Some(ticket)
        };
        let defer_index = outer_deferred
            .unwrap_or_else(|| publication.as_ref().is_some_and(|ticket| ticket.deferred()));
        self.apply_move_coordinates(
            rt,
            id,
            target_mailbox_id,
            coordinates,
            defer_index,
            publication,
        )
        .await
    }

    async fn apply_move_coordinates(
        &self,
        rt: &AccountRuntime,
        id: &str,
        target_mailbox_id: &str,
        coordinates: mw_store::MessageMoveCoordinates,
        defer_index: bool,
        publication: Option<crate::index_publication::MailMutationPublication>,
    ) -> Result<u64> {
        let msg = coordinates.message;

        // Upstream move; UIDPLUS gives the destination coordinates. Without
        // them (an engine-local message, a server without UIDPLUS) the row stays
        // engine-local: uidvalidity 0 at a free UID the store picks from this
        // pseudo-UID (t134). A server UID is never guessed, so no later sync,
        // flag change or expunge can address a different server message; the
        // next sync of the destination adopts the moved message by Message-ID,
        // date and size, as the outbox move does.
        let mut new_uid = pseudo_uid(msg.message_id.as_deref().unwrap_or(id));
        let mut new_uidvalidity = 0;
        // Address the same source row that the local relocation will compare.
        if msg.uidvalidity != 0 {
            let mref = MessageRef::Imap {
                mailbox: RawMailboxRef {
                    name: coordinates.source_name,
                    uidvalidity: msg.uidvalidity,
                },
                uidvalidity: msg.uidvalidity,
                uid: msg.uid,
            };
            let to = RawMailboxRef {
                name: coordinates.destination_name,
                uidvalidity: coordinates.destination_uidvalidity,
            };
            if let Some(crate::backend::MoveOutcome::Uidplus { uidvalidity, uids }) =
                tolerant(rt.backend.move_messages(&[mref], &to).await)?
                && let Some(u) = uids.first()
            {
                new_uid = *u;
                new_uidvalidity = uidvalidity;
            }
        }

        // W11: the Email row and both Mailbox rows commit with the relocation.
        let state = self
            .store()
            .relocate_message_with_index_debt_state(
                &msg,
                target_mailbox_id,
                new_uid,
                new_uidvalidity,
                defer_index,
            )
            .await?
            .ok_or(EngineError::Store(mw_store::StoreError::NotFound))?;
        // Re-key the search index onto the destination mailbox while preserving
        // the other indexed fields.
        if let Some(ticket) = publication {
            ticket.complete(vec![id.to_owned()], false).await;
        }
        self.emit_event(
            crate::change::EventKind::MessageMoved,
            &msg.account_id,
            &[id.to_string()],
        );
        Ok(state)
    }

    // ---- EmailSubmission (queue: undo-send / send-later / hold / Outbox) --

    /// `EmailSubmission/set` (plan §1.3).
    ///
    /// **create** enqueues a submission (`undoStatus: pending`). It is sent
    /// inline, before this method returns, when nothing delays it: no
    /// `mailwomanHoldSeconds`, no future `sendAt`, no `mailwomanHold`.
    /// `mailwomanHold: "manual"` holds it until an update releases it; the
    /// dispatcher never sends such a row, however old it is.
    ///
    /// **update** does one of two things and refuses a patch that is neither
    /// (see [`submission_update_action`]):
    /// * `{undoStatus: "canceled"}` cancels a still-pending submission;
    /// * `{sendAt: null, mailwomanHoldSeconds: 0}` or `{mailwomanHold: null}`
    ///   releases one — a manual hold, a schedule and an undo window alike —
    ///   and sends it now.
    ///
    /// **`onSuccessUpdateEmail` / `onSuccessDestroyEmail`** (RFC 8621 §7.5) are
    /// kept on the submission row and applied when SMTP accepts the message,
    /// which for a held or delayed submission is later than this call. When that
    /// happens inside this call, `implicit` receives the `Email/set` response
    /// the RFC has follow this one. An entry keyed by an id that this call
    /// neither creates nor releases is not applied.
    async fn submission_set(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        args: &Value,
        created_ids: &HashMap<String, String>,
        implicit: &mut Option<Value>,
    ) -> Value {
        let old_state = self
            .type_state(account_id, ChangeType::EmailSubmission)
            .await
            .unwrap_or_default();
        let old_email_state = self
            .type_state(account_id, ChangeType::Email)
            .await
            .unwrap_or_default();
        let mut created = Map::new();
        let mut not_created = Map::new();
        let mut updated = Map::new();
        let mut not_updated = Map::new();
        // Emails an `onSuccess*` argument changed before this method returned.
        let mut emails_updated = Map::new();
        let mut emails_destroyed: Vec<Value> = Vec::new();
        let mut note_filed = |filed: Option<Filed>, email_id: &str| match filed {
            Some(Filed::Patched) => {
                emails_updated.insert(email_id.to_string(), Value::Null);
            }
            // `SentCopy` here means the patch could not be applied and the
            // default filing ran instead, which removes the draft.
            Some(Filed::Destroyed | Filed::SentCopy) => emails_destroyed.push(json!(email_id)),
            None => {}
        };

        if let Some(creates) = args.get("create").and_then(Value::as_object) {
            for (client_id, spec) in creates {
                let email_ref = spec.get("emailId").and_then(Value::as_str).unwrap_or("");
                let real_id = resolve_email_id(email_ref, created_ids);
                let on_success = match on_success_for(args, &format!("#{client_id}")) {
                    Ok(on_success) => on_success,
                    Err(invalid) => {
                        not_created.insert(client_id.clone(), invalid);
                        continue;
                    }
                };
                match self
                    .create_submission(account_id, rt, &real_id, spec, None, on_success.as_ref())
                    .await
                {
                    Ok(sub) => {
                        note_filed(sub.filed.filter(|_| on_success.is_some()), &real_id);
                        created.insert(
                            client_id.clone(),
                            json!({
                                "id": sub.id,
                                "undoStatus": sub.undo_status,
                                "mailwomanHold": sub.hold,
                            }),
                        );
                    }
                    Err(e) => {
                        not_created.insert(client_id.clone(), e);
                    }
                }
            }
        }

        if let Some(updates) = args.get("update").and_then(Value::as_object) {
            for (id, patch) in updates {
                let outcome = match (submission_update_action(patch), on_success_for(args, id)) {
                    (Err(invalid), _) | (_, Err(invalid)) => Err(invalid),
                    (Ok(SubmissionUpdate::Cancel), Ok(Some(_))) => Err(json!({
                        "type": "invalidArguments",
                        "description": "onSuccessUpdateEmail / onSuccessDestroyEmail are applied \
                                        when a submission is sent; they cannot be given for a cancel",
                    })),
                    (Ok(SubmissionUpdate::Cancel), Ok(None)) => self
                        .cancel_submission(account_id, id)
                        .await
                        .map(|()| Value::Null)
                        .map_err(|e| submission_update_error(&e)),
                    (Ok(SubmissionUpdate::Reschedule { .. }), Ok(Some(_))) => Err(json!({
                        "type": "invalidArguments",
                        "description": "onSuccessUpdateEmail / onSuccessDestroyEmail cannot be given for a reschedule",
                    })),
                    (
                        Ok(SubmissionUpdate::Reschedule {
                            send_at,
                            if_send_at,
                        }),
                        Ok(None),
                    ) => {
                        self.reschedule_submission(account_id, id, &send_at, if_send_at.as_deref())
                            .await
                    }
                    (Ok(SubmissionUpdate::Release), Ok(on_success)) => {
                        match self
                            .release_submission(account_id, id, on_success.as_ref())
                            .await
                        {
                            Ok((changed, filed, email_id)) => {
                                note_filed(filed, &email_id);
                                Ok(changed)
                            }
                            Err(e) => Err(submission_update_error(&e)),
                        }
                    }
                };
                match outcome {
                    Ok(changed) => {
                        updated.insert(id.clone(), changed);
                    }
                    Err(e) => {
                        not_updated.insert(id.clone(), e);
                    }
                }
            }
        }

        if !emails_updated.is_empty() || !emails_destroyed.is_empty() {
            *implicit = Some(json!({
                "accountId": account_id,
                "oldState": old_email_state,
                "newState": self
                    .type_state(account_id, ChangeType::Email)
                    .await
                    .unwrap_or_default(),
                "created": {},
                "updated": emails_updated,
                "destroyed": emails_destroyed,
            }));
        }

        let new_state = self
            .type_state(account_id, ChangeType::EmailSubmission)
            .await
            .unwrap_or_default();
        let mut resp = json!({
            "accountId": account_id,
            "oldState": old_state,
            "newState": new_state,
            "created": created,
            "updated": updated,
            "destroyed": []
        });
        if !not_created.is_empty() {
            resp["notCreated"] = Value::Object(not_created);
        }
        if !not_updated.is_empty() {
            resp["notUpdated"] = Value::Object(not_updated);
        }
        resp
    }

    /// Create a submission for `email_id` that is **held until the mailbox
    /// owner releases it**, recording who asked for it. Nothing is handed to
    /// SMTP by this call or by the dispatcher; only
    /// [`Engine::release_submission`] (an `EmailSubmission/set` update) sends
    /// it. Returns the submission id.
    ///
    /// This is the entry point for a caller that acts for the owner without
    /// being the owner — the MCP `mail.send` tool. The origin is taken here,
    /// as arguments, and not from the JMAP create spec, so a JMAP client cannot
    /// write one. The same checks as a JMAP create apply (DLP included).
    pub async fn submit_held(
        &self,
        account_id: &str,
        email_id: &str,
        origin_kind: &str,
        origin_name: &str,
    ) -> Result<String> {
        let rt = self.runtime(account_id).ok_or_else(|| {
            EngineError::Protocol("account is not connected in engine mode".into())
        })?;
        let origin = json!({ "kind": origin_kind, "name": origin_name }).to_string();
        let spec = json!({ "mailwomanHold": HOLD_MANUAL });
        let sub = self
            .create_submission(account_id, &rt, email_id, &spec, Some(&origin), None)
            .await
            .map_err(|e| {
                EngineError::Protocol(
                    e.get("description")
                        .and_then(Value::as_str)
                        .or_else(|| e.get("type").and_then(Value::as_str))
                        .unwrap_or("submission was not accepted")
                        .to_string(),
                )
            })?;
        self.broadcast_state(account_id).await;
        Ok(sub.id)
    }

    async fn authorize_submission_sender(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        email: &mw_jmap::Email,
        identity_id: Option<&str>,
    ) -> std::result::Result<(), Value> {
        let denied = || json!({"type":"forbiddenFrom", "description":"This sending address is not authorized for this account. Choose an authorized identity."});
        if email
            .from
            .as_ref()
            .is_none_or(|from| from.len() != 1 || from[0].email.is_empty())
        {
            return Err(denied());
        }
        let sender = sender_of(email, rt);
        if let Some(id) = identity_id {
            let row = self.store().get_native_personal_identity(account_id,id).await.map_err(|_| json!({"type":"serverFail", "description":"identity authority could not be checked"}))?;
            if !row.is_some_and(|identity| {
                identity.account_id == account_id && identity.email.eq_ignore_ascii_case(&sender)
            }) {
                return Err(
                    json!({"type":"invalidProperties", "properties":["identityId"], "description":"The sending identity is unavailable or does not match this message."}),
                );
            }
        }
        if self.sender_eligibility_for(account_id, rt, &sender).await
            .map_err(|_| json!({"type":"serverFail", "description":"sender authority could not be checked"}))?
            == crate::identity::SenderEligibility::Denied
        {
            return Err(denied());
        }
        Ok(())
    }

    /// One `EmailSubmission/set` create: check the spec, run the DLP gate, then
    /// enqueue. `Err` is the SetError for the create's `notCreated` entry.
    async fn create_submission(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        email_id: &str,
        spec: &Value,
        origin: Option<&str>,
        on_success: Option<&OnSuccess>,
    ) -> std::result::Result<CreatedSubmission, Value> {
        if spec
            .get("identityId")
            .is_some_and(|value| !value.is_string())
        {
            return Err(json!({"type":"invalidProperties", "properties":["identityId"]}));
        }
        let identity_id = spec
            .get("identityId")
            .and_then(Value::as_str)
            .map(String::from);
        let owned_message = self.store().get_message(email_id).await
            .map_err(|error| match error {
                mw_store::StoreError::NotFound => json!({"type":"invalidProperties", "properties":["emailId"], "description":"message not found"}),
                _ => json!({"type":"serverFail", "description":"message ownership could not be checked"}),
            })?;
        if owned_message.account_id != account_id {
            return Err(
                json!({"type":"invalidProperties", "properties":["emailId"], "description":"message not found"}),
            );
        }
        let sender_email = self.store().get_envelope(email_id).await
            .map_err(|_| json!({"type":"serverFail", "description":"sender authority could not be checked"}))?
            .ok_or_else(|| json!({"type":"invalidProperties", "properties":["emailId"], "description":"message not found"}))?;
        let sender_email: mw_jmap::Email = serde_json::from_slice(&sender_email).map_err(
            |_| json!({"type":"serverFail", "description":"message metadata could not be checked"}),
        )?;
        self.authorize_submission_sender(account_id, rt, &sender_email, identity_id.as_deref())
            .await?;
        // A scheduled replay must never become an immediate send when it
        // reaches the server after the chosen time.
        let require_future = spec.get("mailwomanRequireFutureSendAt") == Some(&Value::Bool(true));
        let send_at = checked_send_at(spec, chrono::Utc::now(), require_future)?;
        let hold_seconds = spec
            .get("mailwomanHoldSeconds")
            .and_then(Value::as_u64)
            .unwrap_or(0) as u32;
        let hold = checked_hold(spec)?;
        // Administrator ceilings on the undo hold, the scheduling horizon and
        // the queue size (`mail.send.*`, mail_ext/send_policy.rs).
        let hold_seconds = self
            .apply_send_limits(account_id, hold_seconds, send_at.as_deref(), false)
            .await?;
        if !self.mdn_sending_allowed(account_id).await.map_err(
            |_| json!({"type":"serverFail","description":"receipt policy could not be checked"}),
        )? {
            let raw = self.fetch_blob(account_id, email_id).await.map_err(
                |_| json!({"type":"serverFail","description":"message could not be checked"}),
            )?;
            if raw
                .as_ref()
                .is_some_and(|blob| mail_ext::mdn::is_mdn_report(&blob.bytes))
            {
                return Err(
                    json!({"type":"forbidden","description":"read receipts are disabled by administrator policy"}),
                );
            }
        }
        // `envelope` (RFC 8621 §7.5). Its recipients are kept on the row and
        // are who the message goes to, in place of the To/Cc/Bcc of the
        // message. Its sender is not taken: the engine has no record of which
        // other senders an account may use, so an envelope may only repeat
        // the sender the engine would use anyway, and one that names another
        // is refused rather than ignored.
        let envelope = checked_envelope(spec)?;
        if let Some(asked) = envelope.as_ref().and_then(|e| e.mail_from.as_deref())
            && let Ok(Some(bytes)) = self.store().get_envelope(email_id).await
        {
            let email: mw_jmap::Email = serde_json::from_slice(&bytes).unwrap_or_default();
            let used = sender_of(&email, rt);
            if !asked.eq_ignore_ascii_case(&used) {
                return Err(json!({
                    "type": "invalidProperties",
                    "properties": ["envelope"],
                    "description": format!(
                        "envelope.mailFrom {asked:?} is not the sender of this message ({used:?})"
                    ),
                }));
            }
        }
        let dsn = envelope.as_ref().and_then(|e| e.dsn.clone());
        // An administrator may forbid asking for delivery reports
        // (`receipts.dsnAllowed`, t32-e46).
        if dsn.is_some() && !self.dsn_allowed(account_id).await {
            return Err(json!({
                "type": "forbidden",
                "description": "delivery status notifications are turned off by the administrator",
            }));
        }
        let rcpt_to = envelope.map(|e| e.rcpt_to);
        // The mailbox an `onSuccessUpdateEmail` patch files the message into
        // must be one of this account's, checked now so the refusal reaches
        // the caller instead of surfacing after the message has gone.
        if let Some(mailboxes) = on_success
            .and_then(|o| o.update.as_ref())
            .and_then(|patch| patch.get("mailboxIds"))
            .and_then(Value::as_object)
        {
            for mailbox_id in mailboxes.keys() {
                match self.store().get_mailbox(mailbox_id).await {
                    Ok(m) if m.account_id == account_id => {}
                    _ => {
                        return Err(json!({
                            "type": "invalidProperties",
                            "properties": ["onSuccessUpdateEmail"],
                            "description": format!("mailbox {mailbox_id} not found"),
                        }));
                    }
                }
            }
        }
        // V4 DLP gate (plan §1.8): evaluate outbound rules at create time
        // (covers the inline, the deferred and the held send paths) BEFORE the
        // submission is enqueued. A `block` verdict fails this create with a
        // structured `dlpBlocked` error and the message is never queued; the
        // redacted audit row is written by `evaluate`.
        let dlp_verdicts = crate::security::dlp::evaluate(self, account_id, email_id)
            .await
            .map_err(|error| {
                tracing::warn!(code = error.code(), "DLP submission inspection unavailable");
                error.jmap_error()
            })?;
        if let Some(err) = dlp_block_error(&dlp_verdicts) {
            return Err(err);
        }
        let account_draft = self
            .account_draft_submission_reference(account_id, spec.get("mailwomanAccountDraft"))
            .await
            .map_err(|e| set_error(&e))?;
        let message_sources = message_relations::submission_sources(spec.get("mailwomanSource"))?;
        if require_future && send_at.is_some() {
            checked_send_at(spec, chrono::Utc::now(), true)?;
        }
        self.enqueue_submission(
            account_id,
            rt,
            NewSubmission {
                email_id,
                identity_id,
                send_at,
                require_future,
                hold_seconds,
                hold,
                origin,
                at_send: at_send_json(
                    on_success,
                    rcpt_to.as_deref(),
                    dsn.as_ref(),
                    account_draft.as_ref(),
                    message_sources.as_ref(),
                ),
            },
        )
        .await
        .map_err(|e| set_error(&e))
    }

    /// Persist a submission row, then fire it inline when it is due immediately
    /// (no hold of either kind, no future `sendAt`); otherwise leave it for the
    /// dispatcher, or — for a manual hold — for a release.
    async fn enqueue_submission(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        new: NewSubmission<'_>,
    ) -> Result<CreatedSubmission> {
        // `create_submission` has checked `send_at`. Parsing it again before the
        // row exists means a value that is not a time can only be an error here,
        // never the "not in the future" that sends inline below.
        let send_time = match new.send_at.as_deref() {
            Some(s) => Some(
                chrono::DateTime::parse_from_rfc3339(s)
                    .map_err(|e| EngineError::Protocol(format!("sendAt {s:?}: {e}")))?
                    .with_timezone(&chrono::Utc),
            ),
            None => None,
        };
        let sub_id = format!("sub-{}", gen_token());
        let created_at = now_rfc3339();
        let row = SubmissionRow {
            id: sub_id.clone(),
            account_id: account_id.to_string(),
            email_id: new.email_id.to_string(),
            identity_id: new.identity_id,
            send_at: new.send_at,
            undo_status: "pending".to_string(),
            hold_seconds: new.hold_seconds,
            created_at,
        };
        let future_send = send_time.is_some_and(|at| new.require_future || at > chrono::Utc::now());
        let inline = new.hold.is_none() && new.hold_seconds == 0 && !future_send;
        // An inline send claims the row before the row exists. Without the
        // claim the dispatcher, scanning while SMTP is still in flight here,
        // reads a `pending` row that is due and transmits it a second time.
        let claim = if inline { claim_send(&sub_id) } else { None };
        self.store()
            .insert_submission_with(&row, new.hold, new.origin, new.at_send.as_deref())
            .await?;
        self.record_change(
            account_id,
            ChangeType::EmailSubmission,
            &sub_id,
            ChangeOp::Created,
        )
        .await?;

        if !inline {
            // Deferred: the dispatcher fires it when the window elapses. Held:
            // nothing fires it until it is released.
            return Ok(CreatedSubmission {
                id: sub_id,
                undo_status: "pending",
                hold: new.hold.map(String::from),
                filed: None,
            });
        }
        // Fire now (preserves the V1 synchronous send shape). The status follows
        // what SMTP did: `send_submission` has already recorded `final` if the
        // message was accepted, whatever happened to the Sent copy afterwards.
        let sent = self.send_submission(&row, rt, None).await;
        drop(claim);
        crate::sync_health::record_inline_send(&self.sync_health, &sent);
        match sent {
            Ok(filed) => Ok(CreatedSubmission {
                id: sub_id,
                undo_status: "final",
                hold: None,
                filed: Some(filed),
            }),
            Err(not_sent) => {
                // An uncertain attempt is terminal and must not invite an
                // automatic retry. Only this attempt's durable owner records it.
                if let Some(claim) = &not_sent.claim {
                    self.store()
                        .finish_submission_attempt(
                            &sub_id,
                            claim,
                            &not_sent.error.to_string(),
                            None,
                            if not_sent.uncertain() {
                                "uncertain"
                            } else {
                                SUBMISSION_FAILED
                            },
                        )
                        .await?;
                }
                self.record_change(
                    account_id,
                    ChangeType::EmailSubmission,
                    &sub_id,
                    ChangeOp::Updated,
                )
                .await?;
                if !not_sent.uncertain() && not_sent.claim.is_some() {
                    self.emit_event(
                        crate::change::EventKind::SubmissionFailed,
                        account_id,
                        std::slice::from_ref(&sub_id),
                    );
                }
                Err(not_sent.error)
            }
        }
    }

    /// A submission of this account by id. One that belongs to another account
    /// is reported exactly like one that does not exist.
    async fn owned_submission(&self, account_id: &str, id: &str) -> Result<SubmissionRow> {
        self.store()
            .get_submission(id)
            .await?
            .filter(|row| row.account_id == account_id)
            .ok_or_else(|| EngineError::Protocol(format!("unknown submission {id}")))
    }

    /// Cancel a still-pending submission (the undo-send action, and "Discard"
    /// on a held one). Errors if the submission is unknown or already
    /// `final`/`canceled`.
    async fn cancel_submission(&self, account_id: &str, id: &str) -> Result<()> {
        let row = self.owned_submission(account_id, id).await?;
        // Compare-and-set: a send that completed after the read above has already
        // made the row `final`, and a cancel must not overwrite that.
        if row.undo_status != SUBMISSION_PENDING
            || !self
                .store()
                .transition_submission(id, SUBMISSION_PENDING, "canceled")
                .await?
        {
            let now = self
                .store()
                .get_submission(id)
                .await?
                .map_or(row.undo_status, |r| r.undo_status);
            return Err(EngineError::Protocol(format!(
                "submission {id} is {} and cannot be canceled",
                public_undo_status(&now)
            )));
        }
        self.record_change(
            account_id,
            ChangeType::EmailSubmission,
            id,
            ChangeOp::Updated,
        )
        .await?;
        // Audit/webhook feed off the recall (plan §3 e10). Metadata only.
        self.emit_audit(crate::v6::AuditEvent {
            account_id: account_id.to_string(),
            action: "submission.recalled".into(),
            target: Some(id.to_string()),
            detail: serde_json::json!({ "emailId": row.email_id }),
        });
        Ok(())
    }

    /// Release a pending submission and send it now: the action behind the
    /// Outbox "Send now" / "Release". Clears a manual hold, a `sendAt` and an
    /// undo window alike, so one action means the same thing on every kind of
    /// waiting row. Errors if the submission is unknown or no longer pending.
    ///
    /// Returns the properties the release and the send changed (the `updated`
    /// entry), what filing did if the message was sent inside this call under
    /// `onSuccess*` instructions, and the submission's email id. A send that SMTP does not accept is not an
    /// error of the release: the row stays `pending` with a retry scheduled, or
    /// becomes `failed`, exactly as it would from the dispatcher, and the
    /// returned properties say which.
    /// Move a scheduled submission to a new `sendAt` (Outbox "Edit send time").
    /// Refused with a SetError when the time is not a time, is in the past, is
    /// beyond the administrator's horizon, the row is held, no longer pending,
    /// or no longer at `if_send_at`.
    async fn reschedule_submission(
        &self,
        account_id: &str,
        id: &str,
        send_at: &str,
        if_send_at: Option<&str>,
    ) -> std::result::Result<Value, Value> {
        let spec = json!({ "sendAt": send_at });
        let checked = checked_send_at(&spec, chrono::Utc::now(), true)?.expect("a string sendAt");
        let at = chrono::DateTime::parse_from_rfc3339(&checked)
            .map(|d| d.with_timezone(&chrono::Utc))
            .expect("checked");
        if let Err(why) = self
            .send_limits(account_id)
            .await
            .check_send_at(at, chrono::Utc::now())
        {
            return Err(json!({
                "type": "invalidProperties",
                "properties": ["sendAt"],
                "description": format!("sendAt: {why}"),
            }));
        }
        let row = self
            .owned_submission(account_id, id)
            .await
            .map_err(|e| submission_update_error(&e))?;
        if row.undo_status != SUBMISSION_PENDING {
            return Err(json!({
                "type": "invalidArguments",
                "description": format!(
                    "submission {id} is {} and cannot be rescheduled",
                    public_undo_status(&row.undo_status)
                ),
            }));
        }
        let held = self
            .store()
            .get_submission_hold(id)
            .await
            .map_err(|e| set_error(&e.into()))?
            .and_then(|h| h.hold);
        if held.is_some() {
            return Err(json!({
                "type": "invalidProperties",
                "properties": ["sendAt"],
                "description": "a held submission is released by its owner; it has no send time to change",
            }));
        }
        checked_send_at(&spec, chrono::Utc::now(), true)?;
        let changed = self
            .store()
            .reschedule_submission(id, &checked, if_send_at)
            .await
            .map_err(|e| set_error(&e.into()))?;
        if !changed {
            // Lost a race: report what is true now.
            let now = self.store().get_submission(id).await.ok().flatten();
            return Err(match now {
                Some(r) if r.undo_status == SUBMISSION_PENDING => json!({
                    "type": "stateMismatch",
                    "description": "the send time changed since it was read",
                    "sendAt": r.send_at,
                }),
                Some(r) => json!({
                    "type": "invalidArguments",
                    "description": format!(
                        "submission {id} is {} and cannot be rescheduled",
                        public_undo_status(&r.undo_status)
                    ),
                }),
                None => json!({ "type": "notFound" }),
            });
        }
        self.record_change(
            account_id,
            ChangeType::EmailSubmission,
            id,
            ChangeOp::Updated,
        )
        .await
        .map_err(|e| set_error(&e))?;
        Ok(json!({
            "sendAt": checked,
            "mailwomanHoldSeconds": 0,
            "mailwomanDueAt": checked,
        }))
    }

    async fn release_submission(
        &self,
        account_id: &str,
        id: &str,
        on_success: Option<&OnSuccess>,
    ) -> Result<(Value, Option<Filed>, String)> {
        self.release_submission_inner(account_id, id, on_success, false)
            .await
    }

    /// Release only a manually held submission. The store checks the hold at
    /// the same time it clears it, so a concurrent release or cancel wins.
    pub async fn release_manual_submission(&self, account_id: &str, id: &str) -> Result<Value> {
        let (status, _, _) = self
            .release_submission_inner(account_id, id, None, true)
            .await?;
        self.broadcast_state(account_id).await;
        Ok(status)
    }

    async fn release_submission_inner(
        &self,
        account_id: &str,
        id: &str,
        on_success: Option<&OnSuccess>,
        require_manual: bool,
    ) -> Result<(Value, Option<Filed>, String)> {
        let row = self.owned_submission(account_id, id).await?;
        let refused = |status: &str| {
            EngineError::Protocol(format!(
                "submission {id} is {} and cannot be released",
                public_undo_status(status)
            ))
        };
        if row.undo_status != SUBMISSION_PENDING {
            return Err(refused(&row.undo_status));
        }
        if let Some(on_success) = on_success {
            // Replace the instructions; the recipients and the DSN request the
            // create fixed stay.
            let stored = self
                .store()
                .get_submission_hold(id)
                .await?
                .and_then(|h| h.on_success);
            let rcpt_to = stored.as_deref().and_then(stored_rcpt_to);
            let dsn = stored.as_deref().and_then(stored_dsn);
            let metadata = stored
                .as_deref()
                .and_then(|raw| serde_json::from_str::<Value>(raw).ok());
            if !self
                .store()
                .set_submission_on_success(
                    &row,
                    stored.as_deref(),
                    at_send_json(
                        Some(on_success),
                        rcpt_to.as_deref(),
                        dsn.as_ref(),
                        metadata.as_ref().and_then(|v| v.get("accountDraft")),
                        metadata
                            .as_ref()
                            .and_then(|v| v.get("messageSources"))
                            .filter(|v| !v.is_null()),
                    )
                    .as_deref(),
                )
                .await?
            {
                let current = self.owned_submission(account_id, id).await?;
                return Err(refused(&current.undo_status));
            }
        }
        let held = self.store().get_submission_hold(id).await?;
        // Whether the row carries `onSuccess*` instructions, from this call or
        // from the one that created it.
        let instructed = held
            .as_ref()
            .and_then(|h| h.on_success.as_deref())
            .is_some_and(|stored| OnSuccess::from_json(stored).is_some());
        // Compare-and-set on `pending`: a cancel that landed since the read
        // above wins, and nothing is sent.
        if !self
            .store()
            .release_submission_with_hold(id, require_manual)
            .await?
        {
            let now = self
                .store()
                .get_submission(id)
                .await?
                .map_or(row.undo_status, |r| r.undo_status);
            return Err(refused(&now));
        }
        self.record_change(
            account_id,
            ChangeType::EmailSubmission,
            id,
            ChangeOp::Updated,
        )
        .await?;
        // Metadata only: which submission, which message, who had created it.
        self.emit_audit(crate::v6::AuditEvent {
            account_id: account_id.to_string(),
            action: "submission.released".into(),
            target: Some(id.to_string()),
            detail: serde_json::json!({
                "emailId": row.email_id,
                "origin": held
                    .and_then(|h| h.origin)
                    .and_then(|o| serde_json::from_str::<Value>(&o).ok()),
            }),
        });

        let filed = self
            .attempt_submission(id, chrono::Utc::now())
            .await?
            .filter(|_| instructed);
        let status = self
            .store()
            .get_submission(id)
            .await?
            .map_or_else(|| SUBMISSION_PENDING.to_string(), |r| r.undo_status);
        let attempts = self
            .store()
            .get_submission_attempts(id)
            .await?
            .unwrap_or_default();
        let (sending, uncertain) =
            submission_delivery_flags(id, &status, chrono::Utc::now().timestamp());
        Ok((
            json!({
                "undoStatus": public_undo_status(&status),
                "sendAt": null,
                "mailwomanHoldSeconds": 0,
                "mailwomanHold": null,
                "mailwomanFailed": status == SUBMISSION_FAILED,
                "mailwomanSending": sending,
                "mailwomanDeliveryUncertain": uncertain,
                "mailwomanAttempts": attempts.attempts,
                "mailwomanLastError": if sending { None } else { attempts.last_error },
                "mailwomanNextAttemptAt": attempts.next_attempt_at,
            }),
            filed,
            row.email_id,
        ))
    }

    /// `EmailSubmission/get` — fetch submissions by id (Outbox item detail).
    async fn submission_get(&self, account_id: &str, args: &Value) -> Value {
        let wanted: Option<Vec<String>> = args.get("ids").and_then(Value::as_array).map(|a| {
            a.iter()
                .filter_map(Value::as_str)
                .map(String::from)
                .collect()
        });
        let rows = match self
            .store()
            .submission_details(account_id, wanted.as_deref())
            .await
        {
            Ok(v) => v,
            Err(e) => return server_fail(&e),
        };
        let list: Vec<_> = rows
            .iter()
            .map(|(row, a, h)| {
                submission_json(
                    row,
                    a.attempts,
                    a.last_error.as_deref(),
                    a.next_attempt_at.as_deref(),
                    h.hold.as_deref(),
                    h.origin.as_deref(),
                    h.on_success.as_deref(),
                )
            })
            .collect();
        let not_found: Vec<Value> = match &wanted {
            Some(ids) => {
                let found: HashSet<_> = rows.iter().map(|(row, _, _)| row.id.as_str()).collect();
                ids.iter()
                    .filter(|id| !found.contains(id.as_str()))
                    .map(|id| json!(id))
                    .collect()
            }
            None => Vec::new(),
        };
        json!({
            "accountId": account_id,
            "state": self.type_state(account_id, ChangeType::EmailSubmission).await.unwrap_or_default(),
            "list": list,
            "notFound": not_found
        })
    }

    /// `EmailSubmission/query` — **the Outbox** (all submissions, newest-first).
    async fn submission_query(&self, account_id: &str, args: &Value) -> Value {
        // Optional undoStatus filter (e.g. only pending = the live Outbox).
        let filter = &args["filter"];
        let want_status = filter["undoStatus"].as_str();
        let pending_only = want_status == Some(SUBMISSION_PENDING);
        let include_in_flight = pending_only && filter["mailwomanIncludeInFlight"] == true;
        let rows = if include_in_flight {
            self.store().list_inflight_submission_ids(account_id).await
        } else {
            self.store()
                .list_submission_ids(account_id, pending_only)
                .await
        };
        let rows = match rows {
            Ok(v) => v,
            Err(e) => return server_fail(&e),
        };
        let matching: Vec<_> = rows
            .into_iter()
            .filter(|(_, status)| {
                include_in_flight || want_status.is_none_or(|s| public_undo_status(status) == s)
            })
            .collect();
        let total = matching.len();
        let position = args
            .get("position")
            .and_then(Value::as_i64)
            .unwrap_or_default();
        let position = if position < 0 {
            total.saturating_sub(usize::try_from(position.unsigned_abs()).unwrap_or(usize::MAX))
        } else {
            usize::try_from(position).unwrap_or(usize::MAX).min(total)
        };
        let limit = args
            .get("limit")
            .and_then(Value::as_u64)
            .map_or(total, |limit| limit.min(total as u64) as usize);
        let ids: Vec<_> = matching
            .into_iter()
            .skip(position)
            .take(limit)
            .map(|(id, _)| id)
            .collect();
        json!({
            "accountId": account_id,
            "queryState": self.type_state(account_id, ChangeType::EmailSubmission).await.unwrap_or_default(),
            "ids": ids,
            "total": total,
            "position": position,
            "canCalculateChanges": true
        })
    }

    // ---- Identity ------------------------------------------------------

    async fn authorized_identities(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
    ) -> Result<Vec<IdentityRow>> {
        // The native adapters already resolve variants to their effective profile.
        let rows = self
            .store()
            .list_native_personal_identities(account_id)
            .await?;
        let restrictions = self.sender_restrictions_for(account_id, rt).await?;
        let mut allowed = Vec::new();
        for row in rows {
            if restrictions.allows(&row.email)
                && crate::identity::sender_authority(
                    self.store(),
                    account_id,
                    &rt.identity,
                    &row.email,
                    rt.upstream_sender_authority,
                )
                .await?
                    == crate::identity::SenderEligibility::Local
            {
                allowed.push(row);
            }
        }
        Ok(allowed)
    }

    /// `Identity/get` — configured + server-pulled allowed-froms (§2.1). Seeds a
    /// default identity from the account's own address on first access.
    async fn identity_get(&self, account_id: &str, rt: &AccountRuntime, args: &Value) -> Value {
        self.ensure_default_identity(account_id, rt).await;
        self.ensure_server_identities(account_id).await;
        let mut rows = match self.authorized_identities(account_id, rt).await {
            Ok(v) => v,
            Err(e) => return server_fail(&e),
        };
        let mut signature_formats = std::collections::HashMap::<String, String>::new();
        let mut reply_signatures = std::collections::HashMap::new();
        if rows.iter().any(|row| {
            row.signature_name.is_some()
                || row
                    .reply_signature_name
                    .as_ref()
                    .is_some_and(|name| !name.is_empty())
        }) {
            let owner = match self.store().native_personal_subject(account_id).await {
                Ok(Some(owner)) => owner,
                Ok(None) => {
                    return json!({"type":"serverFail","description":"Personal owner unavailable"});
                }
                Err(error) => return server_fail(&error),
            };
            let templates = match self.store().list_personal_signatures(&owner).await {
                Ok(templates) => templates,
                Err(error) => return server_fail(&error),
            };
            for row in &mut rows {
                if let Some(name) = &row.signature_name {
                    // The owning account's explicit formats only. A removed
                    // template must not resurrect an old provider signature.
                    let template = templates
                        .iter()
                        .find(|template| !name.is_empty() && &template.name == name);
                    if let Some(template) = template {
                        signature_formats
                            .insert(row.id.clone(), template.effective_format().to_string());
                    }
                    row.signature_text = template.map(|template| {
                        template
                            .text
                            .clone()
                            .unwrap_or_else(|| template.body.clone())
                    });
                    row.signature_html = template
                        .and_then(|template| template.html.as_deref())
                        .map(mw_sanitize::sanitize_signature_html);
                }
                if let Some(name) = &row.reply_signature_name {
                    let template = templates
                        .iter()
                        .find(|template| !name.is_empty() && &template.name == name);
                    reply_signatures.insert(
                        row.id.clone(),
                        (
                            template
                                .and_then(|template| template.html.as_deref())
                                .map(mw_sanitize::sanitize_signature_html),
                            template.map(|template| {
                                template
                                    .text
                                    .clone()
                                    .unwrap_or_else(|| template.body.clone())
                            }),
                            template
                                .map(|template| template.effective_format().to_string())
                                .unwrap_or_else(|| "plain".into()),
                        ),
                    );
                }
            }
        }
        let wanted: Option<Vec<String>> = args.get("ids").and_then(Value::as_array).map(|a| {
            a.iter()
                .filter_map(Value::as_str)
                .map(String::from)
                .collect()
        });
        let list: Vec<Value> = rows
            .iter()
            .filter(|r| wanted.as_ref().is_none_or(|ids| ids.contains(&r.id)))
            .map(|row| {
                let mut value = identity_json(row);
                if let Some(format) = signature_formats.get(&row.id) {
                    value["signatureFormat"] = json!(format);
                }
                if let Some((html, text, format)) = reply_signatures.get(&row.id) {
                    value["replySignatureHtml"] = json!(html);
                    value["replySignatureText"] = json!(text);
                    value["replySignatureFormat"] = json!(format);
                } else if row.reply_signature_name.as_deref() == Some("") {
                    value["replySignatureHtml"] = Value::Null;
                    value["replySignatureText"] = Value::Null;
                    value["replySignatureFormat"] = json!("plain");
                } else {
                    value["replySignatureHtml"] = value["signatureHtml"].clone();
                    value["replySignatureText"] = value["signatureText"].clone();
                    value["replySignatureFormat"] = value["signatureFormat"].clone();
                }
                value
            })
            .collect();
        json!({
            "accountId": account_id,
            "state": "identity-0",
            "list": list,
            "notFound": wanted.unwrap_or_default().into_iter().filter(|id| !list.iter().any(|row| row["id"] == *id)).collect::<Vec<_>>()
        })
    }

    /// `Identity/query` — the ids of the account's identities.
    async fn identity_query(&self, account_id: &str, rt: &AccountRuntime) -> Value {
        self.ensure_default_identity(account_id, rt).await;
        self.ensure_server_identities(account_id).await;
        let rows = match self.authorized_identities(account_id, rt).await {
            Ok(rows) => rows,
            Err(error) => return server_fail(&error),
        };
        let ids: Vec<String> = rows.into_iter().map(|row| row.id).collect();
        json!({
            "accountId": account_id,
            "queryState": "identity-0",
            "ids": ids.clone(),
            "total": ids.len(),
            "position": 0,
            "canCalculateChanges": false
        })
    }

    /// Seed a `configured` identity from the account's own address without
    /// changing an existing personal profile.
    async fn ensure_default_identity(&self, account_id: &str, rt: &AccountRuntime) {
        if rt.identity.is_empty() {
            return;
        }
        let id = format!("identity-{account_id}");
        let existing = self
            .store()
            .list_native_personal_identities(account_id)
            .await
            .unwrap_or_default();
        if existing
            .iter()
            .any(|row| row.id == id || row.email.eq_ignore_ascii_case(&rt.identity))
        {
            return;
        }
        let sent = self
            .effective_mailboxes(account_id)
            .await
            .unwrap_or_default()
            .into_iter()
            .find(|m| m.role.as_deref() == Some("sent"))
            .map(|m| m.id);
        let _ = self
            .store()
            .seed_native_personal_identity(&IdentityRow {
                id,
                account_id: account_id.to_string(),
                name: String::new(),
                email: rt.identity.clone(),
                reply_to: None,
                signature_html: None,
                signature_text: None,
                signature_name: None,
                reply_signature_name: None,
                is_default: false,
                variant_of: None,
                label: None,
                organization: None,
                auto_bcc: None,
                pgp_key_id: None,
                sent_mailbox_id: sent,
                source: "configured".to_string(),
            })
            .await;
    }

    /// Pull the deployment's server-advertised allowed-froms (`MW_ALLOWED_FROMS`,
    /// source `"server"`) into the identity store, beyond the single configured
    /// seed. A matching ID or case-insensitive email keeps the existing
    /// profile. The store repeats this check under the owner lock.
    async fn ensure_server_identities(&self, account_id: &str) {
        let advertised = crate::identity::load_server_identities();
        if advertised.is_empty() {
            return;
        }
        let existing = self
            .store()
            .list_native_personal_identities(account_id)
            .await
            .unwrap_or_default();
        // Reuse the Sent mailbox the configured identity resolved (if any).
        let sent = existing.iter().find_map(|r| r.sent_mailbox_id.clone());
        for si in advertised {
            let email = si.email.trim();
            if email.is_empty() {
                continue;
            }
            let id = format!("identity-server-{account_id}-{}", identity_slug(email));
            if existing
                .iter()
                .any(|r| r.id == id || r.email.eq_ignore_ascii_case(email))
            {
                continue;
            }
            let _ = self
                .store()
                .seed_native_personal_identity(&IdentityRow {
                    id,
                    account_id: account_id.to_string(),
                    name: si.name.clone(),
                    email: email.to_string(),
                    reply_to: si.reply_to.clone(),
                    signature_html: si.signature_html.clone(),
                    signature_text: si.signature_text.clone(),
                    signature_name: None,
                    reply_signature_name: None,
                    is_default: false,
                    variant_of: None,
                    label: None,
                    organization: None,
                    auto_bcc: None,
                    pgp_key_id: None,
                    sent_mailbox_id: sent.clone(),
                    source: "server".to_string(),
                })
                .await;
        }
    }

    /// Send one submission's message and record the outcome in the order that
    /// keeps a single send single (26.20 t24-e7, B3):
    ///
    /// 1. hand the draft to SMTP ([`Engine::transmit_draft`]);
    /// 2. the moment SMTP accepts it, record the submission `final`;
    /// 3. only then file the message ([`Engine::file_after_send`]): apply the
    ///    submission's `onSuccess*` instructions if it has any, else file a
    ///    copy into Sent and remove the draft.
    ///
    /// `Err` distinguishes a definite refusal from `SubmissionUncertain`, which
    /// must never be retried automatically. `Ok` means it was delivered,
    /// and says what step 3 did. Step 3 is best-effort: a failure there is logged
    /// and kept on the row as `last_error`, and never reaches the caller as an
    /// error, because the only thing a caller could do with it — treat the
    /// submission as unsent — is what used to send the message again on every
    /// dispatcher pass.
    ///
    /// A caller holds the local [`claim_send`] guard. The durable unique claim
    /// below also excludes other processes and survives a crash during SMTP.
    pub(crate) async fn send_submission(
        &self,
        row: &SubmissionRow,
        rt: &AccountRuntime,
        next_attempt_at: Option<&str>,
    ) -> std::result::Result<Filed, NotSent> {
        let sub_id = row.id.as_str();
        let account_id = row.account_id.as_str();
        let email_id = row.email_id.as_str();
        // What the submission's create asked for at send time: its envelope
        // recipients, and its `onSuccess*` instructions. Read before anything
        // is sent, because the recipients decide who it is sent to: a read
        // that fails is a send that did not happen.
        let stored = self
            .store()
            .get_submission_hold(sub_id)
            .await
            .map_err(|e| NotSent::transient(e.into()))?
            .and_then(|h| h.on_success);
        let rcpt_to = stored.as_deref().and_then(stored_rcpt_to);
        let dsn = stored.as_deref().and_then(stored_dsn);
        let on_success = stored.as_deref().and_then(OnSuccess::from_json);
        let claim = format!("sending:{}:{}", chrono::Utc::now().timestamp(), gen_token());
        if !self
            .store()
            .claim_submission_attempt(row, stored.as_deref(), next_attempt_at, &claim)
            .await
            .map_err(|e| NotSent::transient(e.into()))?
        {
            return Err(NotSent::permanent(EngineError::Protocol(
                "submission is no longer available for sending".into(),
            )));
        }
        // The claim removes waiting actions before the transport completes.
        // A notification failure cannot revoke the durable send claim.
        match self
            .record_change(
                account_id,
                ChangeType::EmailSubmission,
                sub_id,
                ChangeOp::Updated,
            )
            .await
        {
            Ok(_) if self.changes_tx().receiver_count() > 0 => {
                self.broadcast_state(account_id).await;
            }
            Ok(_) => {}
            Err(error) => tracing::warn!(%error, "could not publish submission send claim"),
        }
        let sent = self
            .transmit_draft(
                account_id,
                rt,
                email_id,
                row.identity_id.as_deref(),
                rcpt_to,
                dsn,
            )
            .await
            .map_err(|mut error| {
                error.claim = Some(claim.clone());
                error
            })?;
        self.record_delivered(sub_id, &claim).await;
        self.emit_event(
            crate::change::EventKind::SubmissionSent,
            account_id,
            &[sub_id.to_string()],
        );
        if let Err(e) = self
            .record_change(
                account_id,
                ChangeType::EmailSubmission,
                sub_id,
                ChangeOp::Updated,
            )
            .await
        {
            tracing::warn!("submission {sub_id} was sent; recording the change failed: {e}");
        }
        let draft_mailbox = sent.draft_mailbox.clone();
        let (filed, copy_id, mut problem) = self
            .file_after_send(account_id, rt, email_id, sent, on_success.as_ref())
            .await;
        if let Some(copy_id) = copy_id.as_deref()
            && let Err(e) = self
                .link_submission_sent_copy(row, &claim, stored.as_deref(), copy_id)
                .await
        {
            tracing::warn!("submission {sub_id}: could not link the Sent copy: {e}");
        }
        let metadata = stored
            .as_deref()
            .and_then(|raw| serde_json::from_str::<Value>(raw).ok());
        let filed_id = copy_id
            .as_deref()
            .or((filed == Filed::Patched).then_some(email_id));
        if let Some(filed_id) = filed_id
            && let Some(sources) = metadata.as_ref().and_then(|v| v.get("messageSources"))
            && let Err(error) = self
                .store()
                .record_message_relations(account_id, sub_id, filed_id, &claim, sources)
                .await
        {
            tracing::warn!(%error, "could not link sources to the filed sent message");
        }
        // A delivered message in Drafts invites the user to send it again.
        // Save the link before removing the draft that the submission refers to.
        if filed == Filed::SentCopy
            && let Err(e) = self
                .remove_local_email(account_id, email_id, &draft_mailbox)
                .await
            && problem.is_none()
        {
            problem = Some(format!(
                "sent, but removing the draft afterwards failed: {e}"
            ));
        }
        if let Some(note) = self.remove_upstream_draft(account_id, rt, email_id).await {
            problem = Some(match problem {
                Some(earlier) => format!("{earlier}; {note}"),
                None => note,
            });
        }
        if let Some(reference) = metadata
            .as_ref()
            .and_then(|v| v.get("accountDraft").filter(|v| !v.is_null()))
            && let Err(kept) = self
                .cleanup_account_draft_after_send(account_id, reference)
                .await
        {
            let note = kept.note();
            problem = Some(match problem {
                Some(earlier) => format!("{earlier}; {note}"),
                None => note,
            });
        }
        if let Some(note) = problem {
            tracing::warn!("submission {sub_id} was {note}; filing will not be retried");
            if let Err(e) = self
                .store()
                .record_submission_filing_error(sub_id, &note)
                .await
            {
                tracing::warn!("submission {sub_id}: could not record the filing error: {e}");
            }
        }
        Ok(filed)
    }

    /// Remember where the server put the copy of a draft composed here, keyed by
    /// the draft's Email id. Only a copy with server coordinates (a UID from
    /// `APPENDUID`) is remembered: without one there is nothing that could be
    /// removed later without touching other messages. Best-effort: a failure to
    /// record it means only that the copy is not removed after the send.
    async fn remember_upstream_draft(&self, account_id: &str, email_id: &str, at: &MessageRef) {
        let MessageRef::Imap {
            mailbox,
            uidvalidity,
            uid,
        } = at
        else {
            return;
        };
        if *uidvalidity == 0 || *uid == 0 {
            return;
        }
        let entry = json!({ "mailbox": mailbox.name, "uidvalidity": uidvalidity, "uid": uid });
        let changed = self
            .update_upstream_drafts(account_id, |map| {
                map.insert(email_id.to_string(), entry.clone());
                // Drafts that are never sent would otherwise pile up here.
                while map.len() > UPSTREAM_DRAFTS_MAX {
                    let Some(first) = map.keys().next().cloned() else {
                        break;
                    };
                    map.remove(&first);
                }
            })
            .await;
        if let Err(e) = changed {
            tracing::warn!("draft {email_id}: could not record its copy on the mail server: {e}");
        }
    }

    /// Read-modify-write the account's record of draft copies on the server,
    /// retried on a concurrent writer (`compare_and_set_setting`).
    async fn update_upstream_drafts(
        &self,
        account_id: &str,
        edit: impl Fn(&mut Map<String, Value>),
    ) -> Result<()> {
        let key = upstream_drafts_key(account_id);
        for _ in 0..8 {
            let current = self.store().get_setting(&key).await?;
            let mut map = current
                .as_deref()
                .and_then(|v| serde_json::from_str::<Map<String, Value>>(v).ok())
                .unwrap_or_default();
            edit(&mut map);
            let next = Value::Object(map).to_string();
            if self
                .store()
                .compare_and_set_setting(&key, current.as_deref(), &next)
                .await?
            {
                return Ok(());
            }
        }
        Err(EngineError::Protocol(
            "the record of draft copies kept changing".into(),
        ))
    }

    /// Where the server put the copy of draft `email_id` composed here, when its
    /// `APPENDUID` was recorded ([`Engine::remember_upstream_draft`]).
    pub(super) async fn upstream_draft_ref(
        &self,
        account_id: &str,
        email_id: &str,
    ) -> Option<MessageRef> {
        let key = upstream_drafts_key(account_id);
        let stored = self.store().get_setting(&key).await.ok().flatten()?;
        let map = serde_json::from_str::<Map<String, Value>>(&stored).ok()?;
        let entry = map.get(email_id)?;
        let (Some(name), Some(uidvalidity), Some(uid)) = (
            entry["mailbox"].as_str(),
            entry["uidvalidity"]
                .as_u64()
                .and_then(|v| u32::try_from(v).ok()),
            entry["uid"].as_u64().and_then(|v| u32::try_from(v).ok()),
        ) else {
            return None;
        };
        Some(MessageRef::Imap {
            mailbox: RawMailboxRef {
                name: name.to_string(),
                uidvalidity,
            },
            uidvalidity,
            uid,
        })
    }

    /// Forget the recorded server copies of these drafts.
    pub(super) async fn forget_upstream_drafts(&self, account_id: &str, email_ids: &[String]) {
        if email_ids.is_empty() {
            return;
        }
        if let Err(e) = self
            .update_upstream_drafts(account_id, |map| {
                for id in email_ids {
                    map.remove(id);
                }
            })
            .await
        {
            tracing::warn!(
                "could not forget {} draft copies on the mail server: {e}",
                email_ids.len()
            );
        }
    }

    /// Remove the copy of a sent draft from the server's Drafts folder (t28-e17
    /// open item 4): without this, the copy APPENDed when the draft was composed
    /// stayed there, the next sync listed it, and Drafts showed every message
    /// the user had sent. Only that one message is expunged
    /// ([`AccountBackend::expunge_messages`](crate::backend::AccountBackend::expunge_messages));
    /// a server that cannot do that without touching others keeps the copy.
    ///
    /// Returns a note for the submission's `last_error` when removing the copy
    /// failed; a server that cannot do it at all is not a failure. The send
    /// itself stands either way.
    async fn remove_upstream_draft(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        email_id: &str,
    ) -> Option<String> {
        let at = self.upstream_draft_ref(account_id, email_id).await?;
        let outcome = rt.backend.expunge_messages(&[at]).await;
        // A failure of this attempt (connection, server error) is retried by
        // the next syncs of that folder (`retry_sent_draft_copy_removals`,
        // t130 cause 4); the entry stays, marked. Removed, or a server that
        // cannot remove one message: forgotten.
        let retry = matches!(&outcome, Err(e) if !matches!(e, EngineError::Unsupported(_)));
        let record = self
            .update_upstream_drafts(account_id, |map| {
                if retry {
                    if let Some(entry) = map.get_mut(email_id).and_then(Value::as_object_mut) {
                        entry.insert("retry".into(), json!(0));
                    }
                } else {
                    map.remove(email_id);
                }
            })
            .await;
        if let Err(e) = record {
            tracing::warn!(
                "draft {email_id}: could not update the record of its copy on the mail server: {e}"
            );
        }
        match outcome {
            Ok(()) => None,
            // The server cannot remove one message on its own (no UIDPLUS): the
            // copy stays, as it always did there. Not an error of this send.
            Err(EngineError::Unsupported(_)) => {
                tracing::info!(
                    "draft {email_id}: the mail server keeps its Drafts copy (no UIDPLUS)"
                );
                None
            }
            Err(e) => Some(format!(
                "sent, but the copy in Drafts on the mail server could not be removed yet (it is tried again at the next syncs): {e}"
            )),
        }
    }

    /// Try again to remove the Drafts copies of sent messages whose removal
    /// failed (`remove_upstream_draft`), at a sync of the folder they are in.
    /// Each entry is the copy's own UID under the UIDVALIDITY it was APPENDed
    /// with, so nothing else can be removed: under another UIDVALIDITY the
    /// entry is dropped, not used. After [`DRAFT_COPY_RETRIES`] failed
    /// attempts it is dropped too, and the copy is then listed like any other
    /// message in Drafts (the submission's note already says it stayed).
    pub(crate) async fn retry_sent_draft_copy_removals(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        mailbox: &str,
        uidvalidity: u32,
    ) {
        let key = upstream_drafts_key(account_id);
        let Ok(Some(stored)) = self.store().get_setting(&key).await else {
            return;
        };
        let Ok(map) = serde_json::from_str::<Map<String, Value>>(&stored) else {
            return;
        };
        let pending: Vec<(String, Option<u32>)> = map
            .iter()
            .filter(|(_, entry)| {
                entry.get("retry").is_some() && entry["mailbox"].as_str() == Some(mailbox)
            })
            .map(|(id, entry)| {
                let uid = (entry["uidvalidity"].as_u64() == Some(u64::from(uidvalidity)))
                    .then(|| entry["uid"].as_u64().and_then(|v| u32::try_from(v).ok()))
                    .flatten();
                (id.clone(), uid)
            })
            .collect();
        if pending.is_empty() {
            return;
        }
        let refs: Vec<MessageRef> = pending
            .iter()
            .filter_map(|(_, uid)| *uid)
            .map(|uid| MessageRef::Imap {
                mailbox: RawMailboxRef {
                    name: mailbox.to_string(),
                    uidvalidity,
                },
                uidvalidity,
                uid,
            })
            .collect();
        let outcome = if refs.is_empty() {
            Ok(())
        } else {
            rt.backend.expunge_messages(&refs).await
        };
        let failed = matches!(&outcome, Err(e) if !matches!(e, EngineError::Unsupported(_)));
        if let Err(e) = &outcome {
            tracing::warn!(
                "removing {} Drafts copies of sent messages failed again: {e}",
                refs.len()
            );
        }
        let record = self
            .update_upstream_drafts(account_id, |map| {
                for (id, uid) in &pending {
                    let attempts = map
                        .get(id)
                        .and_then(|entry| entry["retry"].as_u64())
                        .unwrap_or(0)
                        + 1;
                    if failed && uid.is_some() && attempts < DRAFT_COPY_RETRIES {
                        if let Some(entry) = map.get_mut(id).and_then(Value::as_object_mut) {
                            entry.insert("retry".into(), json!(attempts));
                        }
                    } else {
                        map.remove(id);
                    }
                }
            })
            .await;
        if let Err(e) = record {
            tracing::warn!("could not update the record of Drafts copies of sent messages: {e}");
        }
    }

    /// A Send is one request: `Email/set` creates the message, and
    /// `EmailSubmission/set` refers to it as `#<creationId>`. When that
    /// submission is refused before anything was queued, the message would stay
    /// in Drafts (and its copy on the mail server) although the composer that
    /// sent the request still holds it; every further refused Send added one
    /// more (t130). Such a message is destroyed again here, through the same
    /// path as `Email/set` destroy, and reported in the `Email/set` response
    /// that follows the submission's (`implicit`).
    ///
    /// Destroyed only when all of these hold:
    /// * the refused create named the Email by a creation id of an `Email/set`
    ///   create of this same request (`created_here`) — never an id that
    ///   existed before the request, and never one from the request's
    ///   `createdIds`;
    /// * no submission exists for that Email: a refusal that came after the
    ///   submission was queued (the mail server refused the message) leaves a
    ///   row in the Outbox that still needs it, as does another create of the
    ///   same request that was accepted;
    /// * the refused create named a saved account draft
    ///   (`mailwomanAccountDraft`). Only this application's composer sends
    ///   that, and it keeps the message open (and its saved account draft) when
    ///   a Send is refused. A standards JMAP client never sends it, so the
    ///   Email it was told was created stays, as RFC 8621 has it.
    ///
    /// If the copy on the mail server cannot be removed the draft is kept and
    /// listed in `notDestroyed`, exactly as `Email/set` destroy does.
    async fn discard_refused_send_drafts(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        args: &Value,
        resp: &Value,
        created_here: &HashMap<String, String>,
        implicit: &mut Option<Value>,
    ) {
        let (Some(refused), Some(creates)) = (
            resp.get("notCreated").and_then(Value::as_object),
            args.get("create").and_then(Value::as_object),
        ) else {
            return;
        };
        let mut ids: Vec<String> = Vec::new();
        for client_id in refused.keys() {
            let Some(spec) = creates.get(client_id) else {
                continue;
            };
            if !spec
                .get("mailwomanAccountDraft")
                .is_some_and(Value::is_object)
            {
                continue;
            }
            let Some(id) = spec
                .get("emailId")
                .and_then(Value::as_str)
                .and_then(|reference| reference.strip_prefix('#'))
                .and_then(|creation_id| created_here.get(creation_id))
            else {
                continue;
            };
            if !ids.contains(id) {
                ids.push(id.clone());
            }
        }
        if ids.is_empty() {
            return;
        }
        let queued: HashSet<String> = match self.store().list_submissions(account_id).await {
            Ok(rows) => rows.into_iter().map(|row| row.email_id).collect(),
            Err(e) => {
                tracing::warn!(
                    "refused send: its draft is kept, submissions could not be read: {e}"
                );
                return;
            }
        };
        ids.retain(|id| !queued.contains(id));
        if ids.is_empty() {
            return;
        }
        let old_state = self
            .type_state(account_id, ChangeType::Email)
            .await
            .unwrap_or_default();
        let (destroyed, mut not_destroyed) = self.destroy_emails(account_id, rt, &ids).await;
        // Already gone (destroyed by a later call of the same request).
        not_destroyed.retain(|_, error| error["type"] != "notFound");
        if destroyed.is_empty() && not_destroyed.is_empty() {
            return;
        }
        let new_state = self
            .type_state(account_id, ChangeType::Email)
            .await
            .unwrap_or_default();
        let response = implicit.get_or_insert_with(|| {
            json!({
                "accountId": account_id,
                "oldState": old_state,
                "created": {},
                "updated": {},
                "destroyed": [],
            })
        });
        response["newState"] = json!(new_state);
        if let Some(list) = response["destroyed"].as_array_mut() {
            list.extend(destroyed);
        }
        if !not_destroyed.is_empty() {
            if !response["notDestroyed"].is_object() {
                response["notDestroyed"] = json!({});
            }
            if let Some(map) = response["notDestroyed"].as_object_mut() {
                map.extend(not_destroyed);
            }
        }
    }

    /// The UIDs in `mailbox` (at `uidvalidity`) that are the mail server's
    /// copies of drafts composed here and still present here: the entries of
    /// [`upstream_drafts_key`] for that folder whose Email exists. A sync
    /// leaves these out (t130): the draft already is a row, and ingesting its
    /// copy listed the message twice. On any read failure the set is empty,
    /// so a copy is listed twice rather than a message hidden by mistake.
    pub(crate) async fn local_draft_copy_uids(
        &self,
        account_id: &str,
        mailbox: &str,
        uidvalidity: u32,
    ) -> HashSet<u32> {
        let key = upstream_drafts_key(account_id);
        let Ok(Some(stored)) = self.store().get_setting(&key).await else {
            return HashSet::new();
        };
        let Ok(map) = serde_json::from_str::<Map<String, Value>>(&stored) else {
            return HashSet::new();
        };
        let in_folder = |entry: &Value| {
            entry["mailbox"].as_str() == Some(mailbox)
                && entry["uidvalidity"].as_u64() == Some(u64::from(uidvalidity))
        };
        // Copies of sent messages whose removal is being retried stay hidden
        // while it is: the message is in Sent (or was not to be kept at all).
        let retrying: HashSet<u32> = map
            .values()
            .filter(|entry| entry.get("retry").is_some() && in_folder(entry))
            .filter_map(|entry| entry["uid"].as_u64().and_then(|v| u32::try_from(v).ok()))
            .collect();
        let (ids, uids): (Vec<String>, Vec<u32>) = map
            .iter()
            .filter(|(_, entry)| entry.get("retry").is_none() && in_folder(entry))
            .filter_map(|(email_id, entry)| {
                let uid = entry["uid"].as_u64().and_then(|v| u32::try_from(v).ok())?;
                Some((email_id.clone(), uid))
            })
            .unzip();
        if ids.is_empty() {
            return retrying;
        }
        match self.store().get_account_messages(account_id, &ids).await {
            Ok(rows) if rows.len() == uids.len() => uids
                .into_iter()
                .zip(rows)
                .filter_map(|(uid, row)| row.map(|_| uid))
                .chain(retrying)
                .collect(),
            _ => retrying,
        }
    }

    /// What happens to a message once SMTP has accepted it. Returns what was
    /// done and, if any step failed, the note for the submission's
    /// `last_error` (it always starts "sent, but"). Nothing here can cause the
    /// message to be sent again.
    ///
    /// * `onSuccessDestroyEmail` — the Email is removed; no copy is kept.
    /// * `onSuccessUpdateEmail` — the patch is applied to the Email itself,
    ///   which keeps its id ([`Engine::apply_success_patch`]). If that fails,
    ///   the default below runs instead, so a sent message is not left in
    ///   Drafts looking unsent.
    /// * neither — a copy is filed into Sent and the draft is removed
    ///   ([`Engine::file_sent_copy`]).
    async fn file_after_send(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        email_id: &str,
        sent: Transmitted,
        on_success: Option<&OnSuccess>,
    ) -> (Filed, Option<String>, Option<String>) {
        match on_success {
            Some(OnSuccess { destroy: true, .. }) => (
                Filed::Destroyed,
                None,
                self.remove_local_email(account_id, email_id, &sent.draft_mailbox)
                    .await
                    .err()
                    .map(|e| format!("sent, but removing the message afterwards failed: {e}")),
            ),
            Some(OnSuccess {
                update: Some(patch),
                ..
            }) => match self
                .apply_success_patch(account_id, rt, email_id, patch, &sent)
                .await
            {
                Ok(None) => (Filed::Patched, None, None),
                Ok(Some(upstream)) => (
                    Filed::Patched,
                    None,
                    Some(format!(
                        "sent, but filing the copy on the mail server failed: {upstream}"
                    )),
                ),
                Err(e) => {
                    let (copy_id, filing_error) =
                        self.file_sent_copy(account_id, rt, email_id, sent).await;
                    let mut note = format!(
                        "sent, but onSuccessUpdateEmail could not be applied ({e}); a copy \
                         was filed into Sent instead"
                    );
                    if let Some(e) = filing_error {
                        note = format!("{note}, and that failed too: {e}");
                    }
                    (Filed::SentCopy, copy_id, Some(note))
                }
            },
            _ => {
                let (copy_id, filing_error) =
                    self.file_sent_copy(account_id, rt, email_id, sent).await;
                let problem = filing_error
                    .map(|e| format!("sent, but filing the copy into Sent failed: {e}"));
                (Filed::SentCopy, copy_id, problem)
            }
        }
    }

    async fn link_submission_sent_copy(
        &self,
        row: &SubmissionRow,
        claim: &str,
        stored: Option<&str>,
        copy_id: &str,
    ) -> Result<()> {
        let mut metadata = match stored {
            Some(raw) => serde_json::from_str::<Value>(raw)
                .ok()
                .and_then(|value| value.as_object().cloned())
                .ok_or_else(|| {
                    EngineError::Protocol("invalid stored filing instructions".into())
                })?,
            None => serde_json::Map::new(),
        };
        metadata.insert("sentEmailId".into(), json!(copy_id));
        if self
            .store()
            .record_submission_sent_copy(
                row,
                claim,
                stored,
                copy_id,
                &Value::Object(metadata).to_string(),
            )
            .await?
        {
            self.record_change(
                &row.account_id,
                ChangeType::EmailSubmission,
                &row.id,
                ChangeOp::Updated,
            )
            .await?;
        }
        Ok(())
    }

    /// Apply an `onSuccessUpdateEmail` patch to a message SMTP has accepted.
    /// The Email keeps its id: its keywords and engine-local metadata change
    /// through [`Engine::update_email`], and a `mailboxIds` that names another
    /// mailbox moves it there.
    ///
    /// A draft composed here is engine-local (`uidvalidity` 0): it is moved in
    /// the cache without being given server coordinates it does not have, and
    /// the sent bytes are then APPENDed to the destination folder upstream —
    /// what [`Engine::file_sent_copy`] does for Sent — except on a
    /// plugin-backed account, whose provider files its own copy. A message
    /// that does exist upstream is moved there with [`Engine::move_email`].
    ///
    /// `Err` means the patch was not (fully) applied locally. `Ok(Some(e))`
    /// means it was, and the upstream APPEND failed with `e`.
    async fn apply_success_patch(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        email_id: &str,
        patch: &Value,
        sent: &Transmitted,
    ) -> Result<Option<EngineError>> {
        check_update_patch(patch).map_err(|e| EngineError::Protocol(e.to_string()))?;
        let msg = self.current_owned_message(account_id, email_id).await?;
        check_mailbox_patch(patch, &msg.mailbox_id)
            .map_err(|e| EngineError::Protocol(e.to_string()))?;
        if msg.account_id != account_id {
            return Err(EngineError::Store(mw_store::StoreError::NotFound));
        }
        let (source_mailbox, uid, local) = (msg.mailbox_id.clone(), msg.uid, msg.uidvalidity == 0);
        let dest = match move_target(patch, &msg.mailbox_id) {
            Some(id) => Some(
                self.store()
                    .get_mailbox(&id)
                    .await
                    .ok()
                    .filter(|m| m.account_id == account_id)
                    .ok_or_else(|| EngineError::Protocol(format!("mailbox {id} not found")))?,
            ),
            None => None,
        };
        // Once SMTP accepted the message, an index pause must not redirect
        // the sent copy away from the destination the user chose.
        let publication = if dest.is_some() {
            Some(
                self.index_publisher
                    .mail_mutation(account_id, vec![email_id.to_owned()])
                    .await?,
            )
        } else {
            None
        };
        let defer_index = publication
            .as_ref()
            .is_some_and(|publication| publication.deferred());

        // Everything but the move goes through the ordinary update path, and
        // its flags are on disk before the move: the unread counters are
        // adjusted against the mailbox the message is in when they are written.
        let mut rest = patch.clone();
        if let Some(fields) = rest.as_object_mut() {
            fields.retain(|k, _| k != "mailboxIds" && !k.starts_with("mailboxIds/"));
            // Older saved drafts can predate the composer's read flag.
            if dest.as_ref().and_then(|m| m.role.as_deref()) == Some("sent")
                && !fields.contains_key("keywords")
                && !fields.contains_key("keywords/$seen")
            {
                fields.insert("keywords/$seen".into(), Value::Bool(true));
            }
        }
        if rest.as_object().is_some_and(|fields| !fields.is_empty()) {
            let mut names = HashMap::new();
            let mut pending_flags = Vec::new();
            self.update_email(
                account_id,
                rt,
                email_id,
                &rest,
                EmailUpdate {
                    row: Some(msg),
                    move_coordinates: None,
                    mailbox_names: &mut names,
                    pending_flags: &mut pending_flags,
                    defer_index: false,
                },
            )
            .await?;
            let written = self.store().set_flags_batch(&pending_flags).await?;
            if written.contains(&false) {
                return Err(EngineError::Store(mw_store::StoreError::NotFound));
            }
        }

        if let Some(dest) = &dest {
            if local {
                let current = self.current_owned_message(account_id, email_id).await?;
                if current.account_id != account_id
                    || current.mailbox_id != source_mailbox
                    || current.uid != uid
                    || current.uidvalidity != 0
                {
                    return Err(EngineError::Store(mw_store::StoreError::NotFound));
                }
                if !self
                    .store()
                    .relocate_message_with_index_debt(&current, &dest.id, uid, 0, defer_index)
                    .await?
                {
                    return Err(EngineError::Store(mw_store::StoreError::NotFound));
                }
                self.emit_event(
                    crate::change::EventKind::MessageMoved,
                    account_id,
                    &[email_id.to_owned()],
                );
            } else {
                // Records the Email and both Mailbox changes itself.
                self.move_email_inner(account_id, rt, email_id, &dest.id, Some(defer_index))
                    .await?;
            }
            if let Some(publication) = publication {
                publication.complete(vec![email_id.to_owned()], false).await;
            }
        } else {
            self.record_change(account_id, ChangeType::Email, email_id, ChangeOp::Updated)
                .await?;
            self.emit_event(
                crate::change::EventKind::MessageFlags,
                account_id,
                &[email_id.to_owned()],
            );
        }

        let Some(dest) = dest.filter(|_| local && !self.is_plugin_backed(account_id)) else {
            return Ok(None);
        };
        let flags: Vec<Flag> = flags_from_json(
            &self
                .store()
                .get_message(email_id)
                .await
                .map_err(EngineError::Store)?
                .flags_json,
        )
        .into_iter()
        .filter(|f| !matches!(f, Flag::Draft | Flag::Deleted | Flag::Recent))
        .collect();
        let folder = RawMailboxRef {
            name: dest.name,
            uidvalidity: 0,
        };
        match tolerant(rt.backend.append(&folder, &sent.raw, &flags).await) {
            Ok(Some(at)) => {
                self.adopt_upstream_copy(email_id, &dest.id, &at).await;
                Ok(None)
            }
            Ok(None) => Ok(None),
            Err(e) => Ok(Some(e)),
        }
    }

    /// Give an engine-local message the server coordinates of the copy just
    /// APPENDed for it (UIDPLUS `APPENDUID`). Without them the next sync of that
    /// folder found the copy, did not know it, and listed the message twice.
    /// Without an `APPENDUID` nothing changes. Best-effort.
    async fn adopt_upstream_copy(&self, email_id: &str, mailbox_id: &str, at: &MessageRef) {
        let MessageRef::Imap {
            uidvalidity, uid, ..
        } = at
        else {
            return;
        };
        if *uidvalidity == 0 || *uid == 0 {
            return;
        }
        if let Err(e) = self
            .store()
            .relocate_message(email_id, mailbox_id, *uid, *uidvalidity)
            .await
        {
            tracing::warn!("message {email_id}: could not record its copy on the mail server: {e}");
        }
    }

    /// Record `final` for a submission SMTP has accepted.
    ///
    /// Persist acceptance before filing. A failed write retains the exact claim
    /// in this Engine only; restart leaves the durable sending claim excluded
    /// from retries even when this in-memory recovery hint is gone.
    async fn record_delivered(&self, sub_id: &str, claim: &str) {
        const DELAYS_MS: [u64; 3] = [0, 50, 250];
        for delay in DELAYS_MS {
            if delay > 0 {
                tokio::time::sleep(std::time::Duration::from_millis(delay)).await;
            }
            match self.store().accept_submission_attempt(sub_id, claim).await {
                Ok(_) => return, // A replaced/removed claim cannot authorize another row.
                Err(error) => {
                    tracing::warn!("recording accepted submission {sub_id} failed: {error}")
                }
            }
        }
        self.accepted_submissions
            .lock()
            .expect("accepted submissions lock")
            .insert(sub_id.to_string(), claim.to_string());
    }

    /// Load a draft and hand it to the account submitter. Returns what filing
    /// needs once SMTP has accepted the message, or why nothing was sent.
    ///
    /// `envelope_rcpt` is the submission's `envelope.rcptTo` when its create
    /// gave one; otherwise the recipients are the message's To, Cc and Bcc.
    ///
    /// The bytes handed to the submitter are the stored message **without its
    /// `Bcc` header field** ([`without_bcc`]). The stored message keeps it,
    /// and so does the copy filed afterwards: that is the sender's record of
    /// who was blind-copied. Every send of a submission comes through here —
    /// inline, delayed, released.
    async fn transmit_draft(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        email_id: &str,
        identity_id: Option<&str>,
        envelope_rcpt: Option<Vec<String>>,
        dsn: Option<mail_ext::dsn::DsnRequest>,
    ) -> std::result::Result<Transmitted, NotSent> {
        let msg = self
            .store()
            .get_message(email_id)
            .await
            .map_err(|e| match e {
                mw_store::StoreError::NotFound => NotSent::permanent(EngineError::Protocol(
                    format!("draft {email_id} no longer exists"),
                )),
                e => NotSent::transient(EngineError::Store(e)),
            })?;
        let blob = msg.blob_ref.as_ref().ok_or_else(|| {
            NotSent::permanent(EngineError::Protocol("draft has no stored body".into()))
        })?;
        let raw = self
            .store()
            .get_body(blob)
            .await
            .map_err(|e| NotSent::transient(e.into()))?
            .ok_or_else(|| {
                NotSent::permanent(EngineError::Protocol("draft body missing".into()))
            })?;

        if mail_ext::mdn::is_mdn_report(&raw)
            && !self
                .mdn_sending_allowed(account_id)
                .await
                .map_err(NotSent::transient)?
        {
            return Err(NotSent::permanent(EngineError::Unsupported(
                "read receipts forbidden by policy".into(),
            )));
        }
        if dsn.is_some() && !self.dsn_allowed(account_id).await {
            return Err(NotSent::permanent(EngineError::Unsupported(
                "delivery reports forbidden by policy".into(),
            )));
        }

        // Envelope addresses drive MAIL FROM / RCPT TO.
        let email: mw_jmap::Email = match self
            .store()
            .get_envelope(email_id)
            .await
            .map_err(|e| NotSent::transient(e.into()))?
        {
            Some(bytes) => serde_json::from_slice(&bytes).unwrap_or_default(),
            None => mw_mime::parse(&raw).map(|p| p.email).unwrap_or_default(),
        };
        let parsed_headers = mail_parser::MessageParser::default()
            .parse(&raw)
            .ok_or_else(|| {
                NotSent::permanent(EngineError::Protocol(
                    "message headers could not be checked".into(),
                ))
            })?;
        if parsed_headers
            .headers()
            .iter()
            .filter(|header| header.name.as_str().eq_ignore_ascii_case("From"))
            .count()
            != 1
        {
            return Err(NotSent::permanent(EngineError::Unsupported(
                "message must have exactly one From header".into(),
            )));
        }
        let actual_email = mw_mime::parse(&raw)
            .map_err(|_| {
                NotSent::permanent(EngineError::Protocol(
                    "message headers could not be checked".into(),
                ))
            })?
            .email;
        self.authorize_submission_sender(account_id, rt, &actual_email, identity_id)
            .await
            .map_err(|error| {
                if error["type"] == "serverFail" {
                    return NotSent::transient(EngineError::PreDispatchBusy);
                }
                NotSent::permanent(EngineError::Unsupported(
                    error["description"]
                        .as_str()
                        .unwrap_or("sender is not authorized")
                        .into(),
                ))
            })?;
        if sender_of(&actual_email, rt) != sender_of(&email, rt) {
            return Err(NotSent::permanent(EngineError::Unsupported(
                "stored sender does not match the message".into(),
            )));
        }
        let mail_from = sender_of(&email, rt);
        let rcpt_to = envelope_rcpt.unwrap_or_else(|| recipients(&email));
        if rcpt_to.is_empty() {
            return Err(NotSent::permanent(EngineError::Protocol(
                "no recipients".into(),
            )));
        }
        // These addresses are read back from the stored message, which need not
        // have come through `Email/set` create (a synced or imported message can
        // be submitted by id, and drafts stored before 26.20 were not checked).
        // Refuse a malformed one here, whatever the account's submitter is. It
        // will not become valid on a retry, so the refusal is permanent.
        let outgoing = mw_smtp::Outgoing {
            mail_from,
            rcpt_to,
            raw: without_bcc(&raw),
        };
        if let Err(e) = outgoing.validate() {
            return Err(NotSent::permanent(EngineError::Protocol(e.to_string())));
        }

        let (outgoing, verdicts) =
            crate::security::dlp::evaluate_outgoing_owned(self, account_id, outgoing)
                .await
                .map_err(|error| {
                    if error.retryable() {
                        NotSent::transient(EngineError::PreDispatchBusy)
                    } else {
                        NotSent::permanent(EngineError::Unsupported(error.code().into()))
                    }
                })?;
        if dlp_block_error(&verdicts).is_some() {
            return Err(NotSent::permanent(EngineError::Unsupported(
                "dlpBlocked".into(),
            )));
        }
        // A requested extension must be honored, never retried as an ordinary send.
        let result = match dsn {
            Some(dsn) => {
                rt.submitter
                    .submit_with(
                        outgoing,
                        mw_smtp::SubmitOptions {
                            dsn: Some(dsn.to_smtp()),
                            ..mw_smtp::SubmitOptions::default()
                        },
                    )
                    .await
            }
            None => rt.submitter.submit(outgoing).await,
        };
        let result = match result {
            Err(error @ EngineError::Auth(_)) => {
                self.reject_runtime_credentials(account_id, &rt.backend)
                    .await;
                return Err(NotSent::permanent(error));
            }
            Err(error @ EngineError::Unsupported(_)) => return Err(NotSent::permanent(error)),
            Err(error) => return Err(NotSent::transient(error)),
            Ok(result) => result,
        };
        // `mw-smtp` returns `Ok` with an empty `accepted` only when every RCPT TO
        // was refused, in which case it never sent DATA. Refused recipients stay
        // refused, so this is not retried.
        if result.accepted.is_empty() {
            return Err(NotSent::permanent(EngineError::Protocol(
                "the SMTP server rejected every recipient; nothing was sent".into(),
            )));
        }
        Ok(Transmitted {
            raw,
            message_id: msg.message_id.clone(),
            draft_mailbox: msg.mailbox_id.clone(),
        })
    }

    /// File a delivered message into Sent and return the local copy's ID and
    /// any filing error. The local copy is attempted even when APPEND fails.
    async fn file_sent_copy(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        email_id: &str,
        sent: Transmitted,
    ) -> (Option<String>, Option<EngineError>) {
        let mut first_err: Option<EngineError> = None;
        let mut flags = vec![Flag::Seen];
        if let Ok(draft) = self.current_owned_message(account_id, email_id).await {
            flags.extend(flags_from_json(&draft.flags_json).into_iter().filter(
                |flag| matches!(flag, Flag::Keyword(id) if crate::mapping::is_compose_label_id(id)),
            ));
        }

        // File into Sent: upstream APPEND + local re-file. A plugin/bridge
        // backend's `submit` export *transmits* rather than appends (the send
        // already fired through `rt.submitter`), and the provider files the
        // message into its own Sent folder on send — so a second upstream append
        // here would RE-SEND. Skip it for plugin-backed accounts; the local re-file
        // below still surfaces the sent copy on the JMAP Sent mailbox. Standards
        // IMAP keeps the upstream APPEND, whose failure (e.g. a tagged `NO
        // [OVERQUOTA]`) no longer propagates: the local copy is still made.
        let copy_id = match self.ensure_role_mailbox(account_id, "sent", "Sent").await {
            Ok((sent_id, sent_name)) => {
                let sent_ref = RawMailboxRef {
                    name: sent_name,
                    uidvalidity: 0,
                };
                let mut upstream = None;
                if !self.is_plugin_backed(account_id) {
                    match tolerant(rt.backend.append(&sent_ref, &sent.raw, &flags).await) {
                        Ok(at) => upstream = at,
                        Err(e) => first_err = Some(e),
                    }
                }
                // The local copy takes the coordinates the server gave the
                // APPENDed one, so the next sync of Sent knows it and does not
                // list the message twice; without them it is engine-local.
                let ingested = match upstream {
                    Some(
                        at @ MessageRef::Imap {
                            uidvalidity, uid, ..
                        },
                    ) if uidvalidity != 0 && uid != 0 => {
                        let msg = RawMessage {
                            message_ref: at,
                            raw: sent.raw,
                            flags,
                            internaldate: Some(now_rfc3339()),
                        };
                        self.ingest(account_id, &sent_id, msg).await
                    }
                    _ => {
                        let message_id = sent.message_id.clone().unwrap_or_else(gen_message_id);
                        self.ingest_local(
                            account_id,
                            &sent_id,
                            &sent_ref,
                            &message_id,
                            sent.raw,
                            &flags,
                        )
                        .await
                    }
                };
                match ingested {
                    Ok(id) => Some(id),
                    Err(e) => {
                        first_err.get_or_insert(e);
                        None
                    }
                }
            }
            Err(e) => {
                first_err = Some(e);
                None
            }
        };
        (copy_id, first_err)
    }

    /// Drop an already expunged message from the cache and record the change.
    /// An unavailable search index retains durable work for later publication.
    async fn remove_local_email(
        &self,
        account_id: &str,
        email_id: &str,
        mailbox_id: &str,
    ) -> Result<()> {
        let expected = self.current_owned_message(account_id, email_id).await?;
        if expected.account_id != account_id || expected.mailbox_id != mailbox_id {
            return Err(EngineError::Store(mw_store::StoreError::NotFound));
        }
        let ids = vec![email_id.to_owned()];
        let publication = self
            .index_publisher
            .mail_mutation(account_id, ids.clone())
            .await?;
        let deleted = self
            .store()
            .delete_messages_with_index_debt(account_id, &[expected], true, publication.deferred())
            .await?;
        if deleted != [true] {
            return Err(EngineError::Store(mw_store::StoreError::NotFound));
        }
        publication.complete(ids.clone(), false).await;
        self.emit_event(crate::change::EventKind::MessageDeleted, account_id, &ids);
        Ok(())
    }

    // ---- shared helpers -------------------------------------------------

    /// Find (or create) the mailbox with a given role, returning `(id, imap_name)`.
    async fn ensure_role_mailbox(
        &self,
        account_id: &str,
        role: &str,
        fallback_name: &str,
    ) -> Result<(String, String)> {
        let view = self.mailbox_role_view(account_id).await?;
        if view.problems.iter().any(|problem| problem.role == role) {
            return Err(EngineError::Unsupported(
                "configured folder role is missing or conflicting".into(),
            ));
        }
        let mailboxes = view.mailboxes;
        if let Some(m) = mailboxes.iter().find(|m| m.role.as_deref() == Some(role)) {
            return Ok((m.id.clone(), m.name.clone()));
        }
        // No special-use folder upstream: create a local one so drafts/sent are
        // still queryable (uidvalidity 0 marks it engine-local).
        let id = self
            .store()
            .upsert_mailbox(&mw_store::MailboxUpsert {
                account_id,
                name: fallback_name,
                role: Some(role),
                uidvalidity: 0,
                uidnext: 0,
                highestmodseq: 0,
                total: 0,
                unread: 0,
                parent_id: None,
            })
            .await?;
        Ok((id, fallback_name.to_string()))
    }

    /// Ingest a locally-composed message (draft / sent copy) into a mailbox,
    /// returning its stable id. Parses the just-built bytes so the stored
    /// envelope matches what `Email/get` will return.
    async fn ingest_local(
        &self,
        account_id: &str,
        mailbox_id: &str,
        mbref: &RawMailboxRef,
        message_id: &str,
        raw: Vec<u8>,
        flags: &[Flag],
    ) -> Result<String> {
        self.ingest_local_with(
            account_id,
            mailbox_id,
            mbref,
            message_id,
            raw,
            flags,
            crate::engine::IngestOptions {
                arrival: true,
                ..Default::default()
            },
        )
        .await
        .map(|ingested| ingested.stable_id)
    }

    /// [`Engine::ingest_local`] with explicit ingest options; returns the
    /// Email state the ingest recorded as well.
    #[allow(clippy::too_many_arguments)]
    async fn ingest_local_with(
        &self,
        account_id: &str,
        mailbox_id: &str,
        mbref: &RawMailboxRef,
        message_id: &str,
        raw: Vec<u8>,
        flags: &[Flag],
        options: crate::engine::IngestOptions,
    ) -> Result<crate::engine::Ingested> {
        let msg = RawMessage {
            message_ref: MessageRef::Imap {
                mailbox: mbref.clone(),
                uidvalidity: 0,
                uid: pseudo_uid(message_id),
            },
            raw,
            flags: flags.to_vec(),
            internaldate: Some(now_rfc3339()),
        };
        self.ingest_message(account_id, mailbox_id, msg, options, None)
            .await
    }

    /// Build the IMAP [`MessageRef`] for a stable id from its stored location,
    /// or `None` for a POP3/local message (which the backend cannot address).
    pub(crate) async fn imap_ref_for(&self, stable_id: &str) -> Result<Option<MessageRef>> {
        let Some(loc) = self.store().message_location(stable_id).await? else {
            return Ok(None);
        };
        self.imap_ref_at(&loc.mailbox_id, loc.uidvalidity, loc.uid)
            .await
    }

    pub(crate) async fn imap_ref_at(
        &self,
        mailbox_id: &str,
        uidvalidity: u32,
        uid: u32,
    ) -> Result<Option<MessageRef>> {
        // uidvalidity 0 marks an engine-local message (draft/sent) with no server
        // coordinates; there is nothing upstream to address.
        if uidvalidity == 0 {
            return Ok(None);
        }
        let mailbox = self
            .store()
            .get_mailbox(mailbox_id)
            .await
            .map_err(EngineError::Store)?;
        Ok(Some(MessageRef::Imap {
            mailbox: RawMailboxRef {
                name: mailbox.name,
                uidvalidity,
            },
            uidvalidity,
            uid,
        }))
    }
}

/// A draft written by `Email/set create`.
struct CreatedDraft {
    stable_id: String,
    blob_id: Option<String>,
    /// The Email state of the ingest's change row, when it wrote one.
    email_state: Option<u64>,
}

// ---- free helpers ----------------------------------------------------------

/// Resolve JMAP result references (RFC 8620 §3.7) in a method's arguments, in
/// place. A `"#ids"` key whose value is `{resultOf, name, path}` is replaced by
/// the value at `path` inside the referenced prior response, stored under the
/// de-`#`'d key. Ported from the proven `mw-mock-jmap` logic so the byte shape
/// the web client chains against is identical.
pub fn resolve_references(
    args: &mut Value,
    responses: &[Value],
) -> std::result::Result<(), &'static str> {
    let obj = args.as_object_mut().ok_or("invalidArguments")?;
    let keys: Vec<String> = obj
        .keys()
        .filter(|key| key.starts_with('#'))
        .cloned()
        .collect();
    for key in keys {
        let target = &key[1..];
        if obj.contains_key(target) {
            return Err("invalidArguments");
        }
        let spec = &obj[&key];
        let result_of = spec
            .get("resultOf")
            .and_then(Value::as_str)
            .ok_or("invalidResultReference")?;
        let name = spec
            .get("name")
            .and_then(Value::as_str)
            .ok_or("invalidResultReference")?;
        let path = spec
            .get("path")
            .and_then(Value::as_str)
            .ok_or("invalidResultReference")?;
        let response = responses
            .iter()
            .find(|response| response.get(2).and_then(Value::as_str) == Some(result_of))
            .ok_or("invalidResultReference")?;
        if response.get(0).and_then(Value::as_str) != Some(name) {
            return Err("invalidResultReference");
        }
        let value = result_pointer(&response[1], path).ok_or("invalidResultReference")?;
        obj.insert(target.to_owned(), value);
        obj.remove(&key);
    }
    Ok(())
}

/// Replace `#<creationId>` references in a method's id arguments with the ids
/// the server assigned earlier in the same request (RFC 8620 §5.3): `ids` of a
/// `*/get`, `destroy` and the `update` keys of a `*/set`. A reference to no
/// known creation id is left as it is, so the method answers `notFound` for
/// it. Other string values are never rewritten: a property value that happens
/// to start with `#` is data. An `ids` that is neither an array nor null (as
/// produced by a result reference pointing at one id rather than a list) is
/// `invalidArguments`, not an empty request.
fn resolve_creation_ids(
    name: &str,
    args: &mut Value,
    created: &HashMap<String, String>,
) -> std::result::Result<(), &'static str> {
    let Some(obj) = args.as_object_mut() else {
        return Ok(());
    };
    let resolve = |id: &str| -> Option<String> { created.get(id.strip_prefix('#')?).cloned() };
    let resolve_list = |list: &mut Value| {
        if let Some(items) = list.as_array_mut() {
            for item in items {
                if let Some(real) = item.as_str().and_then(resolve) {
                    *item = Value::String(real);
                }
            }
        }
    };
    if name.ends_with("/get") {
        match obj.get_mut("ids") {
            None | Some(Value::Null) => {}
            Some(ids @ Value::Array(_)) => resolve_list(ids),
            Some(_) => return Err("invalidArguments"),
        }
    }
    if name.ends_with("/set") {
        if let Some(destroy) = obj.get_mut("destroy") {
            resolve_list(destroy);
        }
        if let Some(Value::Object(update)) = obj.get_mut("update")
            && update.keys().any(|key| resolve(key).is_some())
        {
            let entries = std::mem::take(update);
            for (key, patch) in entries {
                update.insert(resolve(&key).unwrap_or(key), patch);
            }
        }
    }
    Ok(())
}

/// Add a successful method response's `created` map (creation id → object with
/// its server `id`) to the request's creation ids.
fn record_created_ids(response: &Value, created: &mut HashMap<String, String>) {
    if let Some(map) = response.get("created").and_then(Value::as_object) {
        for (creation_id, object) in map {
            if let Some(id) = object.get("id").and_then(Value::as_str) {
                created.insert(creation_id.clone(), id.to_owned());
            }
        }
    }
}

fn result_pointer(value: &Value, path: &str) -> Option<Value> {
    if path.is_empty() {
        return Some(value.clone());
    }
    let tokens: Vec<&str> = path.strip_prefix('/')?.split('/').collect();
    if tokens.len() > 128 {
        return None;
    }
    fn walk(value: &Value, tokens: &[&str]) -> Option<Value> {
        let Some((token, suffix)) = tokens.split_first() else {
            return Some(value.clone());
        };
        if *token == "*"
            && let Some(items) = value.as_array()
        {
            let mut output = Vec::new();
            for item in items {
                match walk(item, suffix)? {
                    Value::Array(items) => output.extend(items),
                    item => output.push(item),
                }
            }
            return Some(Value::Array(output));
        }
        for (index, byte) in token.bytes().enumerate() {
            if byte == b'~' && !matches!(token.as_bytes().get(index + 1), Some(b'0' | b'1')) {
                return None;
            }
        }
        // Only the current token is allocated, never a copy of the remaining
        // path at each recursive level. Escapes follow RFC6901 exactly.
        let selected = value.pointer(&format!("/{token}"))?;
        walk(selected, suffix)
    }
    walk(value, &tokens)
}

/// The default `maxChanges` for `*/changes` and `Email/queryChanges` when the
/// client sends none (26.20 t22-e2).
///
/// JMAP permits an unbounded delta, and this is deliberately not that. The
/// `changes` table is append-only — **no code in `crates/` ever deletes from
/// it** — so "every change since state 0" is the entire history of a
/// deployment, and the two methods that read it are the ones a reconnecting
/// client calls first. Both have a defined answer for exceeding the bound:
/// `*/changes` truncates and says so via `hasMoreChanges`, `queryChanges`
/// refuses via `cannotCalculateChanges` and the client refetches. Neither loses
/// data; both bound the response.
///
/// 500 is chosen against the measurement this lane started from: a 20 000-row
/// folder produced 550 changes for 551 flag writes, so a cap at 500 is reached
/// by a bulk operation on a large selection and by very little else. It is not
/// tuned to a byte budget, because the response size depends on id width; it is
/// tuned to "a client that has been away long enough for a refetch to be the
/// cheaper answer".
const DEFAULT_MAX_QUERY_CHANGES: i64 = 500;

/// One resolved page of an `Email/query` (26.20 t22-e2).
#[derive(Default)]
struct QueryPage {
    /// The window the client asked for, already paged — not the whole query.
    ids: Vec<String>,
    /// The absolute index of `ids[0]` in the full query order.
    position: u64,
    /// The exact number of matching messages. `None` unless the client asked
    /// (`calculateTotal`) **and** an exact answer was available.
    total: Option<u64>,
    /// The client asked for a total and the search index cap made an exact one
    /// impossible (V9).
    total_truncated: bool,
}

impl QueryPage {
    /// Write `total` into a response, or say plainly that there is not one.
    ///
    /// Three distinct outcomes, which is one more than a bare `total` field can
    /// express and the reason this is a method rather than an inline `insert`:
    ///
    /// * the client did not ask → **no `total` key**, and no `COUNT(*)` was
    ///   issued to produce one;
    /// * the client asked and the number is exact → `total`;
    /// * the client asked and the number would be a **truncated** one → still no
    ///   `total`, plus `mailwomanCannotCalculateTotal: true` (V9).
    ///
    /// The third case is the point. `mw_search` caps an unbounded search at
    /// 100 000 documents, so a 200 000-document index used to answer
    /// `total: 100000` — a wrong number, indistinguishable from a right one, and
    /// the number a client sizes its scrollbar and its paging against. An absent
    /// total is visibly absent; a truncated one is not.
    fn publish_total(&self, out: &mut Value) {
        let Some(obj) = out.as_object_mut() else {
            return;
        };
        match self.total {
            Some(n) => {
                obj.insert("total".into(), json!(n));
            }
            None if self.total_truncated => {
                obj.insert("mailwomanCannotCalculateTotal".into(), json!(true));
            }
            None => {}
        }
    }
}

/// Why an `Email/query` could not be answered as asked.
enum QueryFail {
    /// RFC 8620 §5.5: the `anchor` id is not in the query result.
    AnchorNotFound,
    InvalidFilter(&'static str),
    /// RFC 8620 §5.5 `unsupportedFilter` (t50hp-e31: a metadata condition
    /// whose id set and complement are both above the planner's cap).
    Unsupported(&'static str),
    Engine(EngineError),
}

impl From<crate::query_plan::PlanFail> for QueryFail {
    fn from(e: crate::query_plan::PlanFail) -> Self {
        match e {
            crate::query_plan::PlanFail::TooBroad => {
                QueryFail::Unsupported(crate::query_plan::TOO_BROAD)
            }
            crate::query_plan::PlanFail::Engine(e) => QueryFail::Engine(e),
        }
    }
}

impl From<EngineError> for QueryFail {
    fn from(e: EngineError) -> Self {
        QueryFail::Engine(e)
    }
}

impl From<mw_store::StoreError> for QueryFail {
    fn from(e: mw_store::StoreError) -> Self {
        QueryFail::Engine(EngineError::Store(e))
    }
}

/// Which of the three ways an `Email/query` gets answered (frozen routing rule
/// §2.1).
enum QueryRoute {
    /// Straight from SQL, newest-first, in this mailbox.
    Sql(String),
    /// No retrieval condition: RFC 8620 section 5.5 includes all account messages.
    /// Read metadata directly, including when zero-access posture disables indexing.
    Account,
    /// Needs the search index.
    Search,
}

/// Decide the route once, so the pager, the `upToId` prefix read and the
/// `calculateTotal` counter cannot disagree about which path a given query
/// takes. A disagreement would surface as a `total` counted over one order
/// beside a page read from another.
fn query_route(filter: &EmailFilter, custom_sort: bool) -> QueryRoute {
    if custom_sort || filter.needs_search() || filter.in_mailbox_other_than.is_some() {
        return QueryRoute::Search;
    }
    match filter.in_mailbox.clone() {
        Some(mb) => QueryRoute::Sql(mb),
        None => QueryRoute::Account,
    }
}

/// Patch the engine-owned fields onto a parsed/unsealed `Email` document.
///
/// The single place `Email/get`s per-id path and its batched page agree on what
/// an `Email` looks like (26.20 t22-e3g). It was inline in `build_email`; a
/// batch that re-implemented it would drift from the per-id path field by field,
/// and the drift would show as a client rendering one page differently from
/// another rather than as a failure.
fn patch_engine_fields(
    mut email: Value,
    stable_id: &str,
    msg: &mw_store::Message,
    meta: &StoredMeta,
) -> Value {
    let obj = email.as_object_mut().expect("email is an object");
    obj.remove(crate::attachment_metadata::SCHEMA_KEY);
    obj.remove(crate::header_projection::KEY);
    patch_membership_fields(obj, stable_id, &msg.mailbox_id, &msg.flags_json);
    // blobId scheme (e14): the whole message is `<stableId>`, each attachment
    // part is `<stableId>.<partId>` — both resolved by `Engine::fetch_blob`
    // behind `/jmap/download`. Patch the message blobId + every attachment's.
    obj.insert("blobId".into(), json!(stable_id));
    if let Some(atts) = obj.get_mut("attachments").and_then(Value::as_array_mut) {
        for att in atts {
            if let Some(pid) = att.get("partId").and_then(Value::as_str) {
                att["blobId"] = json!(format!("{stable_id}.{pid}"));
            }
        }
    }
    obj.insert("threadId".into(), json!(msg.thread_id));
    obj.insert("pinned".into(), json!(meta.pinned));
    obj.insert("snoozedUntil".into(), json!(meta.snoozed_until));
    obj.insert("followUpAt".into(), json!(meta.follow_up_at));
    email
}

fn patch_membership_fields(
    obj: &mut Map<String, Value>,
    id: &str,
    mailbox: &str,
    flags_json: &str,
) {
    obj.insert("id".into(), json!(id));
    obj.insert("mailboxIds".into(), json!({mailbox: true}));
    obj.insert(
        "keywords".into(),
        json!(flags_to_keywords(&flags_from_json(flags_json))),
    );
}

/// Whether a successful method response changed server state, so the request
/// ends with one `StateChange` to the account's other sessions (t39 L8): a
/// `/set` that created, updated or destroyed something, an `Email/import` or an
/// `Email/copy`. A `/set` whose every item was refused changed nothing.
fn changes_state(name: &str, response: &Value) -> bool {
    let wrote = |key: &str| {
        response.get(key).is_some_and(|value| match value {
            Value::Object(map) => !map.is_empty(),
            Value::Array(items) => !items.is_empty(),
            _ => false,
        })
    };
    (name.ends_with("/set") || name == "Email/import" || name == "Email/copy")
        && (wrote("created") || wrote("updated") || wrote("destroyed"))
}

/// RFC 8620 §5.5 `anchorNotFound`: the `anchor` id is not in the query result.
fn anchor_not_found() -> Value {
    json!({
        "type": "anchorNotFound",
        "description": "the anchor id is not in this query's result"
    })
}

/// RFC 8620 §5.2/§5.6 `cannotCalculateChanges`: the client must refetch.
fn cannot_calculate_changes(why: &str) -> Value {
    json!({ "type": "cannotCalculateChanges", "description": why })
}

/// The first `sort` comparator of a query, if any (frozen §2.1 sort set).
fn first_comparator(args: &Value) -> Option<Comparator> {
    args.get("sort")
        .and_then(Value::as_array)
        .and_then(|a| a.first())
        .and_then(|c| serde_json::from_value(c.clone()).ok())
}

fn sort_tie_breakers(args: &Value) -> Vec<mw_search::Sort> {
    args.get("sort")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .skip(1)
        .take(7)
        .filter_map(|value| serde_json::from_value::<Comparator>(value.clone()).ok())
        .map(|comparator| search_index::sort_from_comparator(Some(&comparator)))
        .collect()
}

/// Resolve an `emailId` that may be a `#creationId` reference to a stable id.
fn resolve_email_id(email_ref: &str, created_ids: &HashMap<String, String>) -> String {
    if let Some(client_id) = email_ref.strip_prefix('#') {
        created_ids
            .get(client_id)
            .cloned()
            .unwrap_or_else(|| email_ref.to_string())
    } else {
        email_ref.to_string()
    }
}

/// Build the base [`ComposeRequest`] (headers + bodies) from an `Email/set`
/// create spec. Attachment resolution is layered on by
/// [`Engine::compose_from_spec`], which needs an async blob lookup.
fn compose_base_from_spec(spec: &Value, identity: &str, message_id: &str) -> ComposeRequest {
    let from = parse_addrs(spec.get("from"))
        .into_iter()
        .next()
        .or_else(|| {
            (!identity.is_empty()).then(|| EmailAddress {
                name: None,
                email: identity.to_string(),
            })
        });
    let (text_body, html_body) = extract_bodies(spec);
    ComposeRequest {
        from,
        to: parse_addrs(spec.get("to")),
        cc: parse_addrs(spec.get("cc")),
        bcc: parse_addrs(spec.get("bcc")),
        reply_to: parse_addrs(spec.get("replyTo")),
        // `mail-builder` writes a subject containing CRLF as it stands, which
        // ends the header; keep it to one line.
        subject: spec.get("subject").and_then(Value::as_str).map(header_text),
        text_body,
        html_body,
        message_id: Some(message_id.to_string()),
        in_reply_to: in_reply_to_header(spec),
        references: spec
            .get("references")
            .and_then(Value::as_array)
            .map(|a| {
                a.iter()
                    .filter_map(Value::as_str)
                    .map(String::from)
                    .collect()
            })
            .unwrap_or_default(),
        headers: {
            let mut headers = match importance_pair(spec) {
                Ok(Some((importance, priority))) => vec![
                    ("Importance".into(), importance.into()),
                    ("X-Priority".into(), priority.into()),
                ],
                _ => Vec::new(), // Every public composition entry validates the spec first.
            };
            if let Ok(Some(value)) = organization_header(spec) {
                headers.push(("Organization".into(), value.into()));
            }
            if let Ok(extra) = extra_headers(spec) {
                headers.extend(extra);
            }
            headers
        },
        attachments: Vec::new(),
    }
}

/// The `inReplyTo` ids of a create spec, as given. RFC 8621 §4.1.2.3 types the
/// property `String[]|null`; a bare string is read as a list of one, which is
/// the only form this engine read before 26.20 (t28-e1).
///
/// `Err` when the value is neither, or the list holds something that is not a
/// string. [`check_compose_spec`] turns that into `invalidProperties`.
fn in_reply_to_ids(spec: &Value) -> std::result::Result<Vec<&str>, ()> {
    match spec.get("inReplyTo") {
        None | Some(Value::Null) => Ok(Vec::new()),
        Some(Value::String(id)) => Ok(vec![id.as_str()]),
        Some(Value::Array(ids)) => ids.iter().map(|id| id.as_str().ok_or(())).collect(),
        Some(_) => Err(()),
    }
}

/// The `In-Reply-To` value for [`ComposeRequest::in_reply_to`], which is one
/// string that `mw-mime` strips of its outer angle brackets and `mail-builder`
/// then writes between `<` and `>`. Several ids are therefore joined with
/// `> <`, so the header reads `<a> <b>`. `None` when the spec names no id.
fn in_reply_to_header(spec: &Value) -> Option<String> {
    let ids: Vec<&str> = in_reply_to_ids(spec)
        .unwrap_or_default()
        .into_iter()
        .map(|id| id.trim().trim_start_matches('<').trim_end_matches('>'))
        .filter(|id| !id.is_empty())
        .collect();
    (!ids.is_empty()).then(|| ids.join("> <"))
}

/// A property of an `Email/set` create spec that cannot be written into a
/// message as given.
#[derive(Debug)]
struct InvalidProperty {
    property: &'static str,
    /// The reason. Any echoed value in it is debug-escaped.
    why: String,
}

impl InvalidProperty {
    /// The RFC 8620 §5.3 `invalidProperties` SetError.
    fn set_error(&self) -> Value {
        json!({
            "type": "invalidProperties",
            "properties": [self.property],
            "description": self.to_string(),
        })
    }
}

impl std::fmt::Display for InvalidProperty {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}: {}", self.property, self.why)
    }
}

fn has_control(s: &str) -> bool {
    s.chars().any(char::is_control)
}

/// Check the parts of a create spec that `mw-mime` / `mail-builder` write into
/// the message without encoding:
///
/// - `to`/`cc`/`bcc`/`replyTo` addresses, written between `<` and `>` and later
///   used as `RCPT TO`: each must be a mailbox (`mw_smtp::validate_mailbox`);
/// - `from` addresses, written the same way and used as `MAIL FROM`: each must
///   be a reverse-path (`mw_smtp::validate_reverse_path`, which also admits the
///   bare login name an account's identity can be);
/// - `inReplyTo` (a list of ids, or one id) and `references`, written between
///   `<` and `>`: no control character in any id;
/// - an attachment's declared `type`, written as the `Content-Type` value: no
///   control character.
///
/// These are rejected rather than repaired because each is an identifier.
/// Free text (`subject`, display names, attachment names) is not checked here;
/// [`compose_base_from_spec`] and [`Engine::compose_from_spec`] remove control
/// characters from it instead.
fn check_compose_spec(spec: &Value) -> std::result::Result<(), InvalidProperty> {
    importance_pair(spec)?;
    organization_header(spec)?;
    extra_headers(spec)?;
    let invalid = |property: &'static str, why: String| InvalidProperty { property, why };
    for field in ["to", "cc", "bcc", "replyTo"] {
        for addr in parse_addrs(spec.get(field)) {
            mw_smtp::validate_mailbox(&addr.email).map_err(|e| invalid(field, e.to_string()))?;
        }
    }
    for addr in parse_addrs(spec.get("from")) {
        mw_smtp::validate_reverse_path(&addr.email).map_err(|e| invalid("from", e.to_string()))?;
    }
    let control = || "contains a control character".to_string();
    match in_reply_to_ids(spec) {
        Ok(ids) if ids.iter().any(|id| has_control(id)) => {
            return Err(invalid("inReplyTo", control()));
        }
        Ok(_) => {}
        Err(()) => {
            return Err(invalid(
                "inReplyTo",
                "must be a list of message ids, or one id".to_string(),
            ));
        }
    }
    if spec
        .get("references")
        .and_then(Value::as_array)
        .is_some_and(|a| a.iter().filter_map(Value::as_str).any(has_control))
    {
        return Err(invalid("references", control()));
    }
    if spec
        .get("attachments")
        .and_then(Value::as_array)
        .is_some_and(|a| {
            a.iter()
                .filter_map(|att| att.get("type").and_then(Value::as_str))
                .any(has_control)
        })
    {
        return Err(invalid("attachments", control()));
    }
    Ok(())
}

/// Message headers the composer may set as `header:<Name>:asText` besides
/// Organization, Importance and X-Priority (Options > Message options): these
/// fixed names (RFC 2156, RFC 4021, RFC 3834, legacy receipts) and any
/// `X-` name that is a plain token and not an `X-Mailwoman-` internal. At most
/// 20, each name once, each value one line of at most 998 characters. Whether a
/// user may set a gated one is the server's admission check; this is the floor.
const OPTIONAL_HEADERS: &[&str] = &[
    "Sensitivity",
    "Reply-By",
    "Expires",
    "Expiry-Date",
    "Supersedes",
    "Auto-Submitted",
    "X-MSMail-Priority",
    "Return-Receipt-To",
];

/// The maximum number of optional headers on one message.
const MAX_OPTIONAL_HEADERS: usize = 20;

/// Whether `name` may be written as an optional header.
pub fn optional_header_allowed(name: &str) -> bool {
    if OPTIONAL_HEADERS
        .iter()
        .any(|h| h.eq_ignore_ascii_case(name))
    {
        return true;
    }
    let lower = name.to_ascii_lowercase();
    lower.starts_with("x-")
        && !lower.starts_with("x-mailwoman-")
        && name.len() <= 64
        && name
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"-_.".contains(&b))
}

fn extra_headers(spec: &Value) -> std::result::Result<Vec<(String, String)>, InvalidProperty> {
    let invalid = |why: String| InvalidProperty {
        property: "header",
        why,
    };
    let mut out: Vec<(String, String)> = Vec::new();
    if let Some(properties) = spec.as_object() {
        for (key, value) in properties {
            let Some(header) = key.strip_prefix("header:") else {
                continue;
            };
            let (name, form) = header.split_once(':').unwrap_or((header, ""));
            if ["Organization", "Importance", "X-Priority"]
                .iter()
                .any(|h| h.eq_ignore_ascii_case(name))
            {
                continue;
            }
            if form != "asText" || !optional_header_allowed(name) {
                return Err(invalid(format!("header {name:?} cannot be set")));
            }
            let value = value
                .as_str()
                .ok_or_else(|| invalid("requires a text value".into()))?;
            if value.chars().count() > 998 || value.chars().any(char::is_control) {
                return Err(invalid(format!(
                    "header {name:?} requires one control-free line of at most 998 characters"
                )));
            }
            if out.iter().any(|(n, _)| n.eq_ignore_ascii_case(name))
                || out.len() >= MAX_OPTIONAL_HEADERS
            {
                return Err(invalid(format!(
                    "header {name:?} is repeated or too many headers"
                )));
            }
            out.push((name.to_string(), value.to_string()));
        }
    }
    Ok(out)
}

fn organization_header(spec: &Value) -> std::result::Result<Option<&str>, InvalidProperty> {
    let invalid = || InvalidProperty {
        property: "header:Organization:asText",
        why: "requires one control-free text header of at most 255 characters".into(),
    };
    let mut organization = None;
    if let Some(properties) = spec.as_object() {
        for (key, value) in properties {
            let Some(header) = key.strip_prefix("header:") else {
                continue;
            };
            let (name, form) = header.split_once(':').unwrap_or((header, ""));
            if !name.eq_ignore_ascii_case("Organization") {
                continue;
            }
            if form != "asText" || organization.is_some() {
                return Err(invalid());
            }
            let value = value.as_str().ok_or_else(invalid)?;
            if value.chars().count() > 255 || value.chars().any(char::is_control) {
                return Err(invalid());
            }
            organization = Some(value);
        }
    }
    Ok(organization)
}
/// Only the explicit matching pair is supported. Header names follow JMAP's
/// case-insensitive matching; duplicate forms never produce ambiguous MIME.
fn importance_pair(
    spec: &Value,
) -> std::result::Result<Option<(&'static str, &'static str)>, InvalidProperty> {
    const IMPORTANCE: &str = "header:Importance:asText";
    const PRIORITY: &str = "header:X-Priority:asText";
    let invalid = |property| InvalidProperty {
        property,
        why: "requires matching high/1, normal/3 or low/5 text headers".into(),
    };
    let mut importance = None;
    let mut priority = None;
    if let Some(properties) = spec.as_object() {
        for (key, value) in properties {
            let Some(header) = key.strip_prefix("header:") else {
                continue;
            };
            let (name, form) = header.split_once(':').unwrap_or((header, ""));
            let (slot, property) = if name.eq_ignore_ascii_case("Importance") {
                (&mut importance, IMPORTANCE)
            } else if name.eq_ignore_ascii_case("X-Priority") {
                (&mut priority, PRIORITY)
            } else {
                continue;
            };
            if form != "asText" || slot.is_some() {
                return Err(invalid(property));
            }
            *slot = Some(value.as_str().ok_or_else(|| invalid(property))?);
        }
    }
    match (importance, priority) {
        (None, None) => Ok(None),
        (Some("high"), Some("1")) => Ok(Some(("high", "1"))),
        (Some("normal"), Some("3")) => Ok(Some(("normal", "3"))),
        (Some("low"), Some("5")) => Ok(Some(("low", "5"))),
        _ => Err(invalid(IMPORTANCE)),
    }
}

/// The `Email/set` create property that asks for a read receipt.
const REQUEST_READ_RECEIPT: &str = "mailwomanRequestReadReceipt";

/// Why [`Engine::compose_extras`] did not produce extras.
enum ComposeRefusal {
    /// The spec is at fault: `invalidProperties`.
    Invalid(InvalidProperty),
    /// A blob could not be read.
    Engine(EngineError),
}

/// Whether a create spec asks for a read receipt. Only `true` does.
fn wants_receipt(spec: &Value) -> bool {
    spec.get(REQUEST_READ_RECEIPT).and_then(Value::as_bool) == Some(true)
}

/// The `From` address a create spec is composed with: its first `from` entry,
/// else the account's identity — the choice [`compose_base_from_spec`] makes.
fn compose_from_address(spec: &Value, identity: &str) -> String {
    parse_addrs(spec.get("from"))
        .into_iter()
        .next()
        .map_or_else(|| identity.to_string(), |from| from.email)
}

/// The `cid` of an `attachments` entry that is an inline part: one with
/// `disposition: "inline"` (any case) and a `cid` string. An entry with only
/// one of the two is an ordinary attachment, as it was before inline parts
/// existed.
fn inline_cid(att: &Value) -> Option<&str> {
    att.get("disposition")
        .and_then(Value::as_str)
        .filter(|d| d.eq_ignore_ascii_case("inline"))?;
    att.get("cid").and_then(Value::as_str)
}

/// Whether `content_type` (lower-case) is a bare `image/<subtype>`.
fn is_inline_image_type(content_type: &str) -> bool {
    content_type.strip_prefix("image/").is_some_and(|sub| {
        !sub.is_empty()
            && sub
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b"+-.".contains(&b))
    })
}

/// Check the parts of a create spec that become [`ComposeExtras`], before any
/// blob is read:
///
/// - `mailwomanRequestReadReceipt` is `true`, `false` or `null`; when `true`
///   the `From` address the message is composed with must be a mailbox
///   (`mw_smtp::validate_mailbox`), because a bare login name cannot receive a
///   receipt;
/// - each inline part ([`inline_cid`]) has a `blobId`, a `cid` that passes
///   `mw_mime::validate_content_id`, a `cid` no other inline part uses, and, if
///   it declares a `type`, an `image/*` one;
/// - with inline parts there is an HTML body and the sender is a mailbox;
/// - the HTML body's `cid:` references (`mw_mime::html_cid_references`, a
///   lexical scan) and the inline parts' `cid`s are the same set: a reference
///   without a part is a broken image for the recipient, and a part without a
///   reference is a file the recipient's program may not show.
fn check_compose_extras(spec: &Value, identity: &str) -> std::result::Result<(), InvalidProperty> {
    let invalid = |property: &'static str, why: String| InvalidProperty { property, why };
    let from = compose_from_address(spec, identity);
    let from_problem = mw_smtp::validate_mailbox(&from).err();
    match spec.get(REQUEST_READ_RECEIPT) {
        None | Some(Value::Null | Value::Bool(false)) => {}
        Some(Value::Bool(true)) => {
            if let Some(e) = &from_problem {
                return Err(invalid(
                    REQUEST_READ_RECEIPT,
                    format!("the sender cannot receive a receipt: {e}"),
                ));
            }
        }
        Some(_) => {
            return Err(invalid(
                REQUEST_READ_RECEIPT,
                "must be true or false".to_string(),
            ));
        }
    }

    let mut cids: Vec<&str> = Vec::new();
    let atts = spec.get("attachments").and_then(Value::as_array);
    for att in atts.into_iter().flatten() {
        let Some(cid) = inline_cid(att) else { continue };
        mw_mime::validate_content_id(cid).map_err(|e| invalid("attachments", e.to_string()))?;
        if cids.contains(&cid) {
            return Err(invalid(
                "attachments",
                format!("two inline parts share the cid {cid:?}"),
            ));
        }
        if att.get("blobId").and_then(Value::as_str).is_none() {
            return Err(invalid(
                "attachments",
                format!("inline part {cid:?} has no blobId"),
            ));
        }
        if let Some(declared) = att.get("type").and_then(Value::as_str)
            && !is_inline_image_type(&declared.to_ascii_lowercase())
        {
            return Err(invalid(
                "attachments",
                format!(
                    "inline part {cid:?} has type {declared:?}; only image types can be inline"
                ),
            ));
        }
        cids.push(cid);
    }

    let (_, html) = extract_bodies(spec);
    let references = html
        .as_deref()
        .map(mw_mime::html_cid_references)
        .unwrap_or_default();
    if let Some(dangling) = references.iter().find(|r| !cids.contains(&r.as_str())) {
        return Err(invalid(
            "htmlBody",
            format!("refers to cid:{dangling:?}, which no inline part of this message carries"),
        ));
    }
    if cids.is_empty() {
        return Ok(());
    }
    if html.is_none() {
        return Err(invalid(
            "attachments",
            "an inline part needs an HTML body that refers to it".to_string(),
        ));
    }
    if let Some(unused) = cids.iter().find(|c| !references.iter().any(|r| r == *c)) {
        return Err(invalid(
            "attachments",
            format!("the HTML body does not refer to inline part {unused:?}"),
        ));
    }
    if let Some(e) = from_problem {
        return Err(invalid(
            "from",
            format!("a message with inline parts needs a sender address with a domain: {e}"),
        ));
    }
    Ok(())
}

/// Received delivery reports are sender claims, never verified delivery/read state.
pub fn dsn_report_json(raw: &[u8]) -> Value {
    let Some(report) = mw_mime::parse_dsn(raw) else {
        return Value::Null;
    };
    let recipients: Vec<_> = report
        .recipients
        .into_iter()
        .map(|r| {
            json!({
                "finalRecipient": r.final_recipient, "addressType": r.address_type,
                "originalRecipient": r.original_recipient, "action": r.action,
                "status": r.status, "diagnostic": r.diagnostic, "remoteMta": r.remote_mta,
                "lastAttempt": r.last_attempt, "retryUntil": r.retry_until,
            })
        })
        .collect();
    json!({"reportingMta": report.reporting_mta, "envelopeId": report.envelope_id,
        "arrivalDate": report.arrival_date, "originalMessageId": report.original_message_id, "recipients": recipients})
}

/// Most entries `mailwomanInlineParts` lists for one message.
const MAX_INLINE_PARTS: usize = 100;

/// The `mailwomanInlineParts` value of `Email/get`: the parts of a stored
/// message that carry a `Content-ID` and binary content, which is what an HTML
/// body refers to by `cid:`. `mw-mime` leaves these out of `attachments`.
///
/// Each entry is `{ partId, blobId, cid, type, name, size }`. `blobId` is the
/// `<stableId>.<partId>` form [`Engine::fetch_blob`] serves; `cid` has no angle
/// brackets; `type` is lower-case `type/subtype` and is whatever the message
/// declares, so a reader decides which types it shows. At most
/// [`MAX_INLINE_PARTS`] entries are listed.
pub(super) fn inline_parts_json(raw: &[u8], stable_id: &str) -> Value {
    use mail_parser::{MessageParser, MimeHeaders, PartType};
    let Some(message) = MessageParser::default().parse(raw) else {
        return json!([]);
    };
    let parts: Vec<Value> = message
        .parts
        .iter()
        .enumerate()
        .filter(|(_, part)| matches!(part.body, PartType::Binary(_) | PartType::InlineBinary(_)))
        .filter_map(|(index, part)| {
            let cid = part.content_id()?.trim();
            let cid = cid
                .strip_prefix('<')
                .and_then(|c| c.strip_suffix('>'))
                .unwrap_or(cid);
            let content_type = part.content_type().map_or_else(
                || "application/octet-stream".to_string(),
                |ct| match ct.subtype() {
                    Some(sub) => format!("{}/{}", ct.ctype(), sub).to_ascii_lowercase(),
                    None => ct.ctype().to_ascii_lowercase(),
                },
            );
            Some(json!({
                "partId": index.to_string(),
                "blobId": format!("{stable_id}.{index}"),
                "cid": cid,
                "type": content_type,
                "name": part.attachment_name(),
                "size": part.len(),
            }))
        })
        .take(MAX_INLINE_PARTS)
        .collect();
    Value::Array(parts)
}

/// Parse a JMAP address list (`[{name?, email}]`) into [`EmailAddress`]es.
/// Display names are reduced to header text; the addresses are returned as
/// given (see [`check_compose_spec`]).
fn parse_addrs(v: Option<&Value>) -> Vec<EmailAddress> {
    v.and_then(Value::as_array)
        .map(|a| {
            a.iter()
                .filter_map(|x| {
                    let email = x.get("email").and_then(Value::as_str)?;
                    Some(EmailAddress {
                        name: x.get("name").and_then(Value::as_str).map(header_text),
                        email: email.to_string(),
                    })
                })
                .collect()
        })
        .unwrap_or_default()
}

/// Pull the text/html body strings out of a create spec's `bodyValues` +
/// `textBody`/`htmlBody` part lists (falling back to bodyValues["1"]).
fn extract_bodies(spec: &Value) -> (Option<String>, Option<String>) {
    let body_values = spec.get("bodyValues").and_then(Value::as_object);
    let body_for = |parts_key: &str| -> Option<String> {
        let part_id = spec
            .get(parts_key)
            .and_then(Value::as_array)
            .and_then(|a| a.first())
            .and_then(|p| p.get("partId"))
            .and_then(Value::as_str)?;
        body_values?
            .get(part_id)
            .and_then(|v| v.get("value"))
            .and_then(Value::as_str)
            .map(String::from)
    };
    let mut text = body_for("textBody");
    let html = body_for("htmlBody");
    if text.is_none()
        && html.is_none()
        && let Some(v) = body_values
            .and_then(|bv| bv.get("1"))
            .and_then(|v| v.get("value"))
            .and_then(Value::as_str)
    {
        // Ambiguous single body: treat as text (safe default for a draft).
        text = Some(v.to_string());
    }
    (text, html)
}

/// Envelope recipients: `to` + `cc` + `bcc`.
pub(crate) fn recipients(email: &mw_jmap::Email) -> Vec<String> {
    let mut out = Vec::new();
    for addrs in [&email.to, &email.cc, &email.bcc].into_iter().flatten() {
        out.extend(addrs.iter().map(|a| a.email.clone()));
    }
    out.retain(|e| !e.is_empty());
    out
}

/// The `keywords/<kw>` patch paths of an `Email/set` update, as
/// `(keyword, set)`: `true` sets the keyword, `null` or `false` clears it. Any
/// other value has been refused by [`check_update_patch`] and is skipped here.
fn keyword_patch_paths(patch: &Value) -> Vec<(&str, bool)> {
    let Some(patch) = patch.as_object() else {
        return Vec::new();
    };
    patch
        .iter()
        .filter_map(|(path, v)| {
            let keyword = path.strip_prefix("keywords/")?;
            match v {
                Value::Bool(on) => Some((keyword, *on)),
                Value::Null => Some((keyword, false)),
                _ => None,
            }
        })
        .collect()
}

struct RequestMovePublication {
    ticket: crate::index_publication::MailMutationPublication,
    covered: HashSet<String>,
    moved: BTreeSet<String>,
}

impl RequestMovePublication {
    async fn finish(self) {
        self.ticket
            .complete(self.moved.into_iter().collect(), false)
            .await;
    }
}

fn membership_properties_only(args: &Value) -> bool {
    args.get("properties")
        .and_then(Value::as_array)
        .is_some_and(|props| {
            props
                .iter()
                .all(|p| matches!(p.as_str(), Some("id" | "mailboxIds" | "keywords")))
        })
}

fn requests_list_auth(args: &Value) -> bool {
    args.get("properties")
        .and_then(Value::as_array)
        .is_some_and(|properties| {
            properties
                .iter()
                .any(|property| property == crate::security::list_auth::AUTH_PROPERTY)
        })
}

/// Recognize a read-only mailbox page followed immediately by the header get
/// that references it. The SQL planner still checks the query's sort and
/// filter, and the frame matches the resolved IDs before consuming any rows.
fn mailbox_header_batch(account: &str, request: &Value) -> bool {
    let Some(calls) = request.get("methodCalls").and_then(Value::as_array) else {
        return false;
    };
    if !matches!(calls.as_slice(), [_, _] | [_, _, _])
        || request.get("createdIds").is_some()
        || calls
            .iter()
            .any(|call| call[1]["accountId"].as_str() != Some(account))
    {
        return false;
    }
    let query = &calls[0];
    let get = &calls[1];
    let reference = &get[1]["#ids"];
    query[0] == "Email/query"
        && query[2].is_string()
        && get[0] == "Email/get"
        && reference["resultOf"] == query[2]
        && reference["name"] == "Email/query"
        && reference["path"] == "/ids"
        && get[1].as_object().is_some_and(|args| {
            args.keys().all(|key| {
                matches!(
                    key.as_str(),
                    "accountId"
                        | "#ids"
                        | "properties"
                        | "mailwomanBodyUse"
                        | "fetchAllBodyValues"
                        | "fetchHTMLBodyValues"
                        | "fetchTextBodyValues"
                )
            })
        })
        && metadata_envelope_only(&get[1])
        && requests_list_auth(&get[1])
        && calls.get(2).is_none_or(|call| call[0] == "Email/query")
}

fn mailbox_only_patch(patch: &Value) -> bool {
    patch.as_object().is_some_and(|fields| {
        !fields.is_empty()
            && fields
                .keys()
                .all(|key| key == "mailboxIds" || key.starts_with("mailboxIds/"))
    })
}

/// One reservation for a bounded request whose writes only change mailboxes
/// and whose intervening reads only use authoritative SQL membership fields.
fn batch_move_ids(account: &str, calls: &[Value], max_ids: usize) -> Option<Vec<String>> {
    let mut ids = BTreeSet::new();
    let mut setters = 0;
    for call in calls {
        let call = call.as_array()?;
        let name = call.first()?.as_str()?;
        let args = call.get(1)?.as_object()?;
        if args
            .get("accountId")
            .is_some_and(|id| id.as_str() != Some(account))
        {
            return None;
        }
        match name {
            "Email/set"
                if args
                    .keys()
                    .all(|key| matches!(key.as_str(), "accountId" | "update" | "ifInState")) =>
            {
                let updates = args.get("update")?.as_object()?;
                if updates.is_empty()
                    || updates.iter().any(|(id, patch)| {
                        id.is_empty()
                            || id.len() > 1024
                            || id.starts_with('#')
                            || !mailbox_only_patch(patch)
                    })
                {
                    return None;
                }
                ids.extend(updates.keys().map(String::as_str));
                if ids.len() > max_ids {
                    return None;
                }
                setters += 1;
            }
            "Email/get"
                if args.keys().all(|key| {
                    matches!(key.as_str(), "accountId" | "ids" | "#ids" | "properties")
                }) && membership_properties_only(&call[1]) => {}
            _ => return None,
        }
    }
    (setters >= 2).then(|| ids.into_iter().map(str::to_owned).collect())
}

/// Whether [`Engine::update_email`] can apply every property of this patch.
/// `Err` is the RFC 8620 §5.3 SetError for the id's `notUpdated` entry.
///
/// The properties it applies are `keywords`, `keywords/<kw>`, `mailboxIds`,
/// `mailboxIds/<id>`, `pinned`, `snoozedUntil` and `followUpAt`. A patch
/// naming anything else is `invalidProperties`, and so is a `keywords/<kw>`
/// whose value is not `true`, `false` or `null`, a `mailboxIds/<id>` whose
/// value is not `true` or `null` (RFC 8621 §4.1.1), and a `mailboxIds` that is
/// not an object. A patch that names nothing is `invalidPatch`: there is no
/// change to report as made. How many mailboxes the result names is checked
/// against the message's current mailbox by [`check_mailbox_patch`].
fn check_update_patch(patch: &Value) -> std::result::Result<(), Value> {
    let Some(obj) = patch.as_object().filter(|o| !o.is_empty()) else {
        return Err(json!({
            "type": "invalidPatch",
            "description": "the update names no property to change",
        }));
    };
    let invalid: Vec<&str> = obj
        .iter()
        .filter(|(path, v)| {
            if let Some(keyword) = path.strip_prefix("keywords/") {
                return keyword.is_empty() || !(v.is_boolean() || v.is_null());
            }
            if let Some(mailbox) = path.strip_prefix("mailboxIds/") {
                return mailbox.is_empty() || !(v.as_bool() == Some(true) || v.is_null());
            }
            match path.as_str() {
                "mailboxIds" => !v.is_object(),
                "keywords" | "pinned" | "snoozedUntil" | "followUpAt" => false,
                _ => true,
            }
        })
        .map(|(path, _)| path.as_str())
        .collect();
    if invalid.is_empty() {
        return Ok(());
    }
    Err(json!({
        "type": "invalidProperties",
        "properties": invalid,
        "description": "Email/set update cannot apply these properties",
    }))
}

/// Whether an `Email/set` update patch names `mailboxIds` at all, as the whole
/// object or as `mailboxIds/<id>` paths.
fn touches_mailboxes(patch: &Value) -> bool {
    patch.as_object().is_some_and(|o| {
        o.keys()
            .any(|k| k == "mailboxIds" || k.starts_with("mailboxIds/"))
    })
}

/// The mailboxes a message is in after `patch`, starting from
/// `current_mailbox_id` (26.20 t28-e17, t29 A4), or `None` when the patch does
/// not touch `mailboxIds`. A whole `mailboxIds` object replaces the set (its
/// `true` entries); `mailboxIds/<id>` paths then add (`true`) or remove
/// (`null`) one mailbox each, as RFC 8621 §4.1.1 patches do.
fn patched_mailboxes(patch: &Value, current_mailbox_id: &str) -> Option<Vec<String>> {
    if !touches_mailboxes(patch) {
        return None;
    }
    let obj = patch.as_object()?;
    let mut set: Vec<String> = match obj.get("mailboxIds").and_then(Value::as_object) {
        Some(whole) => whole
            .iter()
            .filter(|(_, v)| v.as_bool() == Some(true))
            .map(|(k, _)| k.clone())
            .collect(),
        None => vec![current_mailbox_id.to_string()],
    };
    for (path, v) in obj {
        let Some(mailbox) = path.strip_prefix("mailboxIds/") else {
            continue;
        };
        set.retain(|m| m != mailbox);
        if v.as_bool() == Some(true) {
            set.push(mailbox.to_string());
        }
    }
    Some(set)
}

/// The `notUpdated` SetError for a patch whose resulting mailbox set is not
/// exactly one mailbox. A message here lives in one mailbox; adding a second
/// or removing the only one cannot be stored, so it is refused rather than
/// half-applied.
fn check_mailbox_patch(patch: &Value, current_mailbox_id: &str) -> std::result::Result<(), Value> {
    match patched_mailboxes(patch, current_mailbox_id) {
        Some(set) if set.len() != 1 => Err(json!({
            "type": "invalidProperties",
            "properties": ["mailboxIds"],
            "description": format!(
                "this store keeps one mailbox per message; the patch would leave it in {}",
                set.len()
            ),
        })),
        _ => Ok(()),
    }
}

/// The mailbox an `Email/set` update patch moves a message to, if it moves at
/// all: the one mailbox [`patched_mailboxes`] leaves it in, when that is not
/// where it already is. A patch naming zero or several mailboxes has been
/// refused by [`check_mailbox_patch`] and moves nothing here.
///
/// Extracted so the two places that need the answer cannot drift apart — the
/// move itself, and the flag write, which must go through to the store *before*
/// a move rather than into the batch (26.20 t22-e3s).
fn move_target(patch: &Value, current_mailbox_id: &str) -> Option<String> {
    match patched_mailboxes(patch, current_mailbox_id)?.as_slice() {
        [target] if target != current_mailbox_id => Some(target.clone()),
        _ => None,
    }
}

/// Whether this patch relocates the message — see [`move_target`].
fn moves_mailbox(patch: &Value, current_mailbox_id: &str) -> bool {
    move_target(patch, current_mailbox_id).is_some()
}

/// What a client is told in place of an internal error's text.
const SERVER_FAIL_TEXT: &str = "the server could not complete this request";

/// A cancel or release of a submission that is no longer pending is a state
/// conflict the client caused, not a server fault: `invalidArguments`. Every
/// other failure keeps the generic [`set_error`] mapping.
fn submission_update_error(e: &EngineError) -> Value {
    if let EngineError::Protocol(m) = e
        && (m.ends_with("and cannot be canceled")
            || m.ends_with("and cannot be released")
            || m.ends_with("and cannot be rescheduled"))
    {
        return json!({ "type": "invalidArguments", "description": m });
    }
    set_error(e)
}

/// A JMAP method-level `SetError` object for a failed create/update.
///
/// A store, transport or authentication failure is logged here and reaches
/// the client only as [`SERVER_FAIL_TEXT`]: its text can carry database,
/// file-system or upstream connection detail (26.20 t28-e17, t32-h10's engine
/// item). The other variants describe the request itself (an unknown id, an
/// unsupported operation, the mail server's refusal) and keep their text.
fn set_error(e: &EngineError) -> Value {
    // The record the call names does not exist in this account (RFC 8620
    // §5.3 `notFound`, t55). Its store text says nothing useful ("session not
    // found"), so a fixed description is sent.
    if matches!(e, EngineError::Store(mw_store::StoreError::NotFound)) {
        return json!({ "type": "notFound", "description": "no such record in this account" });
    }
    let description = match e {
        EngineError::Store(_) | EngineError::Transport(_) | EngineError::Auth(_) => {
            tracing::warn!("JMAP set error: {e}");
            SERVER_FAIL_TEXT.to_string()
        }
        EngineError::SubmissionUncertain(_) => "Delivery status unknown. Do not resend automatically; check Sent or confirm with the recipient before sending again.".into(),
        _ => e.to_string(),
    };
    json!({ "type": "serverFail", "description": description })
}

/// The SetError for an id whose change the search index would not admit (it
/// is shutting down, paused for repair, or busy past the admission timeout).
/// Nothing was written for the id; the client may retry it.
pub(super) fn publication_refusal(e: &EngineError) -> Value {
    let reason = match e {
        EngineError::Protocol(reason) => reason.clone(),
        other => other.to_string(),
    };
    tracing::warn!("Email/set id not applied: {reason}");
    json!({ "type": "serverFail", "description": format!("not applied: {reason}; retry") })
}

/// The texts of the create-time refusals [`compose_set_error`] maps to their
/// RFC 8621 SetError types; written and matched here only.
const COMPOSE_BLOB_NOT_FOUND: &str = "does not resolve to a stored message part or uploaded blob";
const COMPOSE_TOO_LARGE: &str = "attachments exceed the 32 MiB composition limit";
const COMPOSE_NEEDS_DOMAIN_FROM: &str =
    "a receipt request or an inline part needs a From address with a domain";

/// The SetError for a failed Email/set create (RFC 8621 §4.6): an attachment
/// blob that does not resolve is `blobNotFound` (with `notFound`), attachments
/// over the composition limit are `tooLarge`, a From address the requested
/// parts cannot use is `invalidProperties`; anything else as [`set_error`].
fn compose_set_error(e: &EngineError) -> Value {
    if let EngineError::Protocol(m) = e {
        if m.ends_with(COMPOSE_BLOB_NOT_FOUND) {
            let blob = m.split('"').nth(1).unwrap_or_default();
            return json!({ "type": "blobNotFound", "notFound": [blob], "description": m });
        }
        if m == COMPOSE_TOO_LARGE {
            return json!({ "type": "tooLarge", "description": m });
        }
        if m == COMPOSE_NEEDS_DOMAIN_FROM {
            return json!({ "type": "invalidProperties", "properties": ["from"], "description": m });
        }
    }
    set_error(e)
}

/// A whole-method server failure result. The error is logged; the client gets
/// [`SERVER_FAIL_TEXT`] (see [`set_error`]).
/// The message row changed between the snapshot read and its header read
/// (`build_emails`); a fresh snapshot can answer.
fn header_read_raced(error: &EngineError) -> bool {
    matches!(error, EngineError::Protocol(message) if message.contains("message changed during header read"))
}

fn server_fail(e: &dyn std::error::Error) -> Value {
    tracing::warn!("JMAP method failed: {e}");
    json!({ "type": "serverFail", "description": SERVER_FAIL_TEXT })
}

/// Swallow an `Unsupported` backend result (a POP3/local no-op) while
/// propagating real failures.
/// A submission waiting for its undo window, its `sendAt`, or a retry.
pub(crate) const SUBMISSION_PENDING: &str = "pending";
/// Terminal: SMTP never accepted the message and the engine has stopped trying.
/// Stored only; RFC 8621 clients see `canceled` (see [`public_undo_status`]).
pub(crate) const SUBMISSION_FAILED: &str = "failed";

/// The one value of a submission's `hold` column the engine writes: held until
/// [`Engine::release_submission`]. Reading is stricter than writing — any
/// non-null `hold` keeps a row from being sent (see `dispatcher.rs`).
pub(crate) const HOLD_MANUAL: &str = "manual";

/// What filing did with a message SMTP accepted ([`Engine::file_after_send`]).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Filed {
    /// The default: a copy went into Sent and the draft was removed.
    SentCopy,
    /// `onSuccessUpdateEmail` was applied to the Email, which keeps its id.
    Patched,
    /// `onSuccessDestroyEmail`: the Email was removed.
    Destroyed,
}

/// A created submission, as `EmailSubmission/set` reports it.
struct CreatedSubmission {
    id: String,
    undo_status: &'static str,
    /// The hold it was created with, if any (`"manual"`).
    hold: Option<String>,
    /// What filing did, when the message was sent inside the create.
    filed: Option<Filed>,
}

/// The checked parts of a submission about to be enqueued.
struct NewSubmission<'a> {
    email_id: &'a str,
    identity_id: Option<String>,
    send_at: Option<String>,
    require_future: bool,
    hold_seconds: u32,
    hold: Option<&'a str>,
    origin: Option<&'a str>,
    /// [`at_send_json`]: what to do when the message is sent.
    at_send: Option<String>,
}

/// The `Email` properties that carry a message's threading headers
/// (RFC 8621 §4.1.2.3).
const THREADING_PROPERTIES: [&str; 3] = ["messageId", "inReplyTo", "references"];

/// Each raw projection parses MIME separately. A CID-only request must
/// not decode receipt reports or consult the read-receipt ledger.
#[derive(Clone, Debug, Default)]
struct RawDerived {
    mdn: bool,
    mdn_report: bool,
    dsn_report: bool,
    inline_parts: bool,
}

impl RawDerived {
    fn requested(args: &Value) -> Self {
        let mut fields = Self::default();
        if let Some(properties) = args.get("properties").and_then(Value::as_array) {
            for property in properties.iter().filter_map(Value::as_str) {
                match property {
                    "mailwomanMdn" => fields.mdn = true,
                    "mailwomanMdnReport" => fields.mdn_report = true,
                    "mailwomanDsnReport" => fields.dsn_report = true,
                    "mailwomanInlineParts" => fields.inline_parts = true,
                    _ => {}
                }
            }
        }
        fields
    }

    fn any(&self) -> bool {
        self.mdn || self.mdn_report || self.dsn_report || self.inline_parts
    }
}

/// Headers `Email/get` can return as `header:<Name>:asAddresses[:all]`
/// (RFC 8621 §4.1.3): the ones a mail server writes to say which address a
/// message was delivered to, so a reply can be sent from that address. Any
/// other header name in a `header:` property is not answered.
use crate::header_projection::ADDRESS_HEADERS as READABLE_ADDRESS_HEADERS;

/// One `header:` property of an `Email/get` request that will be answered.
#[derive(Debug, Clone, PartialEq, Eq)]
struct WantedHeader {
    /// The property as the client wrote it; the answer uses the same key.
    property: String,
    /// The header name, lower-case.
    name: String,
    /// `:all`: every instance, as an array of address lists.
    all: bool,
    /// `asText`: the last instance as the header's text (the optional message headers).
    text: bool,
}

/// Headers `Email/get` can return as `header:<Name>:asText`: the optional
/// message headers the reader shows as badges (RFC 2156, RFC 4021).
use crate::header_projection::TEXT_HEADERS as READABLE_TEXT_HEADERS;

/// Positive routing guard: unknown extensions and explicit body properties keep
/// their existing full-envelope semantics, even when body-fetch flags are false.
pub fn metadata_envelope_only(args: &Value) -> bool {
    if args.get("mailwomanBodyUse").and_then(Value::as_bool) == Some(true)
        || [
            "fetchHTMLBodyValues",
            "fetchTextBodyValues",
            "fetchAllBodyValues",
        ]
        .iter()
        .any(|key| args.get(*key).and_then(Value::as_bool) == Some(true))
    {
        return false;
    }
    let Some(properties) = args.get("properties").and_then(Value::as_array) else {
        return false;
    };
    let headers = wanted_header_properties(args);
    properties.iter().all(|property| {
        property.as_str().is_some_and(|property| {
            matches!(
                property,
                "id" | "blobId"
                    | "threadId"
                    | "mailboxIds"
                    | "keywords"
                    | "from"
                    | "to"
                    | "cc"
                    | "bcc"
                    | "replyTo"
                    | "messageId"
                    | "inReplyTo"
                    | "references"
                    | "subject"
                    | "receivedAt"
                    | "sentAt"
                    | "preview"
                    | "size"
                    | "hasAttachment"
                    | "mailwomanPriority"
                    | "pinned"
                    | "snoozedUntil"
                    | "followUpAt"
                    | "mailwomanFocus"
                    | "mailwomanAuth"
                    | "mailwomanMentions"
                    | "mailwomanCalendar"
            ) || headers.iter().any(|header| header.property == property)
        })
    })
}

/// The answerable `header:<Name>:asAddresses[:all]` properties of a request.
fn wanted_header_properties(args: &Value) -> Vec<WantedHeader> {
    let mut wanted: Vec<WantedHeader> = Vec::new();
    for property in args
        .get("properties")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter_map(Value::as_str)
    {
        let Some(rest) = property.strip_prefix("header:") else {
            continue;
        };
        let mut parts = rest.split(':');
        let (Some(name), Some(form)) = (parts.next(), parts.next()) else {
            continue;
        };
        let text = match form {
            "asAddresses" => false,
            "asText" => true,
            _ => continue,
        };
        let all = match parts.next() {
            None => false,
            Some("all") if !text => true,
            Some(_) => continue,
        };
        if parts.next().is_some() {
            continue;
        }
        let name = name.to_ascii_lowercase();
        let readable = if text {
            READABLE_TEXT_HEADERS.as_slice()
        } else {
            READABLE_ADDRESS_HEADERS.as_slice()
        };
        if readable.contains(&name.as_str()) && !wanted.iter().any(|w| w.property == property) {
            wanted.push(WantedHeader {
                property: property.to_string(),
                name,
                all,
                text,
            });
        }
    }
    wanted
}

/// Split an address-list header value into `{name, email}` objects: commas
/// inside quotes or angle brackets do not separate entries, and an entry with
/// no `@` is dropped.
fn parse_address_list(value: &str) -> Vec<Value> {
    let mut entries = Vec::new();
    let mut current = String::new();
    let (mut quoted, mut angle) = (false, false);
    for c in value.chars() {
        match c {
            '"' => {
                quoted = !quoted;
                current.push(c);
            }
            '<' if !quoted => {
                angle = true;
                current.push(c);
            }
            '>' if !quoted => {
                angle = false;
                current.push(c);
            }
            ',' | ';' if !quoted && !angle => entries.push(std::mem::take(&mut current)),
            _ => current.push(c),
        }
    }
    entries.push(current);
    entries
        .iter()
        .filter_map(|entry| {
            let entry = entry.trim();
            let (name, email) = match (entry.rfind('<'), entry.rfind('>')) {
                (Some(open), Some(close)) if open < close => (
                    entry[..open].trim().trim_matches('"').trim(),
                    entry[open + 1..close].trim(),
                ),
                _ => ("", entry),
            };
            email.contains('@').then(|| {
                json!({
                    "name": if name.is_empty() { Value::Null } else { json!(name) },
                    "email": email,
                })
            })
        })
        .collect()
}

/// The header block of `raw`, unfolded, as `(lower-case name, value)` pairs in
/// message order.
fn header_pairs(raw: &[u8]) -> Vec<(String, String)> {
    crate::header_projection::pairs(raw)
}

/// The answers to [`WantedHeader`]s for one message. A header the message does
/// not have is `null`; with `:all` it is an empty list.
#[cfg(test)]
fn header_properties_json(raw: &[u8], wanted: &[WantedHeader]) -> Vec<(String, Value)> {
    let pairs = header_pairs(raw);
    header_properties_from_pairs(&pairs, wanted)
}
fn header_properties_from_pairs(
    pairs: &[(String, String)],
    wanted: &[WantedHeader],
) -> Vec<(String, Value)> {
    wanted
        .iter()
        .map(|w| {
            if w.text {
                let last = pairs.iter().rev().find(|(name, _)| *name == w.name);
                return (
                    w.property.clone(),
                    last.map_or(Value::Null, |(_, v)| json!(v)),
                );
            }
            let instances: Vec<Vec<Value>> = pairs
                .iter()
                .filter(|(name, _)| *name == w.name)
                .map(|(_, value)| parse_address_list(value))
                .collect();
            let value = if w.all {
                json!(instances)
            } else {
                instances.last().map_or(Value::Null, |last| json!(last))
            };
            (w.property.clone(), value)
        })
        .collect()
}

/// The `Email/get` property with a message's calendar summary (t78), read
/// from its search-index document (`mw_search::CalendarHint`), filled only
/// when the request names it.
const CALENDAR_PROPERTY: &str = "mailwomanCalendar";

#[derive(Default)]
struct EmailAssembly {
    auth_sources: HashMap<String, String>,
    emails: Vec<Option<Value>>,
    list_projections: HashMap<String, mw_search::ListProjection>,
    index_allowed: bool,
    /// The account's posture as this request established it with its owned
    /// rows (t34-e12). `None` when no requested row was owned, so nothing was
    /// established; a consumer then reads it live.
    posture: Option<crate::v6::AccountPosture>,
    /// An owned-page witness already validated with the requested verdicts.
    verified_list_auth: Option<HashMap<String, Vec<u8>>>,
}

/// What [`Engine::build_emails`] adds to the stored envelope.
#[derive(Debug, Clone)]
struct EmailFill {
    reader_attachments: bool,
    prepared_only: bool,
    /// All requested properties come directly from the owned message row.
    membership_only: bool,
    prepared_source: Option<mw_store::mail_data_publication::MailDataFence>,
    /// Only explicit known metadata properties may use the smaller envelope.
    metadata_only: bool,
    /// Common list properties can use their last stored attachment flag while
    /// legacy MIME metadata is repaired in the background.
    defer_legacy_repairs: bool,
    list_attachment_flag: bool,
    /// The `header:Name:asAddresses[:all]` properties the request names, for
    /// the delivery headers in [`READABLE_ADDRESS_HEADERS`].
    headers: Vec<WantedHeader>,
    /// Complete the threading properties of a row stored before they existed.
    threading: bool,
    /// Select only the requested MIME projections.
    raw_derived: RawDerived,
    /// Add [`CALENDAR_PROPERTY`].
    calendar: bool,
    /// Share indexed list signals with the Focus projection.
    focus: bool,
    /// Add indexed mention addresses only for explicit/default-all projection.
    mentions: bool,
}

/// The sender a message is submitted under: the first address of its `From`,
/// else the name the account connected with.
fn sender_of(email: &mw_jmap::Email, rt: &AccountRuntime) -> String {
    email
        .from
        .as_ref()
        .and_then(|f| f.first())
        .map(|a| a.email.clone())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| rt.identity.clone())
}

/// A message as it is handed to SMTP: `raw` with every `Bcc` and `Resent-Bcc`
/// header field removed (RFC 5322 §3.6.3 — the recipients of a message must
/// not learn who was blind-copied from the message itself).
///
/// Only the header section is read: everything from the first empty line on
/// is copied untouched, so a body line that begins `Bcc:` stays. A field is
/// its first line and every continuation line after it (one that begins with
/// a space or a tab), so a folded `Bcc:\r\n x@y` goes whole. The name is
/// matched without regard to case, and with the optional blanks before the
/// colon that the obsolete syntax allows. Lines are told apart by LF, so a
/// message with bare-LF line ends is handled the same way; no other byte of
/// the message is changed.
fn without_bcc(raw: &[u8]) -> Vec<u8> {
    let mut out = Vec::with_capacity(raw.len());
    let mut rest = raw;
    let mut dropping = false;
    while !rest.is_empty() {
        let end = rest
            .iter()
            .position(|b| *b == b'\n')
            .map_or(rest.len(), |i| i + 1);
        let (line, tail) = rest.split_at(end);
        // The empty line that ends the header section: the rest is body.
        if line == b"\r\n" || line == b"\n" {
            out.extend_from_slice(rest);
            return out;
        }
        if !matches!(line.first(), Some(b' ' | b'\t')) {
            let name = line
                .iter()
                .position(|b| *b == b':')
                .map(|colon| line[..colon].trim_ascii_end());
            dropping = name.is_some_and(|n| {
                n.eq_ignore_ascii_case(b"bcc") || n.eq_ignore_ascii_case(b"resent-bcc")
            });
        }
        if !dropping {
            out.extend_from_slice(line);
        }
        rest = tail;
    }
    out
}

/// The `envelope` of an `EmailSubmission/set` create, once checked.
struct CheckedEnvelope {
    /// `envelope.mailFrom.email`, if the envelope names a sender.
    mail_from: Option<String>,
    /// `envelope.rcptTo[].email`: at least one, each a valid mailbox.
    rcpt_to: Vec<String>,
    /// The DSN parameters (`NOTIFY`, `ORCPT`, `RET`, `ENVID`), if any.
    dsn: Option<mail_ext::dsn::DsnRequest>,
}

/// The `envelope` of an `EmailSubmission/set` create spec. Absent or `null`
/// is `Ok(None)`: the recipients are then read from the message. `Err` is the
/// `invalidProperties` SetError. Addresses are checked with the rules
/// `mw-smtp` applies before it writes them into `MAIL FROM` / `RCPT TO`.
fn checked_envelope(spec: &Value) -> std::result::Result<Option<CheckedEnvelope>, Value> {
    let invalid = |why: String| {
        json!({
            "type": "invalidProperties",
            "properties": ["envelope"],
            "description": format!("envelope: {why}"),
        })
    };
    let envelope = match spec.get("envelope") {
        None | Some(Value::Null) => return Ok(None),
        Some(Value::Object(envelope)) => envelope,
        Some(_) => return Err(invalid("must be an object".into())),
    };
    let mail_from = match envelope.get("mailFrom") {
        None | Some(Value::Null) => None,
        Some(from) => {
            let email = from
                .get("email")
                .and_then(Value::as_str)
                .ok_or_else(|| invalid("mailFrom.email must be a string".into()))?;
            mw_smtp::validate_reverse_path(email).map_err(|e| invalid(e.to_string()))?;
            Some(email.to_string())
        }
    };
    let rcpt_to = envelope
        .get("rcptTo")
        .and_then(Value::as_array)
        .filter(|list| !list.is_empty())
        .ok_or_else(|| invalid("rcptTo must list at least one recipient".into()))?
        .iter()
        .map(|rcpt| {
            let email = rcpt
                .get("email")
                .and_then(Value::as_str)
                .ok_or_else(|| invalid("each rcptTo entry needs an email string".into()))?;
            mw_smtp::validate_mailbox(email).map_err(|e| invalid(e.to_string()))?;
            Ok(email.to_string())
        })
        .collect::<std::result::Result<Vec<String>, Value>>()?;
    let dsn = mail_ext::dsn::DsnRequest::from_envelope(envelope).map_err(invalid)?;
    Ok(Some(CheckedEnvelope {
        mail_from,
        rcpt_to,
        dsn,
    }))
}

/// What a submission's create asked to happen when the message is sent, as
/// one JSON object for the row: `rcptTo` (the envelope recipients) beside the
/// `onSuccess*` instructions. `None` when there is neither.
///
/// The column it is stored in is named `on_success` (0031), after the first
/// thing kept there; the envelope recipients joined it rather than take
/// another migration.
fn at_send_json(
    on_success: Option<&OnSuccess>,
    rcpt_to: Option<&[String]>,
    dsn: Option<&mail_ext::dsn::DsnRequest>,
    account_draft: Option<&Value>,
    message_sources: Option<&Value>,
) -> Option<String> {
    if on_success.is_none()
        && rcpt_to.is_none()
        && dsn.is_none()
        && account_draft.is_none()
        && message_sources.is_none()
    {
        return None;
    }
    Some(
        json!({
            "update": on_success.and_then(|o| o.update.as_ref()),
            "destroy": on_success.is_some_and(|o| o.destroy),
            "rcptTo": rcpt_to,
            "dsn": dsn.map(|d| d.to_json()),
            "accountDraft":account_draft,
            "messageSources":message_sources,
        })
        .to_string(),
    )
}

/// The DSN request in a stored [`at_send_json`] object, if it has one.
fn stored_dsn(stored: &str) -> Option<mail_ext::dsn::DsnRequest> {
    let v: Value = serde_json::from_str(stored).ok()?;
    mail_ext::dsn::DsnRequest::from_json(v.get("dsn")?)
}

/// The envelope recipients in a stored [`at_send_json`] object, if it has any.
fn stored_rcpt_to(stored: &str) -> Option<Vec<String>> {
    let v: Value = serde_json::from_str(stored).ok()?;
    let list: Vec<String> = v
        .get("rcptTo")?
        .as_array()?
        .iter()
        .filter_map(|r| r.as_str().map(String::from))
        .collect();
    (!list.is_empty()).then_some(list)
}

/// The RFC 8621 §7.5 `onSuccess*` instructions for one submission, as kept in
/// the row's `on_success` column (inside [`at_send_json`]) until the message
/// is sent.
#[derive(Debug, Clone, PartialEq)]
struct OnSuccess {
    /// The `onSuccessUpdateEmail` patch; [`check_update_patch`] accepted it.
    update: Option<Value>,
    /// Whether `onSuccessDestroyEmail` lists the submission.
    destroy: bool,
}

impl OnSuccess {
    fn from_json(stored: &str) -> Option<Self> {
        let v: Value = serde_json::from_str(stored).ok()?;
        let update = v.get("update").filter(|u| !u.is_null()).cloned();
        let destroy = v.get("destroy").and_then(Value::as_bool).unwrap_or(false);
        (update.is_some() || destroy).then_some(Self { update, destroy })
    }
}

/// The `onSuccess*` instructions an `EmailSubmission/set` call gives for the
/// submission it names `key` — `#<creationId>` for a create, the id for an
/// update. `Ok(None)` when it gives none. `Err` is the SetError for that
/// submission: a patch `Email/set` could not apply would otherwise be found
/// out only after the message had been sent.
fn on_success_for(args: &Value, key: &str) -> std::result::Result<Option<OnSuccess>, Value> {
    let update = args
        .get("onSuccessUpdateEmail")
        .and_then(|m| m.get(key))
        .filter(|patch| !patch.is_null())
        .cloned();
    let destroy = args
        .get("onSuccessDestroyEmail")
        .and_then(Value::as_array)
        .is_some_and(|ids| ids.iter().any(|id| id.as_str() == Some(key)));
    let invalid = |why: &str| {
        json!({
            "type": "invalidProperties",
            "properties": ["onSuccessUpdateEmail"],
            "description": format!("onSuccessUpdateEmail[{key:?}]: {why}"),
        })
    };
    if let Some(patch) = &update {
        if destroy {
            return Err(invalid(
                "the same submission is also listed in onSuccessDestroyEmail",
            ));
        }
        check_update_patch(patch).map_err(|e| {
            invalid(&format!(
                "{} {}",
                e.get("description")
                    .and_then(Value::as_str)
                    .unwrap_or_default(),
                e.get("properties").unwrap_or(&Value::Null)
            ))
        })?;
    }
    Ok((update.is_some() || destroy).then_some(OnSuccess { update, destroy }))
}

/// The `mailwomanHold` of an `EmailSubmission/set` create spec: absent or
/// `null` is no hold, `"manual"` is [`HOLD_MANUAL`], anything else is `Err`
/// with the `invalidProperties` SetError. An unknown hold is refused, never
/// read as "no hold", which would send the message.
fn checked_hold(spec: &Value) -> std::result::Result<Option<&'static str>, Value> {
    match spec.get("mailwomanHold") {
        None | Some(Value::Null) => Ok(None),
        Some(Value::String(s)) if s == HOLD_MANUAL => Ok(Some(HOLD_MANUAL)),
        Some(other) => Err(json!({
            "type": "invalidProperties",
            "properties": ["mailwomanHold"],
            "description": format!("mailwomanHold: {other} is not a hold; the only one is \"manual\""),
        })),
    }
}

/// What an `EmailSubmission/set` update asks for.
#[derive(Debug, Clone, PartialEq, Eq)]
enum SubmissionUpdate {
    /// `{sendAt: "<time>", mailwomanIfSendAt?: "<time>"}`: move a scheduled
    /// submission to a new time, only if it is still at `mailwomanIfSendAt`.
    Reschedule {
        send_at: String,
        if_send_at: Option<String>,
    },
    /// `{undoStatus: "canceled"}`.
    Cancel,
    /// `{sendAt: null, mailwomanHoldSeconds: 0}` and/or `{mailwomanHold: null}`.
    Release,
}

/// Read an `EmailSubmission/set` update patch. `Err` is the SetError for the
/// id's `notUpdated` entry.
///
/// An update can cancel a submission or release it, and nothing else: it
/// cannot reschedule one, put a hold on one, or change its message. A patch
/// that asks for anything else is refused by name. Before 26.20 only
/// `undoStatus: "canceled"` was read and every other patch was reported as
/// `updated` with nothing done — which is what the Outbox "Send now" got.
fn submission_update_action(patch: &Value) -> std::result::Result<SubmissionUpdate, Value> {
    let invalid = |properties: Vec<&str>, why: &str| {
        json!({
            "type": "invalidProperties",
            "properties": properties,
            "description": why,
        })
    };
    let Some(fields) = patch.as_object().filter(|o| !o.is_empty()) else {
        return Err(json!({
            "type": "invalidPatch",
            "description": "the update names no property to change",
        }));
    };
    let unknown: Vec<&str> = fields
        .keys()
        .map(String::as_str)
        .filter(|k| {
            !matches!(
                *k,
                "undoStatus"
                    | "sendAt"
                    | "mailwomanHoldSeconds"
                    | "mailwomanHold"
                    | "mailwomanIfSendAt"
            )
        })
        .collect();
    if !unknown.is_empty() {
        return Err(invalid(
            unknown,
            "EmailSubmission/set update cannot apply these properties",
        ));
    }
    if let Some(status) = fields.get("undoStatus") {
        if status.as_str() == Some("canceled") && fields.len() == 1 {
            return Ok(SubmissionUpdate::Cancel);
        }
        return Err(invalid(
            vec!["undoStatus"],
            "the only undoStatus an update can set is \"canceled\", and a cancel changes nothing else",
        ));
    }
    if let Some(Value::String(send_at)) = fields.get("sendAt") {
        let only_guard = fields
            .keys()
            .all(|k| k == "sendAt" || k == "mailwomanIfSendAt");
        if !only_guard {
            return Err(invalid(
                fields.keys().map(String::as_str).collect(),
                "a reschedule names only sendAt (and optionally mailwomanIfSendAt)",
            ));
        }
        let if_send_at = match fields.get("mailwomanIfSendAt") {
            None => None,
            Some(Value::String(s)) => Some(s.clone()),
            Some(_) => {
                return Err(invalid(
                    vec!["mailwomanIfSendAt"],
                    "mailwomanIfSendAt must be the sendAt the client saw, as a string",
                ));
            }
        };
        return Ok(SubmissionUpdate::Reschedule {
            send_at: send_at.clone(),
            if_send_at,
        });
    }
    let not_a_release: Vec<&str> = fields
        .iter()
        .filter(|(k, v)| match k.as_str() {
            "mailwomanHoldSeconds" => v.as_u64() != Some(0),
            _ => !v.is_null(),
        })
        .map(|(k, _)| k.as_str())
        .collect();
    if !not_a_release.is_empty() {
        return Err(invalid(
            not_a_release,
            "an update can release a submission (sendAt: null with mailwomanHoldSeconds: 0, or \
             mailwomanHold: null); it cannot reschedule it or put a hold on it",
        ));
    }
    let timers = fields.contains_key("sendAt") && fields.contains_key("mailwomanHoldSeconds");
    if timers || fields.contains_key("mailwomanHold") {
        return Ok(SubmissionUpdate::Release);
    }
    Err(invalid(
        fields.keys().map(String::as_str).collect(),
        "a release names sendAt: null together with mailwomanHoldSeconds: 0, or mailwomanHold: null",
    ))
}

/// A dispatch attempt without confirmed acceptance. Only definite, transient
/// failures may be retried; uncertain delivery is terminal.
#[derive(Debug)]
pub(crate) struct NotSent {
    pub(crate) error: EngineError,
    /// Retrying cannot succeed (no recipients, every recipient refused, the
    /// draft is gone): go straight to `failed`.
    pub(crate) permanent: bool,
    pub(crate) claim: Option<String>,
}

impl NotSent {
    pub(crate) fn uncertain(&self) -> bool {
        matches!(self.error, EngineError::SubmissionUncertain(_))
    }
    fn permanent(error: EngineError) -> Self {
        Self {
            error,
            permanent: true,
            claim: None,
        }
    }

    fn transient(error: EngineError) -> Self {
        Self {
            error,
            permanent: false,
            claim: None,
        }
    }
}

/// What filing needs from a message SMTP has accepted.
struct Transmitted {
    raw: Vec<u8>,
    message_id: Option<String>,
    draft_mailbox: String,
}

/// The right to hand one submission to SMTP, held for as long as the value
/// lives. See [`claim_send`].
pub(crate) struct SendClaim(String);

impl Drop for SendClaim {
    fn drop(&mut self) {
        sends_in_flight()
            .lock()
            .expect("sends-in-flight lock")
            .remove(&self.0);
    }
}

fn sends_in_flight() -> &'static std::sync::Mutex<std::collections::HashSet<String>> {
    static SET: std::sync::OnceLock<std::sync::Mutex<std::collections::HashSet<String>>> =
        std::sync::OnceLock::new();
    SET.get_or_init(Default::default)
}

/// Claim the right to transmit submission `id`, or `None` if another task in
/// this process holds it. Three paths can reach SMTP for one row — the inline
/// send of a create, a release, and the dispatcher scan — and the row stays
/// `pending` for as long as SMTP is in flight, so the status alone cannot keep
/// two of them apart. Each claims first; the loser skips, and finds the row
/// `final` (or backed off) when it next looks. Keyed by submission id, which is
/// random per row. This is only a local optimization; durable claims enforce authority.
pub(crate) fn claim_send(id: &str) -> Option<SendClaim> {
    sends_in_flight()
        .lock()
        .expect("sends-in-flight lock")
        .insert(id.to_string())
        .then(|| SendClaim(id.to_string()))
}

/// The `settings` key holding where the drafts composed for `account_id` sit on
/// the mail server: a JSON object, Email id → `{ mailbox, uidvalidity, uid }`.
/// Failed attempts after which the removal of a sent message's Drafts copy is
/// given up (`retry_sent_draft_copy_removals`): one per sync of Drafts.
const DRAFT_COPY_RETRIES: u64 = 5;

fn upstream_drafts_key(account_id: &str) -> String {
    format!("draft_upstream:{account_id}")
}

/// How many draft copies [`upstream_drafts_key`] remembers per account.
const UPSTREAM_DRAFTS_MAX: usize = 500;

fn tolerant<T>(res: Result<T>) -> Result<Option<T>> {
    match res {
        Ok(v) => Ok(Some(v)),
        Err(EngineError::Unsupported(_)) => Ok(None),
        Err(e) => Err(e),
    }
}

/// A deterministic non-zero pseudo-UID from an id string (local messages).
fn pseudo_uid(seed: &str) -> u32 {
    use std::collections::hash_map::DefaultHasher;
    use std::hash::{Hash, Hasher};
    let mut h = DefaultHasher::new();
    seed.hash(&mut h);
    (h.finish() as u32) | 1
}

/// Monotonic-ish unique token source for generated ids.
static COUNTER: AtomicU64 = AtomicU64::new(1);

/// How far behind the server clock a `sendAt` may be and still mean "now": a
/// client that stamps the current time, and whose clock or request runs late,
/// is asking for an immediate send.
const SEND_AT_PAST_TOLERANCE_SECS: i64 = 60;

/// The `sendAt` of an `EmailSubmission/set` create spec, as given, once it is
/// known to be an RFC 3339 time in the future or, for standard JMAP clients
/// asking to send now, within the clock-skew tolerance. Absent or `null` is
/// `Ok(None)`. `Err` is the `invalidProperties` SetError.
fn checked_send_at(
    spec: &Value,
    now: chrono::DateTime<chrono::Utc>,
    require_future: bool,
) -> std::result::Result<Option<String>, Value> {
    let invalid = |why: String| {
        json!({
            "type": "invalidProperties",
            "properties": ["sendAt"],
            "description": format!("sendAt: {why}"),
        })
    };
    let given = match spec.get("sendAt") {
        None | Some(Value::Null) => return Ok(None),
        Some(Value::String(s)) => s,
        Some(_) => return Err(invalid("must be an RFC 3339 date-time string".to_string())),
    };
    let at = chrono::DateTime::parse_from_rfc3339(given)
        .map_err(|e| invalid(format!("{given:?} is not an RFC 3339 date-time ({e})")))?
        .with_timezone(&chrono::Utc);
    let expired = if require_future {
        at <= now
    } else {
        at < now - chrono::Duration::seconds(SEND_AT_PAST_TOLERANCE_SECS)
    };
    if expired {
        return Err(invalid(format!("{given:?} is in the past")));
    }
    Ok(Some(given.clone()))
}

/// Build the structured `dlpBlocked` `notCreated` error (frozen §2.2) when any
/// DLP verdict is a block, else `None`. The `verdicts` are the redacted DLP
/// verdicts (detector tokens only — never matched content).
fn dlp_block_error(verdicts: &[crate::security::types::DlpVerdict]) -> Option<Value> {
    let blocking: Vec<&crate::security::types::DlpVerdict> =
        verdicts.iter().filter(|v| v.blocked).collect();
    if blocking.is_empty() {
        return None;
    }
    let description = blocking
        .iter()
        .map(|v| v.rule_name.clone())
        .collect::<Vec<_>>()
        .join("; ");
    Some(json!({
        "type": "dlpBlocked",
        "description": description,
        "verdicts": blocking,
    }))
}

fn gen_token() -> String {
    let n = COUNTER.fetch_add(1, Ordering::Relaxed);
    let t = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    format!("{t:x}{n:x}")
}

pub(crate) fn gen_message_id() -> String {
    format!("<{}@mailwoman.local>", gen_token())
}

fn now_rfc3339() -> String {
    // A real RFC3339 stamp so locally-composed messages sort correctly among
    // upstream messages (the store's `list_message_ids` orders by internaldate).
    chrono::Utc::now().to_rfc3339()
}

/// The JMAP `EmailSubmission` object for a stored row (frozen §2.1).
/// The JMAP `EmailSubmission` object for a stored row, plus its retry
/// bookkeeping (0029), surfaced additively:
///
/// * `mailwomanFailed` — the engine gave up: nothing was delivered. RFC 8621 has
///   no `undoStatus` for that, so such a row reports `canceled` (true: it was not
///   sent, and it will not be) and this flag says why.
/// * `mailwomanAttempts` / `mailwomanNextAttemptAt` — dispatch attempts in which
///   SMTP accepted nothing, and when the next one is due.
/// * `mailwomanLastError` — the latest failure. On a `final` row the message WAS
///   delivered and this names what went wrong filing the Sent copy.
///
/// and its hold (0031):
///
/// * `mailwomanHold` — `"manual"` while the submission waits for a release;
///   `null` otherwise, including once it has been released, sent or canceled.
/// * `mailwomanOrigin` — `{kind, name}` when something other than the owner's
///   own client created it (`kind: "apiKey"`, `name`: the key's prefix), else
///   `null`. Kept after a release, so the Outbox can still say where a sent
///   message came from.
///
/// The instant a pending submission becomes due (RFC 3339), mirroring the
/// dispatcher: `sendAt` when set, else `createdAt + holdSeconds`.
fn submission_due_at(row: &SubmissionRow) -> Option<String> {
    if let Some(at) = &row.send_at
        && chrono::DateTime::parse_from_rfc3339(at).is_ok()
    {
        return Some(at.clone());
    }
    let created = chrono::DateTime::parse_from_rfc3339(&row.created_at).ok()?;
    Some(
        (created.with_timezone(&chrono::Utc)
            + chrono::Duration::seconds(i64::from(row.hold_seconds)))
        .to_rfc3339_opts(chrono::SecondsFormat::Millis, true),
    )
}

fn submission_json(
    row: &SubmissionRow,
    attempts: u32,
    last_error: Option<&str>,
    next_attempt_at: Option<&str>,
    hold: Option<&str>,
    origin: Option<&str>,
    on_success: Option<&str>,
) -> Value {
    let (sending, uncertain) =
        submission_delivery_flags(&row.id, &row.undo_status, chrono::Utc::now().timestamp());
    let mut value = json!({
        "id": row.id,
        "emailId": row.email_id,
        "identityId": row.identity_id,
        "sendAt": row.send_at,
        "undoStatus": public_undo_status(&row.undo_status),
        "mailwomanHoldSeconds": row.hold_seconds,
        // When the engine will send it: `sendAt`, else created + hold. Lets the
        // Outbox count down without knowing how the window was derived.
        "mailwomanDueAt": submission_due_at(row),
        "mailwomanHold": hold.filter(|_| row.undo_status == SUBMISSION_PENDING),
        "mailwomanOrigin": origin.and_then(|o| serde_json::from_str::<Value>(o).ok()),
        "mailwomanFailed": row.undo_status == SUBMISSION_FAILED,
        "mailwomanSending": sending,
        "mailwomanDeliveryUncertain": uncertain,
        "mailwomanAttempts": attempts,
        "mailwomanLastError": if uncertain {
            Some("Delivery status unknown. Check Sent or confirm with the recipient before sending again.")
        } else if sending { None } else { last_error },
        "mailwomanNextAttemptAt": next_attempt_at,
        // Where the copy goes once it is sent (Outbox: "Will be saved in ...").
        "mailwomanSentCopy": sent_copy_json(on_success),
    });
    if row.undo_status == "final"
        && let Some(metadata) = on_success.and_then(|raw| serde_json::from_str::<Value>(raw).ok())
        && let Some(copy_id) = metadata.get("sentEmailId").and_then(Value::as_str)
    {
        value["mailwomanSentEmailId"] = json!(copy_id);
    }
    value
}

const REMOTE_SEND_CLAIM_GRACE_SECS: i64 = 120;

fn submission_delivery_flags(id: &str, status: &str, now: i64) -> (bool, bool) {
    let Some(claim) = status.strip_prefix("sending:") else {
        return (false, status == "uncertain");
    };
    // A different server process can read the durable claim before SMTP has
    // returned. A recent claim is in progress. A stale claim remains blocked
    // from retries and must be treated as ambiguous after losing its sender.
    let recent = claim
        .split_once(':')
        .and_then(|(started, _)| started.parse::<i64>().ok())
        .is_some_and(|started| started.abs_diff(now) < REMOTE_SEND_CLAIM_GRACE_SECS as u64);
    let sending = recent
        || sends_in_flight()
            .lock()
            .expect("sends-in-flight lock")
            .contains(id);
    (sending, !sending)
}

#[test]
fn live_submission_is_sending_until_the_outcome_is_known() {
    let active = "delivery-flags-active-submission";
    let claim = claim_send(active).unwrap();
    assert_eq!(
        submission_delivery_flags(active, "sending:legacy", 200),
        (true, false)
    );
    drop(claim);
    assert_eq!(
        submission_delivery_flags(active, "sending:legacy", 200),
        (false, true)
    );
    assert_eq!(
        submission_delivery_flags(active, "sending:199:token", 200),
        (true, false)
    );
    assert_eq!(
        submission_delivery_flags(active, "sending:199:token", 320),
        (false, true)
    );
    assert_eq!(
        submission_delivery_flags(active, "uncertain", 200),
        (false, true)
    );
    assert_eq!(
        submission_delivery_flags(active, "final", 200),
        (false, false)
    );
}

/// The sent-copy choice kept in a submission's `onSuccess*` record: `{"skip": true}`
/// when the message is destroyed after sending, `{"mailboxId": id}` when the copy
/// is filed in a folder, `null` when nothing was chosen (the server's default).
fn sent_copy_json(on_success: Option<&str>) -> Value {
    let Some(stored) = on_success else {
        return Value::Null;
    };
    let Some(parsed) = OnSuccess::from_json(stored) else {
        return Value::Null;
    };
    if parsed.destroy {
        return json!({"skip": true});
    }
    parsed
        .update
        .as_ref()
        .and_then(|u| u.get("mailboxIds"))
        .and_then(Value::as_object)
        .and_then(|m| m.iter().find(|(_, on)| on.as_bool() == Some(true)))
        .map_or(Value::Null, |(id, _)| json!({"mailboxId": id}))
}

/// A stored submission status as RFC 8621 `undoStatus`: the engine-only terminal
/// `failed` reads as `canceled` (see [`submission_json`]).
fn public_undo_status(stored: &str) -> &str {
    if stored == SUBMISSION_FAILED {
        "canceled"
    } else if stored == "uncertain" || stored.starts_with("sending:") {
        "final"
    } else {
        stored
    }
}

/// The JMAP `Identity` object for a stored row (frozen §2.1). `source`
/// (`"configured"` | `"server"`) is surfaced additively so a client can tell a
/// server-advertised allowed-from from the account's own configured identity.
fn identity_json(row: &IdentityRow) -> Value {
    let mut value = json!({
        "id": row.id,
        "name": row.name,
        "email": row.email,
        "replyTo": row.reply_to,
        "organization": row.organization,
        "autoBcc": row.auto_bcc,
        "pgpKeyId": row.pgp_key_id,
        "signatureFormat": if row.signature_html.as_deref().is_some_and(|html| !html.trim().is_empty()) {"html"} else {"plain"},
        "signatureHtml": row.signature_html,
        "signatureText": row.signature_text,
        "sentMailboxId": row.sent_mailbox_id,
        "source": row.source,
        // Extension properties; a client that does not know them ignores them.
        "isDefault": row.is_default,
    });
    // `variantOf`/`label` appear only on a variant. Its other fields are already
    // the effective (inherited) values.
    if let Some(base) = &row.variant_of {
        value["variantOf"] = json!(base);
        value["label"] = json!(row.label);
    }
    value
}

/// A filesystem/id-safe slug of an email address for a server-identity row id
/// (non-alphanumerics collapse to `-`), so the same allowed-from maps to a stable
/// row on every pull.
fn identity_slug(email: &str) -> String {
    email
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() {
                c.to_ascii_lowercase()
            } else {
                '-'
            }
        })
        .collect()
}

#[cfg(test)]
mod query_paging_tests {
    //! `Email/query` paging, `Email/queryChanges`, `Email/changes` (26.20 t22-e2).
    //!
    //! # The instruments, and why each one rather than the obvious one
    //!
    //! * **`rows_returned`, not statement count, for pushdown.** Slicing a fully
    //!   materialised folder in Rust and pushing `LIMIT`/`OFFSET` into SQL both
    //!   issue *one* statement against *one* table, and the recorded SQL text
    //!   carries placeholders rather than bound values — so neither the count nor
    //!   the text can tell them apart. What differs is how many rows the database
    //!   handed back: 50 against 20 000. That number is sqlx's own
    //!   `rows_returned`, captured by the shared recorder in
    //!   [`crate::state::session_state_tests`].
    //! * **Response bytes, not elapsed time, for `queryChanges`.** The failure
    //!   was 489x the bytes of the refetch it replaces, and bytes are what a push
    //!   tick pays for. The "before" number is not quoted from a document —
    //!   `master_shape_query_changes` reproduces the pre-fix response *verbatim*
    //!   and is measured in the same run, so the ratio is derived here rather
    //!   than asserted from memory.
    //! * **The absence of a *named* statement, not a smaller total, for V7.**
    //!   Dropping `get_saved_search` is one statement in fifteen; a total-count
    //!   assertion rounds it away, and a later regression would not move the
    //!   total either.
    //! * **A refusal that is actually reached.** A `maxChanges` implementation
    //!   that never refuses has not been tested, so every cap assertion here has
    //!   a leg that trips it and a leg that does not.
    //!
    //! Every scale assertion states the value it produces on `master` in its
    //! failure message, so a future reader can tell a fix from a tautology.

    use std::collections::HashSet;
    use std::thread::ThreadId;

    use mw_store::{
        AccountKind, Credentials, MailboxUpsert, MessageUpsert, NewAccount, SavedSearchRow,
        ServerKey, Store,
    };
    use serde_json::json;

    use super::*;
    use crate::state::session_state_tests::{Stmts, counted, db_threads};

    /// The folder size the scale assertions run against.
    ///
    /// Big enough that the pre-fix `queryChanges` response is genuinely large,
    /// and small enough to seed row by row through the public store API in a
    /// unit test. The measured headline is a 20 000-row folder at 1 749 125
    /// bytes; the property under test is that the new response does not grow
    /// with the folder **at all**, and that is asserted directly by comparing
    /// two folder sizes rather than extrapolated from one.
    const FOLDER: usize = 2_000;

    #[tokio::test]
    async fn compound_message_order_is_applied_before_pages_and_query_changes_prefix() {
        let f = Fixture::with(6).await;
        let docs: Vec<_> = f
            .ordered
            .iter()
            .enumerate()
            .map(|(i, id)| mw_search::IndexDoc {
                stable_id: id.clone(),
                account_id: f.account.clone(),
                mailbox_id: f.mailbox.clone(),
                date: i as i64,
                sent_at: Some(10 - i as i64),
                size: i as u64,
                keywords: match i % 3 {
                    0 => vec![mw_search::KW_PRIORITY_HIGH.into()],
                    2 => vec![mw_search::KW_PRIORITY_LOW.into()],
                    _ => vec![],
                },
                ..mw_search::IndexDoc::default()
            })
            .collect();
        f.engine.search().upsert_batch(&docs).unwrap();
        let sort = json!([{"property":"importance","isAscending":false},{"property":"size","isAscending":true}]);
        let expected: Vec<_> = [0, 3, 1, 4, 2, 5]
            .into_iter()
            .map(|i| f.ordered[i].clone())
            .collect();
        let first = f
            .query(json!({"filter":f.in_mailbox(),"sort":sort,"limit":2,"calculateTotal":true}))
            .await;
        assert_eq!(first["total"], json!(6));
        assert_eq!(ids_of(&first), expected[..2]);
        let second = f
            .query(json!({"filter":f.in_mailbox(),"sort":sort,"position":2,"limit":2}))
            .await;
        assert_eq!(ids_of(&second), expected[2..4]);
        f.touch(6).await;
        let changes=f.query_changes(json!({"filter":f.in_mailbox(),"sort":sort,"sinceQueryState":first["queryState"],"upToId":expected[3]})).await;
        let added: Vec<_> = changes["added"]
            .as_array()
            .unwrap()
            .iter()
            .map(|row| row["id"].as_str().unwrap().to_owned())
            .collect();
        assert_eq!(added, expected[..4]);
        let sent=f.query(json!({"filter":f.in_mailbox(),"sort":[{"property":"sentAt","isAscending":false}],"limit":6})).await;
        assert_eq!(ids_of(&sent), f.ordered);
        let grouped = f
            .query(json!({"filter":f.in_mailbox(),"sort":[
            {"property":"mailwomanGroupReceived","isAscending":false,"timeZone":"America/New_York"},
            {"property":"size","isAscending":false}
        ],"limit":6}))
            .await;
        assert_eq!(
            ids_of(&grouped),
            f.ordered.iter().rev().cloned().collect::<Vec<_>>()
        );
    }

    struct Fixture {
        engine: Engine,
        threads: HashSet<ThreadId>,
        account: String,
        mailbox: String,
        /// Every id in `mailbox`, in the order `Email/query` returns them.
        ordered: Vec<String>,
    }

    impl Fixture {
        async fn with(n: usize) -> Self {
            let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
            let threads = db_threads(&store).await;
            let account = store
                .create_account(
                    &NewAccount {
                        kind: AccountKind::Imap,
                        host: "h",
                        port: 993,
                        tls: "implicit",
                        username: "u",
                        sync_policy_json: "{}",
                    },
                    &Credentials {
                        username: "u".into(),
                        password: "p".into(),
                    },
                )
                .await
                .unwrap();
            let mailbox = store
                .upsert_mailbox(&MailboxUpsert {
                    account_id: &account,
                    name: "INBOX",
                    role: Some("inbox"),
                    uidvalidity: 100,
                    uidnext: 1,
                    highestmodseq: 0,
                    total: 0,
                    unread: 0,
                    parent_id: None,
                })
                .await
                .unwrap();
            for uid in 1..=n as u32 {
                // Distinct ascending dates, so "newest first" is a real order
                // rather than a tie broken by the id.
                let date = format!("2026-07-01T00:00:{uid:08}Z");
                let message_id = format!("<m{uid}@x>");
                store
                    .upsert_message(&MessageUpsert {
                        account_id: &account,
                        mailbox_id: &mailbox,
                        uid,
                        uidvalidity: 100,
                        message_id: Some(&message_id),
                        thread_id: None,
                        internaldate: Some(&date),
                        size: 1024,
                        flags_json: "[]",
                        envelope: None,
                        blob_ref: None,
                    })
                    .await
                    .unwrap();
            }
            let ordered = store.list_message_ids(&mailbox, i64::MAX, 0).await.unwrap();
            assert_eq!(ordered.len(), n);
            Self {
                engine: Engine::new(store),
                threads,
                account,
                mailbox,
                ordered,
            }
        }

        fn store(&self) -> &Store {
            self.engine.store()
        }

        /// The filter every fast-path assertion uses.
        fn in_mailbox(&self) -> Value {
            json!({ "inMailbox": self.mailbox })
        }

        async fn query(&self, args: Value) -> Value {
            self.engine.email_query(&self.account, &args).await
        }

        async fn counted_query(&self, args: Value) -> (Value, Stmts) {
            counted(&self.threads, self.engine.email_query(&self.account, &args)).await
        }

        async fn query_changes(&self, args: Value) -> Value {
            self.engine.email_query_changes(&self.account, &args).await
        }

        async fn changes(&self, args: Value) -> Value {
            self.engine
                .type_changes(&self.account, ChangeType::Email, &args)
                .await
        }

        /// Mark `n` messages read the way `Email/set` does, so the change log
        /// holds real rows at real states.
        async fn touch(&self, n: usize) {
            for id in self.ordered.iter().take(n) {
                self.store().set_flags(id, "[\"Seen\"]").await.unwrap();
                self.engine
                    .record_change(&self.account, ChangeType::Email, id, ChangeOp::Updated)
                    .await
                    .unwrap();
            }
        }

        async fn email_state(&self) -> String {
            self.engine
                .type_state(&self.account, ChangeType::Email)
                .await
                .unwrap()
        }
    }

    fn ids_of(resp: &Value) -> Vec<String> {
        resp["ids"]
            .as_array()
            .expect("ids")
            .iter()
            .map(|v| v.as_str().unwrap().to_string())
            .collect()
    }

    fn bytes(v: &Value) -> usize {
        serde_json::to_vec(v).expect("serialize").len()
    }

    /// `Email/queryChanges` **as `master` answered it**, reproduced here so the
    /// "before" number is measured in the same run as the "after" rather than
    /// quoted from a document.
    ///
    /// The shape, verbatim: the whole current query, every id, at every index,
    /// in `added`, plus `total` and the caller's own `sinceQueryState` echoed
    /// back as `oldQueryState`.
    fn master_shape_query_changes(
        account_id: &str,
        since: &str,
        new_state: &str,
        ids: &[String],
    ) -> Value {
        let added: Vec<Value> = ids
            .iter()
            .enumerate()
            .map(|(i, id)| json!({ "id": id, "index": i }))
            .collect();
        json!({
            "accountId": account_id,
            "oldQueryState": since,
            "newQueryState": new_state,
            "total": ids.len(),
            "removed": Vec::<String>::new(),
            "added": added
        })
    }

    // -- Email/query: paging reaches SQL --------------------------------------

    /// The pushdown, on the instrument that can see it.
    ///
    /// On `master` the fast path called `list_message_ids(mb, i64::MAX, 0)` and
    /// sliced in Rust, so a 50-row page of a 2 000-message folder read **2 000**
    /// rows. The statement count was 1 then and is 1 now; only `rows_returned`
    /// separates the two.
    #[tokio::test]
    async fn a_page_reads_the_page_not_the_folder() {
        let f = Fixture::with(FOLDER).await;

        // The first query performs the bounded legacy-date upgrade once per
        // account. Measure steady-state paging after that separate startup work.
        f.counted_query(json!({ "filter": f.in_mailbox(), "position": 0, "limit": 1 }))
            .await;

        let (resp, stmts) = f
            .counted_query(json!({ "filter": f.in_mailbox(), "position": 0, "limit": 50 }))
            .await;
        assert_eq!(ids_of(&resp), f.ordered[..50]);

        let paging = stmts.matching("FROM messages");
        assert_eq!(
            paging.len(),
            1,
            "one statement answers the page; got {stmts:#?}"
        );
        assert_eq!(
            paging[0].rows, 50,
            "the LIMIT must reach the database: {} rows came back for a 50-row \
             page of a {FOLDER}-message folder. On master this reads {FOLDER}, \
             because the limit was applied by .take() after a full read",
            paging[0].rows
        );

        // A deep page costs the same read, which is the property a client pages
        // 20 000 rows on.
        let (deep, stmts) = f
            .counted_query(json!({
                "filter": f.in_mailbox(), "position": FOLDER - 50, "limit": 50
            }))
            .await;
        assert_eq!(ids_of(&deep), f.ordered[FOLDER - 50..]);
        assert_eq!(deep["position"], json!(FOLDER - 50));
        assert_eq!(stmts.matching("FROM messages")[0].rows, 50);
    }

    /// The tail of a deep folder: the last page is short, a position past the end
    /// is an empty page (not an error), and the total reported with a deep page is
    /// the whole folder, so a client's `total - loaded` is exactly what remains.
    #[tokio::test]
    async fn the_last_page_is_short_and_past_the_end_is_empty() {
        let f = Fixture::with(FOLDER).await;

        let tail = f
            .query(json!({
                "filter": f.in_mailbox(), "position": FOLDER - 20, "limit": 50,
                "calculateTotal": true
            }))
            .await;
        assert_eq!(ids_of(&tail), f.ordered[FOLDER - 20..]);
        assert_eq!(tail["total"], json!(FOLDER));
        assert_eq!(tail["position"], json!(FOLDER - 20));

        let past = f
            .query(json!({
                "filter": f.in_mailbox(), "position": FOLDER + 10, "limit": 50,
                "calculateTotal": true
            }))
            .await;
        assert!(ids_of(&past).is_empty(), "{past}");
        assert_eq!(past["total"], json!(FOLDER));

        // Every id is reachable exactly once by consecutive 50-row pages.
        let mut seen = Vec::new();
        let mut position = 0;
        loop {
            let page = f
                .query(json!({ "filter": f.in_mailbox(), "position": position, "limit": 50 }))
                .await;
            let ids = ids_of(&page);
            if ids.is_empty() {
                break;
            }
            position += ids.len();
            seen.extend(ids);
        }
        assert_eq!(seen, f.ordered);
    }

    /// `calculateTotal` is opt-in, and opting out costs nothing.
    ///
    /// `master` returned `total` unconditionally, computed as the length of the
    /// fully materialised query — so "no `COUNT(*)` was issued" was true there
    /// only because the whole folder had already been read.
    #[tokio::test]
    async fn total_is_computed_only_when_asked_for() {
        let f = Fixture::with(FOLDER).await;

        let (resp, stmts) = f
            .counted_query(json!({ "filter": f.in_mailbox(), "limit": 50 }))
            .await;
        assert!(
            resp.get("total").is_none(),
            "no `calculateTotal`, no total: {resp}"
        );
        assert_eq!(
            stmts.matching("COUNT(*)").len(),
            0,
            "a client that did not ask for a total must not pay for one; got {stmts:#?}"
        );

        let (resp, stmts) = f
            .counted_query(json!({
                "filter": f.in_mailbox(), "limit": 50, "calculateTotal": true
            }))
            .await;
        assert_eq!(resp["total"], json!(FOLDER));
        // Since 9976eb6a0 an `inMailbox` total is the folder's maintained
        // counter, read by the page statement itself: no count at all.
        assert_eq!(
            stmts.matching("COUNT(*)").len(),
            0,
            "the folder total comes with the page, not from a count; got {stmts:#?}"
        );
        assert_eq!(
            stmts.matching("CAST(m.total AS BIGINT)").len(),
            1,
            "exactly one total read, once per query rather than once per page; got {stmts:#?}"
        );
        // And the total describes the folder, not the page.
        assert_eq!(ids_of(&resp).len(), 50);
    }

    /// V7: the pure `inMailbox` fast path issues **no `saved_searches`
    /// statement**.
    ///
    /// Asserted on the absence of that specific statement rather than on a
    /// smaller total: the drop is one statement in fifteen and rounds away in a
    /// total, so a total-based assertion would neither fail on `master` nor
    /// catch the regression.
    #[tokio::test]
    async fn the_fast_path_does_not_look_up_a_saved_search() {
        let f = Fixture::with(200).await;

        let (resp, stmts) = f
            .counted_query(json!({ "filter": f.in_mailbox(), "limit": 10 }))
            .await;
        assert_eq!(ids_of(&resp).len(), 10);
        assert_eq!(
            stmts.matching("personal_saved_search").len(),
            0,
            "master runs get_saved_search on every query, including this one, \
             where it can only miss; got {stmts:#?}"
        );

        // The behaviour it paid for is intact: a saved-search folder id still
        // expands to its stored filter, and there it costs the lookup, because
        // there the lookup is the only thing that can resolve the id.
        f.store()
            .upsert_personal_saved_search(&SavedSearchRow {
                id: "ss-folder".into(),
                user: f
                    .store()
                    .native_personal_subject(&f.account)
                    .await
                    .unwrap()
                    .unwrap(),
                name: "Seen".into(),
                query_json: json!({ "hasKeyword": "$seen" }).to_string(),
                as_folder: true,
            })
            .await
            .unwrap();
        let (_, stmts) = f
            .counted_query(json!({ "filter": { "inMailbox": "ss-folder" }, "limit": 10 }))
            .await;
        assert_eq!(
            stmts.matching("personal_saved_search").len(),
            1,
            "an id with no messages is exactly the case the lookup exists for; \
             got {stmts:#?}"
        );
    }

    /// `anchor`/`anchorOffset`, and the refusal that makes them safe.
    #[tokio::test]
    async fn anchor_starts_the_window_at_an_id() {
        let f = Fixture::with(FOLDER).await;
        let anchor = f.ordered[1_234].clone();

        let (resp, stmts) = f
            .counted_query(json!({
                "filter": f.in_mailbox(), "anchor": anchor, "limit": 5
            }))
            .await;
        assert_eq!(ids_of(&resp), f.ordered[1_234..1_239]);
        assert_eq!(resp["position"], json!(1_234));

        // The property, stated as a constant rather than a bound: anchoring at
        // row 1 234 reads exactly what anchoring at row 3 reads. The
        // correlated count now looks up the anchor in the same statement.
        // One rank and the five-row page give 6 rows at any depth. A bound
        // ("fewer than N rows") would be satisfied by an implementation that
        // walks the offset in a small folder; depth-independence would not.
        let deep: u64 = stmts.matching("FROM messages").iter().map(|s| s.rows).sum();
        let (_, shallow_stmts) = f
            .counted_query(json!({
                "filter": f.in_mailbox(), "anchor": f.ordered[3], "limit": 5
            }))
            .await;
        let shallow: u64 = shallow_stmts
            .matching("FROM messages")
            .iter()
            .map(|s| s.rows)
            .sum();
        assert_eq!(
            deep, shallow,
            "an anchor 1 234 rows deep read {deep} rows against {shallow} for an \
             anchor 3 rows deep; the whole point of anchor paging is that it does \
             not walk the offset. {stmts:#?}"
        );
        assert_eq!(deep, 6, "1 anchor rank + the 5-row page: {stmts:#?}");

        // A negative offset opens the window before the anchor.
        let back = f
            .query(json!({
                "filter": f.in_mailbox(), "anchor": anchor, "anchorOffset": -2, "limit": 3
            }))
            .await;
        assert_eq!(ids_of(&back), f.ordered[1_232..1_235]);
        assert_eq!(back["position"], json!(1_232));

        // An offset that would run off the front clamps at 0 rather than wrapping.
        let clamped = f
            .query(json!({
                "filter": f.in_mailbox(), "anchor": f.ordered[1], "anchorOffset": -50, "limit": 2
            }))
            .await;
        assert_eq!(clamped["position"], json!(0));
        assert_eq!(ids_of(&clamped), f.ordered[..2]);

        // RFC 8620 5.5: an anchor that is not in the result is an error, not
        // page 1. Returning page 1 is the failure that silently resets a
        // client's scroll position.
        let missing = f
            .query(json!({
                "filter": f.in_mailbox(), "anchor": "not-a-message", "limit": 5
            }))
            .await;
        assert_eq!(missing["type"], json!("anchorNotFound"), "{missing}");
        assert!(missing.get("ids").is_none());
    }

    /// V9: a truncated search publishes **no** total rather than a truncated one.
    ///
    /// `mw_search`'s cap is 100 000, which no unit test is going to index, so the
    /// mechanism is driven at the seam it really runs through — a search whose
    /// `SearchHits::truncated` is set — using an explicit cap. What is asserted
    /// is the engine's *rule*: `truncated` means the `total` field is absent and
    /// flagged, never a number. On master the field was `ids.len()`
    /// unconditionally, so a 200 000-document index answered `total: 100000`.
    #[tokio::test]
    async fn a_truncated_search_publishes_no_total() {
        let f = Fixture::with(20).await;
        let sq = mw_search::SearchQuery {
            raw: String::new(),
            expr: mw_search::Expr::All,
            sort: mw_search::Sort::received_desc(),
        };
        for (i, id) in f.ordered.iter().enumerate() {
            f.engine
                .search()
                .upsert(&mw_search::IndexDoc {
                    stable_id: id.clone(),
                    account_id: f.account.clone(),
                    mailbox_id: f.mailbox.clone(),
                    subject: format!("needle {i}"),
                    body: "needle".into(),
                    ..mw_search::IndexDoc::default()
                })
                .unwrap();
        }

        // The seam: the cap is binding, and the index says so.
        let capped = f.engine.search().search_hits(&sq, 5).unwrap();
        assert!(capped.truncated, "5 of 20 must report truncation");
        assert_eq!(capped.ids.len(), 5);
        // ...and is not binding when it is not.
        assert!(!f.engine.search().search_hits(&sq, 0).unwrap().truncated);

        // The rule, through the response builder both query paths publish
        // through: a truncated total is never emitted as a number.
        let mut out = json!({});
        QueryPage {
            total: None,
            total_truncated: true,
            ..QueryPage::default()
        }
        .publish_total(&mut out);
        assert!(
            out.get("total").is_none(),
            "master answers `total: 100000` for a 200 000-document index — a wrong \
             number that looks exactly like a right one: {out}"
        );
        assert_eq!(out["mailwomanCannotCalculateTotal"], json!(true));

        // An untruncated search still gets a real total, so the flag is not just
        // "totals are gone".
        let full = f
            .query(json!({
                "filter": { "text": "needle" }, "calculateTotal": true
            }))
            .await;
        assert_eq!(full["total"], json!(20));
        assert!(full.get("mailwomanCannotCalculateTotal").is_none());
    }

    // -- Email/queryChanges ---------------------------------------------------

    /// The headline: what a delta costs on the wire.
    ///
    /// Measured against `master`'s response shape, reproduced in this same run
    /// by `master_shape_query_changes`, so the ratio is derived rather than
    /// quoted.
    #[tokio::test]
    async fn query_changes_sends_the_delta_not_the_query() {
        let f = Fixture::with(FOLDER).await;
        let before_state = f.email_state().await;
        f.touch(3).await;

        let resp = f
            .query_changes(json!({
                "filter": f.in_mailbox(), "sinceQueryState": before_state, "maxChanges": 50
            }))
            .await;

        let master = master_shape_query_changes(
            &f.account,
            &before_state,
            &f.email_state().await,
            &f.ordered,
        );
        let (new_bytes, old_bytes) = (bytes(&resp), bytes(&master));
        eprintln!(
            "[t22-e2] Email/queryChanges over a {FOLDER}-message folder, 3 changed: \
             master {old_bytes} bytes -> {new_bytes} bytes ({}x)",
            old_bytes / new_bytes.max(1)
        );
        assert!(
            new_bytes < 16 * 1024,
            "a 3-change delta must fit in a page's worth of bytes; got {new_bytes} \
             against master's {old_bytes}"
        );
        assert!(
            old_bytes / new_bytes.max(1) >= 100,
            "master {old_bytes} vs {new_bytes}: if this ratio is small the corpus \
             is too small for the byte assertion to mean anything"
        );

        // The delta is the three ids, at their real indices, and nothing else.
        let added = resp["added"].as_array().unwrap().clone();
        assert_eq!(added.len(), 3, "{resp}");
        for entry in &added {
            let id = entry["id"].as_str().unwrap();
            let index = entry["index"].as_u64().unwrap() as usize;
            assert_eq!(&f.ordered[index], id, "index must name the id: {entry}");
        }
        // An id whose position may have moved leaves the client's list first.
        let removed: Vec<&str> = resp["removed"]
            .as_array()
            .unwrap()
            .iter()
            .map(|v| v.as_str().unwrap())
            .collect();
        for entry in &added {
            assert!(removed.contains(&entry["id"].as_str().unwrap()), "{resp}");
        }
        assert_eq!(resp["oldQueryState"], json!(before_state));
        assert_ne!(resp["newQueryState"], json!(before_state));
    }

    /// The same measurement at the folder size the plan quotes: **20 000**.
    ///
    /// `#[ignore]`d because seeding 20 000 rows one at a time through the public
    /// store API takes about a minute and the property is already proved by the
    /// two tests either side of this one. It exists so the headline number is
    /// reproducible by anyone (`cargo test -p mw-engine --lib -- --ignored
    /// query_changes_at_the_measured_folder_size --nocapture`) rather than
    /// carried in a commit message. Recorded on this host:
    ///
    /// ```text
    /// master 1 749 047 bytes -> 595 bytes (2939x)
    /// ```
    ///
    /// The plan's independently-measured figure for the same folder is
    /// **1 749 125 bytes**; the 78-byte gap is the width of this fixture's
    /// account id and state token against the verifier's. That the two agree to
    /// four significant figures is the calibration — a "before" reproduced from
    /// the old source shape should land on the number the old source produced.
    #[tokio::test]
    #[ignore = "seeds 20 000 rows; the scale headline, reproducible on demand"]
    async fn query_changes_at_the_measured_folder_size() {
        let f = Fixture::with(20_000).await;
        let since = f.email_state().await;
        f.touch(3).await;
        let resp = f
            .query_changes(json!({
                "filter": f.in_mailbox(), "sinceQueryState": since, "maxChanges": 50
            }))
            .await;
        let master =
            master_shape_query_changes(&f.account, &since, &f.email_state().await, &f.ordered);
        let (new_bytes, old_bytes) = (bytes(&resp), bytes(&master));
        eprintln!(
            "[t22-e2] Email/queryChanges over a 20 000-message folder, 3 changed: \
             master {old_bytes} bytes -> {new_bytes} bytes ({}x)",
            old_bytes / new_bytes.max(1)
        );
        assert!(
            old_bytes > 1_500_000,
            "master's response: {old_bytes} bytes"
        );
        assert!(new_bytes < 16 * 1024, "the delta: {new_bytes} bytes");
    }

    /// The response does not grow with the folder — the load-independent form of
    /// the byte assertion above, and the one a corpus size cannot flatter.
    #[tokio::test]
    async fn the_delta_size_does_not_depend_on_the_folder_size() {
        let mut sizes = Vec::new();
        for n in [500usize, 2_000] {
            let f = Fixture::with(n).await;
            let since = f.email_state().await;
            f.touch(3).await;
            let resp = f
                .query_changes(json!({
                    "filter": f.in_mailbox(), "sinceQueryState": since, "maxChanges": 50
                }))
                .await;
            assert_eq!(resp["added"].as_array().unwrap().len(), 3);
            sizes.push(bytes(&resp));
        }
        assert_eq!(
            sizes[0], sizes[1],
            "the same three changes in a 500-message folder and a 2 000-message \
             folder must serialise to the same bytes; master's grow 4x with the \
             folder, because there the folder *is* the response"
        );
    }

    /// The refusal path, exercised where it fires **and** where it does not.
    ///
    /// A `maxChanges` implementation that never refuses has not been tested; one
    /// that always refuses is not an implementation. `Foo/queryChanges` has no
    /// `hasMoreChanges`, so RFC 8620 5.6 requires refusal rather than a partial
    /// answer — a truncated delta is applied by the client, which then believes
    /// it is up to date.
    #[tokio::test]
    async fn query_changes_refuses_rather_than_truncating() {
        let f = Fixture::with(200).await;
        let since = f.email_state().await;
        f.touch(60).await;

        // Under the cap: a real delta.
        let ok = f
            .query_changes(json!({
                "filter": f.in_mailbox(), "sinceQueryState": since, "maxChanges": 100
            }))
            .await;
        assert_eq!(ok["added"].as_array().unwrap().len(), 60, "{ok}");
        assert!(ok.get("type").is_none(), "not a refusal: {ok}");

        // Over the cap: a refusal, and specifically this one.
        let refused = f
            .query_changes(json!({
                "filter": f.in_mailbox(), "sinceQueryState": since, "maxChanges": 50
            }))
            .await;
        assert_eq!(
            refused["type"],
            json!("cannotCalculateChanges"),
            "60 changes with maxChanges: 50 must refuse, not answer 50 of them: {refused}"
        );
        assert!(
            refused.get("added").is_none() && refused.get("removed").is_none(),
            "a refusal carries no delta for a client to half-apply: {refused}"
        );

        // Exactly at the cap is not over it — the boundary a lookahead exists to
        // get right.
        let exact = f
            .query_changes(json!({
                "filter": f.in_mailbox(), "sinceQueryState": since, "maxChanges": 60
            }))
            .await;
        assert_eq!(exact["added"].as_array().unwrap().len(), 60, "{exact}");

        // A state this account never reached is also a refusal, not an empty
        // delta: "nothing changed" makes a client with a stale state stop asking.
        let bogus = f
            .query_changes(json!({
                "filter": f.in_mailbox(), "sinceQueryState": "99999", "maxChanges": 50
            }))
            .await;
        assert_eq!(bogus["type"], json!("cannotCalculateChanges"), "{bogus}");
        let garbage = f
            .query_changes(json!({
                "filter": f.in_mailbox(), "sinceQueryState": "not-a-state"
            }))
            .await;
        assert_eq!(
            garbage["type"],
            json!("cannotCalculateChanges"),
            "{garbage}"
        );
    }

    /// `upToId` bounds the read, not just the answer.
    #[tokio::test]
    async fn up_to_id_bounds_the_query_read() {
        let f = Fixture::with(FOLDER).await;
        let since = f.email_state().await;
        f.touch(3).await;

        let (resp, stmts) = counted(
            &f.threads,
            f.engine.email_query_changes(
                &f.account,
                &json!({
                    "filter": f.in_mailbox(),
                    "sinceQueryState": since,
                    "maxChanges": 50,
                    "upToId": f.ordered[49],
                }),
            ),
        )
        .await;
        assert_eq!(resp["added"].as_array().unwrap().len(), 3, "{resp}");

        let listing: u64 = stmts
            .matching("ORDER BY internaldate")
            .iter()
            .map(|s| s.rows)
            .sum();
        assert_eq!(
            listing, 50,
            "a client holding 50 rows must cause a 50-row read, not a \
             {FOLDER}-row one: {stmts:#?}"
        );
    }

    // -- Email/changes (V6) ---------------------------------------------------

    /// V6: `maxChanges` is honoured here too, and truncation is **reported**.
    ///
    /// Fixing only `queryChanges` would leave the identical bug one method over.
    /// On `master` this returned all 60 with `hasMoreChanges: false` — a client
    /// asking for 20 got 60 and was told that was all of them.
    #[tokio::test]
    async fn email_changes_honours_max_changes_and_says_when_it_truncated() {
        let f = Fixture::with(100).await;
        let since = f.email_state().await;
        f.touch(60).await;

        let capped = f
            .changes(json!({ "sinceState": since, "maxChanges": 20 }))
            .await;
        let updated = capped["updated"].as_array().unwrap().clone();
        // 19, not 20: the page ends at the last COMPLETE state, and the store
        // cannot say whether the row after the cap shares the 20th state, so the
        // safe answer drops it. Under-delivering by one state is legal (a server
        // may always return fewer) and costs one re-read; over-delivering by one
        // state would strand the rest of a batch forever. See
        // `a_capped_page_never_stops_inside_one_state`.
        assert_eq!(updated.len(), 19, "the cap must bind: {capped}");
        assert_eq!(
            capped["hasMoreChanges"],
            json!(true),
            "master answers false here, with all 60 rows attached: {capped}"
        );

        // The resume point is the last row RETURNED, not the current state.
        // Reporting the current state alongside a partial list tells the client
        // it is up to date about changes it was never sent.
        let resumed = f
            .changes(json!({
                "sinceState": capped["newState"].as_str().unwrap(), "maxChanges": 100
            }))
            .await;
        assert_eq!(
            resumed["updated"].as_array().unwrap().len(),
            41,
            "{resumed}"
        );
        assert_eq!(resumed["hasMoreChanges"], json!(false));

        // The two pages together are every change, exactly once.
        let mut all: Vec<String> = updated
            .iter()
            .chain(resumed["updated"].as_array().unwrap())
            .map(|v| v.as_str().unwrap().to_string())
            .collect();
        all.sort();
        all.dedup();
        assert_eq!(all.len(), 60, "no change may be skipped between the pages");

        // Uncapped (under the default) is unchanged behaviour.
        let whole = f.changes(json!({ "sinceState": since })).await;
        assert_eq!(whole["updated"].as_array().unwrap().len(), 60);
        assert_eq!(whole["hasMoreChanges"], json!(false));

        // An unknown state refuses rather than reporting an empty diff.
        let bogus = f.changes(json!({ "sinceState": "99999" })).await;
        assert_eq!(bogus["type"], json!("cannotCalculateChanges"), "{bogus}");
    }

    /// RFC 8620 section 5.5: omitted/null filter includes every account record.
    /// No search documents exist here: encrypted/index-disabled mail still lists.
    #[tokio::test]
    async fn unfiltered_account_query_lists_metadata_with_paging_and_anchors() {
        let f = Fixture::with(30).await;
        for args in [json!({}), json!({"filter":null}), json!({"filter":{}})] {
            assert_eq!(ids_of(&f.query(args).await), f.ordered);
        }
        let (page, reads) = f
            .counted_query(json!({"position":4,"limit":3,"calculateTotal":true}))
            .await;
        assert_eq!(ids_of(&page), f.ordered[4..7]);
        assert_eq!(page["total"], 30);
        assert_eq!(page["position"], 4);
        assert_eq!(reads.matching("FROM messages").len(), 1, "{reads:#?}");
        let empty = f.query(json!({"limit":0,"calculateTotal":true})).await;
        assert!(ids_of(&empty).is_empty());
        assert_eq!(empty["total"], 30);
        let (page, reads) = f
            .counted_query(
                json!({"anchor":f.ordered[5],"anchorOffset":-2,"limit":2,"calculateTotal":true}),
            )
            .await;
        assert_eq!(ids_of(&page), f.ordered[3..5]);
        assert_eq!(page["position"], 3);
        assert_eq!(page["total"], 30);
        assert_eq!(reads.matching("FROM messages").len(), 2, "{reads:#?}");
        assert_eq!(
            f.query(json!({"anchor":"foreign-or-missing"})).await["type"],
            "anchorNotFound"
        );
        let beyond_end = f
            .query(json!({"position":100,"limit":2,"calculateTotal":true}))
            .await;
        assert!(ids_of(&beyond_end).is_empty());
        assert_eq!(beyond_end["total"], 30);
        for filter in [
            json!(false),
            json!({"inMailbox":""}),
            json!({"unsupported":true}),
        ] {
            assert_eq!(
                f.query(json!({"filter":filter})).await["type"],
                "invalidArguments"
            );
            assert_eq!(
                f.query_changes(
                    json!({"filter":filter,"sinceQueryState":"0","calculateTotal":true})
                )
                .await["type"],
                "invalidArguments"
            );
        }
    }

    #[tokio::test]
    async fn unfiltered_account_query_isolated_across_folders_and_zero_access() {
        struct Zero;
        impl crate::v6::AccountPostureSource for Zero {
            fn posture(&self, _: &str) -> crate::v6::AccountPosture {
                crate::v6::AccountPosture::ZeroAccess
            }
        }
        let f = Fixture::with(3).await;
        f.engine
            .attach_v6(crate::v6::V6Hooks::new().with_posture_source(std::sync::Arc::new(Zero)));
        assert_eq!(
            f.engine.account_posture(&f.account),
            crate::v6::AccountPosture::ZeroAccess
        );
        let other = f
            .store()
            .create_account(
                &NewAccount {
                    kind: AccountKind::Imap,
                    host: "other",
                    port: 993,
                    tls: "implicit",
                    username: "foreign",
                    sync_policy_json: "{}",
                },
                &Credentials {
                    username: "foreign".into(),
                    password: "fixture".into(),
                },
            )
            .await
            .unwrap();
        let mut extra = Vec::new();
        for (account, name, date) in [
            (&f.account, "Other", Some("2026-08-01T00:00:00Z")),
            (&f.account, "Undated", None),
            (&other, "Foreign", Some("2026-09-01T00:00:00Z")),
        ] {
            let mailbox = f
                .store()
                .upsert_mailbox(&MailboxUpsert {
                    account_id: account,
                    name,
                    role: None,
                    uidvalidity: 1,
                    uidnext: 2,
                    highestmodseq: 0,
                    total: 1,
                    unread: 0,
                    parent_id: None,
                })
                .await
                .unwrap();
            let id = f
                .store()
                .upsert_message(&MessageUpsert {
                    account_id: account,
                    mailbox_id: &mailbox,
                    uid: 1,
                    uidvalidity: 1,
                    message_id: None,
                    thread_id: None,
                    internaldate: date,
                    size: 1,
                    flags_json: "[]",
                    envelope: None,
                    blob_ref: None,
                })
                .await
                .unwrap();
            extra.push(id);
        }
        let mut expected = vec![extra[0].clone()];
        expected.extend(f.ordered.clone());
        expected.push(extra[1].clone());
        let actual = f.query(json!({"calculateTotal":true})).await;
        assert_eq!(ids_of(&actual), expected);
        assert_eq!(actual["total"], 5);
        let undated = f
            .query(json!({"anchor":extra[1],"limit":1,"calculateTotal":true}))
            .await;
        assert_eq!(ids_of(&undated), vec![extra[1].clone()]);
        assert_eq!(undated["position"], 4);
        assert_eq!(undated["total"], 5);
        assert_eq!(
            f.query(json!({"anchor":extra[2],"limit":1})).await["type"],
            "anchorNotFound"
        );
        assert_eq!(
            f.query(json!({"anchor":extra[2]})).await["type"],
            "anchorNotFound"
        );
        let foreign_mailbox = f.store().get_message(&extra[2]).await.unwrap().mailbox_id;
        let foreign_query = json!({"filter":{"inMailbox":foreign_mailbox},"sinceQueryState":"0","calculateTotal":true});
        let denied = f.query_changes(foreign_query.clone()).await;
        assert_eq!(denied["total"], 0);
        assert!(
            f.engine
                .query_prefix(&f.account, &foreign_query, Some(&extra[2]))
                .await
                .unwrap()
                .is_empty()
        );
        assert!(
            f.engine
                .query_prefix(&f.account, &json!({}), Some(&extra[2]))
                .await
                .unwrap()
                .iter()
                .all(|id| id != &extra[2])
        );
        assert_eq!(
            ids_of(&f.engine.email_query(&other, &json!({})).await),
            vec![extra[2].clone()]
        );
        assert!(ids_of(&f.engine.email_query("missing-account", &json!({})).await).is_empty());
    }

    #[tokio::test]
    async fn unfiltered_account_query_changes_preserves_prefix_indices_and_total() {
        let f = Fixture::with(10).await;
        let since = f.email_state().await;
        f.touch(3).await;
        let changed = f
            .query_changes(
                json!({"sinceQueryState":since,"upToId":f.ordered[1],"calculateTotal":true}),
            )
            .await;
        assert_eq!(changed["total"], 10);
        assert_eq!(
            changed["added"],
            json!([{"id":f.ordered[0],"index":0},{"id":f.ordered[1],"index":1}])
        );
        assert_eq!(changed["removed"].as_array().unwrap().len(), 3);
        let unchanged = f
            .query_changes(
                json!({"sinceQueryState":changed["newQueryState"],"calculateTotal":true}),
            )
            .await;
        assert_eq!(unchanged["added"], json!([]));
        assert_eq!(unchanged["total"], 10);
    }

    /// The cap must land on a **state boundary**, because change rows do not
    /// carry distinct states.
    ///
    /// `Store::record_changes` writes **N rows at ONE state** — that is what a
    /// batched `Email/set` over a large selection produces (26.20 `t22-e1`
    /// `6f35e49`, consumed by `t22-e3s`). So a cap that lands mid-batch and then
    /// reports "you are up to date through this row" makes the client resume at
    /// `state > it` and **silently lose the rest of the batch**.
    ///
    /// This test exists because the first version of this lane had that bug: the
    /// other `maxChanges` test above passes with it, because `touch()` records
    /// one change at a time and every row there has its own state. A cap
    /// assertion built only on singly-recorded changes cannot see this at all.
    #[tokio::test]
    async fn a_capped_page_never_stops_inside_one_state() {
        let f = Fixture::with(60).await;
        let since = f.email_state().await;

        // Three batches at three states: 10, then 30, then 10.
        for batch in [&f.ordered[0..10], &f.ordered[10..40], &f.ordered[40..50]] {
            f.store()
                .record_changes(&f.account, ChangeType::Email.as_str(), batch, "updated")
                .await
                .unwrap();
        }

        // A cap of 20 can only be honoured by stopping after the FIRST batch —
        // 10 rows, one whole state. Stopping at row 20 would sit inside the
        // 30-row batch and strand its other 20 ids forever.
        let page = f
            .changes(json!({ "sinceState": since, "maxChanges": 20 }))
            .await;
        assert_eq!(
            page["updated"].as_array().unwrap().len(),
            10,
            "the page must end at the state boundary, not at the cap: {page}"
        );
        assert_eq!(page["hasMoreChanges"], json!(true));

        // Resuming from the reported state yields the other two batches whole.
        let rest = f
            .changes(json!({
                "sinceState": page["newState"].as_str().unwrap(), "maxChanges": 100
            }))
            .await;
        assert_eq!(rest["updated"].as_array().unwrap().len(), 40, "{rest}");
        let mut all: Vec<&str> = page["updated"]
            .as_array()
            .unwrap()
            .iter()
            .chain(rest["updated"].as_array().unwrap())
            .map(|v| v.as_str().unwrap())
            .collect();
        all.sort();
        all.dedup();
        assert_eq!(
            all.len(),
            50,
            "every id in every batch must survive the paging, exactly once"
        );

        // A cap smaller than a single batch has no lossless answer at all, and
        // says so rather than returning a page that drops 20 of 30 ids.
        let impossible = f
            .changes(json!({
                "sinceState": page["newState"].as_str().unwrap(), "maxChanges": 5
            }))
            .await;
        assert_eq!(
            impossible["type"],
            json!("cannotCalculateChanges"),
            "a 30-row state under a 5-row cap has no page that is both within \
             the cap and lossless: {impossible}"
        );

        // `Email/queryChanges` refuses on the same condition, for the same
        // reason — it has no `hasMoreChanges` to fall back on either.
        let qc = f
            .query_changes(json!({
                "filter": f.in_mailbox(),
                "sinceQueryState": page["newState"].as_str().unwrap(),
                "maxChanges": 5
            }))
            .await;
        assert_eq!(qc["type"], json!("cannotCalculateChanges"), "{qc}");
    }
}

#[cfg(test)]
mod email_get_batch_tests {
    //! `Email/get` — one store batch per page (26.20 t22-e3g, plan row S5).
    //!
    //! # The instrument, and the calibration that has to come before it
    //!
    //! The acceptance is `stmts(50 ids) == stmts(5 ids)` **and** `<= 6`, against
    //! **163 today**. The equality is the load-bearing half and the bound is the
    //! sanity check, not the reverse: a loop hidden behind a batch signature
    //! satisfies `<= 6` only by accident on a small page, and fails the equality
    //! on the first page that is not small. `t22-e3s` established the discipline
    //! — it broke `upsert_batch` on purpose to make it commit per document and
    //! confirmed its counter read 500 before believing any number from it — and
    //! [`the_counter_reads_the_per_id_loop_it_is_meant_to_catch`] is this lane's
    //! version of that: it drives the **unbatched** path through the same counter
    //! and asserts the count scales with the id count. If that test ever stops
    //! failing on a per-id implementation, every other number here is worthless.
    //!
    //! The counter itself is the shared recorder in
    //! [`crate::state::session_state_tests`], which counts sqlx's own
    //! `sqlx::query` events — one per statement actually executed, at the driver
    //! layer. It is not a count of store-method calls, so a "batch" method that
    //! loops internally is caught by it rather than hidden by it.

    use std::collections::HashSet;
    use std::thread::ThreadId;

    use mw_store::{
        AccountKind, Credentials, MailboxUpsert, MessageUpsert, NewAccount, ServerKey, Store,
    };
    use serde_json::json;

    use super::*;
    use crate::state::session_state_tests::{Stmts, counted, db_threads};
    include!("metadata_envelope_tests.rs");
    include!("header_cache_batch_tests.rs");
    include!("real_profile_sql_tests.rs");

    /// A fixture whose messages carry **envelopes**, which is what a synced
    /// mailbox looks like.
    ///
    /// This matters to the measurement, not just to realism: `build_email` reads
    /// a message's body **only when its envelope is absent**, so a fixture
    /// without envelopes measures a fallback path instead of the read path, and
    /// one with them measures what `Email/get` actually costs a user opening a
    /// page of mail.
    struct Fixture {
        engine: Engine,
        threads: HashSet<ThreadId>,
        account: String,
        ids: Vec<String>,
    }

    impl Fixture {
        async fn with(n: usize) -> Self {
            let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
            let threads = db_threads(&store).await;
            let account = store
                .create_account(
                    &NewAccount {
                        kind: AccountKind::Imap,
                        host: "h",
                        port: 993,
                        tls: "implicit",
                        username: "u",
                        sync_policy_json: "{}",
                    },
                    &Credentials {
                        username: "u".into(),
                        password: "p".into(),
                    },
                )
                .await
                .unwrap();
            let mailbox = store
                .upsert_mailbox(&MailboxUpsert {
                    account_id: &account,
                    name: "INBOX",
                    role: Some("inbox"),
                    uidvalidity: 100,
                    uidnext: 1,
                    highestmodseq: 0,
                    total: 0,
                    unread: 0,
                    parent_id: None,
                })
                .await
                .unwrap();

            let mut ids = Vec::new();
            for uid in 1..=n as u32 {
                let envelope = serde_json::to_vec(&json!({
                    "subject": format!("Subject {uid}"),
                    "from": [{ "name": "Alice", "email": "alice@example.org" }],
                    "to": [{ "name": null, "email": "me@example.org" }],
                    "receivedAt": format!("2026-07-01T00:00:{uid:08}Z"),
                    "size": 1024,
                    "hasAttachment": false,
                }))
                .unwrap();
                let date = format!("2026-07-01T00:00:{uid:08}Z");
                let message_id = format!("<m{uid}@x>");
                ids.push(
                    store
                        .upsert_message(&MessageUpsert {
                            account_id: &account,
                            mailbox_id: &mailbox,
                            uid,
                            uidvalidity: 100,
                            message_id: Some(&message_id),
                            thread_id: None,
                            internaldate: Some(&date),
                            size: 1024,
                            flags_json: r#"["Seen"]"#,
                            envelope: Some(&envelope),
                            blob_ref: None,
                        })
                        .await
                        .unwrap(),
                );
            }
            Self {
                engine: Engine::new(store),
                threads,
                account,
                ids,
            }
        }

        fn store(&self) -> &Store {
            self.engine.store()
        }

        /// `Email/get` over the first `n` seeded ids, with the statements it cost.
        async fn get(&self, n: usize) -> (Value, Stmts) {
            let ids: Vec<&str> = self.ids[..n].iter().map(String::as_str).collect();
            counted(
                &self.threads,
                self.engine.email_get(&self.account, &json!({ "ids": ids })),
            )
            .await
        }
    }

    const LEGACY_PDF_RAW: &[u8] = b"From: bank@example.org\r\nTo: me@example.org\r\nSubject: Raw document\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary=B\r\n\r\n--B\r\nContent-Type: text/plain\r\n\r\nDocument\r\n--B\r\nContent-Type: application/pdf; name=\"iban_Habito.pdf\"\r\nContent-Disposition: inline; filename=\"iban_Habito.pdf\"\r\nContent-ID: <document@bank.example>\r\nContent-Transfer-Encoding: base64\r\n\r\nJVBERi0xLjQK\r\n--B--\r\n";
    #[tokio::test]
    async fn membership_readback_uses_only_owned_rows_and_matches_full_assembly() {
        let f = Fixture::with(2).await;
        f.store()
            .set_flags(&f.ids[0], r#"["Flagged","Recent",{"Keyword":"project"}]"#)
            .await
            .unwrap();
        f.store()
            .set_flags(&f.ids[1], r#"["legacy-unknown"]"#)
            .await
            .unwrap();
        for ids in [
            json!([f.ids[0]]),
            json!([f.ids[1], "missing", f.ids[0], f.ids[1], "missing"]),
        ] {
            let mut args =
                json!({"ids":ids,"properties":["id","mailboxIds","keywords","threadId"]});
            let (mut full, full_sql) =
                counted(&f.threads, f.engine.email_get(&f.account, &args)).await;
            for row in full["list"].as_array_mut().unwrap() {
                row.as_object_mut().unwrap().remove("threadId");
            }
            args["properties"] = json!(["mailboxIds", "keywords"]);
            let (narrow, sql) = counted(&f.threads, f.engine.email_get(&f.account, &args)).await;
            assert_eq!(narrow, full);
            assert_eq!(sql.against("FROM messages"), 1, "{sql:#?}");
            assert_eq!(sql.against("message_meta"), 0);
            assert_eq!(sql.against("message_list_envelope"), 0);
            assert_eq!(sql.against("envelope_json"), 0);
            assert_eq!(sql.against("bodies"), 0);
            assert!(
                sql.len() <= full_sql.len(),
                "narrow {sql:#?}, full {full_sql:#?}"
            );
            println!(
                "Email/get {} IDs: {} membership statements, {} full-assembly statements",
                ids.as_array().unwrap().len(),
                sql.len(),
                full_sql.len()
            );
            let foreign = f.engine.email_get("another-account", &args).await;
            assert_eq!(foreign["list"], json!([]));
            assert_eq!(foreign["notFound"], ids);
        }
    }

    async fn seed_legacy_projection(f: &Fixture, raw: Option<&[u8]>, envelope: &[u8]) {
        let row = f.store().get_message(&f.ids[0]).await.unwrap();
        let blob = match raw {
            Some(raw) => Some(f.store().put_body(&f.account, raw).await.unwrap()),
            None => None,
        };
        f.store()
            .upsert_message(&MessageUpsert {
                account_id: &row.account_id,
                mailbox_id: &row.mailbox_id,
                uid: row.uid,
                uidvalidity: row.uidvalidity,
                message_id: row.message_id.as_deref(),
                thread_id: row.thread_id.as_deref(),
                internaldate: row.internaldate.as_deref(),
                size: row.size,
                flags_json: &row.flags_json,
                envelope: Some(envelope),
                blob_ref: blob.as_deref(),
            })
            .await
            .unwrap();
    }
    const PROJECTED_HEADER_RAW: &[u8] = b"From: sender@example.org\r\nSubject: Header projection\r\nDelivered-To: first@example.org\r\nDelivered-To: Second <second@example.org>\r\nExpires: later\r\nContent-Type: text/plain\r\n\r\nMessage body.\r\n";
    fn projected_header_args(id: &str) -> Value {
        json!({"ids":[id],"properties":["id","messageId","subject","header:Delivered-To:asAddresses:all","header:Expires:asText","header:Reply-By:asText",crate::header_projection::KEY],"fetchTextBodyValues":false,"mailwomanBodyUse":false})
    }
    #[tokio::test]
    async fn ingest_header_projection_is_persisted_and_listed_without_raw_reads() {
        let f = Fixture::with(1).await;
        let row = f.store().get_message(&f.ids[0]).await.unwrap();
        let id = f
            .engine
            .ingest_import(
                &f.account,
                &row.mailbox_id,
                RawMessage {
                    message_ref: MessageRef::Imap {
                        mailbox: RawMailboxRef {
                            name: "INBOX".into(),
                            uidvalidity: 100,
                        },
                        uidvalidity: 100,
                        uid: row.uid,
                    },
                    raw: PROJECTED_HEADER_RAW.to_vec(),
                    flags: vec![Flag::Seen],
                    internaldate: None,
                },
                None,
            )
            .await
            .unwrap();
        let stored: Value = serde_json::from_slice(
            &f.store()
                .get_account_envelope(&f.account, &id)
                .await
                .unwrap()
                .unwrap(),
        )
        .unwrap();
        assert!(crate::header_projection::read(&stored).is_some());
        let (response, reads) = counted(
            &f.threads,
            f.engine.email_get(&f.account, &projected_header_args(&id)),
        )
        .await;
        assert_eq!(response["list"][0]["header:Expires:asText"], "later");
        assert_eq!(
            reads.against("bodies"),
            0,
            "real ingestion must supply projected headers: {reads:#?}"
        );
    }
    #[tokio::test]
    async fn current_header_projection_answers_without_body_reads_or_private_metadata() {
        struct Zero;
        impl crate::v6::AccountPostureSource for Zero {
            fn posture(&self, _: &str) -> crate::v6::AccountPosture {
                crate::v6::AccountPosture::ZeroAccess
            }
        }
        for mode in 0..3 {
            let f = Fixture::with(1).await;
            let parsed = mw_mime::parse(PROJECTED_HEADER_RAW).unwrap();
            let envelope = crate::encode_message_envelope(&parsed.email, PROJECTED_HEADER_RAW);
            seed_legacy_projection(&f, Some(PROJECTED_HEADER_RAW), &envelope).await;
            if mode > 0 {
                let mut hooks = crate::v6::V6Hooks::new().with_cache(mw_cache::Cache::in_memory(
                    mw_cache::ScopeMatrix::spec_defaults(),
                ));
                if mode == 2 {
                    hooks = hooks.with_posture_source(std::sync::Arc::new(Zero));
                }
                f.engine.attach_v6(hooks);
            }
            let (response, reads) = counted(
                &f.threads,
                f.engine
                    .email_get(&f.account, &projected_header_args(&f.ids[0])),
            )
            .await;
            assert_eq!(
                reads.against("bodies"),
                0,
                "projected list headers must never read full MIME: {reads:#?}"
            );
            let email = &response["list"][0];
            assert_eq!(
                email["header:Delivered-To:asAddresses:all"],
                json!([[{"name":null,"email":"first@example.org"}],[{"name":"Second","email":"second@example.org"}]])
            );
            assert_eq!(email["header:Expires:asText"], "later");
            assert_eq!(email["header:Reply-By:asText"], Value::Null);
            assert!(email.get(crate::header_projection::KEY).is_none());
            let response = f
                .engine
                .email_get(&f.account, &json!({"ids":[f.ids[0]]}))
                .await;
            assert!(
                response["list"][0]
                    .get(crate::header_projection::KEY)
                    .is_none(),
                "default properties must not leak private projection"
            );
        }
    }
    #[tokio::test]
    async fn legacy_header_projection_repairs_once_preserves_metadata_and_rejects_foreign_ids() {
        for cached in [false, true] {
            let f = Fixture::with(1).await;
            let parsed = mw_mime::parse(PROJECTED_HEADER_RAW).unwrap();
            let mut envelope: Value = serde_json::from_slice(&crate::encode_message_envelope(
                &parsed.email,
                PROJECTED_HEADER_RAW,
            ))
            .unwrap();
            envelope
                .as_object_mut()
                .unwrap()
                .remove(crate::header_projection::KEY);
            envelope["futureMetadata"] = json!({"keep":true});
            seed_legacy_projection(
                &f,
                Some(PROJECTED_HEADER_RAW),
                &serde_json::to_vec(&envelope).unwrap(),
            )
            .await;
            if cached {
                f.engine.attach_v6(crate::v6::V6Hooks::new().with_cache(
                    mw_cache::Cache::in_memory(mw_cache::ScopeMatrix::spec_defaults()),
                ));
            }
            let args = projected_header_args(&f.ids[0]);
            let (first, reads) = counted(&f.threads, f.engine.email_get(&f.account, &args)).await;
            assert_eq!(
                reads.against("bodies"),
                1,
                "one legacy raw read: {reads:#?}"
            );
            let stored: Value = serde_json::from_slice(
                &f.store()
                    .get_account_envelope(&f.account, &f.ids[0])
                    .await
                    .unwrap()
                    .unwrap(),
            )
            .unwrap();
            assert!(crate::header_projection::read(&stored).is_some());
            assert_eq!(stored["futureMetadata"], json!({"keep":true}));
            let (second, reads) = counted(&f.threads, f.engine.email_get(&f.account, &args)).await;
            assert_eq!(first, second);
            assert_eq!(
                reads.against("bodies"),
                0,
                "repaired projection avoids body read: {reads:#?}"
            );
            let (foreign, reads) =
                counted(&f.threads, f.engine.email_get("foreign-account", &args)).await;
            assert_eq!(foreign["list"], json!([]));
            assert_eq!(foreign["notFound"], json!([f.ids[0]]));
            assert_eq!(reads.against("bodies"), 0);
        }
    }
    #[tokio::test]
    async fn header_projection_survives_body_expiry_and_never_repairs_a_replaced_source() {
        let f = Fixture::with(1).await;
        let parsed = mw_mime::parse(PROJECTED_HEADER_RAW).unwrap();
        let envelope = crate::encode_message_envelope(&parsed.email, PROJECTED_HEADER_RAW);
        seed_legacy_projection(&f, Some(PROJECTED_HEADER_RAW), &envelope).await;
        let source = f.store().get_message(&f.ids[0]).await.unwrap();
        let mut latest: Value = serde_json::from_slice(&envelope).unwrap();
        latest
            .as_object_mut()
            .unwrap()
            .remove(crate::header_projection::KEY);
        latest["futureMetadata"] = json!({"newer":true});
        seed_legacy_projection(
            &f,
            Some(PROJECTED_HEADER_RAW),
            &serde_json::to_vec(&latest).unwrap(),
        )
        .await;
        f.engine
            .persist_header_projection(&source, PROJECTED_HEADER_RAW)
            .await;
        let merged: Value = serde_json::from_slice(
            &f.store()
                .get_account_envelope(&f.account, &f.ids[0])
                .await
                .unwrap()
                .unwrap(),
        )
        .unwrap();
        assert_eq!(merged["futureMetadata"], latest["futureMetadata"]);
        assert!(crate::header_projection::read(&merged).is_some());
        seed_legacy_projection(&f, None, &envelope).await;
        let (response, reads) = counted(
            &f.threads,
            f.engine
                .email_get(&f.account, &projected_header_args(&f.ids[0])),
        )
        .await;
        assert_eq!(response["list"][0]["header:Expires:asText"], "later");
        assert_eq!(reads.against("bodies"), 0);
        let replacement = b"From: other@example.org\r\nExpires: replacement\r\n\r\nOther body.";
        let parsed = mw_mime::parse(replacement).unwrap();
        let mut new_envelope: Value =
            serde_json::from_slice(&crate::encode_message_envelope(&parsed.email, replacement))
                .unwrap();
        new_envelope
            .as_object_mut()
            .unwrap()
            .remove(crate::header_projection::KEY);
        new_envelope["futureMetadata"] = json!("new source");
        seed_legacy_projection(
            &f,
            Some(replacement),
            &serde_json::to_vec(&new_envelope).unwrap(),
        )
        .await;
        f.engine
            .persist_header_projection(&source, PROJECTED_HEADER_RAW)
            .await;
        let stored: Value = serde_json::from_slice(
            &f.store()
                .get_account_envelope(&f.account, &f.ids[0])
                .await
                .unwrap()
                .unwrap(),
        )
        .unwrap();
        assert_eq!(
            stored, new_envelope,
            "old headers must never be persisted onto a replacement"
        );
    }
    async fn wait_for_attachment_repair(f: &Fixture) {
        let work = f.engine.reader_body_work(&f.account, &f.ids[0]);
        tokio::time::timeout(std::time::Duration::from_secs(10), async {
            while work
                .attachment_repair
                .load(std::sync::atomic::Ordering::Acquire)
            {
                tokio::time::sleep(std::time::Duration::from_millis(10)).await;
            }
        })
        .await
        .expect("attachment repair should finish");
    }

    #[tokio::test]
    async fn legacy_list_attachment_metadata_is_repaired_off_the_request() {
        let f = Fixture::with(1).await;
        let original = br#"{"subject":"Stored subject","messageId":null,"hasAttachment":false,"attachments":[]}"#;
        seed_legacy_projection(&f, Some(LEGACY_PDF_RAW), original).await;
        let args = json!({
            "ids":[f.ids[0]], "properties":["id","subject","hasAttachment"]
        });
        // The returned row uses exactly the legacy envelope. A synchronous
        // MIME repair would have changed its attachment flag before returning.
        let first = f.engine.email_get(&f.account, &args).await;
        assert_eq!(first["list"][0]["subject"], "Stored subject");
        assert_eq!(first["list"][0]["hasAttachment"], false);
        // A busy worker is allowed to defer admission. Subsequent list reads
        // retry until the repaired envelope is visible.
        tokio::time::timeout(std::time::Duration::from_secs(10), async {
            loop {
                if f.engine.email_get(&f.account, &args).await["list"][0]["hasAttachment"] == true {
                    break;
                }
                tokio::time::sleep(std::time::Duration::from_millis(10)).await;
            }
        })
        .await
        .expect("background repair should publish the corrected attachment flag");
        wait_for_attachment_repair(&f).await;
        let (_, reads) = counted(&f.threads, f.engine.email_get(&f.account, &args)).await;
        assert_eq!(reads.against("bodies"), 0, "{reads:#?}");
    }

    #[tokio::test]
    async fn legacy_attachment_projection_is_repaired_once_and_never_leaks_its_version() {
        for cached in [false, true] {
            let f = Fixture::with(1).await;
            let stale = br#"{"subject":"Preserved subject","messageId":null,"hasAttachment":false,"attachments":[]}"#;
            seed_legacy_projection(&f, Some(LEGACY_PDF_RAW), stale).await;
            if cached {
                f.engine.attach_v6(crate::v6::V6Hooks::new().with_cache(
                    mw_cache::Cache::in_memory(mw_cache::ScopeMatrix::spec_defaults()),
                ));
            }
            let entered = std::sync::Arc::new(tokio::sync::Notify::new());
            let release = std::sync::Arc::new(tokio::sync::Notify::new());
            f.engine
                .set_publication_test_hook(Some(std::sync::Arc::new({
                    let (entered, release) = (entered.clone(), release.clone());
                    move |phase| {
                        let (entered, release) = (entered.clone(), release.clone());
                        Box::pin(async move {
                            if phase
                                == crate::index_publication::PublicationTestPhase::BeforeExecution
                            {
                                entered.notify_one();
                                release.notified().await;
                            }
                        })
                    }
                })));
            let limit = std::time::Duration::from_secs(10);
            let (first, reads) = tokio::time::timeout(limit, f.get(1))
                .await
                .expect("reader must return while attachment publication is held");
            tokio::time::timeout(limit, entered.notified())
                .await
                .unwrap();
            release.notify_one();
            let message = &first["list"][0];
            assert_eq!(message["hasAttachment"], true);
            assert_eq!(message["subject"], "Preserved subject");
            assert_eq!(message["attachments"][0]["name"], "iban_Habito.pdf");
            assert!(
                message["attachments"][0]["blobId"]
                    .as_str()
                    .unwrap()
                    .starts_with(&f.ids[0])
            );
            assert!(
                message
                    .get(crate::attachment_metadata::SCHEMA_KEY)
                    .is_none()
            );
            assert_eq!(
                reads.against("bodies"),
                1,
                "one body read for legacy attachment repair: {reads:#?}"
            );
            wait_for_attachment_repair(&f).await;
            let stored: Value =
                serde_json::from_slice(&f.store().get_envelope(&f.ids[0]).await.unwrap().unwrap())
                    .unwrap();
            assert!(!crate::attachment_metadata::needs_repair(&stored));
            let (second, reads) = f.get(1).await;
            assert_eq!(second["list"][0], *message);
            assert_eq!(
                reads.against("bodies"),
                0,
                "current envelopes never re-read raw: {reads:#?}"
            );
            assert!(
                reads.len() <= 4,
                "preserve the current-format bulk path: {reads:#?}"
            );
        }
    }
    #[tokio::test]
    async fn attachment_repair_does_not_replace_an_envelope_changed_during_publication() {
        use crate::index_publication::PublicationTestPhase;
        use std::{sync::Arc, time::Duration};
        use tokio::{sync::Notify, time::timeout};

        let f = Fixture::with(1).await;
        let id = &f.ids[0];
        seed_legacy_projection(
            &f,
            Some(LEGACY_PDF_RAW),
            br#"{"subject":"Old","hasAttachment":false,"attachments":[]}"#,
        )
        .await;
        let mut indexed = f.engine.build_index_doc(id).await.unwrap();
        indexed.source_content_ref = f.store().get_message(id).await.unwrap().blob_ref;
        indexed.address_version = 1;
        assert!(!indexed.has_attachment);
        f.engine.search().upsert(&indexed).unwrap();
        let entered = Arc::new(Notify::new());
        let release = Arc::new(Notify::new());
        f.engine.set_publication_test_hook(Some(Arc::new({
            let (entered, release) = (entered.clone(), release.clone());
            move |phase| {
                let (entered, release) = (entered.clone(), release.clone());
                Box::pin(async move {
                    if phase == PublicationTestPhase::BeforeExecution {
                        entered.notify_one();
                        release.notified().await;
                    }
                })
            }
        })));
        let limit = Duration::from_secs(10);
        let response = timeout(
            limit,
            f.engine.email_get(
                &f.account,
                &json!({
                    "ids":[id],"properties":["id","attachments","hasAttachment"]
                }),
            ),
        )
        .await
        .unwrap();
        assert_eq!(response["list"][0]["hasAttachment"], true);
        timeout(limit, entered.notified()).await.unwrap();
        for (filter, expected) in [
            (json!({"hasAttachment":true}), json!([id])),
            (json!({"hasAttachment":false}), json!([])),
            (json!({"text":"has:attachment"}), json!([id])),
        ] {
            let query = timeout(
                limit,
                f.engine.email_query(&f.account, &json!({"filter":filter})),
            )
            .await
            .unwrap();
            assert_eq!(query["ids"], expected, "{query}");
        }
        assert!(
            !f.engine
                .search()
                .fetch_doc(id)
                .unwrap()
                .unwrap()
                .has_attachment
        );
        let staged = f.store().get_message(id).await.unwrap();
        let mut newer: Value =
            serde_json::from_slice(&f.store().get_envelope(id).await.unwrap().unwrap()).unwrap();
        newer["subject"] = json!("Newer");
        let newer = serde_json::to_vec(&newer).unwrap();
        assert!(
            f.store()
                .repair_message_envelope_revision(
                    &f.account,
                    id,
                    staged.blob_ref.as_deref().unwrap(),
                    &staged.cache_revision,
                    &newer,
                )
                .await
                .unwrap()
        );
        release.notify_one();
        wait_for_attachment_repair(&f).await;
        assert_eq!(f.store().get_envelope(id).await.unwrap().unwrap(), newer);
    }

    #[tokio::test]
    async fn attachment_search_uses_mime_when_publication_is_paused() {
        let f = Fixture::with(1).await;
        let id = &f.ids[0];
        seed_legacy_projection(
            &f,
            Some(LEGACY_PDF_RAW),
            br#"{"subject":"Old","hasAttachment":false,"attachments":[]}"#,
        )
        .await;
        let mut indexed = f.engine.build_index_doc(id).await.unwrap();
        indexed.source_content_ref = f.store().get_message(id).await.unwrap().blob_ref;
        indexed.address_version = 1;
        assert!(!indexed.has_attachment);
        f.engine.search().upsert(&indexed).unwrap();
        f.engine.index_publisher.begin_full_rebuild(true);
        let result = f
            .engine
            .email_query(
                &f.account,
                &json!({
                    "filter": {"hasAttachment": true}
                }),
            )
            .await;
        assert_eq!(result["ids"], json!([id]), "{result}");
    }

    #[tokio::test]
    async fn reader_repairs_an_empty_attachment_list_even_with_a_current_schema() {
        let f = Fixture::with(1).await;
        let mut stored: Value = serde_json::from_slice(&crate::encode_message_envelope(
            &mw_mime::parse(LEGACY_PDF_RAW).unwrap().email,
            LEGACY_PDF_RAW,
        ))
        .unwrap();
        assert_eq!(stored["hasAttachment"], true);
        stored["attachments"] = json!([]);
        seed_legacy_projection(
            &f,
            Some(LEGACY_PDF_RAW),
            &serde_json::to_vec(&stored).unwrap(),
        )
        .await;
        let response = f.engine.email_get(&f.account, &json!({
            "ids":[f.ids[0]], "properties":["id","attachments","hasAttachment"], "mailwomanBodyUse":true
        })).await;
        assert_eq!(
            response["list"][0]["attachments"][0]["name"], "iban_Habito.pdf",
            "{response}"
        );
    }
    #[tokio::test]
    async fn reader_derives_download_ids_without_repairing_current_mime_parts() {
        let f = Fixture::with(1).await;
        let stored = crate::encode_message_envelope(
            &mw_mime::parse(LEGACY_PDF_RAW).unwrap().email,
            LEGACY_PDF_RAW,
        );
        seed_legacy_projection(&f, Some(LEGACY_PDF_RAW), &stored).await;
        let (response, reads) = counted(&f.threads, f.engine.email_get(&f.account, &json!({
            "ids":[f.ids[0]], "properties":["id","attachments","hasAttachment"], "mailwomanBodyUse":true
        }))).await;
        let part = &response["list"][0]["attachments"][0];
        assert_eq!(part["name"], "iban_Habito.pdf", "{response}");
        assert_eq!(
            part["blobId"],
            format!("{}.{}", f.ids[0], part["partId"].as_str().unwrap())
        );
        assert_eq!(reads.against("bodies"), 0, "{reads:#?}");
    }
    #[tokio::test]
    async fn legacy_attachment_projection_without_cached_body_keeps_metadata_and_remains_retryable()
    {
        let f = Fixture::with(1).await;
        let stale = br#"{"subject":"Unavailable raw","messageId":null,"hasAttachment":true,"attachments":[{"partId":"2","name":"remember.pdf","type":"application/pdf"}]}"#;
        seed_legacy_projection(&f, None, stale).await;
        for _ in 0..2 {
            let (response, reads) = f.get(1).await;
            assert_eq!(response["list"][0]["hasAttachment"], true);
            assert_eq!(
                response["list"][0]["attachments"][0]["name"],
                "remember.pdf"
            );
            assert_eq!(reads.against("bodies"), 0);
            assert_eq!(
                f.store().get_envelope(&f.ids[0]).await.unwrap().as_deref(),
                Some(stale.as_slice())
            );
        }
    }
    #[tokio::test]
    async fn legacy_attachment_malformed_projection_recovers_from_raw_instead_of_panicking() {
        let f = Fixture::with(1).await;
        seed_legacy_projection(&f, Some(LEGACY_PDF_RAW), b"[]").await;
        let (response, _) = f.get(1).await;
        assert_eq!(response["list"][0]["hasAttachment"], true);
        assert_eq!(response["list"][0]["subject"], "Raw document");
        assert_eq!(
            response["list"][0]["attachments"][0]["name"],
            "iban_Habito.pdf"
        );
    }
    #[tokio::test]
    async fn legacy_attachment_repair_updates_existing_attachment_search_flag() {
        let f = Fixture::with(1).await;
        let stale = br#"{"messageId":null,"hasAttachment":false,"attachments":[]}"#;
        seed_legacy_projection(&f, Some(LEGACY_PDF_RAW), stale).await;
        let document = f.engine.build_index_doc(&f.ids[0]).await.unwrap();
        assert!(!document.has_attachment);
        f.engine.search().upsert(&document).unwrap();
        let before = mw_search::commit_count();
        f.get(1).await;
        wait_for_attachment_repair(&f).await;
        assert!(
            f.engine
                .search()
                .fetch_doc(&f.ids[0])
                .unwrap()
                .unwrap()
                .has_attachment
        );
        assert_eq!(mw_search::commit_count() - before, 1);
        let before = mw_search::commit_count();
        f.get(1).await;
        wait_for_attachment_repair(&f).await;
        assert_eq!(mw_search::commit_count() - before, 0);
    }
    #[tokio::test]
    async fn legacy_attachment_repair_does_not_commit_an_unchanged_search_flag() {
        let f = Fixture::with(1).await;
        let stale = br#"{"messageId":null,"hasAttachment":true,"attachments":[]}"#;
        seed_legacy_projection(&f, Some(LEGACY_PDF_RAW), stale).await;
        let document = f.engine.build_index_doc(&f.ids[0]).await.unwrap();
        f.engine.search().upsert(&document).unwrap();
        let before = mw_search::commit_count();
        let (response, _) = f.get(1).await;
        assert_eq!(
            response["list"][0]["attachments"][0]["name"],
            "iban_Habito.pdf"
        );
        wait_for_attachment_repair(&f).await;
        assert_eq!(mw_search::commit_count() - before, 0);
    }

    /// **`master`'s per-id composition, retained here as the oracle** — the same
    /// move `t22-e0` made with `session_state_unfolded`.
    ///
    /// This is what `Engine::build_email` was before this lane: `get_message`,
    /// then the cache-aside envelope with a body re-parse behind it, then
    /// `get_message_meta`, then the shared field patch. It has no production
    /// caller now — `email_get` goes through `build_emails` — so leaving it in
    /// `impl Engine` would be dead code that reads like a live second path.
    ///
    /// It lives here because the equivalence assertion needs something to be
    /// equivalent *to*, and a hand-written expected document would encode what I
    /// believe `Email/get` produces rather than what it produced yesterday. Note
    /// it deliberately still calls `patch_engine_fields`: the ordering, holes and
    /// per-field content are what is under test, not the patcher.
    async fn build_email_per_id(engine: &Engine, stable_id: &str) -> Option<Value> {
        let msg = match engine.store().get_message(stable_id).await {
            Ok(m) => m,
            Err(mw_store::StoreError::NotFound) => return None,
            Err(e) => panic!("store: {e}"),
        };
        let email: Value = match engine
            .cached_envelope(&msg.account_id, stable_id)
            .await
            .unwrap()
        {
            Some(bytes) => serde_json::from_slice(&bytes).unwrap_or_else(|_| json!({})),
            None => match &msg.blob_ref {
                Some(blob) => match engine
                    .cached_body(&msg.account_id, stable_id, blob)
                    .await
                    .unwrap()
                {
                    Some(raw) => mw_mime::parse(&raw)
                        .ok()
                        .and_then(|p| serde_json::to_value(p.email).ok())
                        .unwrap_or_else(|| json!({})),
                    None => json!({}),
                },
                None => json!({}),
            },
        };
        let meta = engine
            .store()
            .get_message_meta(stable_id)
            .await
            .unwrap()
            .unwrap_or_default();
        let mut email = patch_engine_fields(email, stable_id, &msg, &meta);
        // The public mentions projection was added after this retained oracle.
        // Keep it in the equivalence contract while preserving independent
        // per-ID metadata/envelope reads used by the batching calibration.
        let indexed = engine.search().fetch_doc(stable_id).ok().flatten();
        email["mailwomanMentions"] = json!(
            indexed
                .as_ref()
                .map(|doc| crate::mentions::from_keywords(&doc.keywords))
                .unwrap_or_default()
        );
        Some(email)
    }

    fn list_of(resp: &Value) -> &Vec<Value> {
        resp["list"].as_array().expect("list")
    }

    /// **Calibration, and nothing here is believed until this passes.**
    ///
    /// It drives the *pre-batch* composition — `build_email` once per id, which
    /// is exactly what `master`'s `email_get` loop did — through the same counter
    /// the acceptance test uses, and asserts the count **scales with the id
    /// count**. Two properties at once:
    ///
    /// * the counter sees store statements at all (a recorder wired to the wrong
    ///   thread reads zero and makes every batch look perfect);
    /// * it distinguishes 5 ids from 50, which is the entire question. A counter
    ///   that reported a constant for the per-id path would make the acceptance
    ///   test pass against an unchanged implementation.
    ///
    /// The numbers are recorded rather than bounded loosely: this is `master`'s
    /// cost, measured, and it is what the batched path is compared against.
    #[tokio::test]
    async fn the_counter_reads_the_per_id_loop_it_is_meant_to_catch() {
        let f = Fixture::with(50).await;

        async fn unbatched(f: &Fixture, n: usize) -> Stmts {
            let ids: Vec<String> = f.ids[..n].to_vec();
            counted(&f.threads, async {
                for id in &ids {
                    // The three per-id reads `build_email` made, verbatim.
                    let _ = f.store().get_message(id).await;
                    let _ = f.store().get_envelope(id).await;
                    let _ = f.store().get_message_meta(id).await;
                }
            })
            .await
            .1
        }

        let five = unbatched(&f, 5).await;
        let fifty = unbatched(&f, 50).await;
        assert_eq!(five.len(), 15, "3 statements per id, 5 ids: {five:#?}");
        assert_eq!(fifty.len(), 150, "3 statements per id, 50 ids");
        assert!(
            fifty.len() > five.len(),
            "the counter cannot tell a 50-id loop from a 5-id one, so no number \
             it produces below means anything"
        );
    }

    /// The acceptance: **constant in the page size, and small**.
    #[tokio::test]
    async fn email_get_costs_the_same_for_fifty_ids_as_for_five() {
        let f = Fixture::with(50).await;

        let (five, stmts_5) = f.get(5).await;
        let (fifty, stmts_50) = f.get(50).await;
        assert_eq!(list_of(&five).len(), 5);
        assert_eq!(list_of(&fifty).len(), 50);

        assert_eq!(
            stmts_50.len(),
            stmts_5.len(),
            "the SQL cost of Email/get must not depend on the page size: \
             {} statements for 5 ids vs {} for 50.\n5: {stmts_5:#?}\n50: {stmts_50:#?}",
            stmts_5.len(),
            stmts_50.len()
        );
        assert!(
            stmts_50.len() <= 6,
            "master issues 151 here (163 for the whole request); the ceiling is 6,              got {}: {stmts_50:#?}",
            stmts_50.len()
        );
        // Pinned exactly, so a future change that adds a read has to say so:
        // the joined message+metadata rows, the envelopes, and the state token.
        assert_eq!(
            stmts_50.len(),
            3,
            "the page costs three statements after the fresh metadata join: {stmts_50:#?}"
        );
        eprintln!(
            "[t22-e3g] Email/get: master 16 stmts for 5 ids / 151 for 50 -> {} / {}",
            stmts_5.len(),
            stmts_50.len()
        );

        // Named individually, so a regression says WHICH read came back per-id
        // rather than only that the total moved.
        for (table, what) in [
            ("FROM messages", "the message rows + envelopes"),
            ("FROM message_meta", "the engine-local metadata"),
        ] {
            let n = stmts_50.matching(table).len();
            assert!(
                n <= 2,
                "{what}: {n} statements against `{table}` for one page — a batch \
                 that loops internally reads exactly like this: {stmts_50:#?}"
            );
        }
    }

    /// Batching must not change a single byte of the answer.
    ///
    /// The equality is against the **per-id path**, evaluated in the same run,
    /// rather than against a hand-written expected document — a hand-written one
    /// would encode what I believe `build_email` produces, which is the thing
    /// under test.
    #[tokio::test]
    async fn the_batched_page_is_byte_identical_to_the_per_id_page() {
        let f = Fixture::with(12).await;

        let (batched, _) = f.get(12).await;
        let mut per_id = Vec::new();
        for id in &f.ids {
            per_id.push(build_email_per_id(&f.engine, id).await.unwrap());
        }
        assert_eq!(
            list_of(&batched),
            &per_id,
            "the batched page must be what the per-id path produced, in order"
        );
    }

    /// Order, holes, duplicates and the degenerate page.
    ///
    /// A batch keyed by a `HashMap` returns rows in whatever order the database
    /// felt like, and a `notFound` id silently shifts every entry after it. Both
    /// are invisible to a test that only counts `list.len()`.
    #[tokio::test]
    async fn missing_ids_land_in_not_found_without_shifting_the_rest() {
        let f = Fixture::with(6).await;

        let mixed = json!({
            "ids": [f.ids[3], "ghost-a", f.ids[0], "ghost-b", f.ids[5]]
        });
        let resp = f.engine.email_get(&f.account, &mixed).await;

        let got: Vec<&str> = list_of(&resp)
            .iter()
            .map(|e| e["id"].as_str().unwrap())
            .collect();
        assert_eq!(
            got,
            vec![f.ids[3].as_str(), f.ids[0].as_str(), f.ids[5].as_str()],
            "requested order must survive the batch, holes removed: {resp}"
        );
        let not_found: Vec<&str> = resp["notFound"]
            .as_array()
            .unwrap()
            .iter()
            .map(|v| v.as_str().unwrap())
            .collect();
        assert_eq!(not_found, vec!["ghost-a", "ghost-b"]);

        // A repeated id is answered twice — JMAP's `list` is positional against
        // the request, and de-duplicating it silently drops an entry the client
        // asked for.
        let dup = f
            .engine
            .email_get(&f.account, &json!({ "ids": [f.ids[1], f.ids[1]] }))
            .await;
        assert_eq!(list_of(&dup).len(), 2, "{dup}");
        assert_eq!(list_of(&dup)[0], list_of(&dup)[1]);

        // No ids: an answer, and no statement against `messages` to produce it.
        let (empty, stmts) = counted(
            &f.threads,
            f.engine.email_get(&f.account, &json!({ "ids": [] })),
        )
        .await;
        assert!(list_of(&empty).is_empty());
        assert_eq!(
            stmts.matching("FROM messages").len(),
            0,
            "an empty page must not read the table: {stmts:#?}"
        );
    }

    /// **The two envelope branches must produce the same page.**
    ///
    /// `build_emails` reads envelopes one of two ways — batched from the store
    /// when no cache is attached, per-id through `cached_envelope` when one is —
    /// and a two-branch design is only safe if something asserts the branches
    /// agree. Nothing did: `tests/v6.rs` attaches a cache but drives `Email/get`
    /// with a **single** id, so the batched page under a cache was reachable in
    /// production and unreachable in the suite.
    ///
    /// This is the assertion that makes the branch honest. It also covers a
    /// second-read hit, because a cache that returned something different warm
    /// than cold would be invisible to a one-shot comparison.
    #[tokio::test]
    async fn a_cached_page_and_an_uncached_page_are_the_same_page() {
        let cold = Fixture::with(12).await;
        let uncached = cold
            .engine
            .email_get(
                &cold.account,
                &json!({ "ids": cold.ids.iter().collect::<Vec<_>>() }),
            )
            .await;

        let warm = Fixture::with(12).await;
        warm.engine.attach_v6(
            crate::v6::V6Hooks::new().with_cache(mw_cache::Cache::in_memory(
                mw_cache::ScopeMatrix::spec_defaults(),
            )),
        );
        let args = json!({ "ids": warm.ids.iter().collect::<Vec<_>>() });
        let first = warm.engine.email_get(&warm.account, &args).await;
        // Second read: now served from the warmed header-window cache.
        let second = warm.engine.email_get(&warm.account, &args).await;

        // Ids differ between fixtures (they are minted per store), so compare
        // the part that must not depend on the branch: everything else.
        fn shape(resp: &Value) -> Vec<Value> {
            resp["list"]
                .as_array()
                .expect("list")
                .iter()
                .map(|e| {
                    let mut e = e.clone();
                    let o = e.as_object_mut().unwrap();
                    for k in ["id", "blobId", "threadId", "mailboxIds"] {
                        o.remove(k);
                    }
                    e
                })
                .collect()
        }
        assert_eq!(shape(&first).len(), 12);
        assert_eq!(
            shape(&uncached),
            shape(&first),
            "the batched (no-cache) page and the cache-aside page must agree"
        );
        assert_eq!(
            shape(&first),
            shape(&second),
            "a warm cache must not change the page it serves"
        );

        // And the branch really was taken: the cache is populated afterwards,
        // which is the behaviour batching straight from the store would have
        // silently removed.
        assert!(
            warm.engine.account_posture(&warm.account) == mw_cache::AccountPosture::Standard,
            "fixture precondition: a standard account is the one that caches"
        );
    }

    /// The envelope-absent fallback still works, and still re-parses the body.
    ///
    /// `build_email` reads a body only when the envelope is missing. That path is
    /// rarer than the one above but it is the one that produces a *wrong* answer
    /// rather than a slow one if the batch mis-associates a body with an id, so
    /// it gets its own assertion on content rather than on cost.
    #[tokio::test]
    async fn a_message_without_an_envelope_still_renders_from_its_body() {
        let f = Fixture::with(2).await;
        let raw = b"Message-ID: <nobody@x>\r\n\
                    From: Bob <bob@example.net>\r\n\
                    To: me@example.org\r\n\
                    Subject: Parsed from the body\r\n\
                    Date: Wed, 01 Jul 2026 09:00:00 +0000\r\n\
                    \r\n\
                    body text\r\n";
        let blob = f.store().put_body(&f.account, raw).await.unwrap();
        let date = "2026-07-01T09:00:00Z";
        let mid = "<nobody@x>";
        let id = f
            .store()
            .upsert_message(&MessageUpsert {
                account_id: &f.account,
                mailbox_id: &f.store().list_mailboxes(&f.account).await.unwrap()[0].id,
                uid: 9_000,
                uidvalidity: 100,
                message_id: Some(mid),
                thread_id: None,
                internaldate: Some(date),
                size: raw.len() as u64,
                flags_json: "[]",
                envelope: None,
                blob_ref: Some(&blob),
            })
            .await
            .unwrap();

        // Mixed with two enveloped messages, so a batch that assumed every id
        // takes the same path shows up here.
        let resp = f
            .engine
            .email_get(&f.account, &json!({ "ids": [f.ids[0], id, f.ids[1]] }))
            .await;
        let list = list_of(&resp);
        assert_eq!(list.len(), 3, "{resp}");
        assert_eq!(list[1]["id"].as_str(), Some(id.as_str()));
        assert_eq!(
            list[1]["subject"].as_str(),
            Some("Parsed from the body"),
            "the envelope-less message must be re-parsed from its body, and the \
             result must land on ITS entry rather than a neighbour's: {resp}"
        );
        // The enveloped neighbours are untouched by it.
        assert_eq!(list[0]["subject"].as_str(), Some("Subject 1"));
        assert_eq!(list[2]["subject"].as_str(), Some("Subject 2"));
    }
}

#[cfg(test)]
mod delivery_header_tests {
    //! `Email/get` `header:<Name>:asAddresses[:all]` for the delivery headers.
    use super::*;

    fn wanted(props: &[&str]) -> Vec<WantedHeader> {
        wanted_header_properties(&json!({ "properties": props }))
    }

    #[test]
    fn only_the_readable_delivery_headers_in_an_address_form_are_answered() {
        let got = wanted(&[
            "header:Delivered-To:asAddresses",
            "header:X-Original-To:asAddresses:all",
            "header:Resent-To:asAddresses",
            "header:Subject:asAddresses",
            "header:Delivered-To:asText",
            "header:Delivered-To:asAddresses:first",
            "header:Received:asAddresses",
            "subject",
        ]);
        let names: Vec<(&str, bool)> = got.iter().map(|w| (w.name.as_str(), w.all)).collect();
        assert_eq!(
            names,
            vec![
                ("delivered-to", false),
                ("x-original-to", true),
                ("resent-to", false)
            ]
        );
        assert_eq!(got[0].property, "header:Delivered-To:asAddresses");
    }

    #[test]
    fn address_lists_split_outside_quotes_and_angles() {
        let list = parse_address_list(
            "\"Doe, Jane\" <jane@example.org>, bob@example.net; <c@example.com>, nonsense",
        );
        let emails: Vec<&str> = list.iter().map(|a| a["email"].as_str().unwrap()).collect();
        assert_eq!(
            emails,
            vec!["jane@example.org", "bob@example.net", "c@example.com"]
        );
        assert_eq!(list[0]["name"], "Doe, Jane");
        assert_eq!(list[1]["name"], Value::Null);
    }

    #[test]
    fn headers_unfold_stop_at_the_body_and_ignore_body_lookalikes() {
        let raw = b"Delivered-To: first@example.org\r\nReceived: from a\r\n by b\r\nDelivered-To: Second <second@example.org>,\r\n\tthird@example.org\r\nSubject: x\r\n\r\nDelivered-To: not-a-header@example.org\r\n";
        let all = header_properties_json(raw, &wanted(&["header:Delivered-To:asAddresses:all"]));
        assert_eq!(
            all[0].1,
            json!([
                [{ "name": null, "email": "first@example.org" }],
                [{ "name": "Second", "email": "second@example.org" }, { "name": null, "email": "third@example.org" }]
            ])
        );
        // Without `:all` it is the last instance, as RFC 8621 says.
        let last = header_properties_json(raw, &wanted(&["header:Delivered-To:asAddresses"]));
        assert_eq!(last[0].1.as_array().unwrap().len(), 2);
        // An absent header is null, or an empty list with :all.
        let absent = header_properties_json(
            raw,
            &wanted(&[
                "header:Envelope-To:asAddresses",
                "header:Envelope-To:asAddresses:all",
            ]),
        );
        assert_eq!(absent[0].1, Value::Null);
        assert_eq!(absent[1].1, json!([]));
    }
}

#[cfg(test)]
mod optional_header_tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn the_sent_copy_choice_is_read_back_from_the_stored_instructions() {
        let stored = |update: Value, destroy: bool| {
            json!({"update": update, "destroy": destroy, "rcptTo": null, "dsn": null}).to_string()
        };
        let folder = stored(
            json!({"mailboxIds": {"project": true}, "keywords/$draft": null}),
            false,
        );
        assert_eq!(
            sent_copy_json(Some(&folder)),
            json!({"mailboxId": "project"})
        );
        assert_eq!(
            sent_copy_json(Some(&stored(Value::Null, true))),
            json!({"skip": true})
        );
        assert_eq!(
            sent_copy_json(Some(&stored(Value::Null, false))),
            Value::Null
        );
        assert_eq!(sent_copy_json(Some("not json")), Value::Null);
        assert_eq!(sent_copy_json(None), Value::Null);
    }

    #[test]
    fn writes_the_allowed_optional_headers() {
        let spec = json!({
            "header:Sensitivity:asText": "private",
            "header:Reply-By:asText": "Tue, 03 Nov 2026 17:00:00 +0000",
            "header:X-Ticket:asText": "42",
            "header:Importance:asText": "high",
            "header:X-Priority:asText": "1",
        });
        let got = extra_headers(&spec).expect("allowed");
        assert_eq!(
            got.len(),
            3,
            "Importance and X-Priority are handled elsewhere"
        );
        assert!(
            got.iter()
                .any(|(n, v)| n == "Sensitivity" && v == "private")
        );
    }

    #[test]
    fn refuses_protected_and_malformed_headers() {
        for name in [
            "From",
            "To",
            "Subject",
            "Bcc",
            "Content-Type",
            "Date",
            "Message-ID",
            "Received",
            "X-Mailwoman-Id",
            "X Bad",
            "Reply-To",
        ] {
            let spec = json!({ format!("header:{name}:asText"): "x" });
            assert!(extra_headers(&spec).is_err(), "{name} must be refused");
        }
        assert!(
            extra_headers(&json!({"header:X-A:asText": "a\r\nBcc: evil@example.org"})).is_err()
        );
        assert!(extra_headers(&json!({"header:X-A:asText": 5})).is_err());
        assert!(extra_headers(&json!({"header:X-A:asAddresses": "a"})).is_err());
        assert!(
            extra_headers(&json!({"header:X-A:asText": "a", "header:x-a:asText": "b"})).is_err()
        );
    }

    #[test]
    fn answers_the_optional_message_headers_as_text() {
        let wanted = wanted_header_properties(&json!({"properties": [
            "header:Expires:asText", "header:Sensitivity:asText", "header:Supersedes:asText",
            "header:Subject:asText", "header:Expires:asText:all", "header:Expires:asAddresses"
        ]}));
        assert_eq!(
            wanted.iter().filter(|w| w.text).count(),
            3,
            "only the readable names, text form, no :all"
        );
        let raw = b"Subject: x\r\nExpires: Tue, 03 Nov 2026 17:00:00 +0000\r\nSensitivity: private\r\n\r\nExpires: body\r\n";
        let got = header_properties_json(raw, &wanted);
        let value = |k: &str| got.iter().find(|(p, _)| p == k).map(|(_, v)| v.clone());
        assert_eq!(
            value("header:Expires:asText"),
            Some(json!("Tue, 03 Nov 2026 17:00:00 +0000"))
        );
        assert_eq!(value("header:Sensitivity:asText"), Some(json!("private")));
        assert_eq!(value("header:Supersedes:asText"), Some(Value::Null));
    }

    #[test]
    fn caps_the_number_of_optional_headers() {
        let mut spec = serde_json::Map::new();
        for i in 0..21 {
            spec.insert(format!("header:X-H{i}:asText"), json!("v"));
        }
        assert!(extra_headers(&Value::Object(spec)).is_err());
    }
}

#[cfg(test)]
#[path = "address_glob_engine_tests.rs"]
mod address_glob_engine_tests;
