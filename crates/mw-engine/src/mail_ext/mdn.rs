//! Read receipts (RFC 8098 message disposition notifications): what
//! `Email/get` reports about a request or a received report, the per-account
//! policy, and `MDN/send`.
//!
//! A receipt tells the sender that the message was displayed, from which
//! address, and when. The rules here decide when one may leave:
//!
//! - **Only on request.** The message carries exactly one
//!   `Disposition-Notification-To` naming one mailbox that passes
//!   `mw_smtp::validate_mailbox` (`mw-mime` reads it; anything else is no
//!   request). That mailbox is the only recipient a receipt can have.
//! - **Never in answer to a notification.** A message that is itself a
//!   `multipart/report`, or whose `Return-Path` is the null path `<>`, is not
//!   answered.
//! - **Never for the account's own or discarded mail.** A message in Drafts,
//!   Sent, Junk or Trash, or one carrying `$draft`, is not answered.
//! - **At most once.** A claim is written to the `settings` table before
//!   anything is built and `$mdnsent` is set on the message before the
//!   submitter is called; only definitive pre-transmission refusal releases
//!   both. An uncertain SMTP result retains the claim to prevent duplicates.
//!   A claim that was
//!   neither completed nor released (the process stopped in between) stays:
//!   the receipt is then never sent, not sent twice.
//! - **Automatic only under three conditions together** (RFC 8098 §2.1): the
//!   effective policy permits this sender, the request address equals the message's
//!   `Return-Path`, and the message is not list or bulk mail. Without a
//!   `Return-Path` header the comparison fails.
//! - **From an address the message was sent to.** `Final-Recipient` and the
//!   report's `From` are an address of this account (its connected identity or
//!   a stored sending identity) that appears in the original's `To` or `Cc`.
//!   A message that reached the account through an alias, a masked address or
//!   a blind copy names no such address and is not answered, so a receipt
//!   never tells the sender an address they did not write to.
//!
//! A personal `never` preference suppresses automatic receipts and prompts.
//! An administrator-held `never` also forbids manual sends and hand-built
//! notification submissions, rechecked at the actual transmission boundary.
//!
//! The report goes out with the null reverse path (RFC 8098 §3) through the
//! account's submitter, the same one ordinary mail uses.

use std::collections::HashSet;
use std::sync::{Mutex, OnceLock};

use mail_parser::{MessageParser, MimeHeaders};
use mw_mime::{EmailAddress, MdnActionMode, MdnDisposition, MdnInput, MdnSendingMode};
use serde_json::{Value, json};

use crate::backend::{EngineError, Flag, Result};
use crate::engine::Engine;
use crate::mapping::flags_from_json;

use super::server_fail;

#[path = "mdn_policy.rs"]
mod policy;
#[path = "mdn_standard.rs"]
mod standard;

struct Delivery {
    automatic: bool,
    scheduled: bool,
    report: Option<Vec<u8>>,
    identity: Option<(String, String)>,
}

/// The keyword that records a receipt was sent for a message (RFC 8621 §4.1.1,
/// IMAP `$MDNSent`).
pub(crate) const MDN_SENT_KEYWORD: &str = "$mdnsent";

/// Mailbox roles whose messages are never answered with a receipt.
const NO_RECEIPT_ROLES: [&str; 4] = ["drafts", "sent", "junk", "trash"];

/// Ledger value of a claim that was given up: the receipt was not sent and may
/// be tried again.
const RELEASED: &str = "released";

/// A read-receipt request this engine would answer.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct ReceiptRequest {
    /// The one mailbox the request names.
    pub to: String,
    /// Whether that mailbox is the message's `Return-Path`.
    pub same_as_sender: bool,
    /// Whether the message is list or bulk mail.
    pub from_list: bool,
}

/// Why a message carries no request that can be answered.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum NoRequest {
    /// No `Disposition-Notification-To` naming exactly one acceptable mailbox.
    Absent,
    /// The message is itself a report (`multipart/report`).
    Report,
    /// The message's `Return-Path` is the null path.
    NullReturnPath,
}

impl NoRequest {
    fn description(self) -> &'static str {
        match self {
            Self::Absent => "the message does not request a read receipt",
            Self::Report => "the message is itself a report; a report is not answered",
            Self::NullReturnPath => {
                "the message has a null return path; a notification is not answered"
            }
        }
    }
}

