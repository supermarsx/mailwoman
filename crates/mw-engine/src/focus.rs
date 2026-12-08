//! t94: the Focused inbox split, decided by the server.
//!
//! `Email/get` fills [`FOCUS_PROPERTY`] (`mailwomanFocus`) when the request
//! names it: `{"tab": "focused"|"other", "reason": ..., "header"?: ...}`. The
//! rules, first match wins:
//!
//! 1. a list, bulk or automated-mail header (`List-Unsubscribe`, `List-Id`,
//!    `Precedence: bulk|list|junk`, `Auto-Submitted` other than `no`) means
//!    Other (`reason: "listHeader"`, `header` names it);
//! 2. a sender in the account's contacts (`"contact"`) or one the user has
//!    written to (`"correspondent"`) means Focused;
//! 3. a message in a thread the user took part in means Focused (`"thread"`);
//! 4. a sender whose name or address looks automated (`no-reply`,
//!    `newsletter`, ...) means Other (`"keyword"`);
//! 5. otherwise Focused (`"default"`).
//!
//! The header signal is read once at ingest and kept on the message's search
//! document ([`mw_search::IndexDoc::list_signal`]), so a list page needs no
//! body read; an index built before t94 is rebuilt from the store at start-up
//! (the backfill). "Written to" and "took part in" come from the newest
//! [`SENT_SCAN`] messages of the Sent folder: their thread ids from the store,
//! and the recipients through the index (`to`/`cc`). A zero-access account has
//! no index, so for it rules 1 and the correspondent half of 2 do not fire.
//!
//! A user's own per-sender choices ("Always move to Focused / Other") are not
//! applied here: they are stored per user by `mw-server`
//! (`/api/account/focused-senders`) and the client lays them over this result.

use std::collections::{HashMap, HashSet};

use serde_json::{Value, json};

use crate::backend::Result;
use crate::engine::Engine;
use mw_search::{Clause, Expr, SearchQuery, Sort, TextField};

/// The `Email/get` property with the server's Focused / Other decision.
pub const FOCUS_PROPERTY: &str = "mailwomanFocus";

/// How many of the newest Sent messages count as "mail you wrote".
pub const SENT_SCAN: i64 = 500;

/// The first header of `raw` that marks it as list, bulk or automated mail,
/// lower-cased (`list-unsubscribe`, `list-id`, `precedence`, `auto-submitted`),
/// or `None`. Reads the header block only; folded lines are joined.
pub fn list_signal(raw: &[u8]) -> Option<String> {
    let end = header_end(raw);
    let head = String::from_utf8_lossy(&raw[..end]);
    let mut headers: Vec<String> = Vec::new();
    for line in head.split('\n') {
        let line = line.strip_suffix('\r').unwrap_or(line);
        if line.starts_with([' ', '\t']) {
            if let Some(last) = headers.last_mut() {
                last.push(' ');
                last.push_str(line.trim());
            }
        } else if !line.is_empty() {
            headers.push(line.to_string());
        }
    }
    headers.iter().find_map(|h| {
        let (name, value) = h.split_once(':')?;
        let name = name.trim().to_ascii_lowercase();
        let value = value
            .split(';')
            .next()
            .unwrap_or("")
            .trim()
            .to_ascii_lowercase();
        let hit = match name.as_str() {
            "list-unsubscribe" | "list-id" => true,
            "precedence" => matches!(value.as_str(), "bulk" | "list" | "junk"),
            "auto-submitted" => !value.is_empty() && value != "no",
            _ => false,
        };
        hit.then_some(name)
    })
}

/// The index-only keyword of a message's `List-Id` (`$list:<id>`, the part
/// between `<` and `>` lower-cased, or the whole value when it has none), which
/// `list:<id>` searches. `None` for a message without the header or with an id
/// that is empty or not one token.
pub fn list_id_keyword(raw: &[u8]) -> Option<String> {
    list_id(raw).map(|id| format!("$list:{id}"))
}

