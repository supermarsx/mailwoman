//! Bridging helpers between the engine and `mw-search` (plan §1.1, §3 e9):
//! building an [`IndexDoc`] from a parsed message at ingest, and compiling the
//! frozen [`EmailFilter`] + sort into a `mw-search` [`SearchQuery`].
//!
//! Free functions (no engine state) so both `engine.rs` (ingest) and `jmap.rs`
//! (`Email/query`) can share them.

use mail_parser::{MessageParser, MimeHeaders};
use mw_jmap::{Email, EmailAddress};
use mw_search::{Clause, Expr, IndexDoc, SearchQuery, Sort, SortField};

use crate::query::{Comparator, EmailFilter, SortProperty};

/// Join a JMAP address list into one indexable string (`"Name <email>"`).
fn addr_str(list: &Option<Vec<EmailAddress>>) -> String {
    let Some(list) = list else {
        return String::new();
    };
    list.iter()
        .map(|a| match &a.name {
            Some(n) if !n.is_empty() => format!("{n} {}", a.email),
            _ => a.email.clone(),
        })
        .collect::<Vec<_>>()
        .join(" ")
}

/// Concatenate a message's decoded text bodies for the full-text `body:` field.
fn body_text(email: &Email) -> String {
    let mut out = String::new();
    for v in email.body_values.values() {
        if !out.is_empty() {
            out.push(' ');
        }
        out.push_str(&v.value);
    }
    out
}

/// RFC3339 → Unix seconds (0 on absent/unparseable), for the `date` fast field.
///
/// # This `unwrap_or(0)` is load-bearing for the SQL path's null ordering
///
/// An absent or unparseable date indexes as **epoch 0**, so under the default
/// `receivedAt desc` sort an undated message sorts **last**. That is not an
/// accident of a default; it is one of the three orders `Email/query` has to
/// agree on, and in 26.20 it is the one the other two were moved to match.
///
/// Undated mail is reachable, not hypothetical: `mw-pop3` supplies
/// `internaldate: None` for every message it ingests. Before 26.20 the SQL path
/// on Postgres sorted those messages **first** (Postgres' `NULLS FIRST` default
/// for `DESC`) while SQLite and this path sorted them last — so one deployment
/// showed a user's undated mail at the bottom of a folder when they typed in the
/// search box and at the top when they did not. `Store::list_message_ids` now
/// orders `internaldate DESC NULLS LAST` and migration
/// `0025_message_paging_nulls_last.sql` redefines the Postgres index to match.
///
/// **So changing this line changes the SQL path's contract too.** Mapping an
/// absent date to `i64::MAX`, or skipping the field, would move undated mail to
/// the front here and re-open the divergence from the other side. The full
/// argument, including the measured cost of shipping the `ORDER BY` without the
/// migration, is in the `Store::list_message_ids` doc comment.
fn unix_secs(rfc3339: Option<&str>) -> i64 {
    rfc3339
        .and_then(|s| chrono::DateTime::parse_from_rfc3339(s).ok())
        .map(|dt| dt.timestamp())
        .unwrap_or(0)
}

/// Attachment filenames from raw RFC822 bytes, for the `filename:` operator.
/// Best-effort and panic-free (`mail-parser` is extremely lenient).
pub(crate) fn attachment_filenames(raw: &[u8]) -> Vec<String> {
    let Some(msg) = MessageParser::default().parse(raw) else {
        return Vec::new();
    };
    msg.attachments()
        .filter_map(|p| p.attachment_name().map(str::to_string))
        .collect()
}