/// Read the receipt request of a stored message.
///
/// The address comes from `mw-mime`'s reader, which yields one only for a
/// single header naming a single mailbox, and is checked again with
/// `mw_smtp::validate_mailbox` because it becomes an SMTP recipient.
pub(crate) fn receipt_request(raw: &[u8]) -> std::result::Result<ReceiptRequest, NoRequest> {
    let receipt = mw_mime::parse(raw)
        .map(|p| p.receipt)
        .map_err(|_| NoRequest::Absent)?;
    let to = receipt
        .disposition_notification_to
        .filter(|addr| mw_smtp::validate_mailbox(addr).is_ok())
        .ok_or(NoRequest::Absent)?;
    if is_report(raw) {
        return Err(NoRequest::Report);
    }
    if receipt.return_path.as_deref() == Some("") {
        return Err(NoRequest::NullReturnPath);
    }
    Ok(ReceiptRequest {
        same_as_sender: receipt
            .return_path
            .as_deref()
            .is_some_and(|path| same_mailbox(path, &to)),
        from_list: receipt.from_list,
        to,
    })
}

/// Whether the message's top-level type is `multipart/report` (a delivery
/// status or disposition notification, RFC 6522).
fn is_report(raw: &[u8]) -> bool {
    MessageParser::default().parse(raw).is_some_and(|m| {
        m.root_part().content_type().is_some_and(|ct| {
            ct.ctype().eq_ignore_ascii_case("multipart")
                && ct
                    .subtype()
                    .is_some_and(|s| s.eq_ignore_ascii_case("report"))
        })
    })
}

/// Detect an explicit disposition-notification container before raw SMTP submission.
pub(crate) fn is_mdn_report(raw: &[u8]) -> bool {
    MessageParser::default().parse(raw).is_some_and(|message| {
        message.root_part().content_type().is_some_and(|kind| {
            (kind.ctype().eq_ignore_ascii_case("multipart")
                && kind
                    .subtype()
                    .is_some_and(|sub| sub.eq_ignore_ascii_case("report"))
                && kind
                    .attribute("report-type")
                    .is_some_and(|value| value.eq_ignore_ascii_case("disposition-notification")))
                || (kind.ctype().eq_ignore_ascii_case("message")
                    && kind
                        .subtype()
                        .is_some_and(|sub| sub.eq_ignore_ascii_case("disposition-notification")))
        })
    })
}

/// Whether two addresses name the same mailbox: the local parts are equal and
/// the domains are equal without regard to ASCII case.
fn same_mailbox(a: &str, b: &str) -> bool {
    match (a.rsplit_once('@'), b.rsplit_once('@')) {
        (Some((la, da)), Some((lb, db))) => la == lb && da.eq_ignore_ascii_case(db),
        _ => false,
    }
}

/// The `mailwomanMdn` and `mailwomanMdnReport` values of `Email/get` for one
/// message, from its raw bytes.
///
/// The first is `None` unless the message carries a request this engine would
/// answer ([`receipt_request`]); the caller adds `sent` to it
/// ([`Engine::mdn_sent`]). The second is `null` unless the message is a
/// disposition notification `mw_mime::parse_mdn` reads. Every string in the
/// report was written by whoever sent it.
pub(crate) fn email_properties(raw: &[u8]) -> (Option<Value>, Value) {
    let request = receipt_request(raw).ok().map(|r| {
        json!({
            "requestedBy": r.to,
            "sameAsSender": r.same_as_sender,
            "fromList": r.from_list,
        })
    });
    let report = match mw_mime::parse_mdn(raw) {
        Some(r) => {
            let mut value = json!({
                "originalMessageId": r.original_message_id,
                "finalRecipient": r.final_recipient,
                "disposition": r.disposition.as_str(),
            });
            if let Some(recipient) = r.original_recipient {
                value["originalRecipient"] = json!(recipient);
            }
            value
        }
        None => Value::Null,
    };
    (request, report)
}

/// Whether `flags_json` holds the `$mdnsent` keyword (in any case: IMAP
/// servers spell it `$MDNSent`).
pub(crate) fn has_sent_keyword(flags_json: &str) -> bool {
    flags_from_json(flags_json)
        .iter()
        .any(|f| matches!(f, Flag::Keyword(k) if k.eq_ignore_ascii_case(MDN_SENT_KEYWORD)))
}

fn ledger_key(account_id: &str, email_id: &str) -> String {
    format!("mdn_sent:{account_id}:{email_id}")
}

/// Email ids with an `MDN/send` in progress in this process.
fn sends_in_flight() -> &'static Mutex<HashSet<String>> {
    static IN_FLIGHT: OnceLock<Mutex<HashSet<String>>> = OnceLock::new();
    IN_FLIGHT.get_or_init(Default::default)
}