/// The `List-Id` of a message: the part between `<` and `>`, lower-cased.
pub fn list_id(raw: &[u8]) -> Option<String> {
    let end = header_end(raw);
    let head = String::from_utf8_lossy(&raw[..end]);
    let mut value: Option<String> = None;
    for line in head.split('\n') {
        let line = line.strip_suffix('\r').unwrap_or(line);
        if line.starts_with([' ', '\t']) {
            if let Some(v) = value.as_mut() {
                v.push(' ');
                v.push_str(line.trim());
            }
        } else if value.is_some() {
            break;
        } else if let Some((name, rest)) = line.split_once(':')
            && name.trim().eq_ignore_ascii_case("list-id")
        {
            value = Some(rest.trim().to_string());
        }
    }
    let value = value?;
    let id = match (value.rfind('<'), value.rfind('>')) {
        (Some(open), Some(close)) if open < close => &value[open + 1..close],
        _ => value.as_str(),
    };
    let id = id.trim().to_ascii_lowercase();
    (!id.is_empty() && id.len() <= 200 && !id.chars().any(|c| c.is_whitespace() || c.is_control()))
        .then_some(id)
}

/// The index-only keyword of the message a message replaces (`Supersedes`):
/// `$supersedes:<id>`, the first `<id>` lower-cased without the brackets. A message
/// that is replaced is found by `supersedes:<its own Message-ID>`.
pub fn supersedes_keyword(raw: &[u8]) -> Option<String> {
    let end = header_end(raw);
    let head = String::from_utf8_lossy(&raw[..end]);
    let mut value: Option<String> = None;
    for line in head.split('\n') {
        let line = line.strip_suffix('\r').unwrap_or(line);
        if line.starts_with([' ', '\t']) {
            if let Some(v) = value.as_mut() {
                v.push(' ');
                v.push_str(line.trim());
            }
        } else if value.is_some() {
            break;
        } else if let Some((name, rest)) = line.split_once(':')
            && name.trim().eq_ignore_ascii_case("supersedes")
        {
            value = Some(rest.trim().to_string());
        }
    }
    let value = value?;
    let open = value.find('<')?;
    let close = open + value[open..].find('>')?;
    let id = value[open + 1..close].trim().to_ascii_lowercase();
    (id.contains('@')
        && id.len() <= 200
        && !id.chars().any(|c| c.is_whitespace() || c.is_control()))
    .then(|| format!("$supersedes:{id}"))
}

/// Where the header block of `raw` ends (the blank line, or the whole input).
fn header_end(raw: &[u8]) -> usize {
    let crlf = raw.windows(4).position(|w| w == b"\r\n\r\n");
    let lf = raw.windows(2).position(|w| w == b"\n\n");
    match (crlf, lf) {
        (Some(a), Some(b)) => a.min(b),
        (Some(a), None) => a,
        (None, Some(b)) => b,
        (None, None) => raw.len(),
    }
}

/// The automated-sender words of the client's original heuristic (t73).
const BULK_WORDS: [&str; 11] = [
    "noreply",
    "no-reply",
    "newsletter",
    "notification",
    "marketing",
    "update",
    "digest",
    "mailer",
    "automated",
    "donotreply",
    "do-not-reply",
];

/// Whether a sender's name or address looks automated.
pub fn bulk_keyword(name: &str, email: &str) -> bool {
    let hay = format!("{name} {email}").to_lowercase();
    BULK_WORDS.iter().any(|w| hay.contains(w))
        || hay.contains("do-notreply")
        || hay.contains("donot-reply")
}

/// The two inbox tabs.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Tab {
    Focused,
    Other,
}

/// Why a message got its tab.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Reason {
    ListHeader,
    Contact,
    Correspondent,
    Thread,
    Keyword,
    Default,
}

impl Reason {
    fn as_str(self) -> &'static str {
        match self {
            Reason::ListHeader => "listHeader",
            Reason::Contact => "contact",
            Reason::Correspondent => "correspondent",
            Reason::Thread => "thread",
            Reason::Keyword => "keyword",
            Reason::Default => "default",
        }
    }
}