/// W19: decoded text of a message's `text/*` attachments, concatenated, for
/// full-text search over attachment content. Binary attachments (PDF/DOCX/images)
/// yield no text here and are skipped — extracting them needs format parsers that
/// are out of this milestone's scope. Best-effort + panic-free. Bounded so one
/// pathological message can't bloat the index.
pub(crate) fn attachment_text(raw: &[u8]) -> String {
    /// Cap on total indexed attachment text per message (2 MiB of tokens is ample).
    const MAX_ATTACH_TEXT: usize = 2 * 1024 * 1024;
    let Some(msg) = MessageParser::default().parse(raw) else {
        return String::new();
    };
    let mut out = String::new();
    for part in msg.attachments() {
        let Some(text) = part.text_contents() else {
            continue; // not a text part (binary attachment) — skip.
        };
        if !out.is_empty() {
            out.push(' ');
        }
        let remaining = MAX_ATTACH_TEXT.saturating_sub(out.len());
        if remaining == 0 {
            break;
        }
        // Push at most `remaining` bytes, respecting UTF-8 char boundaries.
        let take = text
            .char_indices()
            .take_while(|(i, _)| *i < remaining)
            .last()
            .map(|(i, c)| i + c.len_utf8())
            .unwrap_or(0);
        out.push_str(&text[..take]);
    }
    out
}

/// Build the `mw-search` [`IndexDoc`] for one message at `Engine::ingest`.
#[allow(clippy::too_many_arguments)]
pub(crate) fn build_index_doc(
    stable_id: &str,
    account_id: &str,
    mailbox_id: &str,
    email: &Email,
    keywords: Vec<String>,
    filenames: Vec<String>,
    attachment_text: String,
    pinned: bool,
    calendar: Option<mw_search::CalendarHint>,
    list_signal: Option<String>,
) -> IndexDoc {
    let mut keywords = keywords;
    // Priority is searchable (`is:high-priority`) through index-only keywords.
    match email.mailwoman_priority.as_deref() {
        Some("high") => keywords.push(mw_search::KW_PRIORITY_HIGH.to_string()),
        Some("low") => keywords.push(mw_search::KW_PRIORITY_LOW.to_string()),
        _ => {}
    }
    keywords.extend(crate::mentions::keywords(email));
    keywords.sort();
    keywords.dedup();
    IndexDoc {
        stable_id: stable_id.to_string(),
        account_id: account_id.to_string(),
        mailbox_id: mailbox_id.to_string(),
        from: addr_str(&email.from),
        address_version: 1,
        from_addresses: email
            .from
            .iter()
            .flatten()
            .map(|address| address.email.clone())
            .collect(),
        to_addresses: email
            .to
            .iter()
            .flatten()
            .map(|address| address.email.clone())
            .collect(),
        cc_addresses: email
            .cc
            .iter()
            .flatten()
            .map(|address| address.email.clone())
            .collect(),
        from_domains: email
            .from
            .iter()
            .flatten()
            .filter_map(|address| address.email.rsplit_once('@'))
            .filter_map(|(_, domain)| mw_search::normalize_sender_domain(domain))
            .collect::<std::collections::BTreeSet<_>>()
            .into_iter()
            .collect(),
        to: addr_str(&email.to),
        cc: addr_str(&email.cc),
        subject: email.subject.clone().unwrap_or_default(),
        body: body_text(email),
        date: unix_secs(email.received_at.as_deref()),
        sent_at: email.sent_at.as_deref().map(|date| unix_secs(Some(date))),
        from_address: email
            .from
            .as_ref()
            .and_then(|from| from.first())
            .map(|from| from.email.trim().to_lowercase()),
        has_attachment: email.has_attachment,
        keywords,
        size: email.size,
        filenames,
        attachment_text,
        pinned,
        calendar,
        list_signal,
        source_content_ref: None,
        content_incomplete: false,
        mime_search: Some(crate::mime_search::envelope_terms(email)),
    }
}

/// Map the frozen [`SortProperty`] + comparator direction onto a `mw-search`
/// [`Sort`]. Defaults to `receivedAt` desc when no comparator is supplied.
pub(crate) fn sort_from_comparator(cmp: Option<&Comparator>) -> Sort {
    match cmp {
        None => Sort::received_desc(),
        Some(c) => {
            let field = match c.property {
                SortProperty::ReceivedAt => SortField::ReceivedAt,
                SortProperty::SentAt => SortField::SentAt,
                SortProperty::Importance => SortField::Importance,
                SortProperty::MailwomanGroupReceived => SortField::GroupReceived,
                SortProperty::MailwomanGroupSent => SortField::GroupSent,
                SortProperty::MailwomanGroupFrom => SortField::GroupFrom,
                SortProperty::MailwomanGroupSubject => SortField::GroupSubject,
                SortProperty::MailwomanGroupSize => SortField::GroupSize,
                SortProperty::Size => SortField::Size,
                SortProperty::From => SortField::From,
                SortProperty::Subject => SortField::Subject,
            };
            Sort {
                field,
                ascending: c.is_ascending,
                time_zone: c.time_zone.as_deref().and_then(|zone| zone.parse().ok()),
            }
        }
    }
}