/// Holds an email id in [`sends_in_flight`] until dropped.
struct InFlight(String);

impl InFlight {
    fn claim(email_id: &str) -> Option<Self> {
        sends_in_flight()
            .lock()
            .expect("mdn in-flight lock")
            .insert(email_id.to_string())
            .then(|| Self(email_id.to_string()))
    }
}

impl Drop for InFlight {
    fn drop(&mut self) {
        sends_in_flight()
            .lock()
            .expect("mdn in-flight lock")
            .remove(&self.0);
    }
}

fn refusal(kind: &str, description: impl Into<String>) -> Value {
    json!({ "type": kind, "description": description.into() })
}

impl Engine {
    pub(crate) async fn scheduled_mdn_allowed(&self, account_id: &str) -> Result<bool> {
        use mw_store::settings_policy::{ResolveInput, SettingScope, SettingSubject, resolve};
        let key = "receipts.scheduleAllowed";
        let address = self
            .store()
            .get_account(account_id)
            .await?
            .username
            .to_ascii_lowercase();
        let domain = address.rsplit_once('@').map_or("", |(_, domain)| domain);
        let policy = self.store().get_setting_policy(key).await?;
        let rows = self
            .store()
            .setting_values_for_subject(&SettingSubject {
                personal_owner: None,
                domain,
                account_id,
                address: &address,
            })
            .await?;
        let values = rows
            .iter()
            .filter(|row| row.key == key && row.scope != SettingScope::User)
            .collect::<Vec<_>>();
        let effective = resolve(&ResolveInput {
            floor: "false",
            floor_is_env: false,
            pin: None,
            policy: policy.as_ref(),
            values: &values,
        });
        Ok(effective.value == "true")
    }

    /// Admit a job using the same owned-message and receipt eligibility checks as the reader.
    pub async fn schedule_read_receipt(
        &self,
        account: &str,
        email: &str,
        scope: &str,
        send_at: Option<i64>,
    ) -> Result<bool> {
        if scope == "message" && send_at.is_none() {
            return Ok(self.store().cancel_scheduled_mdn(account, email).await?);
        }
        let Some(decision) = self.receipt_response_decision(account, email).await? else {
            return Ok(false);
        };
        let address = decision["requestedBy"].as_str().unwrap_or_default();
        let sender = decision["scheduleSender"].as_str();
        if scope == "sender" && send_at.is_none() {
            if let Ok(address) = mw_store::receipts::normalize_sender(address) {
                self.store()
                    .clear_mdn_sender_schedule(account, &address)
                    .await?;
                return Ok(true);
            }
            return Ok(false);
        }
        if decision["scheduleAllowed"] != true || decision["action"] == "none" {
            return Ok(false);
        }
        let now = chrono::Utc::now().timestamp();
        let at = match scope {
            "enrol" if send_at.is_none() => decision["senderScheduleAt"].as_i64(),
            "message" | "sender" => send_at,
            _ => return Ok(false),
        };
        let Some(at) = at.filter(|at| *at > now && *at <= now + 30 * 86_400) else {
            return Ok(false);
        };
        let sender_rule = match scope {
            "sender" | "enrol" => {
                let Some(sender) = sender else {
                    return Ok(false);
                };
                Some(sender)
            }
            _ => None,
        };
        Ok(self
            .store()
            .schedule_mdn(
                account,
                email,
                address,
                at,
                sender_rule.filter(|_| scope == "sender"),
                sender_rule.filter(|_| scope == "enrol"),
            )
            .await?)
    }