/// What is known about one message.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Signals {
    pub list_header: Option<String>,
    pub contact: bool,
    pub correspondent: bool,
    pub thread: bool,
    pub keyword: bool,
}

/// The rules, in order (see the module docs).
pub fn decide(s: &Signals) -> (Tab, Reason) {
    if s.list_header.is_some() {
        (Tab::Other, Reason::ListHeader)
    } else if s.contact {
        (Tab::Focused, Reason::Contact)
    } else if s.correspondent {
        (Tab::Focused, Reason::Correspondent)
    } else if s.thread {
        (Tab::Focused, Reason::Thread)
    } else if s.keyword {
        (Tab::Other, Reason::Keyword)
    } else {
        (Tab::Focused, Reason::Default)
    }
}

/// The JSON value of [`FOCUS_PROPERTY`].
pub fn focus_json(s: &Signals) -> Value {
    let (tab, reason) = decide(s);
    let mut out = json!({
        "tab": if tab == Tab::Focused { "focused" } else { "other" },
        "reason": reason.as_str(),
    });
    if let (Reason::ListHeader, Some(h)) = (reason, &s.list_header) {
        out["header"] = json!(h);
    }
    out
}

/// The `EMAIL` values of a vCard, lower-cased (any group prefix, any params).
pub fn vcard_emails(vcard: &str) -> Vec<String> {
    vcard
        .lines()
        .filter_map(|line| {
            let (name, value) = line.split_once(':')?;
            let prop = name.split(';').next()?.rsplit('.').next()?;
            prop.eq_ignore_ascii_case("EMAIL")
                .then(|| value.trim().trim_start_matches("mailto:").to_lowercase())
        })
        .filter(|v| !v.is_empty())
        .collect()
}

/// The first `from` address of a JMAP email, lower-cased, with its name.
fn sender_of(email: &Value) -> Option<(String, String)> {
    let first = email.get("from")?.as_array()?.first()?;
    let addr = first.get("email")?.as_str()?.trim().to_lowercase();
    if addr.is_empty() {
        return None;
    }
    let name = first
        .get("name")
        .and_then(Value::as_str)
        .unwrap_or("")
        .to_string();
    Some((addr, name))
}

/// Per-request knowledge shared by every message of one `Email/get`.
#[derive(Debug, Default)]
struct FocusContext {
    sent_mailbox: Option<String>,
    sent_ids: HashSet<String>,
    my_threads: HashSet<String>,
    contacts: HashSet<String>,
    correspondents: HashSet<String>,
}

impl Engine {
    /// Fill [`FOCUS_PROPERTY`] on every assembled email (t94).
    pub(crate) async fn fill_focus(
        &self,
        account_id: &str,
        emails: &mut [Option<Value>],
        projections: &HashMap<String, mw_search::ListProjection>,
        index_allowed: bool,
    ) -> Result<()> {
        let senders: HashSet<String> = emails
            .iter()
            .flatten()
            .filter_map(sender_of)
            .map(|(addr, _)| addr)
            .collect();
        if emails.iter().all(Option::is_none) {
            return Ok(());
        }
        let ctx = self
            .focus_context(account_id, &senders, index_allowed)
            .await?;
        for email in emails.iter_mut().flatten() {
            let id = email
                .get("id")
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_string();
            let sender = sender_of(email);
            let list_header = projections
                .get(&id)
                .and_then(|projection| projection.list_signal.clone());
            let in_sent = ctx.sent_ids.contains(&id)
                || ctx.sent_mailbox.as_ref().is_some_and(|sent| {
                    email
                        .get("mailboxIds")
                        .and_then(Value::as_object)
                        .is_some_and(|m| m.contains_key(sent))
                });
            let thread = !in_sent
                && email
                    .get("threadId")
                    .and_then(Value::as_str)
                    .is_some_and(|t| ctx.my_threads.contains(t));
            let signals = Signals {
                list_header,
                contact: sender
                    .as_ref()
                    .is_some_and(|(a, _)| ctx.contacts.contains(a)),
                correspondent: sender
                    .as_ref()
                    .is_some_and(|(a, _)| ctx.correspondents.contains(a)),
                thread,
                keyword: sender.as_ref().is_some_and(|(a, n)| bulk_keyword(n, a)),
            };
            email[FOCUS_PROPERTY] = focus_json(&signals);
        }
        Ok(())
    }