/// Compile the frozen [`EmailFilter`] + `sort` into a `mw-search` query,
/// scoped to the querying account's mailboxes so a global full-text search
/// cannot leak another account's ids (the index is shared per engine).
///
/// `account_mailboxes` are every mailbox id the account owns; `scope_mailbox`
/// is the single `inMailbox` id when the filter pins one (the common case).
///
/// # An empty scope matches nothing (t32-h7, D-24)
///
/// The mailbox clause is the only thing that keeps one account's query off
/// another account's documents. An account with no mailboxes (a new account
/// before its first sync, or one whose folders were all removed) used to get no
/// scope clause at all, so its query ran over the whole index and returned
/// every other account's ids and counts. Now no scope means no hits, and so
/// does a `scope_mailbox` the account does not own. The caller already passes
/// only owned ids; the check is here too so that no future caller can widen
/// the scope by passing something else.
pub(crate) fn build_search_query(
    filter: &EmailFilter,
    sort: Sort,
    account_mailboxes: &[String],
    scope_mailbox: Option<&str>,
) -> SearchQuery {
    // Account/mailbox scope (the guard above, unchanged by t50hp-e31).
    let Some(scope) = scope_expr(account_mailboxes, scope_mailbox) else {
        return match_nothing(sort);
    };
    // Every other condition: the planner's single reading of the filter
    // (t50hp-e31; the same clauses this function built inline before).
    let Some(conjuncts) = crate::query_plan::filter_conjuncts(filter, Some(account_mailboxes))
    else {
        return match_nothing(sort);
    };
    let mut clauses = vec![scope];
    clauses.extend(conjuncts);
    from_clauses(clauses, sort)
}

/// The account/mailbox scope of an index query, or `None` when it must match
/// nothing (see [`build_search_query`]: an empty scope and a folder the account
/// does not own both match nothing).
pub(crate) fn scope_expr(
    account_mailboxes: &[String],
    scope_mailbox: Option<&str>,
) -> Option<Expr> {
    let owned = |mb: &str| account_mailboxes.iter().any(|m| m == mb);
    match scope_mailbox {
        Some(mb) if owned(mb) => Some(Expr::Clause(Clause::Mailbox(mb.to_string()))),
        Some(_) => None,
        None if account_mailboxes.is_empty() => None,
        None => Some(Expr::Or(
            account_mailboxes
                .iter()
                .map(|m| Expr::Clause(Clause::Mailbox(m.clone())))
                .collect(),
        )),
    }
}

/// An AND of `clauses` as a query (one clause alone, none = all).
pub(crate) fn from_clauses(mut clauses: Vec<Expr>, sort: Sort) -> SearchQuery {
    let expr = match clauses.len() {
        0 => Expr::All,
        1 => clauses.pop().expect("len == 1"),
        _ => Expr::And(clauses),
    };
    SearchQuery {
        raw: String::new(),
        expr,
        sort,
    }
}

/// Expand the account-relative mention operator in the AST, never by string
/// replacement (which could rewrite quoted text or bypass Boolean scoping).
pub(crate) fn has_mentions_me(expr: &Expr) -> bool {
    match expr {
        Expr::Clause(Clause::Mention(value)) => value.eq_ignore_ascii_case("me"),
        Expr::And(parts) | Expr::Or(parts) => parts.iter().any(has_mentions_me),
        Expr::Not(inner) => has_mentions_me(inner),
        _ => false,
    }
}
pub(crate) fn expand_mentions_me(expr: &mut Expr, addresses: &[String]) {
    match expr {
        Expr::Clause(Clause::Mention(value)) if value.eq_ignore_ascii_case("me") => {
            *expr = if addresses.is_empty() {
                Expr::Not(Box::new(Expr::All))
            } else {
                Expr::Or(
                    addresses
                        .iter()
                        .map(|address| Expr::Clause(Clause::Mention(address.to_lowercase())))
                        .collect(),
                )
            };
        }
        Expr::And(parts) | Expr::Or(parts) => {
            for part in parts {
                expand_mentions_me(part, addresses);
            }
        }
        Expr::Not(inner) => expand_mentions_me(inner, addresses),
        _ => {}
    }
}