    pub(crate) async fn dispatch_scheduled_mdn(
        &self,
        now: chrono::DateTime<chrono::Utc>,
    ) -> Result<()> {
        let now = now.timestamp();
        for job in self.store().due_scheduled_mdn(now).await? {
            let lease = now + 300;
            if !self.store().claim_scheduled_mdn(&job, now, lease).await? {
                continue;
            }
            if job.send_at > now - 7 * 86_400 {
                if self.runtime(&job.account_id).is_none() {
                    self.store()
                        .defer_scheduled_mdn(&job, lease, now + 60)
                        .await?;
                    continue;
                }
                let decision = match self
                    .receipt_response_decision(&job.account_id, &job.email_id)
                    .await
                {
                    Ok(decision) => decision,
                    Err(error) => {
                        tracing::warn!(%error, "scheduled receipt eligibility unavailable");
                        self.store()
                            .defer_scheduled_mdn(&job, lease, now + 300)
                            .await?;
                        continue;
                    }
                };
                if decision.is_some_and(|d| {
                    d["scheduleAllowed"] == true
                        && d["action"] != "none"
                        && d["requestedBy"].as_str() == Some(job.requested_by.as_str())
                }) {
                    let result = self
                        .mdn_send_common(
                            &job.account_id,
                            &json!({"emailId": job.email_id}),
                            None,
                            Some(&job.requested_by),
                        )
                        .await;
                    if result["type"] == "mdnNotSent" || result["type"] == "serverFail" {
                        // The existing MDN ledger distinguishes a definitive refusal from an
                        // ambiguous SMTP outcome. A later attempt still uses that ledger.
                        self.store()
                            .defer_scheduled_mdn(&job, lease, now + 300)
                            .await?;
                        continue;
                    }
                }
            }
            self.store().finish_scheduled_mdn(&job, lease).await?;
        }
        Ok(())
    }

    /// Administrator authority applies to explicit sends and raw submissions too.
    pub(crate) async fn mdn_sending_allowed(&self, account_id: &str) -> Result<bool> {
        Ok(
            match self
                .held_setting_for(account_id, "mail.readReceipts", "\"ask\"")
                .await?
            {
                None => true,
                Some(value) => serde_json::from_str::<String>(&value)
                    .ok()
                    .is_some_and(|mode| {
                        matches!(
                            mode.as_str(),
                            "ask" | "always" | "contactsOnly" | "orgOnly" | "orgAlwaysAskOthers"
                        )
                    }),
            },
        )
    }

    /// The values the read-receipt policy can take. `ask` is the default.
    pub const MDN_POLICIES: [&'static str; 6] = [
        "ask",
        "never",
        "always",
        "contactsOnly",
        "orgOnly",
        "orgAlwaysAskOthers",
    ];

    /// The `settings` key holding one account's read-receipt policy.
    pub fn mdn_policy_key(account_id: &str) -> String {
        format!("mdn_policy:{account_id}")
    }