    async fn focus_context(
        &self,
        account_id: &str,
        senders: &HashSet<String>,
        index_allowed: bool,
    ) -> Result<FocusContext> {
        // The correspondent signal reads Sent's To/Cc from the index. The
        // caller's `index_allowed` already includes the index read fence of
        // this request (`build_emails`), taken for the list projections this
        // Focus pass shares; a refused fence arrives here as `false`.
        let mut ctx = FocusContext::default();
        // The newest Sent IDs and owned threads share a snapshot with the
        // bounded contact candidates for the senders on this page.
        let inputs = senders.iter().cloned().collect::<Vec<_>>();
        let mw_store::focus_contacts::FocusSources { sent, contacts } = self
            .store()
            .focus_sources(account_id, SENT_SCAN, &inputs)
            .await?;
        if let Some((sent_id, page)) = &sent {
            for (id, thread) in page {
                if let Some(t) = thread {
                    ctx.my_threads.insert(t.clone());
                }
                ctx.sent_ids.insert(id.clone());
            }
            ctx.sent_mailbox = Some(sent_id.clone());
        }
        let sent = sent.map(|(id, _)| id);
        // One fresh bounded candidate query for the whole page. Each selected
        // vCard is parsed once, while per-sender ranking/cutoff stays unchanged.
        match contacts {
            mw_store::focus_contacts::FocusContactLookup::Batched { cards, by_sender } => {
                let parsed = cards
                    .iter()
                    .map(|card| vcard_emails(&card.vcard_raw))
                    .collect::<Vec<_>>();
                for (sender, candidates) in by_sender {
                    if candidates
                        .into_iter()
                        .any(|index| parsed[index].iter().any(|email| email == &sender))
                    {
                        ctx.contacts.insert(sender);
                    }
                }
            }
            mw_store::focus_contacts::FocusContactLookup::LegacyFallback => {
                // Exceptional input/storage/output budgets retain the old
                // per-sender behavior; they never fetch an entire address book.
                for sender in senders {
                    let cards = self
                        .store()
                        .autocomplete_contacts(account_id, sender, 20)
                        .await?;
                    if cards.iter().any(|card| {
                        vcard_emails(&card.vcard_raw)
                            .iter()
                            .any(|email| email == sender)
                    }) {
                        ctx.contacts.insert(sender.clone());
                    }
                }
            }
        }
        if index_allowed && let Some(sent) = &sent {
            ctx.correspondents = self.written_to(account_id, sent, &ctx.sent_ids, senders);
        }
        Ok(ctx)
    }