/// A query no document satisfies. `mw-search` has no "none" expression;
/// `NOT all` compiles to `+all -all`, which selects nothing.
pub(crate) fn match_nothing(sort: Sort) -> SearchQuery {
    SearchQuery {
        raw: String::new(),
        expr: Expr::Not(Box::new(Expr::All)),
        sort,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mentions_me_expands_only_the_operator_and_keeps_boolean_scope() {
        let mut expr =
            mw_search::parse_query("subject:me OR (mentions:me AND -mentions:other@example.org)")
                .unwrap()
                .expr;
        assert!(has_mentions_me(&expr));
        expand_mentions_me(
            &mut expr,
            &["ME@example.org".into(), "alias@example.org".into()],
        );
        assert!(!has_mentions_me(&expr));
        let debug = format!("{expr:?}");
        assert!(debug.contains("alias@example.org"));
        assert!(debug.contains("me@example.org"));
        assert!(debug.contains("other@example.org"));
        assert!(debug.contains("Subject"));
        let mut unknown = Expr::Clause(Clause::Mention("me".into()));
        expand_mentions_me(&mut unknown, &[]);
        assert_eq!(unknown, Expr::Not(Box::new(Expr::All)));
    }

    #[test]
    fn priority_and_list_id_are_searchable_through_index_only_keywords() {
        let idx = mw_search::Index::open_in_ram().unwrap();
        let doc = |id: &str, priority: Option<&str>, list: Option<&str>| {
            let email = Email {
                mailwoman_priority: priority.map(String::from),
                subject: Some(format!("subject {id}")),
                ..Email::default()
            };
            let mut keywords = vec!["$seen".to_string()];
            keywords.extend(list.map(|l| format!("$list:{l}")));
            build_index_doc(
                id,
                "account",
                "owned",
                &email,
                keywords,
                vec![],
                String::new(),
                false,
                None,
                None,
            )
        };
        idx.upsert(&doc("urgent", Some("high"), None)).unwrap();
        idx.upsert(&doc("slow", Some("low"), Some("news.example.org")))
            .unwrap();
        idx.upsert(&doc("plain", None, Some("news.example.org")))
            .unwrap();
        idx.upsert(&doc("other", None, Some("dev.example.org")))
            .unwrap();
        let search = |q: &str| {
            let mut ids = idx
                .search(
                    &build_search_query(&text(q), Sort::default(), &["owned".to_string()], None),
                    20,
                )
                .unwrap();
            ids.sort();
            ids
        };
        assert_eq!(search("is:high-priority"), ["urgent"]);
        assert_eq!(search("is:low-priority"), ["slow"]);
        assert_eq!(search("NOT is:high-priority"), ["other", "plain", "slow"]);
        assert_eq!(search("-is:low-priority is:high-priority"), ["urgent"]);
        assert_eq!(search("list:News.Example.org"), ["plain", "slow"]);
        assert_eq!(search("list:<dev.example.org>"), ["other"]);
        assert!(search("list:nobody.example.org").is_empty());

        // A message that replaces another is found by the replaced message's Message-ID.
        let mut replacement = doc("v2", None, None);
        replacement
            .keywords
            .push("$supersedes:v1@example.org".into());
        idx.upsert(&replacement).unwrap();
        assert_eq!(search("supersedes:<V1@example.org>"), ["v2"]);
        assert!(search("supersedes:v9@example.org").is_empty());
    }

    #[test]
    fn sender_domain_uses_mailbox_addresses_not_display_names_and_keeps_scope() {
        let email = Email {
            from: Some(vec![EmailAddress {
                name: Some("fake@target.test".into()),
                email: "alice@OTHER.test".into(),
            }]),
            ..Email::default()
        };
        let document = build_index_doc(
            "mail",
            "account",
            "owned",
            &email,
            vec![],
            vec![],
            String::new(),
            false,
            None,
            None,
        );
        assert_eq!(document.from_domains, ["other.test"]);
        let idx = mw_search::Index::open_in_ram().unwrap();
        idx.upsert(&document).unwrap();
        let search = |domain: &str, mailboxes: &[String]| {
            let filter = text(&format!("from-domain:{domain}"));
            idx.search(
                &build_search_query(&filter, Sort::default(), mailboxes, None),
                20,
            )
            .unwrap()
        };
        assert_eq!(search("other.test", &["owned".into()]), ["mail"]);
        assert!(search("target.test", &["owned".into()]).is_empty());
        assert!(search("other.test", &["foreign".into()]).is_empty());
        assert_eq!(
            crate::jmap::session_json("account", "alice")["capabilities"]["urn:mailwoman:search"]["exactFromDomain"],
            true
        );
    }

    /// One index holding one message of mailbox `mb-a`; returns the ids the
    /// compiled query selects from it.
    fn hits(account_mailboxes: &[&str], scope: Option<&str>, filter: EmailFilter) -> Vec<String> {
        let idx = mw_search::Index::open_in_ram().unwrap();
        idx.upsert(&IndexDoc {
            stable_id: "msg-a".into(),
            account_id: "acct-a".into(),
            mailbox_id: "mb-a".into(),
            subject: "quarterly report".into(),
            ..IndexDoc::default()
        })
        .unwrap();
        let owned: Vec<String> = account_mailboxes.iter().map(|m| m.to_string()).collect();
        let sq = build_search_query(&filter, Sort::received_desc(), &owned, scope);
        idx.search_hits(&sq, 0).unwrap().ids
    }

    fn text(v: &str) -> EmailFilter {
        EmailFilter {
            text: Some(v.into()),
            ..EmailFilter::default()
        }
    }

    #[test]
    fn included_folders_are_positive_bounded_and_account_scoped() {
        let filter = |ids: Vec<&str>| EmailFilter {
            in_mailboxes: Some(ids.into_iter().map(str::to_string).collect()),
            ..EmailFilter::default()
        };
        assert_eq!(
            hits(&["mb-a", "mb-b"], None, filter(vec!["mb-a"])),
            ["msg-a"]
        );
        assert!(hits(&["mb-a", "mb-b"], None, filter(vec!["mb-b"])).is_empty());
        assert!(hits(&["mb-b"], None, filter(vec!["mb-a"])).is_empty());
        assert!(hits(&["mb-a"], None, filter(vec![])).is_empty());
        assert_eq!(
            hits(&["mb-a"], None, filter(vec!["mb-a", "foreign"])),
            ["msg-a"]
        );
        assert!(filter(vec!["mb-a"]).needs_search());
        assert!(EmailFilter::parse_saved_json(r#"{"inMailboxes":["mb-a"]}"#).is_ok());
        assert!(EmailFilter::parse_saved_json(r#"{"inMailboxes":[""]}"#).is_err());
        let too_many = serde_json::json!({"inMailboxes":vec!["a";513]});
        assert!(EmailFilter::parse_saved_json(&too_many.to_string()).is_err());
    }

    #[test]
    fn offline_header_window_keeps_old_flags_and_pins_with_a_supported_flat_filter() {
        let idx = mw_search::Index::open_in_ram().unwrap();
        for (id, date, flagged, pinned) in [
            ("recent", 200, false, false),
            ("old", 1, false, false),
            ("flag", 1, true, false),
            ("pin", 1, false, true),
        ] {
            idx.upsert(&IndexDoc {
                stable_id: id.into(),
                account_id: "account".into(),
                mailbox_id: "owned".into(),
                date,
                pinned,
                keywords: if flagged {
                    vec!["$flagged".into()]
                } else {
                    vec![]
                },
                ..IndexDoc::default()
            })
            .unwrap();
        }
        let filter =
            EmailFilter::parse_saved_json(r#"{"text":"(after:100 OR is:flagged OR pinned:true)"}"#)
                .unwrap();
        let query = build_search_query(&filter, Sort::received_desc(), &["owned".into()], None);
        let mut ids = idx.search_hits(&query, 0).unwrap().ids;
        ids.sort();
        assert_eq!(ids, ["flag", "pin", "recent"]);
        assert!(
            EmailFilter::parse_saved_json(
                r#"{"operator":"OR","conditions":[{"after":"2026-01-01T00:00:00Z"}]}"#
            )
            .is_err()
        );
    }

    #[test]
    fn owned_scope_finds_the_message() {
        assert_eq!(hits(&["mb-a"], None, text("report")), ["msg-a"]);
        assert_eq!(hits(&["mb-a"], Some("mb-a"), text("report")), ["msg-a"]);
    }

    #[test]
    fn no_mailboxes_matches_nothing() {
        assert!(hits(&[], None, text("report")).is_empty());
        assert!(hits(&[], None, EmailFilter::default()).is_empty());
        assert!(hits(&[], None, text("in:mb-a")).is_empty());
    }

    #[test]
    fn scope_mailbox_the_account_does_not_own_matches_nothing() {
        assert!(hits(&["mb-b"], Some("mb-a"), text("report")).is_empty());
        assert!(hits(&[], Some("mb-a"), text("report")).is_empty());
    }

    #[test]
    fn other_mailboxes_do_not_see_the_message() {
        assert!(hits(&["mb-b", "mb-c"], None, text("report")).is_empty());
        assert!(hits(&["mb-b"], None, text("in:mb-a")).is_empty());
    }
}

/// Whether this filter needs punctuation-preserving parsed-address terms.
pub(crate) fn needs_address_terms(filter: &EmailFilter) -> bool {
    fn has(expr: &Expr) -> bool {
        match expr {
            Expr::Clause(Clause::SelfAddress(_) | Clause::Address { .. }) => true,
            Expr::Clause(Clause::Wildcard { field, value }) => {
                matches!(
                    field,
                    mw_search::TextField::From
                        | mw_search::TextField::To
                        | mw_search::TextField::Cc
                        | mw_search::TextField::All
                ) && value.contains('@')
            }
            Expr::And(items) | Expr::Or(items) => items.iter().any(has),
            Expr::Not(inner) => has(inner),
            _ => false,
        }
    }
    filter
        .text
        .as_deref()
        .and_then(|text| mw_search::parse_query(text).ok())
        .is_some_and(|query| has(&query.expr))
}

pub(crate) fn filters_on_attachments(filter: &EmailFilter) -> bool {
    fn contains_attachment(expr: &Expr) -> bool {
        match expr {
            Expr::Clause(Clause::HasAttachment(_)) => true,
            Expr::And(items) | Expr::Or(items) => items.iter().any(contains_attachment),
            Expr::Not(inner) => contains_attachment(inner),
            _ => false,
        }
    }
    filter.has_attachment.is_some()
        || filter
            .text
            .as_deref()
            .and_then(|text| mw_search::parse_query(text).ok())
            .is_some_and(|query| contains_attachment(&query.expr))
}

/// A single sender-domain term and SQL metadata can be evaluated from headers.
pub(crate) fn is_sender_domain_filter(filter: &EmailFilter) -> bool {
    let Some(text) = &filter.text else {
        return false;
    };
    let mut metadata = filter.clone();
    metadata.text = None;
    !needs_content_index(&metadata)
        && mw_search::parse_query(text)
            .is_ok_and(|query| matches!(query.expr, Expr::Clause(Clause::FromDomain(_))))
}

pub(crate) fn needs_content_index(filter: &EmailFilter) -> bool {
    filter.text.is_some()
        || filter.from.is_some()
        || filter.to.is_some()
        || filter.cc.is_some()
        || filter.subject.is_some()
        || filter.body.is_some()
        || filter.filename.is_some()
        || filter.has_attachment.is_some()
        || filter.has_calendar.is_some()
        || filter.calendar_end_after.is_some()
}