    /// The account's read-receipt policy: one of [`Engine::MDN_POLICIES`].
    /// A value an administrator holds `mail.readReceipts` at for this account
    /// wins over the stored one (a user who stored `always` before an admin
    /// locked receipts to `never` must not keep sending them). Otherwise nothing
    /// stored, or a stored value that is none of them, reads as `ask`.
    pub async fn mdn_policy(&self, account_id: &str) -> Result<&'static str> {
        if let Some(held) = self.held_mdn_policy(account_id).await? {
            return Ok(held);
        }
        let stored = self
            .store()
            .get_setting(&Self::mdn_policy_key(account_id))
            .await?;
        Ok(Self::MDN_POLICIES
            .into_iter()
            .find(|p| stored.as_deref() == Some(p))
            .unwrap_or("ask"))
    }

    /// The read-receipt policy an administrator holds for this account
    /// (`mail.readReceipts` in the settings model), or `None` when the user may
    /// choose.
    async fn held_mdn_policy(&self, account_id: &str) -> Result<Option<&'static str>> {
        let held = self
            .held_setting_for(account_id, "mail.readReceipts", "\"ask\"")
            .await?;
        Ok(held.map(|json| {
            serde_json::from_str::<String>(&json)
                .ok()
                .and_then(|word| Self::MDN_POLICIES.into_iter().find(|p| *p == word))
                .unwrap_or("never")
        }))
    }

    /// The value an administrator holds a settings-model `key` at for this
    /// account ([`mw_store::Store::held_setting`]), or `None` when the user may
    /// choose. The subject is the account's lower-cased sign-in name and its
    /// domain part (empty when the name has none). `floor` is the key's default
    /// as JSON text.
    pub(crate) async fn held_setting_for(
        &self,
        account_id: &str,
        key: &str,
        floor: &str,
    ) -> Result<Option<String>> {
        let address = self
            .store()
            .get_account(account_id)
            .await?
            .username
            .to_ascii_lowercase();
        let domain = address
            .rsplit_once('@')
            .map(|(_, d)| d.to_string())
            .unwrap_or_default();
        Ok(self
            .store()
            .held_setting(
                key,
                floor,
                &mw_store::settings_policy::SettingSubject {
                    personal_owner: None,
                    domain: &domain,
                    account_id,
                    address: &address,
                },
            )
            .await?)
    }

    /// Whether a receipt has been sent, or claimed, for a message: the
    /// `$mdnsent` keyword, or a ledger entry that was not released. The ledger
    /// is what survives a flag sync or a keyword replacement that drops the
    /// keyword.
    pub(crate) async fn mdn_sent(
        &self,
        account_id: &str,
        email_id: &str,
        flags_json: &str,
    ) -> Result<bool> {
        if has_sent_keyword(flags_json) {
            return Ok(true);
        }
        Ok(self
            .store()
            .get_setting(&ledger_key(account_id, email_id))
            .await?
            .is_some_and(|v| v != RELEASED))
    }

    /// `MDN/send { emailId, automatic? }`: send the read receipt a stored
    /// message asks for. The module documentation lists the rules.
    ///
    /// Answers `{ accountId, emailId, sent: true, to, automatic }`, or an
    /// error object whose `type` is one of `invalidArguments`, `notFound`,
    /// `mdnNotRequested`, `mdnNotAllowed`, `mdnAlreadySent`,
    /// `mdnAutomaticRefused`, `mdnNoRecipientAddress`, `mdnNotSent`,
    /// `accountNotFound`, `serverFail`.
    pub(crate) async fn mdn_send(&self, account_id: &str, args: &Value) -> Value {
        self.mdn_send_common(account_id, args, None, None).await
    }

    async fn mdn_send_common(
        &self,
        account_id: &str,
        args: &Value,
        standard: Option<&standard::SendOptions>,
        scheduled_recipient: Option<&str>,
    ) -> Value {
        match self.mdn_sending_allowed(account_id).await {
            Ok(true) => {}
            Ok(false) => {
                return refusal(
                    "forbidden",
                    "read receipts are disabled by administrator policy",
                );
            }
            Err(_) => return refusal("serverFail", "receipt policy could not be checked"),
        }
        let Some(email_id) = args.get("emailId").and_then(Value::as_str) else {
            return refusal("invalidArguments", "emailId must be the id of an Email");
        };
        let automatic = match args.get("automatic") {
            None | Some(Value::Null) => false,
            Some(Value::Bool(b)) => *b,
            Some(_) => return refusal("invalidArguments", "automatic must be true or false"),
        };
        let Some(rt) = self.runtime(account_id) else {
            return refusal("accountNotFound", "account is not connected in engine mode");
        };

        let msg = match self.store().get_message(email_id).await {
            Ok(m) if m.account_id == account_id => m,
            Ok(_) | Err(mw_store::StoreError::NotFound) => {
                return refusal("notFound", "no such Email in this account");
            }
            Err(e) => return server_fail(e),
        };
        let raw = match self
            .stored_raw_limited(account_id, email_id, 8 * 1024 * 1024)
            .await
        {
            Ok(Some(bytes)) => bytes,
            Ok(None) => return refusal("notFound", "the Email has no stored message"),
            Err(e) => return server_fail(e),
        };
        let request = match receipt_request(&raw) {
            Ok(r) => r,
            Err(why) => return refusal("mdnNotRequested", why.description()),
        };

        if scheduled_recipient.is_some_and(|recipient| recipient != request.to) {
            return refusal("mdnNotAllowed", "the original receipt request changed");
        }
        let role = match self.store().get_mailbox(&msg.mailbox_id).await {
            Ok(mb) => mb.role,
            Err(e) => return server_fail(e),
        };
        let is_draft = flags_from_json(&msg.flags_json).contains(&Flag::Draft);
        if is_draft
            || role
                .as_deref()
                .is_some_and(|r| NO_RECEIPT_ROLES.contains(&r))
        {
            return refusal(
                "mdnNotAllowed",
                "no receipt is sent for a draft or for a message in Drafts, Sent, Junk or Trash",
            );
        }

        match self.mdn_sent(account_id, email_id, &msg.flags_json).await {
            Ok(false) => {}
            Ok(true) => return already_sent(),
            Err(e) => return server_fail(e),
        }

        if scheduled_recipient.is_none() {
            match self.store().scheduled_mdn_time(account_id, email_id).await {
                Ok(Some(_)) => {
                    return refusal(
                        "mdnScheduled",
                        "this read receipt has a scheduled send time",
                    );
                }
                Ok(None) => {}
                Err(error) => return server_fail(error),
            }
        }

        if automatic {
            let action = match self.receipt_policy_action(account_id, &request).await {
                Ok(p) => p,
                Err(e) => return server_fail(e),
            };
            let why = if action != policy::Action::Automatic {
                Some(
                    "the account's read-receipt policy requires confirmation or suppresses this response",
                )
            } else if !request.same_as_sender {
                Some("the request address is not the message's return path")
            } else if request.from_list {
                Some("the message is list or bulk mail")
            } else {
                None
            };
            if let Some(why) = why {
                return refusal(
                    "mdnAutomaticRefused",
                    format!("not sent without the user's confirmation: {why}"),
                );
            }
        }

        let parsed = mw_mime::parse(&raw).map(|p| p.email).unwrap_or_default();
        let own_address = if let Some(options) = standard {
            [&parsed.to, &parsed.cc]
                .into_iter()
                .flatten()
                .flatten()
                .any(|address| same_mailbox(&address.email, &options.identity))
                .then(|| options.identity.clone())
        } else {
            self.addressed_own_address(account_id, &rt.identity, &parsed)
                .await
        };
        let Some(own_address) = own_address else {
            return refusal(
                "mdnNoRecipientAddress",
                "the message's To and Cc name no address of this account, so there is no \
                 address a receipt could be sent from",
            );
        };

        // Saved identity profiles are presentation, never sender grants.
        match crate::identity::sender_address_allowed(
            self.store(),
            account_id,
            &rt.identity,
            &own_address,
        )
        .await
        {
            Ok(true) => {}
            Ok(false) => {
                return refusal(
                    "mdnNoRecipientAddress",
                    "the receipt sender is not authorized for this account",
                );
            }
            Err(error) => return server_fail(error),
        }

        let mut defaults = None;
        let report = if let Some(options) = standard {
            match options.build(&request, &msg, &parsed, &raw) {
                Ok(report) => {
                    defaults = mw_mime::parse_mdn_document(&report).map(standard::document_value);
                    if defaults.is_none() {
                        return refusal("serverFail", "generated report could not be represented");
                    }
                    Some(report)
                }
                Err(_) => return refusal("invalidProperties", "invalid MDN message properties"),
            }
        } else {
            None
        };

        // One sender per message: in this process by the in-flight set, across
        // processes and restarts by the ledger row.
        let Some(_in_flight) = InFlight::claim(email_id) else {
            return already_sent();
        };
        let ledger = ledger_key(account_id, email_id);
        match self.claim_ledger(&ledger).await {
            Ok(true) => {}
            Ok(false) => return already_sent(),
            Err(e) => return server_fail(e),
        }
        // `$mdnsent` before the submitter is called. A server that refuses the
        // keyword does not stop the receipt: the ledger row already records it.
        if let Err(why) = self
            .set_sent_keyword(account_id, email_id, json!(true))
            .await
        {
            if standard.is_some() {
                let _ = self.store().set_setting(&ledger, RELEASED).await;
                return refusal(
                    "serverFail",
                    "required receipt keyword could not be recorded; no receipt sent",
                );
            }
            tracing::warn!("could not set {MDN_SENT_KEYWORD} on {email_id}: {why}");
        }

        let outcome = self
            .transmit_mdn(
                &rt,
                &request,
                &own_address,
                &msg,
                &parsed,
                Delivery {
                    automatic,
                    scheduled: scheduled_recipient.is_some(),
                    report,
                    identity: standard
                        .map(|options| (options.identity_id.clone(), options.identity.clone())),
                },
            )
            .await;
        match outcome {
            Ok(()) => {
                let stamp = format!("sent:{}", chrono::Utc::now().to_rfc3339());
                if let Err(e) = self.store().set_setting(&ledger, &stamp).await {
                    // The claim stays, which reads as sent.
                    tracing::warn!("could not stamp the receipt ledger for {email_id}: {e}");
                }
                let mut response = json!({
                    "accountId": account_id,
                    "emailId": email_id,
                    "sent": true,
                    "to": request.to,
                    "automatic": automatic,
                });
                if let Some(defaults) = defaults {
                    response["standardDefaults"] = defaults;
                }
                response
            }
            Err(e) => {
                if !matches!(
                    e,
                    EngineError::Auth(_)
                        | EngineError::Unsupported(_)
                        | EngineError::PreDispatchBusy
                ) {
                    // An I/O/protocol error may occur after DATA was accepted.
                    // Keep both suppression mechanisms: replay is not safe.
                    return refusal(
                        "serverFail",
                        "receipt delivery could not be confirmed; it will not be retried automatically",
                    );
                }
                if let Err(why) = self
                    .set_sent_keyword(account_id, email_id, Value::Null)
                    .await
                {
                    tracing::warn!("could not clear {MDN_SENT_KEYWORD} on {email_id}: {why}");
                }
                if let Err(e) = self.store().set_setting(&ledger, RELEASED).await {
                    tracing::warn!("could not release the receipt claim for {email_id}: {e}");
                }
                let mut result = refusal("mdnNotSent", "the receipt was refused before sending");
                if matches!(e, EngineError::PreDispatchBusy) {
                    result["retryable"] = json!(true);
                    result["code"] = json!("dlpInspectionBusy");
                }
                result
            }
        }
    }

    /// Take the ledger row for one message: written only when the row is
    /// absent or holds a released claim, each in one statement.
    async fn claim_ledger(&self, key: &str) -> Result<bool> {
        let claim = format!("claimed:{}", chrono::Utc::now().to_rfc3339());
        if self
            .store()
            .compare_and_set_setting(key, None, &claim)
            .await?
        {
            return Ok(true);
        }
        Ok(self
            .store()
            .compare_and_set_setting(key, Some(RELEASED), &claim)
            .await?)
    }

    /// Set (`true`) or clear (`null`) `$mdnsent` through `Email/set`, so the
    /// flag reaches the store, the upstream server, the search index and the
    /// change log the way any keyword change does.
    async fn set_sent_keyword(
        &self,
        account_id: &str,
        email_id: &str,
        value: Value,
    ) -> std::result::Result<(), String> {
        let patch = json!({ format!("keywords/{MDN_SENT_KEYWORD}"): value });
        let request = json!({
            "methodCalls": [["Email/set", { "update": { email_id: patch } }, "mdn"]]
        });
        // `handle_jmap` is what dispatched this method; the nested call is boxed.
        let response = Box::pin(self.handle_jmap(account_id, &request)).await;
        let result = &response["methodResponses"][0][1];
        if result["updated"]
            .as_object()
            .is_some_and(|u| u.contains_key(email_id))
        {
            Ok(())
        } else {
            Err(result.to_string())
        }
    }

    /// The address of this account the original was sent to: the first of the
    /// connected identity and the currently authorized stored identities that appears in the
    /// original's `To` or `Cc` (compared without regard to ASCII case), is a
    /// mailbox, and is ASCII (`mw-mime` writes `Final-Recipient` as `rfc822`).
    /// The value returned is the account's own spelling, not the message's.
    async fn addressed_own_address(
        &self,
        account_id: &str,
        identity: &str,
        original: &mw_jmap::Email,
    ) -> Option<String> {
        let mut own = vec![identity.to_string()];
        match self
            .store()
            .list_native_personal_identities(account_id)
            .await
        {
            Ok(rows) => {
                for row in rows {
                    if crate::identity::sender_address_allowed(
                        self.store(),
                        account_id,
                        identity,
                        &row.email,
                    )
                    .await
                    .unwrap_or(false)
                    {
                        own.push(row.email);
                    }
                }
            }
            Err(e) => tracing::warn!("reading identities for a receipt failed: {e}"),
        }
        let addressed: Vec<&str> = [&original.to, &original.cc]
            .into_iter()
            .flatten()
            .flatten()
            .map(|a| a.email.as_str())
            .collect();
        own.into_iter().find(|mine| {
            mine.is_ascii()
                && mw_smtp::validate_mailbox(mine).is_ok()
                && addressed.iter().any(|a| a.eq_ignore_ascii_case(mine))
        })
    }

    /// Build the report and hand it to the account's submitter with the null
    /// reverse path and the request address as the only recipient.
    async fn transmit_mdn(
        &self,
        rt: &crate::account::AccountRuntime,
        request: &ReceiptRequest,
        own_address: &str,
        msg: &mw_store::Message,
        original: &mw_jmap::Email,
        delivery: Delivery,
    ) -> Result<()> {
        // Recheck at dispatch too: authority can change while the receipt is prepared.
        if !crate::identity::sender_address_allowed(
            self.store(),
            &msg.account_id,
            &rt.identity,
            own_address,
        )
        .await?
        {
            return Err(EngineError::Unsupported(
                "receipt sender is no longer authorized".into(),
            ));
        }
        let automatic = delivery.automatic;
        let report = if let Some(report) = delivery.report {
            report
        } else {
            mw_mime::build_mdn(&MdnInput {
                from: EmailAddress {
                    name: None,
                    email: own_address.to_string(),
                },
                to: request.to.clone(),
                final_recipient: own_address.to_string(),
                original_recipient: None,
                original_message_id: msg
                    .message_id
                    .as_deref()
                    .map(|id| id.trim().trim_start_matches('<').trim_end_matches('>'))
                    .filter(|id| writable_message_id(id))
                    .map(String::from),
                original_subject: original.subject.clone(),
                // The message was displayed because the user opened it; what can be
                // automatic is the sending of the report.
                action_mode: MdnActionMode::Manual,
                sending_mode: if automatic {
                    MdnSendingMode::Automatic
                } else {
                    MdnSendingMode::Manual
                },
                disposition: MdnDisposition::Displayed,
                message_id: Some(crate::jmap::gen_message_id()),
            })
            .map_err(|e| EngineError::Protocol(e.to_string()))?
        };

        let outgoing = mw_smtp::Outgoing {
            mail_from: String::new(),
            rcpt_to: vec![request.to.clone()],
            raw: report,
        };
        outgoing
            .validate()
            .map_err(|e| EngineError::Protocol(e.to_string()))?;
        if !self.mdn_sending_allowed(&msg.account_id).await? {
            return Err(EngineError::Unsupported(
                "read receipts forbidden by policy".into(),
            ));
        }
        if automatic
            && self.receipt_policy_action(&msg.account_id, request).await?
                != policy::Action::Automatic
        {
            return Err(EngineError::Unsupported(
                "automatic read receipt no longer permitted by policy".into(),
            ));
        }
        if let Some((id, email)) = &delivery.identity {
            let current = self
                .store()
                .get_native_personal_identity(&msg.account_id, id)
                .await?;
            if !current.is_some_and(|identity| {
                identity.account_id == msg.account_id && same_mailbox(&identity.email, email)
            }) {
                return Err(EngineError::Unsupported(
                    "receipt identity is no longer authorized".into(),
                ));
            }
        }
        // Receipts with custom content or an original-message attachment are
        // still outgoing mail. Inspect the exact bytes and envelope at dispatch,
        // including fail-closed policy/input errors and encryption requirements.
        let (outgoing, verdicts) =
            crate::security::dlp::evaluate_outgoing_owned(self, &msg.account_id, outgoing)
                .await
                .map_err(|error| {
                    if error.retryable() {
                        EngineError::PreDispatchBusy
                    } else {
                        EngineError::Unsupported(error.code().into())
                    }
                })?;
        if verdicts.iter().any(|verdict| verdict.blocked) {
            return Err(EngineError::Unsupported("dlpBlocked".into()));
        }
        if delivery.scheduled {
            let allowed = self
                .scheduled_mdn_allowed(&msg.account_id)
                .await
                .unwrap_or(false)
                && self
                    .receipt_policy_action(&msg.account_id, request)
                    .await
                    .is_ok_and(|action| action != policy::Action::None);
            if !allowed {
                return Err(EngineError::Unsupported(
                    "scheduled receipt forbidden by policy".into(),
                ));
            }
        }
        if !delivery.scheduled
            && !matches!(
                self.store()
                    .scheduled_mdn_time(&msg.account_id, &msg.stable_id)
                    .await,
                Ok(None)
            )
        {
            return Err(EngineError::Unsupported(
                "read receipt has a scheduled send time".into(),
            ));
        }
        let result = rt.submitter.submit(outgoing).await?;
        if result.accepted.is_empty() {
            return Err(EngineError::Protocol(format!(
                "the recipient was rejected: {:?}",
                result.rejected
            )));
        }
        Ok(())
    }
}