    /// The senders that one of the scanned Sent messages has in To or Cc, read
    /// from the index: per sender, a phrase match over Sent (its top 20 hits,
    /// as before), restricted to the scanned ids and confirmed on the stored
    /// `to`/`cc`. The confirming documents of every sender are read in one
    /// account-bound batch (t50hp-e7) instead of one `fetch_doc` search and
    /// full document decode per hit. An index error drops the signal (a failed
    /// batch read drops it for every sender of the page), as a failed search
    /// or document read did before.
    fn written_to(
        &self,
        account_id: &str,
        sent_mailbox: &str,
        scanned: &HashSet<String>,
        senders: &HashSet<String>,
    ) -> HashSet<String> {
        let mut candidates: Vec<(&String, Vec<String>)> = Vec::new();
        // Slice 2 (t50hp-e31): the scanned Sent ids from SQL are the scope,
        // with the account term; the index's mailbox field is not read.
        let _ = sent_mailbox;
        let scanned_set = mw_search::IdSet::new(scanned.iter().cloned().collect());
        for addr in senders {
            let hits = self.sent_hits(account_id, &scanned_set, addr);
            if !hits.is_empty() {
                candidates.push((addr, hits));
            }
        }
        if candidates.is_empty() {
            return HashSet::new();
        }
        let ids: Vec<String> = candidates
            .iter()
            .flat_map(|(_, hits)| hits.iter().cloned())
            .collect();
        let Ok(docs) = self.search().fetch_recipient_projections(account_id, &ids) else {
            return HashSet::new();
        };
        candidates
            .into_iter()
            .filter(|(addr, hits)| {
                hits.iter().any(|id| {
                    docs.get(id).is_some_and(|doc| {
                        format!("{} {}", doc.to, doc.cc)
                            .to_lowercase()
                            .split(|c: char| c.is_whitespace() || c == ',' || c == '<' || c == '>')
                            .any(|word| word == addr.as_str())
                    })
                })
            })
            .map(|(addr, _)| addr.clone())
            .collect()
    }

    /// The top 20 of the scanned Sent ids whose To or Cc phrase-matches `addr`
    /// (empty on an index error). Accepted difference 2 of the design: the top
    /// 20 are taken within the scanned set, where they were taken over the
    /// whole Sent folder and then filtered.
    fn sent_hits(&self, account_id: &str, scanned: &mw_search::IdSet, addr: &str) -> Vec<String> {
        let text = |field| {
            Expr::Clause(Clause::Text {
                field,
                value: addr.to_string(),
                phrase: true,
            })
        };
        let query = SearchQuery {
            raw: String::new(),
            expr: Expr::And(vec![
                Expr::Clause(Clause::Account(account_id.to_string())),
                Expr::Clause(Clause::IdSet(scanned.clone())),
                Expr::Or(vec![text(TextField::To), text(TextField::Cc)]),
            ]),
            sort: Sort::default(),
        };
        self.search().search(&query, 20).unwrap_or_default()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn list_id_keyword_takes_the_angle_bracket_part_and_ignores_the_body() {
        let mail = |h: &str| format!("From: a@x\r\n{h}\r\nSubject: s\r\n\r\nbody\r\n");
        assert_eq!(
            list_id_keyword(mail("List-Id: Rust Users <Users.Rust-Lang.org>").as_bytes())
                .as_deref(),
            Some("$list:users.rust-lang.org")
        );
        assert_eq!(
            list_id_keyword(mail("list-id:\r\n <news.example.net>").as_bytes()).as_deref(),
            Some("$list:news.example.net")
        );
        assert_eq!(list_id_keyword(mail("X-Other: <a.b>").as_bytes()), None);
        assert_eq!(list_id_keyword(mail("List-Id: <>").as_bytes()), None);
        assert_eq!(
            list_id_keyword(b"From: a@x\r\n\r\nList-Id: <x.y>\r\n"),
            None
        );
    }

    #[test]
    fn supersedes_keyword_names_the_replaced_message() {
        let mail = |h: &str| format!("From: a@x\r\n{h}\r\nSubject: s\r\n\r\nbody\r\n");
        assert_eq!(
            supersedes_keyword(mail("Supersedes: <Old.1@Example.org>").as_bytes()).as_deref(),
            Some("$supersedes:old.1@example.org")
        );
        assert_eq!(
            supersedes_keyword(mail("Supersedes: nonsense").as_bytes()),
            None
        );
        assert_eq!(supersedes_keyword(mail("X-Other: <a@b>").as_bytes()), None);
        assert_eq!(
            supersedes_keyword(b"From: a@x\r\n\r\nSupersedes: <a@b>\r\n"),
            None
        );
    }

    #[test]
    fn list_signal_reads_each_header_and_ignores_the_body() {
        let mail = |h: &str| format!("From: a@x\r\n{h}\r\nSubject: s\r\n\r\nbody\r\n");
        assert_eq!(
            list_signal(mail("List-Unsubscribe: <mailto:u@x>").as_bytes()).as_deref(),
            Some("list-unsubscribe")
        );
        assert_eq!(
            list_signal(mail("list-id: News <news.x>").as_bytes()).as_deref(),
            Some("list-id")
        );
        for p in ["bulk", "list", "junk", " Bulk "] {
            assert_eq!(
                list_signal(mail(&format!("Precedence: {p}")).as_bytes()).as_deref(),
                Some("precedence"),
                "{p}"
            );
        }
        assert_eq!(
            list_signal(mail("Precedence: first-class").as_bytes()),
            None
        );
        assert_eq!(
            list_signal(mail("Auto-Submitted: auto-generated").as_bytes()).as_deref(),
            Some("auto-submitted")
        );
        assert_eq!(
            list_signal(mail("Auto-Submitted: auto-replied; owner=x").as_bytes()).as_deref(),
            Some("auto-submitted")
        );
        assert_eq!(list_signal(mail("Auto-Submitted: no").as_bytes()), None);
        assert_eq!(list_signal(mail("X-Other: y").as_bytes()), None);
        // A header-looking line in the body is not a header.
        assert_eq!(list_signal(b"From: a@x\r\n\r\nList-Id: <x>\r\n"), None);
        // Folded value, LF-only line ends.
        assert_eq!(
            list_signal(b"From: a@x\nPrecedence:\n bulk\n\nbody").as_deref(),
            Some("precedence")
        );
    }

    #[test]
    fn rules_apply_in_order() {
        let base = Signals::default();
        assert_eq!(decide(&base), (Tab::Focused, Reason::Default));
        let all = Signals {
            list_header: Some("list-id".into()),
            contact: true,
            correspondent: true,
            thread: true,
            keyword: true,
        };
        assert_eq!(decide(&all), (Tab::Other, Reason::ListHeader));
        let known = Signals {
            list_header: None,
            ..all.clone()
        };
        assert_eq!(decide(&known), (Tab::Focused, Reason::Contact));
        let wrote = Signals {
            contact: false,
            ..known.clone()
        };
        assert_eq!(decide(&wrote), (Tab::Focused, Reason::Correspondent));
        let thread = Signals {
            correspondent: false,
            ..wrote.clone()
        };
        assert_eq!(decide(&thread), (Tab::Focused, Reason::Thread));
        let keyword = Signals {
            thread: false,
            ..thread
        };
        assert_eq!(decide(&keyword), (Tab::Other, Reason::Keyword));
        assert_eq!(
            focus_json(&all),
            json!({"tab":"other","reason":"listHeader","header":"list-id"})
        );
        assert_eq!(
            focus_json(&base),
            json!({"tab":"focused","reason":"default"})
        );
    }

    #[test]
    fn keyword_rule_matches_the_t73_heuristic() {
        for (name, email) in [
            ("", "no-reply@x.test"),
            ("", "noreply@x.test"),
            ("Shop News", "newsletter@shop.example"),
            ("", "notifications@git.example"),
            ("Weekly Digest", "a@b.test"),
            ("", "do-not-reply@x.test"),
            ("", "donotreply@x.test"),
            ("", "mailer-daemon@x.test"),
        ] {
            assert!(bulk_keyword(name, email), "{name} {email}");
        }
        for (name, email) in [("Ana Person", "ana@example.net"), ("", "replies@x.test")] {
            assert!(!bulk_keyword(name, email), "{name} {email}");
        }
    }

    #[test]
    fn vcard_emails_reads_every_email_property() {
        let card = "BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Ann\r\nEMAIL;TYPE=work:Ann@Example.org\r\nitem1.EMAIL:mailto:two@x.test\r\nNOTE:other@example.org\r\nEND:VCARD\r\n";
        assert_eq!(vcard_emails(card), vec!["ann@example.org", "two@x.test"]);
    }
}

#[cfg(test)]
#[path = "focus_contact_batch_tests.rs"]
mod contact_batch_tests;