fn already_sent() -> Value {
    refusal(
        "mdnAlreadySent",
        "a receipt has already been sent for this message",
    )
}

/// Whether `id` (without angle brackets) is one `mw_mime::build_mdn` writes as
/// `Original-Message-ID`; any other id is left out of the report rather than
/// failing it.
fn writable_message_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 800
        && id
            .bytes()
            .all(|b| b.is_ascii_graphic() && b != b'<' && b != b'>')
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_mailbox_comparison_ignores_case_in_the_domain_only() {
        assert!(same_mailbox("ann@Example.ORG", "ann@example.org"));
        assert!(!same_mailbox("Ann@example.org", "ann@example.org"));
        assert!(!same_mailbox("ann@example.org", "ann@example.net"));
        assert!(!same_mailbox("", "ann@example.org"));
        assert!(!same_mailbox("ann", "ann"));
    }

    #[test]
    fn the_sent_keyword_is_read_in_any_case() {
        assert!(has_sent_keyword(r#"["Seen",{"Keyword":"$MDNSent"}]"#));
        assert!(has_sent_keyword(r#"[{"Keyword":"$mdnsent"}]"#));
        assert!(!has_sent_keyword(r#"["Seen",{"Keyword":"$forwarded"}]"#));
        assert!(!has_sent_keyword("not json"));
    }
}
