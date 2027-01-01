//! V2 repository methods (plan §2.7) layered over [`Store`]: engine-local
//! per-message metadata (`message_meta`), the per-user tag registry (`tags`),
//! saved searches (`saved_searches`), the persisted submission queue
//! (`submissions`), sending identities (`identities`), and the per-account
//! change log (`changes`) that backs real JMAP state tokens + `*/changes`.
//!
//! Same seam discipline as [`crate::cache`] (plan §1.9): every value crosses as
//! an opaque primitive. Enum-like fields (`undo_status`, change `op`/`type`) are
//! plain strings the engine owns; the store never interprets them.

use std::collections::HashMap;

use crate::backend::Dialect;
use crate::cache::{id_list_json, project_in_order};
use crate::{Row, Store, StoreError, q};

// ---- message_meta ----------------------------------------------------------

/// Engine-local per-message metadata (plan §1.5): pin + snooze + follow-up,
/// keyed by `stable_id`. Surfaced by the engine as extra `Email` properties.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct StoredMeta {
    pub pinned: bool,
    /// RFC3339 resurface time, or `None` when not snoozed.
    pub snoozed_until: Option<String>,
    /// RFC3339 follow-up reminder time, or `None`.
    pub follow_up_at: Option<String>,
}

/// A message whose snooze window has elapsed (the resurface scheduler input).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SnoozeDue {
    pub account_id: String,
    pub mailbox_id: String,
    pub stable_id: String,
}

/// A per-user tag color/icon registry row (plan §1.5, §2.7 `tags`).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TagRow {
    pub id: String,
    pub user: String,
    pub name: String,
    pub color: String,
    pub icon: Option<String>,
}

/// A saved search surfaced as a virtual search folder (§2.1, §2.7).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SavedSearchRow {
    pub id: String,
    pub user: String,
    pub name: String,
    pub query_json: String,
    pub as_folder: bool,
}

/// A persisted submission (plan §1.3): the undo-send / send-later queue row.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SubmissionRow {
    pub id: String,
    pub account_id: String,
    pub email_id: String,
    pub identity_id: Option<String>,
    pub send_at: Option<String>,
    /// `pending` | `final` | `canceled` | `failed` (opaque to the store).
    pub undo_status: String,
    pub hold_seconds: u32,
    pub created_at: String,
}

/// A submission's retry bookkeeping (0029). Kept apart from [`SubmissionRow`] so
/// the enqueue shape is unchanged: a new row always starts with no attempts.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct SubmissionAttempts {
    /// Dispatch attempts that ended without SMTP accepting the message.
    pub attempts: u32,
    /// The most recent failure. On a `final` row this is a failure to file the
    /// Sent copy; the message itself was delivered.
    pub last_error: Option<String>,
    /// RFC3339 time before which the dispatcher must not try again.
    pub next_attempt_at: Option<String>,
}

/// What holds a submission back, who made it, and what to do once it is sent
/// (0031). Kept apart from [`SubmissionRow`] like [`SubmissionAttempts`]: an
/// ordinary enqueue has none of the three.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct SubmissionHold {
    /// `None` = due by time. `Some("manual")` = not sent until
    /// [`Store::release_submission`]. Opaque to the store.
    pub hold: Option<String>,
    /// JSON naming a creator other than the mailbox owner's own client.
    pub origin: Option<String>,
    /// JSON: what the create asked to happen when the message is sent — the
    /// RFC 8621 §7.5 `onSuccess*` instructions and, since the engine began to
    /// honour `envelope`, its `rcptTo`. Opaque to the store; the engine owns
    /// the shape. The column keeps its first name.
    pub on_success: Option<String>,
}

/// A sending identity (plan §0.7): configured or server-pulled allowed-from.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct IdentityRow {
    pub id: String,
    pub account_id: String,
    pub name: String,
    pub email: String,
    pub reply_to: Option<String>,
    pub signature_html: Option<String>,
    pub signature_text: Option<String>,
    /// Name of the signature TEMPLATE (see `signatures`) this identity applies.
    pub signature_name: Option<String>,
    /// None inherits the new-message signature; an empty name disables replies.
    pub reply_signature_name: Option<String>,
    pub organization: Option<String>,
    pub auto_bcc: Option<String>,
    pub pgp_key_id: Option<String>,
    pub sent_mailbox_id: Option<String>,
    /// `configured` | `pulled`.
    pub source: String,
    /// The owner's default sender; exactly one per owner (personal identities).
    pub is_default: bool,
    /// Base identity id when this row is a variant (one level only).
    pub variant_of: Option<String>,
    /// Display label of a variant.
    pub label: Option<String>,
}

/// One row of the change log for a `*/changes` diff.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ChangeRow {
    pub state: u64,
    pub stable_id: String,
    /// `created` | `updated` | `destroyed` (opaque to the store).
    pub op: String,
}

fn u32_col(row: &Row, col: &str) -> u32 {
    row.get_i64(col) as u32
}

impl Store {
    // ---- message_meta ------------------------------------------------------

    /// Insert or replace a message's engine-local metadata.
    pub async fn upsert_message_meta(
        &self,
        stable_id: &str,
        meta: &StoredMeta,
    ) -> Result<(), StoreError> {
        q(
            "INSERT INTO message_meta (stable_id, pinned, snoozed_until, follow_up_at)
             VALUES (?1, ?2, ?3, ?4)
             ON CONFLICT(stable_id) DO UPDATE SET
                 pinned = excluded.pinned,
                 snoozed_until = excluded.snoozed_until,
                 follow_up_at = excluded.follow_up_at",
        )
        .bind(stable_id)
        .bind(i64::from(meta.pinned))
        .bind(meta.snoozed_until.as_deref())
        .bind(meta.follow_up_at.as_deref())
        .execute(&self.backend)
        .await?;
        Ok(())
    }

    /// Fetch a message's metadata, or `None` if none was ever set.
    pub async fn get_message_meta(
        &self,
        stable_id: &str,
    ) -> Result<Option<StoredMeta>, StoreError> {
        let row =
            q("SELECT pinned, snoozed_until, follow_up_at FROM message_meta WHERE stable_id = ?1")
                .bind(stable_id)
                .fetch_optional(&self.backend)
                .await?;
        Ok(row.map(|r| StoredMeta {
            pinned: r.get_i64("pinned") != 0,
            snoozed_until: r.get_opt_string("snoozed_until"),
            follow_up_at: r.get_opt_string("follow_up_at"),
        }))
    }

    /// Fetch a whole page of message metadata in **one** statement (26.20
    /// t22-e1).
    ///
    /// The batch form of [`Store::get_message_meta`]: the returned vector is the
    /// same length as `stable_ids` and positionally aligned with it, `None`
    /// exactly where the single getter returns `None` (no metadata was ever set
    /// for that id — the common case, since a row exists only once a message has
    /// been pinned, snoozed or flagged for follow-up). Ordering, duplicates and
    /// holes are preserved, so it is interchangeable with
    /// `ids.map(get_message_meta)` as a sequence.
    ///
    /// This is the third of the three per-message reads `Email/get` used to make
    /// in a loop; see [`Store::get_messages`] for the id-list encoding and for
    /// the measurement that motivates the batch form. An empty slice issues
    /// **no** statement.
    pub async fn get_message_metas(
        &self,
        stable_ids: &[String],
    ) -> Result<Vec<Option<StoredMeta>>, StoreError> {
        if stable_ids.is_empty() {
            return Ok(Vec::new());
        }
        let sql = match self.backend.dialect() {
            Dialect::Sqlite => {
                "SELECT stable_id, pinned, snoozed_until, follow_up_at FROM message_meta
                 WHERE stable_id IN (SELECT value FROM json_each(?1))"
            }
            Dialect::Postgres => {
                "SELECT stable_id, pinned, snoozed_until, follow_up_at FROM message_meta
                 WHERE stable_id IN (SELECT value FROM json_array_elements_text(?1::json))"
            }
        };
        let rows = q(sql)
            .bind(id_list_json(stable_ids))
            .fetch_all(&self.backend)
            .await?;
        let found: HashMap<String, StoredMeta> = rows
            .iter()
            .map(|r| {
                (
                    r.get_string("stable_id"),
                    StoredMeta {
                        pinned: r.get_i64("pinned") != 0,
                        snoozed_until: r.get_opt_string("snoozed_until"),
                        follow_up_at: r.get_opt_string("follow_up_at"),
                    },
                )
            })
            .collect();
        Ok(project_in_order(stable_ids, found))
    }

    /// Account-scoped batch read for authenticated message projections. Foreign
    /// IDs are absent before any envelope decryption; order/duplicates survive.
    pub async fn get_account_message_metas(
        &self,
        account_id: &str,
        stable_ids: &[String],
    ) -> Result<Vec<Option<StoredMeta>>, StoreError> {
        if stable_ids.is_empty() {
            return Ok(Vec::new());
        }
        let sql = match self.backend.dialect() {
            Dialect::Sqlite => {
                "SELECT mm.stable_id, mm.pinned, mm.snoozed_until, mm.follow_up_at FROM message_meta mm JOIN messages m ON m.stable_id=mm.stable_id
                 WHERE m.account_id=?2 AND mm.stable_id IN (SELECT value FROM json_each(?1))"
            }
            Dialect::Postgres => {
                "SELECT mm.stable_id, mm.pinned, mm.snoozed_until, mm.follow_up_at FROM message_meta mm JOIN messages m ON m.stable_id=mm.stable_id
                 WHERE m.account_id=?2 AND mm.stable_id IN (SELECT value FROM json_array_elements_text(?1::json))"
            }
        };
        let rows = q(sql)
            .bind(id_list_json(stable_ids))
            .bind(account_id)
            .fetch_all(&self.backend)
            .await?;
        let found: HashMap<String, StoredMeta> = rows
            .iter()
            .map(|r| {
                (
                    r.get_string("stable_id"),
                    StoredMeta {
                        pinned: r.get_i64("pinned") != 0,
                        snoozed_until: r.get_opt_string("snoozed_until"),
                        follow_up_at: r.get_opt_string("follow_up_at"),
                    },
                )
            })
            .collect();
        Ok(project_in_order(stable_ids, found))
    }

    /// Snoozed messages whose resurface time is at/behind `now` (RFC3339),
    /// joined to their account + current mailbox (the scheduler input).
    pub async fn due_snoozed(&self, now: &str) -> Result<Vec<SnoozeDue>, StoreError> {
        let rows = q(
            "SELECT m.account_id AS account_id, m.mailbox_id AS mailbox_id, mm.stable_id AS stable_id
             FROM message_meta mm JOIN messages m ON m.stable_id = mm.stable_id
             WHERE mm.snoozed_until IS NOT NULL AND mm.snoozed_until <= ?1",
        )
        .bind(now)
        .fetch_all(&self.backend)
        .await?;
        Ok(rows
            .iter()
            .map(|r| SnoozeDue {
                account_id: r.get_string("account_id"),
                mailbox_id: r.get_string("mailbox_id"),
                stable_id: r.get_string("stable_id"),
            })
            .collect())
    }

    // ---- tags --------------------------------------------------------------

    /// Insert or replace a tag registry entry.
    pub async fn upsert_tag(&self, tag: &TagRow) -> Result<(), StoreError> {
        q(
            "INSERT INTO tags (id, \"user\", name, color, icon) VALUES (?1, ?2, ?3, ?4, ?5)
             ON CONFLICT(id) DO UPDATE SET
                 name = excluded.name, color = excluded.color, icon = excluded.icon",
        )
        .bind(&tag.id)
        .bind(&tag.user)
        .bind(&tag.name)
        .bind(&tag.color)
        .bind(tag.icon.as_deref())
        .execute(&self.backend)
        .await?;
        Ok(())
    }

    /// List a user's tag registry.
    pub async fn list_tags(&self, user: &str) -> Result<Vec<TagRow>, StoreError> {
        let rows =
            q("SELECT id, \"user\", name, color, icon FROM tags WHERE \"user\" = ?1 ORDER BY name")
                .bind(user)
                .fetch_all(&self.backend)
                .await?;
        Ok(rows
            .iter()
            .map(|r| TagRow {
                id: r.get_string("id"),
                user: r.get_string("user"),
                name: r.get_string("name"),
                color: r.get_string("color"),
                icon: r.get_opt_string("icon"),
            })
            .collect())
    }

    /// Delete a tag registry entry.
    pub async fn delete_tag(&self, id: &str) -> Result<(), StoreError> {
        q("DELETE FROM tags WHERE id = ?1")
            .bind(id)
            .execute(&self.backend)
            .await?;
        Ok(())
    }

    // ---- saved_searches ----------------------------------------------------

    /// Insert or replace a saved search.
    pub async fn upsert_saved_search(&self, s: &SavedSearchRow) -> Result<(), StoreError> {
        q(
            "INSERT INTO saved_searches (id, \"user\", name, query_json, as_folder)
             VALUES (?1, ?2, ?3, ?4, ?5)
             ON CONFLICT(id) DO UPDATE SET
                 name = excluded.name, query_json = excluded.query_json, as_folder = excluded.as_folder",
        )
        .bind(&s.id)
        .bind(&s.user)
        .bind(&s.name)
        .bind(&s.query_json)
        .bind(i64::from(s.as_folder))
        .execute(&self.backend)
        .await?;
        Ok(())
    }

    /// List a user's saved searches.
    pub async fn list_saved_searches(&self, user: &str) -> Result<Vec<SavedSearchRow>, StoreError> {
        let rows = q(
            "SELECT id, \"user\", name, query_json, as_folder FROM saved_searches WHERE \"user\" = ?1 ORDER BY name",
        )
        .bind(user)
        .fetch_all(&self.backend)
        .await?;
        Ok(rows.iter().map(saved_search_from_row).collect())
    }

    /// Fetch one saved search by id.
    pub async fn get_saved_search(&self, id: &str) -> Result<Option<SavedSearchRow>, StoreError> {
        let row =
            q("SELECT id, \"user\", name, query_json, as_folder FROM saved_searches WHERE id = ?1")
                .bind(id)
                .fetch_optional(&self.backend)
                .await?;
        Ok(row.as_ref().map(saved_search_from_row))
    }

    /// Delete a saved search.
    pub async fn delete_saved_search(&self, id: &str) -> Result<(), StoreError> {
        q("DELETE FROM saved_searches WHERE id = ?1")
            .bind(id)
            .execute(&self.backend)
            .await?;
        Ok(())
    }

    // ---- submissions -------------------------------------------------------

    /// Enqueue a submission (undo-send / send-later) with no hold, no origin
    /// and no `onSuccess*` instructions.
    pub async fn insert_submission(&self, s: &SubmissionRow) -> Result<(), StoreError> {
        self.insert_submission_with(s, None, None, None).await
    }

    /// Enqueue a submission together with its 0031 columns, in one statement:
    /// a held row is never visible without its hold, so the dispatcher cannot
    /// read it as due in between. The three are [`SubmissionHold`]'s fields,
    /// taken apart so a caller need not name that type.
    pub async fn insert_submission_with(
        &self,
        s: &SubmissionRow,
        hold: Option<&str>,
        origin: Option<&str>,
        on_success: Option<&str>,
    ) -> Result<(), StoreError> {
        q(
            "INSERT INTO submissions
                 (id, account_id, email_id, identity_id, send_at, undo_status, hold_seconds, created_at,
                  hold, origin, on_success)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
        )
        .bind(&s.id)
        .bind(&s.account_id)
        .bind(&s.email_id)
        .bind(s.identity_id.as_deref())
        .bind(s.send_at.as_deref())
        .bind(&s.undo_status)
        .bind(s.hold_seconds as i64)
        .bind(&s.created_at)
        .bind(hold)
        .bind(origin)
        .bind(on_success)
        .execute(&self.backend)
        .await?;
        Ok(())
    }

    /// A submission's hold, origin and `onSuccess*` instructions, or `None` for
    /// an unknown id.
    pub async fn get_submission_hold(
        &self,
        id: &str,
    ) -> Result<Option<SubmissionHold>, StoreError> {
        let row = q("SELECT hold, origin, on_success FROM submissions WHERE id = ?1")
            .bind(id)
            .fetch_optional(&self.backend)
            .await?;
        Ok(row.as_ref().map(hold_from_row))
    }

    /// The 0031 columns for every submission of an account, keyed by id (the
    /// Outbox read, alongside [`Store::list_submissions`]).
    pub async fn list_submission_holds(
        &self,
        account_id: &str,
    ) -> Result<HashMap<String, SubmissionHold>, StoreError> {
        let rows = q("SELECT id, hold, origin, on_success FROM submissions WHERE account_id = ?1")
            .bind(account_id)
            .fetch_all(&self.backend)
            .await?;
        Ok(rows
            .iter()
            .map(|r| (r.get_string("id"), hold_from_row(r)))
            .collect())
    }

    /// Release a submission: clear its hold, its `send_at`, its undo window and
    /// any retry backoff, so it is due now. Applies only while the row is
    /// `pending`; returns `true` iff this call changed a row. A row that is not
    /// held is released the same way, which is what "send now" on a scheduled or
    /// undo-window submission means.
    pub async fn release_submission(&self, id: &str) -> Result<bool, StoreError> {
        self.release_submission_with_hold(id, false).await
    }

    pub async fn release_submission_with_hold(
        &self,
        id: &str,
        require_manual: bool,
    ) -> Result<bool, StoreError> {
        let affected = q("UPDATE submissions
             SET hold = NULL, send_at = NULL, hold_seconds = 0, next_attempt_at = NULL
             WHERE id = ?1 AND undo_status = 'pending' AND (?2 = 0 OR hold = 'manual')")
        .bind(id)
        .bind(i64::from(require_manual))
        .execute(&self.backend)
        .await?;
        Ok(affected == 1)
    }

    /// Move a pending, not manually held submission to a new `send_at`,
    /// dropping its undo window and any retry backoff. When `expected` is
    /// given the row's current `send_at` must equal it (compare-and-set, so
    /// two editors cannot overwrite each other). Returns `true` iff a row was
    /// changed.
    pub async fn reschedule_submission(
        &self,
        id: &str,
        send_at: &str,
        expected: Option<&str>,
    ) -> Result<bool, StoreError> {
        let affected = if let Some(expected) = expected {
            q("UPDATE submissions
             SET send_at = ?2, hold_seconds = 0, next_attempt_at = NULL
             WHERE id = ?1 AND undo_status = 'pending'
               AND (hold IS NULL OR hold <> 'manual') AND send_at = ?3")
            .bind(id)
            .bind(send_at)
            .bind(expected)
            .execute(&self.backend)
            .await?
        } else {
            q("UPDATE submissions
             SET send_at = ?2, hold_seconds = 0, next_attempt_at = NULL
             WHERE id = ?1 AND undo_status = 'pending'
               AND (hold IS NULL OR hold <> 'manual')")
            .bind(id)
            .bind(send_at)
            .execute(&self.backend)
            .await?
        };
        Ok(affected == 1)
    }

    /// Replace the filing instructions while the same submission is pending.
    pub async fn set_submission_on_success(
        &self,
        row: &SubmissionRow,
        expected: Option<&str>,
        on_success: Option<&str>,
    ) -> Result<bool, StoreError> {
        let affected = q("UPDATE submissions SET on_success = ?5
            WHERE id = ?1 AND account_id = ?2 AND email_id = ?3 AND undo_status = 'pending'
              AND (on_success = ?4 OR (on_success IS NULL AND ?4 IS NULL))")
        .bind(&row.id)
        .bind(&row.account_id)
        .bind(&row.email_id)
        .bind(expected)
        .bind(on_success)
        .execute(&self.backend)
        .await?;
        Ok(affected == 1)
    }

    /// Store the link to a locally filed Sent copy without changing the original
    /// email ID or touching another send attempt's filing instructions.
    pub async fn record_submission_sent_copy(
        &self,
        row: &SubmissionRow,
        claim: &str,
        expected: Option<&str>,
        copy_id: &str,
        on_success: &str,
    ) -> Result<bool, StoreError> {
        let affected = q("UPDATE submissions SET on_success = ?6
            WHERE id = ?1 AND account_id = ?2 AND email_id = ?3
              AND (undo_status = 'final' OR undo_status = ?4)
              AND (on_success = ?5 OR (on_success IS NULL AND ?5 IS NULL))
              AND EXISTS (SELECT 1 FROM messages WHERE account_id = ?2 AND stable_id = ?7)")
        .bind(&row.id)
        .bind(&row.account_id)
        .bind(&row.email_id)
        .bind(claim)
        .bind(expected)
        .bind(on_success)
        .bind(copy_id)
        .execute(&self.backend)
        .await?;
        Ok(affected == 1)
    }

    /// Fetch one submission by id.
    pub async fn get_submission(&self, id: &str) -> Result<Option<SubmissionRow>, StoreError> {
        let row = q(
            "SELECT id, account_id, email_id, identity_id, send_at, undo_status, hold_seconds, created_at
             FROM submissions WHERE id = ?1",
        )
        .bind(id)
        .fetch_optional(&self.backend)
        .await?;
        Ok(row.as_ref().map(submission_from_row))
    }

    /// Count rows charged to the account's send queue, including manual
    /// holds and retries, without reading or sorting submission history.
    pub async fn count_pending_submissions(&self, account_id: &str) -> Result<usize, StoreError> {
        let count =
            q("SELECT COUNT(*) FROM submissions WHERE account_id = ?1 AND undo_status = 'pending'")
                .bind(account_id)
                .fetch_scalar_i64(&self.backend)
                .await?;
        usize::try_from(count).map_err(|_| StoreError::Corrupt("invalid pending count".into()))
    }

    /// List an account's submissions newest-first — the Outbox
    /// (`EmailSubmission/query`).
    pub async fn list_submissions(
        &self,
        account_id: &str,
    ) -> Result<Vec<SubmissionRow>, StoreError> {
        let rows = q(
            "SELECT id, account_id, email_id, identity_id, send_at, undo_status, hold_seconds, created_at
             FROM submissions WHERE account_id = ?1 ORDER BY created_at DESC, id DESC",
        )
        .bind(account_id)
        .fetch_all(&self.backend)
        .await?;
        Ok(rows.iter().map(submission_from_row).collect())
    }

    /// Fetch account-owned submission details in newest-first order. An
    /// explicit id list restricts all columns to those rows in one snapshot.
    pub async fn submission_details(
        &self,
        account_id: &str,
        ids: Option<&[String]>,
    ) -> Result<Vec<(SubmissionRow, SubmissionAttempts, SubmissionHold)>, StoreError> {
        macro_rules! detail_query {
            ($predicate:literal) => {
                concat!(
                    "SELECT id, account_id, email_id, identity_id, send_at, undo_status, hold_seconds, created_at,
                            attempts, last_error, next_attempt_at, hold, origin, on_success
                     FROM submissions WHERE account_id = ?1",
                    $predicate,
                    " ORDER BY created_at DESC, id DESC"
                )
            };
        }
        let rows = if let Some(ids) = ids {
            if ids.is_empty() {
                return Ok(Vec::new());
            }
            let sql = match self.backend.dialect() {
                Dialect::Sqlite => detail_query!(" AND id IN (SELECT value FROM json_each(?2))"),
                Dialect::Postgres => detail_query!(
                    " AND id IN (SELECT value FROM json_array_elements_text(?2::json) AS requested(value))"
                ),
            };
            q(sql)
                .bind(account_id)
                .bind(id_list_json(ids))
                .fetch_all(&self.backend)
                .await?
        } else {
            q(detail_query!(""))
                .bind(account_id)
                .fetch_all(&self.backend)
                .await?
        };
        Ok(rows
            .iter()
            .map(|r| {
                (
                    submission_from_row(r),
                    attempts_from_row(r),
                    hold_from_row(r),
                )
            })
            .collect())
    }

    /// List just the submission ids and stored statuses required by the
    /// query. The live Outbox can use the pending index and skip history.
    pub async fn list_submission_ids(
        &self,
        account_id: &str,
        pending_only: bool,
    ) -> Result<Vec<(String, String)>, StoreError> {
        let sql = if pending_only {
            "SELECT id, undo_status FROM submissions WHERE account_id = ?1 AND undo_status = 'pending'
             ORDER BY created_at DESC, id DESC"
        } else {
            "SELECT id, undo_status FROM submissions WHERE account_id = ?1 ORDER BY created_at DESC, id DESC"
        };
        let rows = q(sql).bind(account_id).fetch_all(&self.backend).await?;
        Ok(rows
            .iter()
            .map(|r| (r.get_string("id"), r.get_string("undo_status")))
            .collect())
    }

    /// The native Outbox can also observe claimed sends and uncertain
    /// delivery outcomes without scanning an account's submission history.
    pub async fn list_inflight_submission_ids(
        &self,
        account_id: &str,
    ) -> Result<Vec<(String, String)>, StoreError> {
        let rows = q(
            "SELECT id, undo_status FROM submissions WHERE account_id = ?1
            AND (undo_status IN ('pending', 'uncertain') OR undo_status LIKE 'sending:%')
            ORDER BY created_at DESC, id DESC",
        )
        .bind(account_id)
        .fetch_all(&self.backend)
        .await?;
        Ok(rows
            .iter()
            .map(|r| (r.get_string("id"), r.get_string("undo_status")))
            .collect())
    }

    /// Move a submission from `from` to `to`, and only from `from`
    /// (compare-and-set). Returns `true` iff this call made the change, so a
    /// caller holding a stale read — a cancel that lost to a send, a failure
    /// recorded after the row went `final` — cannot overwrite a newer state.
    pub async fn transition_submission(
        &self,
        id: &str,
        from: &str,
        to: &str,
    ) -> Result<bool, StoreError> {
        let affected =
            q("UPDATE submissions SET undo_status = ?2 WHERE id = ?1 AND undo_status = ?3")
                .bind(id)
                .bind(to)
                .bind(from)
                .execute(&self.backend)
                .await?;
        Ok(affected == 1)
    }

    /// Durably own one attempt before any message bytes leave the process.
    /// The expected scheduling snapshot prevents stale cancellation/release reads
    /// from authorizing a send. Orphaned claims are deliberately never retried.
    pub async fn claim_submission_attempt(
        &self,
        row: &SubmissionRow,
        on_success: Option<&str>,
        next_attempt_at: Option<&str>,
        claim: &str,
    ) -> Result<bool, StoreError> {
        let affected = q("UPDATE submissions SET undo_status = ?2
            WHERE id = ?1 AND account_id = ?3 AND email_id = ?4
              AND undo_status = 'pending' AND hold IS NULL
              AND (send_at = ?5 OR (send_at IS NULL AND ?5 IS NULL))
              AND hold_seconds = ?6 AND created_at = ?7
              AND (on_success = ?8 OR (on_success IS NULL AND ?8 IS NULL))
              AND (next_attempt_at = ?9 OR (next_attempt_at IS NULL AND ?9 IS NULL))")
        .bind(&row.id)
        .bind(claim)
        .bind(&row.account_id)
        .bind(&row.email_id)
        .bind(row.send_at.as_deref())
        .bind(row.hold_seconds as i64)
        .bind(&row.created_at)
        .bind(on_success)
        .bind(next_attempt_at)
        .execute(&self.backend)
        .await?;
        Ok(affected == 1)
    }

    /// Only the owner of this exact attempt may record its result.
    pub async fn finish_submission_attempt(
        &self,
        id: &str,
        claim: &str,
        error: &str,
        next_attempt_at: Option<&str>,
        status: &str,
    ) -> Result<bool, StoreError> {
        let affected = q("UPDATE submissions SET attempts = attempts + 1,
            last_error = ?3, next_attempt_at = ?4, undo_status = ?5
            WHERE id = ?1 AND undo_status = ?2")
        .bind(id)
        .bind(claim)
        .bind(error)
        .bind(next_attempt_at)
        .bind(status)
        .execute(&self.backend)
        .await?;
        Ok(affected == 1)
    }

    /// Persist confirmed SMTP acceptance only for the exact durable attempt.
    pub async fn accept_submission_attempt(
        &self,
        id: &str,
        claim: &str,
    ) -> Result<bool, StoreError> {
        let affected = q("UPDATE submissions SET undo_status = 'final',
            last_error = NULL, next_attempt_at = NULL WHERE id = ?1 AND undo_status = ?2")
        .bind(id)
        .bind(claim)
        .execute(&self.backend)
        .await?;
        Ok(affected == 1)
    }

    /// Record that SMTP accepted the submission's message: `final`, from
    /// whatever state the row is in, with any earlier retry error and backoff
    /// cleared.
    ///
    /// This is the one transition that is deliberately NOT compare-and-set. Once
    /// the message has been delivered the row must say so, even if a cancel
    /// landed while SMTP was in flight — a row left `pending` is picked up and
    /// sent again, and a row left `canceled` tells the user a delivered message
    /// was not sent. The engine calls it before filing the Sent copy.
    pub async fn mark_submission_sent(&self, id: &str) -> Result<(), StoreError> {
        q("UPDATE submissions SET undo_status = 'final', last_error = NULL, next_attempt_at = NULL
           WHERE id = ?1")
        .bind(id)
        .execute(&self.backend)
        .await?;
        Ok(())
    }

    /// Record a failure that happened AFTER delivery (filing the Sent copy) on a
    /// `final` row, for the Outbox. Never changes the status.
    pub async fn record_submission_filing_error(
        &self,
        id: &str,
        error: &str,
    ) -> Result<(), StoreError> {
        q("UPDATE submissions SET last_error = ?2 WHERE id = ?1 AND undo_status = 'final'")
            .bind(id)
            .bind(error)
            .execute(&self.backend)
            .await?;
        Ok(())
    }

    /// Record a dispatch attempt in which SMTP accepted nothing: bump
    /// `attempts`, store the error, and either schedule the next attempt
    /// (`status = "pending"`, `next_attempt_at` set) or end the submission
    /// (`status = "failed"`). Applies only while the row is still `pending`, so a
    /// row that was canceled or sent meanwhile is left alone. Returns `true` iff
    /// the row was updated.
    pub async fn record_submission_failure(
        &self,
        id: &str,
        error: &str,
        next_attempt_at: Option<&str>,
        status: &str,
    ) -> Result<bool, StoreError> {
        let affected = q("UPDATE submissions
             SET attempts = attempts + 1, last_error = ?2, next_attempt_at = ?3, undo_status = ?4
             WHERE id = ?1 AND undo_status = 'pending'")
        .bind(id)
        .bind(error)
        .bind(next_attempt_at)
        .bind(status)
        .execute(&self.backend)
        .await?;
        Ok(affected == 1)
    }

    /// A submission's retry bookkeeping, or `None` for an unknown id.
    pub async fn get_submission_attempts(
        &self,
        id: &str,
    ) -> Result<Option<SubmissionAttempts>, StoreError> {
        let row = q("SELECT attempts, last_error, next_attempt_at FROM submissions WHERE id = ?1")
            .bind(id)
            .fetch_optional(&self.backend)
            .await?;
        Ok(row.as_ref().map(attempts_from_row))
    }

    /// Retry bookkeeping for every submission of an account, keyed by id (the
    /// Outbox read, alongside [`Store::list_submissions`]).
    pub async fn list_submission_attempts(
        &self,
        account_id: &str,
    ) -> Result<HashMap<String, SubmissionAttempts>, StoreError> {
        let rows = q(
            "SELECT id, attempts, last_error, next_attempt_at FROM submissions WHERE account_id = ?1",
        )
        .bind(account_id)
        .fetch_all(&self.backend)
        .await?;
        Ok(rows
            .iter()
            .map(|r| (r.get_string("id"), attempts_from_row(r)))
            .collect())
    }

    /// Every still-`pending` submission across all accounts (the dispatcher
    /// scan). Held rows are included: `pending` is the status, and whether a row
    /// may be sent is [`Store::get_submission_hold`]'s answer, not this one's.
    pub async fn pending_submissions(&self) -> Result<Vec<SubmissionRow>, StoreError> {
        let rows = q(
            "SELECT id, account_id, email_id, identity_id, send_at, undo_status, hold_seconds, created_at
             FROM submissions WHERE undo_status = 'pending' ORDER BY created_at ASC",
        )
        .fetch_all(&self.backend)
        .await?;
        Ok(rows.iter().map(submission_from_row).collect())
    }

    // ---- identities --------------------------------------------------------

    /// Insert or replace a sending identity.
    pub async fn upsert_identity(&self, i: &IdentityRow) -> Result<(), StoreError> {
        let affected = q(
            "INSERT INTO identities
                 (id, account_id, name, email, reply_to, signature_html, signature_text, signature_name, sent_mailbox_id, source, organization, auto_bcc, pgp_key_id, reply_signature_name)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)
             ON CONFLICT(id) DO UPDATE SET
                 name = excluded.name, email = excluded.email, reply_to = excluded.reply_to,
                 signature_html = excluded.signature_html, signature_text = excluded.signature_text,
                 signature_name = excluded.signature_name, organization = excluded.organization, auto_bcc = excluded.auto_bcc, pgp_key_id = excluded.pgp_key_id, reply_signature_name = excluded.reply_signature_name,
                 sent_mailbox_id = excluded.sent_mailbox_id, source = excluded.source
             WHERE identities.account_id = excluded.account_id",
        )
        .bind(&i.id)
        .bind(&i.account_id)
        .bind(&i.name)
        .bind(&i.email)
        .bind(i.reply_to.as_deref())
        .bind(i.signature_html.as_deref())
        .bind(i.signature_text.as_deref())
        .bind(i.signature_name.as_deref())
        .bind(i.sent_mailbox_id.as_deref())
        .bind(&i.source)
        .bind(i.organization.as_deref())
        .bind(i.auto_bcc.as_deref())
        .bind(i.pgp_key_id.as_deref())
        .bind(i.reply_signature_name.as_deref())
        .execute(&self.backend)
        .await?;
        if affected == 0 {
            return Err(StoreError::NotFound);
        }
        Ok(())
    }

    /// List an account's sending identities.
    pub async fn list_identities(&self, account_id: &str) -> Result<Vec<IdentityRow>, StoreError> {
        let rows = q(
            "SELECT id, account_id, name, email, reply_to, signature_html, signature_text, signature_name, sent_mailbox_id, source, organization, auto_bcc, pgp_key_id, reply_signature_name
             FROM identities WHERE account_id = ?1 ORDER BY source, email",
        )
        .bind(account_id)
        .fetch_all(&self.backend)
        .await?;
        Ok(rows.iter().map(identity_from_row).collect())
    }

    /// Fetch one identity by id.
    pub async fn get_identity(&self, id: &str) -> Result<Option<IdentityRow>, StoreError> {
        let row = q(
            "SELECT id, account_id, name, email, reply_to, signature_html, signature_text, signature_name, sent_mailbox_id, source, organization, auto_bcc, pgp_key_id, reply_signature_name
             FROM identities WHERE id = ?1",
        )
        .bind(id)
        .fetch_optional(&self.backend)
        .await?;
        Ok(row.as_ref().map(identity_from_row))
    }

    /// Delete a sending identity only under its current account owner.
    pub async fn delete_identity(&self, account_id: &str, id: &str) -> Result<bool, StoreError> {
        let affected = q("DELETE FROM identities WHERE id = ?1 AND account_id = ?2")
            .bind(id)
            .bind(account_id)
            .execute(&self.backend)
            .await?;
        Ok(affected == 1)
    }

    // ---- changes -----------------------------------------------------------

    /// Append one change and return the new per-`(account,type)` monotonic
    /// state.
    ///
    /// A single atomic `INSERT … SELECT MAX+1 … RETURNING` rather than a
    /// read-then-write transaction: under WAL the lone writer is serialized, so
    /// the next state is computed against the latest committed row and concurrent
    /// appends can't collide. Crucially this takes the write lock directly, so a
    /// contended caller waits out `busy_timeout` instead of failing with a
    /// `SQLITE_BUSY_SNAPSHOT` "database is locked" (which a deferred transaction
    /// that reads-then-upgrades cannot avoid, timeout or not).
    ///
    /// PostgreSQL has no single writer, so the same statement runs inside a
    /// transaction that first takes the per-account change-sequence lock (see
    /// [`append_changes`]).
    pub async fn record_change(
        &self,
        account_id: &str,
        kind: &str,
        stable_id: &str,
        op: &str,
    ) -> Result<u64, StoreError> {
        let now = chrono::Utc::now().to_rfc3339();
        let insert = q(match self.backend.dialect() {
            Dialect::Sqlite => "INSERT INTO changes (account_id, type, state, stable_id, op, at)
             VALUES (
                 ?1, ?2,
                 (SELECT COALESCE(MAX(state), 0) + 1 FROM (SELECT MAX(state) AS state FROM changes WHERE account_id=?1 AND type=?2 UNION ALL SELECT head_state AS state FROM change_log_checkpoint WHERE account_id=?1 AND type=?2) heads),
                 ?3, ?4, ?5
             )
             RETURNING state",
            // The state comes from the (account, type) head row (t121-e5).
            Dialect::Postgres => "WITH h AS (INSERT INTO change_heads (account_id, type, head) VALUES (?1, ?2, 1)
                   ON CONFLICT (account_id, type) DO UPDATE SET head = change_heads.head + 1 RETURNING head)
             INSERT INTO changes (account_id, type, state, stable_id, op, at)
             SELECT ?1, ?2, h.head, ?3, ?4, ?5 FROM h
             RETURNING state",
        })
        .bind(account_id)
        .bind(kind)
        .bind(stable_id)
        .bind(op)
        .bind(&now);
        let rows = append_changes(&self.backend, ChangeLog::Mail, account_id, insert).await?;
        Ok(rows
            .first()
            .map(|r| r.get_i64_idx(0) as u64)
            .unwrap_or_default())
    }

    /// Append **N change rows sharing ONE state**, returning that state (26.20
    /// t22-e1, for `t22-e3s`'s batched `Email/set`).
    ///
    /// This is the shape a batched write needs, and neither of the two obvious
    /// alternatives is correct:
    ///
    /// * **N calls to [`Store::record_change`]** give N rows at N states. The
    ///   state token then advances by the id count rather than by one, which is
    ///   what the batching was trying to stop.
    /// * **One row for the whole batch** gives one state bump but tells
    ///   `Email/changes` that **1** id changed when 500 did. Every other id stays
    ///   stale on an incrementally-syncing device or push subscriber until
    ///   something unrelated touches it — a silent, per-device correctness loss
    ///   that no server-side assertion would notice.
    ///
    /// N rows at one state has both properties, because `*/changes` selects rows
    /// with `state > since`: the diff reports all N ids, and the state advanced
    /// once. It also keeps [`Store::changes_since_limited`]'s cap meaningful —
    /// a batch is a bounded block of rows at a single state, not an unbounded
    /// run of states.
    ///
    /// Duplicate ids are collapsed (first occurrence wins): the same id twice at
    /// one state is noise to every consumer of the log.
    ///
    /// An empty slice records nothing and returns the **current** state — a batch
    /// that changed no message must not advance the token.
    ///
    /// Concurrency posture is [`Store::record_change`]'s: one statement that
    /// takes the write lock directly on SQLite, and the per-account
    /// change-sequence lock first on PostgreSQL (see [`append_changes`]),
    /// computing `MAX(state) + 1` against the latest committed row, so
    /// concurrent appends serialize rather than collide. The `MAX` is an
    /// aggregate in a `FROM` subquery, so it is evaluated **once** for the
    /// whole insert rather than per row — the test
    /// asserts that directly, since a per-row re-evaluation would silently
    /// restore the N-states behaviour this method exists to remove.
    pub async fn record_changes(
        &self,
        account_id: &str,
        kind: &str,
        stable_ids: &[String],
        op: &str,
    ) -> Result<u64, StoreError> {
        let mut seen = std::collections::HashSet::with_capacity(stable_ids.len());
        let ids: Vec<String> = stable_ids
            .iter()
            .filter(|id| seen.insert(id.as_str()))
            .cloned()
            .collect();
        if ids.is_empty() {
            return self.current_state(account_id, kind).await;
        }
        let insert = record_changes_insert(self.backend.dialect(), account_id, kind, &ids, op);
        let rows = append_changes(&self.backend, ChangeLog::Mail, account_id, insert).await?;
        // Every row carries the same state by construction; read it off the
        // first rather than trusting the caller's arithmetic.
        Ok(rows
            .first()
            .map(|r| r.get_i64_idx(0) as u64)
            .unwrap_or_default())
    }

    /// The current (max) state for an `(account, type)`, `0` if none yet.
    /// Read by key from the head row (t121-e5), which every change writer
    /// keeps at the newest state of the log (retention checkpoint included).
    pub async fn current_state(&self, account_id: &str, kind: &str) -> Result<u64, StoreError> {
        let n =
            q("SELECT COALESCE((SELECT head FROM change_heads WHERE account_id=?1 AND type=?2),0)")
                .bind(account_id)
                .bind(kind)
                .fetch_scalar_i64(&self.backend)
                .await?;
        Ok(n as u64)
    }

    /// Consistency audit of the head rows (t121-e5): every `(account, type)`
    /// whose head row differs from the newest state in the log and the
    /// retention checkpoint, as `(account, type, logged, head)`. Empty when
    /// every writer kept its head.
    pub async fn change_head_mismatches(
        &self,
    ) -> Result<Vec<(String, String, u64, u64)>, StoreError> {
        let rows = q("SELECT l.account_id, l.type, l.state AS logged, COALESCE(h.head, 0) AS head FROM (
                SELECT account_id, type, MAX(state) AS state FROM (
                    SELECT account_id, type, state FROM changes
                    UNION ALL SELECT account_id, type, head_state AS state FROM change_log_checkpoint
                ) x GROUP BY account_id, type
            ) l LEFT JOIN change_heads h ON h.account_id = l.account_id AND h.type = l.type
            WHERE COALESCE(h.head, 0) <> l.state
            UNION ALL
            SELECT h.account_id, h.type, 0 AS logged, h.head FROM change_heads h
            WHERE NOT EXISTS (SELECT 1 FROM changes c WHERE c.account_id = h.account_id AND c.type = h.type)
              AND NOT EXISTS (SELECT 1 FROM change_log_checkpoint k WHERE k.account_id = h.account_id AND k.type = h.type)")
            .fetch_all(&self.backend)
            .await?;
        Ok(rows
            .iter()
            .map(|r| {
                (
                    r.get_string("account_id"),
                    r.get_string("type"),
                    r.get_i64("logged").max(0) as u64,
                    r.get_i64("head").max(0) as u64,
                )
            })
            .collect())
    }

    /// Change rows strictly newer than `since`, oldest-first — **unbounded**.
    ///
    /// Retained for the callers that genuinely want the whole tail. Anything
    /// answering a client (`*/changes`, `*/queryChanges`) should use
    /// [`Store::changes_since_limited`] instead. Expired history returns
    /// [`StoreError::ChangeHistoryExpired`]; callers must refetch rather than
    /// treating a pruned tail as an empty delta.
    pub async fn changes_since(
        &self,
        account_id: &str,
        kind: &str,
        since: u64,
    ) -> Result<Vec<ChangeRow>, StoreError> {
        Ok(self
            .changes_since_limited(account_id, kind, since, i64::MAX - 1)
            .await?
            .0)
    }

    /// Change rows strictly newer than `since`, oldest-first, capped at `limit`,
    /// plus whether more exist beyond the cap (26.20 t22-e1).
    ///
    /// This is what a JMAP `maxChanges` needs to be honest: the cap has to reach
    /// **SQL**, or the server materialises the entire tail and then throws most
    /// of it away — which is what `Email/queryChanges` does today, at a measured
    /// 1 749 125 bytes of response against a 3 580-byte page. Capping the array
    /// after the fact bounds the *response* while leaving the *work* unbounded.
    ///
    /// The `bool` is computed by asking for one row more than `limit` and
    /// reporting whether it arrived, so a caller gets JMAP's `hasMoreChanges` (or
    /// the trigger for `cannotCalculateChanges`) without a second statement and
    /// without a `COUNT(*)` over the tail. The extra row is never returned.
    ///
    /// `limit` is clamped to at least 1 row of lookahead, so `limit: 0` — legal
    /// in JMAP — answers with an empty page and a truthful `has_more`, rather
    /// than claiming there is nothing left.
    pub async fn changes_since_limited(
        &self,
        account_id: &str,
        kind: &str,
        since: u64,
        limit: i64,
    ) -> Result<(Vec<ChangeRow>, bool), StoreError> {
        if since > i64::MAX as u64 {
            return Err(StoreError::ChangeHistoryExpired);
        }
        let want = limit.max(0);
        let rows = q("WITH boundary AS (
             SELECT COALESCE((SELECT pruned_through FROM change_log_checkpoint WHERE account_id=?1 AND type=?2),0) AS floor
             ), tail AS (
             SELECT state,stable_id,op FROM changes WHERE account_id=?1 AND type=?2 AND state>?3 ORDER BY state ASC
             LIMIT CASE WHEN ?3>=(SELECT floor FROM boundary) THEN ?4 ELSE 0 END
             ) SELECT b.floor,t.state,t.stable_id,t.op,CAST(CASE WHEN t.state IS NULL THEN 0 ELSE 1 END AS BIGINT) AS present
             FROM boundary b LEFT JOIN tail t ON b.floor<=?3 ORDER BY t.state ASC")
        .bind(account_id)
        .bind(kind)
        .bind(since as i64)
        .bind(want.saturating_add(1))
        .fetch_all(&self.backend)
        .await?;
        if rows
            .first()
            .is_some_and(|r| r.get_i64("floor") > since as i64)
        {
            return Err(StoreError::ChangeHistoryExpired);
        }
        let rows: Vec<_> = rows.iter().filter(|r| r.get_i64("present") != 0).collect();
        let has_more = rows.len() as i64 > want;
        Ok((
            rows.iter()
                .take(want as usize)
                .map(|r| ChangeRow {
                    state: r.get_i64("state") as u64,
                    stable_id: r.get_string("stable_id"),
                    op: r.get_string("op"),
                })
                .collect(),
            has_more,
        ))
    }
}

fn saved_search_from_row(r: &Row) -> SavedSearchRow {
    SavedSearchRow {
        id: r.get_string("id"),
        user: r.get_string("user"),
        name: r.get_string("name"),
        query_json: r.get_string("query_json"),
        as_folder: r.get_i64("as_folder") != 0,
    }
}

fn submission_from_row(r: &Row) -> SubmissionRow {
    SubmissionRow {
        id: r.get_string("id"),
        account_id: r.get_string("account_id"),
        email_id: r.get_string("email_id"),
        identity_id: r.get_opt_string("identity_id"),
        send_at: r.get_opt_string("send_at"),
        undo_status: r.get_string("undo_status"),
        hold_seconds: u32_col(r, "hold_seconds"),
        created_at: r.get_string("created_at"),
    }
}

fn hold_from_row(r: &Row) -> SubmissionHold {
    SubmissionHold {
        hold: r.get_opt_string("hold"),
        origin: r.get_opt_string("origin"),
        on_success: r.get_opt_string("on_success"),
    }
}

fn attempts_from_row(r: &Row) -> SubmissionAttempts {
    SubmissionAttempts {
        attempts: u32_col(r, "attempts"),
        last_error: r.get_opt_string("last_error"),
        next_attempt_at: r.get_opt_string("next_attempt_at"),
    }
}

fn identity_from_row(r: &Row) -> IdentityRow {
    IdentityRow {
        id: r.get_string("id"),
        account_id: r.get_string("account_id"),
        name: r.get_string("name"),
        email: r.get_string("email"),
        reply_to: r.get_opt_string("reply_to"),
        signature_html: r.get_opt_string("signature_html"),
        signature_text: r.get_opt_string("signature_text"),
        signature_name: r.get_opt_string("signature_name"),
        reply_signature_name: r.get_opt_string("reply_signature_name"),
        organization: r.get_opt_string("organization"),
        auto_bcc: r.get_opt_string("auto_bcc"),
        pgp_key_id: r.get_opt_string("pgp_key_id"),
        sent_mailbox_id: r.get_opt_string("sent_mailbox_id"),
        source: r.get_string("source"),
        ..Default::default()
    }
}

/// Which per-account change log an append belongs to, and so which
/// PostgreSQL advisory lock serializes its state allocation.
#[derive(Clone, Copy, Debug)]
pub(crate) enum ChangeLog {
    /// `changes` (Email/Mailbox/Thread/…): `hashtextextended(account, 719304)`,
    /// the key ingest, batch move/destroy and body GC already take
    /// (`lock_body_account`), so mail change rows from every path share one
    /// sequence lock.
    Mail,
    /// `pim_changes`: `hashtextextended(account, 719305)`.
    Pim,
    /// `crypto_changes`: `hashtextextended(account, 719306)`.
    Crypto,
}

/// Take `log`'s per-account sequence lock in `tx` (PostgreSQL; a no-op on
/// SQLite, whose `BEGIN IMMEDIATE` / single writer already serializes). Held
/// to commit.
pub(crate) async fn lock_change_log(
    tx: &mut crate::backend::Tx,
    log: ChangeLog,
    account_id: &str,
) -> Result<(), StoreError> {
    match log {
        ChangeLog::Mail => {
            crate::background_maintenance::lock_body_account(tx, account_id).await?;
        }
        ChangeLog::Pim | ChangeLog::Crypto if matches!(tx, crate::backend::Tx::Postgres(_)) => {
            let sql = match log {
                ChangeLog::Pim => "SELECT pg_advisory_xact_lock(hashtextextended(?1,719305))",
                _ => "SELECT pg_advisory_xact_lock(hashtextextended(?1,719306))",
            };
            q(sql).bind(account_id).execute_tx(tx).await?;
        }
        ChangeLog::Pim | ChangeLog::Crypto => {}
    }
    Ok(())
}

/// One change row at the next state of `(account_id, kind)`, `RETURNING
/// state`. The caller holds the change-log serialisation (SQLite single
/// writer; PostgreSQL `lock_change_log` / lock_body_account). PostgreSQL
/// allocates from the head row; SQLite reads `MAX(state)+1` and its trigger
/// moves the head row (t121-e5).
pub(crate) fn record_change_row(
    dialect: Dialect,
    account_id: &str,
    kind: &str,
    stable_id: &str,
    op: &str,
    at: &str,
) -> crate::backend::Sql {
    let sql = match dialect {
        Dialect::Sqlite => "INSERT INTO changes(account_id,type,state,stable_id,op,at)
               VALUES(?1,?2,(SELECT COALESCE(MAX(state),0)+1 FROM (
                 SELECT MAX(state) AS state FROM changes WHERE account_id=?1 AND type=?2
                 UNION ALL SELECT head_state AS state FROM change_log_checkpoint WHERE account_id=?1 AND type=?2
               ) heads),?3,?4,?5) RETURNING state",
        Dialect::Postgres => "WITH h AS (INSERT INTO change_heads (account_id, type, head) VALUES (?1, ?2, 1)
                   ON CONFLICT (account_id, type) DO UPDATE SET head = change_heads.head + 1 RETURNING head)
               INSERT INTO changes(account_id,type,state,stable_id,op,at)
               SELECT ?1, ?2, h.head, ?3, ?4, ?5 FROM h RETURNING state",
    };
    q(sql)
        .bind(account_id)
        .bind(kind)
        .bind(stable_id)
        .bind(op)
        .bind(at)
}

/// The `record_changes` INSERT: N rows at ONE new state (`MAX+1` evaluated
/// once), `RETURNING state`. The caller holds the change-log serialisation
/// (SQLite single writer; PostgreSQL `lock_change_log` / lock_body_account).
pub(crate) fn record_changes_insert(
    dialect: Dialect,
    account_id: &str,
    kind: &str,
    ids: &[String],
    op: &str,
) -> crate::backend::Sql {
    let now = chrono::Utc::now().to_rfc3339();
    let sql = match dialect {
            Dialect::Sqlite => {
                "INSERT INTO changes (account_id, type, state, stable_id, op, at)
                 SELECT ?1, ?2, s.next, j.value, ?4, ?5
                 FROM (SELECT COALESCE(MAX(state), 0) + 1 AS next FROM (
                       SELECT MAX(state) AS state FROM changes WHERE account_id=?1 AND type=?2
                       UNION ALL SELECT head_state AS state FROM change_log_checkpoint WHERE account_id=?1 AND type=?2
                       ) heads) s,
                      json_each(?3) j
                 RETURNING state"
            }
            // One allocation from the head row for the whole batch (the CTE
            // runs once), N rows at that state (t121-e5).
            Dialect::Postgres => {
                "WITH h AS (INSERT INTO change_heads (account_id, type, head) VALUES (?1, ?2, 1)
                       ON CONFLICT (account_id, type) DO UPDATE SET head = change_heads.head + 1 RETURNING head)
                 INSERT INTO changes (account_id, type, state, stable_id, op, at)
                 SELECT ?1, ?2, h.head, j.value, ?4, ?5
                 FROM h, json_array_elements_text(?3::json) j
                 RETURNING state"
            }
        };

    q(sql)
        .bind(account_id)
        .bind(kind)
        .bind(id_list_json(ids))
        .bind(op)
        .bind(&now)
}

/// Run a change-log `INSERT … MAX(state)+1 … RETURNING state` so concurrent
/// writers for one account get distinct states that become visible in order.
///
/// SQLite: the statement runs on its own; the single writer serializes it.
///
/// PostgreSQL (READ COMMITTED, no unique index on `(account_id, type, state)`):
/// two concurrent statements can read the same `MAX(state)`, and a statement
/// that computed a lower state can commit after one that computed a higher
/// state, so a client already synced past it misses the row (t54). The insert
/// therefore runs in a transaction that first takes the log's per-account
/// `pg_advisory_xact_lock` ([`lock_change_log`]) and holds it to commit. The
/// lock is taken in a separate statement, so the INSERT's snapshot is taken
/// after the previous holder committed.
///
/// Lock order: the one advisory lock, then the insert (its FK takes
/// `FOR KEY SHARE` on the account row). For [`ChangeLog::Mail`] that is the
/// order ingest and the mailbox paths use (advisory, account, mailbox rows),
/// so they cannot deadlock. The PIM and crypto keys are taken by nothing else
/// and never together with another advisory lock. Callers must not hold the
/// same key in another open transaction while calling this.
pub(crate) async fn append_changes(
    backend: &crate::backend::Backend,
    log: ChangeLog,
    account_id: &str,
    insert: crate::backend::Sql,
) -> Result<Vec<Row>, StoreError> {
    match backend.dialect() {
        // MW_SQLITE_WRITER=group: the append is one job of the group writer, so
        // it shares a commit with other writes. The writer runs jobs one after
        // another, so `MAX(state) + 1` still sees every earlier append.
        Dialect::Sqlite if backend.groups_writes() => {
            crate::backend::write_job!(backend, crate::backend::WriteLane::Normal, |tx| async {
                Ok::<_, StoreError>(insert.clone().fetch_all_tx(tx).await?)
            })
        }
        Dialect::Sqlite => Ok(insert.fetch_all(backend).await?),
        Dialect::Postgres => {
            let mut tx = backend.begin().await?;
            lock_change_log(&mut tx, log, account_id).await?;
            let rows = insert.fetch_all_tx(&mut tx).await?;
            tx.commit().await?;
            Ok(rows)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        AccountKind, Credentials, MailboxUpsert, MessageUpsert, NewAccount, ServerKey, Store,
    };

    async fn store() -> Store {
        Store::open_in_memory(ServerKey::generate()).await.unwrap()
    }

    async fn seed_msg(s: &Store) -> (String, String, String) {
        // A username unique to this call: 0028 (t24-e6) makes the account identity
        // unique, and the Postgres legs reuse one database across tests and runs.
        let username = format!("u-{}", crate::seal::random_token());
        let account_id = s
            .create_account(
                &NewAccount {
                    kind: AccountKind::Imap,
                    host: "h",
                    port: 993,
                    tls: "implicit",
                    username: &username,
                    sync_policy_json: "{}",
                },
                &Credentials {
                    username: username.clone(),
                    password: "p".into(),
                },
            )
            .await
            .unwrap();
        // The 0002 columns only: `seed_pre_0029` runs this on a pre-0029
        // schema, where later mailbox columns (0122) do not exist yet.
        let mailbox_id = crate::seal::random_token();
        q("INSERT INTO mailboxes (id, account_id, name, role, uidvalidity, uidnext, highestmodseq, total, unread)
           VALUES (?1, ?2, 'INBOX', 'inbox', 100, 1, 0, 0, 0)")
            .bind(mailbox_id.as_str())
            .bind(account_id.as_str())
            .execute(&s.backend)
            .await
            .unwrap();
        let sid = s
            .upsert_message(&MessageUpsert {
                account_id: &account_id,
                mailbox_id: &mailbox_id,
                uid: 5,
                uidvalidity: 100,
                message_id: Some("<a@x>"),
                thread_id: None,
                internaldate: Some("2026-07-01T10:00:00Z"),
                size: 10,
                flags_json: "[]",
                envelope: None,
                blob_ref: None,
            })
            .await
            .unwrap();
        (account_id, mailbox_id, sid)
    }

    #[tokio::test]
    async fn message_meta_round_trip_and_snooze_due() {
        let s = store().await;
        let (_a, _m, sid) = seed_msg(&s).await;
        assert_eq!(s.get_message_meta(&sid).await.unwrap(), None);
        s.upsert_message_meta(
            &sid,
            &StoredMeta {
                pinned: true,
                snoozed_until: Some("2020-01-01T00:00:00Z".into()),
                follow_up_at: None,
            },
        )
        .await
        .unwrap();
        let m = s.get_message_meta(&sid).await.unwrap().unwrap();
        assert!(m.pinned);
        // A past snooze time is due; a future one is not.
        assert_eq!(
            s.due_snoozed("2026-07-11T00:00:00Z").await.unwrap().len(),
            1
        );
        s.upsert_message_meta(
            &sid,
            &StoredMeta {
                pinned: true,
                snoozed_until: Some("2999-01-01T00:00:00Z".into()),
                follow_up_at: None,
            },
        )
        .await
        .unwrap();
        assert_eq!(
            s.due_snoozed("2026-07-11T00:00:00Z").await.unwrap().len(),
            0
        );
    }

    /// 26.20 t22-e1. Same contract as [`Store::get_messages`]: the batch form is
    /// the loop **as a sequence**. Metadata is the getter where the hole is the
    /// normal case — most messages are never pinned or snoozed — so a batch
    /// method that returned only the rows it found would misalign every result
    /// after the first unpinned message.
    #[tokio::test]
    async fn get_message_metas_equals_the_loop_as_a_sequence() {
        let s = store().await;
        let (account_id, mailbox_id, first) = seed_msg(&s).await;

        let mut ids = vec![first.clone()];
        for uid in 6..=8u32 {
            ids.push(
                s.upsert_message(&MessageUpsert {
                    account_id: &account_id,
                    mailbox_id: &mailbox_id,
                    uid,
                    uidvalidity: 100,
                    message_id: Some("<m@x>"),
                    thread_id: None,
                    internaldate: Some(&format!("2026-07-0{uid}T10:00:00Z")),
                    size: 10,
                    flags_json: "[]",
                    envelope: None,
                    blob_ref: None,
                })
                .await
                .unwrap(),
            );
        }
        // Only two of the four carry metadata.
        s.upsert_message_meta(
            &ids[1],
            &StoredMeta {
                pinned: true,
                ..Default::default()
            },
        )
        .await
        .unwrap();
        s.upsert_message_meta(
            &ids[3],
            &StoredMeta {
                pinned: false,
                snoozed_until: Some("2027-01-01T00:00:00Z".into()),
                follow_up_at: None,
            },
        )
        .await
        .unwrap();

        let asked: Vec<String> = vec![
            ids[3].clone(),
            ids[0].clone(),
            "no-such-message".into(),
            ids[1].clone(),
            ids[3].clone(),
        ];
        let mut one_by_one = Vec::new();
        for id in &asked {
            one_by_one.push(s.get_message_meta(id).await.unwrap());
        }
        assert_eq!(s.get_message_metas(&asked).await.unwrap(), one_by_one);

        let batch = s.get_message_metas(&asked).await.unwrap();
        assert_eq!(
            batch[0].as_ref().unwrap().snoozed_until.as_deref(),
            Some("2027-01-01T00:00:00Z")
        );
        assert_eq!(batch[1], None, "a message with no metadata row is a hole");
        assert_eq!(batch[2], None, "so is an id that names no message");
        assert!(batch[3].as_ref().unwrap().pinned);
        assert_eq!(batch[4], batch[0], "a repeated id repeats its answer");

        assert!(s.get_message_metas(&[]).await.unwrap().is_empty());
    }

    /// 26.20 t22-e1. `maxChanges` is only honest if the cap reaches SQL; this
    /// pins the store half of that — the page is capped, `has_more` is truthful
    /// on both sides of the boundary, and the lookahead row never leaks into the
    /// result.
    /// 26.20 t22-e1. The property `record_changes` exists for: **N rows, ONE
    /// state**. Both halves are load-bearing and each has an obvious wrong
    /// implementation that the other half catches — N calls to `record_change`
    /// pass the row count and fail the state count; a single summary row passes
    /// the state count and fails the row count.
    #[tokio::test]
    async fn record_changes_writes_n_rows_at_one_state() {
        assert_batched_change_log(&store().await).await;
    }

    /// The Postgres half. The statement is an `INSERT … SELECT` whose state comes
    /// from an aggregate over the table being inserted into, and whether that
    /// aggregate is evaluated once or per row is an engine decision, not a
    /// portable guarantee — so "one state" has to be asserted on the backend that
    /// will actually run it. Env-gated exactly like the `cache.rs` legs.
    #[tokio::test]
    async fn postgres_record_changes_writes_n_rows_at_one_state() {
        // This site used to resolve the DSN inline and report through `eprintln!`,
        // which libtest captures for a passing test — so the one leg that most
        // needed saying it did not run was the one that said nothing at all. It now
        // uses the module's `pg_dsn` (byte-identical variable order) and `skip`.
        let Some(dsn) = pg_dsn() else {
            skip("t22-e1 record_changes: Postgres path");
            return;
        };
        let s = crate::Store::open_postgres(&dsn, crate::ServerKey::generate())
            .await
            .expect("DATABASE_URL_PG is set but Postgres is not reachable");
        assert_batched_change_log(&s).await;
    }

    async fn assert_batched_change_log(s: &Store) {
        let (account_id, _m, _sid) = seed_msg(s).await;

        // A prior single change, so "one more state" is a real increment rather
        // than the first one.
        assert_eq!(
            s.record_change(&account_id, "Email", "e0", "created")
                .await
                .unwrap(),
            1
        );

        let ids: Vec<String> = (0..500).map(|i| format!("e{i}")).collect();
        let state = s
            .record_changes(&account_id, "Email", &ids, "updated")
            .await
            .unwrap();
        assert_eq!(state, 2, "the whole batch advances the token exactly once");
        assert_eq!(s.current_state(&account_id, "Email").await.unwrap(), 2);

        // …and the diff reports every id, not one summary row. This is the half
        // that an incrementally-syncing device depends on.
        let diff = s.changes_since(&account_id, "Email", 1).await.unwrap();
        assert_eq!(diff.len(), 500);
        assert!(
            diff.iter().all(|c| c.state == 2),
            "the aggregate that computes the state must be evaluated ONCE for the \
             insert, not per row — per row would restore the N-states behaviour"
        );
        assert!(diff.iter().all(|c| c.op == "updated"));
        let mut seen: Vec<&str> = diff.iter().map(|c| c.stable_id.as_str()).collect();
        seen.sort();
        seen.dedup();
        assert_eq!(seen.len(), 500, "every id appears, exactly once");

        // The cap still applies across a block of rows sharing one state.
        let (page, more) = s
            .changes_since_limited(&account_id, "Email", 1, 50)
            .await
            .unwrap();
        assert_eq!(page.len(), 50);
        assert!(more);

        // Duplicates collapse; the state still advances once.
        let dupes = vec!["dup".to_string(), "dup".to_string(), "other".to_string()];
        assert_eq!(
            s.record_changes(&account_id, "Email", &dupes, "created")
                .await
                .unwrap(),
            3
        );
        assert_eq!(
            s.changes_since(&account_id, "Email", 2)
                .await
                .unwrap()
                .len(),
            2
        );

        // An empty batch changed nothing, so it must not move the token.
        assert_eq!(
            s.record_changes(&account_id, "Email", &[], "updated")
                .await
                .unwrap(),
            3
        );
        assert_eq!(s.current_state(&account_id, "Email").await.unwrap(), 3);

        // A different type keeps its own counter, as with `record_change`.
        assert_eq!(
            s.record_changes(&account_id, "Mailbox", &ids, "updated")
                .await
                .unwrap(),
            1
        );
    }

    #[tokio::test]
    async fn changes_since_limited_caps_the_page_and_reports_more() {
        let s = store().await;
        let (account_id, _m, _sid) = seed_msg(&s).await;
        for i in 0..10 {
            s.record_change(&account_id, "Email", &format!("e{i}"), "created")
                .await
                .unwrap();
        }

        let (page, more) = s
            .changes_since_limited(&account_id, "Email", 0, 4)
            .await
            .unwrap();
        assert_eq!(
            page.len(),
            4,
            "the cap is the page size, lookahead excluded"
        );
        assert_eq!(page[0].state, 1);
        assert_eq!(page[3].state, 4);
        assert!(more);

        // Exactly at the boundary there is nothing more, and one row short of it
        // there is — the off-by-one `hasMoreChanges` gets wrong.
        let (page, more) = s
            .changes_since_limited(&account_id, "Email", 0, 10)
            .await
            .unwrap();
        assert_eq!(page.len(), 10);
        assert!(!more);
        let (page, more) = s
            .changes_since_limited(&account_id, "Email", 0, 9)
            .await
            .unwrap();
        assert_eq!(page.len(), 9);
        assert!(more);

        // `since` still means "strictly newer than", and the cap applies to what
        // is left.
        let (page, more) = s
            .changes_since_limited(&account_id, "Email", 8, 4)
            .await
            .unwrap();
        assert_eq!(
            page.iter().map(|c| c.state).collect::<Vec<_>>(),
            vec![9, 10]
        );
        assert!(!more);

        // A zero cap is legal and must not claim the tail is empty.
        let (page, more) = s
            .changes_since_limited(&account_id, "Email", 0, 0)
            .await
            .unwrap();
        assert!(page.is_empty());
        assert!(
            more,
            "there are ten rows waiting — saying otherwise loses them"
        );

        // And the unbounded method still returns everything, unchanged.
        assert_eq!(
            s.changes_since(&account_id, "Email", 0)
                .await
                .unwrap()
                .len(),
            10
        );
    }

    #[tokio::test]
    async fn meta_cascades_on_message_delete() {
        let s = store().await;
        let (_a, _m, sid) = seed_msg(&s).await;
        s.upsert_message_meta(
            &sid,
            &StoredMeta {
                pinned: true,
                ..Default::default()
            },
        )
        .await
        .unwrap();
        s.delete_message(&sid).await.unwrap();
        assert_eq!(s.get_message_meta(&sid).await.unwrap(), None);
    }

    #[tokio::test]
    async fn relocate_preserves_stable_id_and_meta() {
        let s = store().await;
        let (account_id, _m, sid) = seed_msg(&s).await;
        s.upsert_message_meta(
            &sid,
            &StoredMeta {
                pinned: true,
                ..Default::default()
            },
        )
        .await
        .unwrap();
        let dest = s
            .upsert_mailbox(&MailboxUpsert {
                account_id: &account_id,
                name: "Archive",
                role: Some("archive"),
                uidvalidity: 100,
                uidnext: 1,
                highestmodseq: 0,
                total: 0,
                unread: 0,
                parent_id: None,
            })
            .await
            .unwrap();
        s.relocate_message(&sid, &dest, 42, 100).await.unwrap();
        let loc = s.message_location(&sid).await.unwrap().unwrap();
        assert_eq!((loc.mailbox_id.as_str(), loc.uid), (dest.as_str(), 42));
        // Meta keyed on stable_id survived the move.
        assert!(s.get_message_meta(&sid).await.unwrap().unwrap().pinned);
        assert!(matches!(
            s.relocate_message("nope", &dest, 1, 100).await,
            Err(StoreError::NotFound)
        ));
    }

    #[tokio::test]
    async fn submissions_lifecycle() {
        let s = store().await;
        let (account_id, _m, sid) = seed_msg(&s).await;
        s.insert_submission(&SubmissionRow {
            id: "sub1".into(),
            account_id: account_id.clone(),
            email_id: sid,
            identity_id: None,
            send_at: None,
            undo_status: "pending".into(),
            hold_seconds: 10,
            created_at: "2026-07-01T10:00:00Z".into(),
        })
        .await
        .unwrap();
        assert_eq!(s.pending_submissions().await.unwrap().len(), 1);
        assert_eq!(s.list_submissions(&account_id).await.unwrap().len(), 1);
        assert!(
            s.transition_submission("sub1", "pending", "canceled")
                .await
                .unwrap()
        );
        assert_eq!(s.pending_submissions().await.unwrap().len(), 0);
        assert_eq!(
            s.get_submission("sub1").await.unwrap().unwrap().undo_status,
            "canceled"
        );
    }

    /// 26.20 t24-e7 (B3). The retry bookkeeping and the compare-and-set
    /// transitions, on whichever backend `s` is.
    async fn assert_submission_state_machine(s: &Store) {
        let (account_id, _m, sid) = seed_msg(s).await;
        // Ids unique to this run: the Postgres leg shares a database with other
        // tests and with earlier runs.
        let retry = format!("retry-{account_id}");
        let dead = format!("dead-{account_id}");
        let raced = format!("raced-{account_id}");
        let mine = |rows: Vec<SubmissionRow>| {
            rows.into_iter()
                .filter(|r| r.account_id == account_id)
                .count()
        };
        let enqueue = |id: &str| SubmissionRow {
            id: id.to_string(),
            account_id: account_id.clone(),
            email_id: sid.clone(),
            identity_id: None,
            send_at: None,
            undo_status: "pending".into(),
            hold_seconds: 10,
            created_at: "2026-07-01T10:00:00Z".into(),
        };

        // A new row has no attempts.
        s.insert_submission(&enqueue(&retry)).await.unwrap();
        assert_eq!(
            s.get_submission_attempts(&retry).await.unwrap().unwrap(),
            SubmissionAttempts::default()
        );

        // A failed attempt counts, keeps the error and the backoff, stays pending.
        assert!(
            s.record_submission_failure(
                &retry,
                "transport error",
                Some("2026-07-01T10:00:30Z"),
                "pending"
            )
            .await
            .unwrap()
        );
        let a = s.get_submission_attempts(&retry).await.unwrap().unwrap();
        assert_eq!(a.attempts, 1);
        assert_eq!(a.last_error.as_deref(), Some("transport error"));
        assert_eq!(a.next_attempt_at.as_deref(), Some("2026-07-01T10:00:30Z"));
        assert_eq!(mine(s.pending_submissions().await.unwrap()), 1);
        assert_eq!(s.count_pending_submissions(&account_id).await.unwrap(), 1);

        // Delivery: final, error and backoff cleared, attempts kept as history.
        s.mark_submission_sent(&retry).await.unwrap();
        assert_eq!(s.count_pending_submissions(&account_id).await.unwrap(), 0);
        let a = s.get_submission_attempts(&retry).await.unwrap().unwrap();
        assert_eq!(
            a,
            SubmissionAttempts {
                attempts: 1,
                last_error: None,
                next_attempt_at: None
            }
        );
        assert_eq!(
            s.get_submission(&retry).await.unwrap().unwrap().undo_status,
            "final"
        );

        // Nothing stale can move a final row: not a cancel, not a late failure.
        assert!(
            !s.transition_submission(&retry, "pending", "canceled")
                .await
                .unwrap()
        );
        assert!(
            !s.record_submission_failure(&retry, "late", None, "failed")
                .await
                .unwrap()
        );
        assert_eq!(
            s.get_submission(&retry).await.unwrap().unwrap().undo_status,
            "final"
        );
        // A filing error is kept on the final row without changing its status.
        s.record_submission_filing_error(&retry, "sent, but filing failed")
            .await
            .unwrap();
        assert_eq!(
            s.get_submission_attempts(&retry)
                .await
                .unwrap()
                .unwrap()
                .last_error
                .as_deref(),
            Some("sent, but filing failed")
        );
        assert_eq!(
            s.get_submission(&retry).await.unwrap().unwrap().undo_status,
            "final"
        );

        // Terminal failure leaves the scan; a filing note cannot attach to it.
        s.insert_submission(&enqueue(&dead)).await.unwrap();
        assert!(
            s.record_submission_failure(&dead, "all recipients rejected", None, "failed")
                .await
                .unwrap()
        );
        s.record_submission_filing_error(&dead, "must not apply")
            .await
            .unwrap();
        assert_eq!(
            s.get_submission(&dead).await.unwrap().unwrap().undo_status,
            "failed"
        );
        assert_eq!(
            s.get_submission_attempts(&dead)
                .await
                .unwrap()
                .unwrap()
                .last_error
                .as_deref(),
            Some("all recipients rejected")
        );
        assert_eq!(mine(s.pending_submissions().await.unwrap()), 0);

        // Delivery wins over a cancel that landed while SMTP was in flight.
        s.insert_submission(&enqueue(&raced)).await.unwrap();
        assert!(
            s.transition_submission(&raced, "pending", "canceled")
                .await
                .unwrap()
        );
        s.mark_submission_sent(&raced).await.unwrap();
        assert_eq!(
            s.get_submission(&raced).await.unwrap().unwrap().undo_status,
            "final"
        );

        let all = s.list_submission_attempts(&account_id).await.unwrap();
        assert_eq!(all.len(), 3);
        assert_eq!(all[&retry].attempts, 1);
        assert_eq!(all[&dead].attempts, 1);
        assert_eq!(all[&raced].attempts, 0);
        assert!(s.get_submission_attempts("nope").await.unwrap().is_none());
    }

    /// 0031: a held row keeps its three columns, stays `pending`, and
    /// `release_submission` is what makes it due. On whichever backend `s` is.
    async fn assert_submission_hold(s: &Store) {
        let (account_id, _m, sid) = seed_msg(s).await;
        // Ids unique to this run: the Postgres leg shares a database.
        let held = format!("held-{account_id}");
        let plain = format!("plain-{account_id}");
        let row = |id: &str| SubmissionRow {
            id: id.to_string(),
            account_id: account_id.clone(),
            email_id: sid.clone(),
            identity_id: None,
            send_at: Some("2999-01-01T00:00:00Z".into()),
            undo_status: "pending".into(),
            hold_seconds: 30,
            created_at: "2026-07-01T10:00:00Z".into(),
        };
        let hold = SubmissionHold {
            hold: Some("manual".into()),
            origin: Some(r#"{"kind":"apiKey","name":"abcd"}"#.into()),
            on_success: Some(r#"{"update":{"keywords/$draft":null}}"#.into()),
        };
        s.insert_submission_with(
            &row(&held),
            hold.hold.as_deref(),
            hold.origin.as_deref(),
            hold.on_success.as_deref(),
        )
        .await
        .unwrap();
        s.insert_submission(&row(&plain)).await.unwrap();
        assert_eq!(s.count_pending_submissions(&account_id).await.unwrap(), 2);

        assert_eq!(
            s.get_submission_hold(&held).await.unwrap().unwrap(),
            hold,
            "the held row reads back what was written"
        );
        assert_eq!(
            s.get_submission_hold(&plain).await.unwrap().unwrap(),
            SubmissionHold::default(),
            "an ordinary enqueue has no hold, origin or onSuccess"
        );
        assert!(s.get_submission_hold("nope").await.unwrap().is_none());
        let all = s.list_submission_holds(&account_id).await.unwrap();
        assert_eq!(all.get(&held), Some(&hold));
        assert_eq!(all.get(&plain), Some(&SubmissionHold::default()));

        // A failure recorded against the held row gives it a backoff to clear.
        assert!(
            s.record_submission_failure(&held, "x", Some("2999-01-01T00:00:00Z"), "pending")
                .await
                .unwrap()
        );
        assert!(!s.release_submission_with_hold(&plain, true).await.unwrap());
        assert!(s.release_submission_with_hold(&held, true).await.unwrap());
        assert!(!s.release_submission_with_hold(&held, true).await.unwrap());
        let released = s.get_submission(&held).await.unwrap().unwrap();
        assert_eq!(
            (
                released.send_at,
                released.hold_seconds,
                released.undo_status.as_str()
            ),
            (None, 0, "pending"),
            "release clears the timers and leaves the status"
        );
        let after = s.get_submission_hold(&held).await.unwrap().unwrap();
        assert_eq!(after.hold, None, "release clears the hold");
        assert_eq!(after.origin, hold.origin, "release keeps the origin");
        assert_eq!(after.on_success, hold.on_success, "release keeps onSuccess");
        assert_eq!(
            s.get_submission_attempts(&held)
                .await
                .unwrap()
                .unwrap()
                .next_attempt_at,
            None,
            "release clears the backoff"
        );

        let row = s.get_submission(&held).await.unwrap().unwrap();
        assert!(
            s.set_submission_on_success(&row, hold.on_success.as_deref(), None)
                .await
                .unwrap()
        );
        assert_eq!(
            s.get_submission_hold(&held)
                .await
                .unwrap()
                .unwrap()
                .on_success,
            None
        );
        assert!(
            !s.set_submission_on_success(&row, hold.on_success.as_deref(), Some("{}"))
                .await
                .unwrap(),
            "stale filing instructions cannot overwrite newer instructions"
        );
        let claim = "sending:held-claim";
        assert!(
            s.claim_submission_attempt(&row, None, None, claim)
                .await
                .unwrap()
        );
        assert!(
            !s.record_submission_sent_copy(&row, "sending:other-claim", None, &sid, "{}")
                .await
                .unwrap(),
            "another send attempt cannot associate a copy"
        );
        assert!(s.accept_submission_attempt(&held, claim).await.unwrap());
        assert!(
            !s.set_submission_on_success(&row, None, Some("{}"))
                .await
                .unwrap(),
            "release cannot change a finalized submission's filing instructions"
        );
        assert!(
            !s.record_submission_sent_copy(&row, claim, None, "missing-copy", "{}")
                .await
                .unwrap(),
            "the copy must exist in the submission's account"
        );

        // Only a pending row can be released.
        assert!(
            s.transition_submission(&plain, "pending", "canceled")
                .await
                .unwrap()
        );
        assert!(!s.release_submission(&plain).await.unwrap());
        assert_eq!(
            s.get_submission(&plain).await.unwrap().unwrap().send_at,
            Some("2999-01-01T00:00:00Z".into()),
            "a refused release changes nothing"
        );
        assert!(!s.release_submission("nope").await.unwrap());
    }

    #[tokio::test]
    async fn submission_hold_and_release() {
        assert_submission_hold(&store().await).await;
    }

    #[tokio::test]
    async fn message_relations_only_link_confirmed_visible_copies_for_the_owner() {
        let s = store().await;
        let (account, mailbox, source) = seed_msg(&s).await;
        let (_, _, foreign_source) = seed_msg(&s).await;
        let sent = s
            .upsert_message(&MessageUpsert {
                account_id: &account,
                mailbox_id: &mailbox,
                uid: 6,
                uidvalidity: 100,
                message_id: Some("<sent@x>"),
                thread_id: None,
                internaldate: None,
                size: 12,
                flags_json: "[]",
                envelope: None,
                blob_ref: None,
            })
            .await
            .unwrap();
        let row = SubmissionRow {
            id: "relation-test".into(),
            account_id: account.clone(),
            email_id: sent.clone(),
            identity_id: None,
            send_at: None,
            undo_status: "pending".into(),
            hold_seconds: 30,
            created_at: "2026-07-01T10:00:00Z".into(),
        };
        s.insert_submission(&row).await.unwrap();
        let sources = serde_json::json!([[source, "forwarded"], [foreign_source, "forwarded"]]);
        let query = |source| s.related_sent_ids(&account, source, "forwarded", 100);
        let record =
            || s.record_message_relations(&account, &row.id, &sent, "sending:proof", &sources);
        record().await.unwrap();
        assert!(query(&source).await.unwrap().is_empty());
        assert!(
            s.claim_submission_attempt(&row, None, None, "sending:proof")
                .await
                .unwrap()
        );
        assert!(
            s.accept_submission_attempt(&row.id, "sending:proof")
                .await
                .unwrap()
        );
        record().await.unwrap();
        record().await.unwrap();
        assert_eq!(query(&source).await.unwrap(), vec![sent]);
        assert!(query(&foreign_source).await.unwrap().is_empty());
        assert!(
            s.related_sent_ids(&account, &source, "answered", 100)
                .await
                .unwrap()
                .is_empty()
        );
        q("UPDATE mailboxes SET role = 'trash' WHERE id = ?1")
            .bind(mailbox.as_str())
            .execute(&s.backend)
            .await
            .unwrap();
        assert!(query(&source).await.unwrap().is_empty());
    }

    /// The Postgres half, env-gated like the other legs in this module.
    #[tokio::test]
    async fn postgres_submission_hold_and_release() {
        let Some(dsn) = pg_dsn() else {
            skip("t28-e12 submission hold and release: Postgres path");
            return;
        };
        let s = crate::Store::open_postgres(&dsn, crate::ServerKey::generate())
            .await
            .expect("DATABASE_URL_PG is set but Postgres is not reachable");
        assert_submission_hold(&s).await;
    }

    async fn assert_durable_submission_claim(s: &Store) {
        let (account_id, _, email_id) = seed_msg(s).await;
        let row = SubmissionRow {
            id: format!("claim-{account_id}"),
            account_id,
            email_id,
            identity_id: None,
            send_at: None,
            undo_status: "pending".into(),
            hold_seconds: 0,
            created_at: "2026-07-01T10:00:00Z".into(),
        };
        s.insert_submission(&row).await.unwrap();
        let mut foreign = row.clone();
        foreign.account_id = "other-account".into();
        assert_eq!(
            s.count_pending_submissions(&foreign.account_id)
                .await
                .unwrap(),
            0
        );
        assert_eq!(
            s.count_pending_submissions(&row.account_id).await.unwrap(),
            1
        );
        assert!(
            !s.claim_submission_attempt(&foreign, None, None, "sending:foreign")
                .await
                .unwrap()
        );
        let mut stale = row.clone();
        stale.hold_seconds = 99;
        assert!(
            !s.claim_submission_attempt(&stale, None, None, "sending:stale")
                .await
                .unwrap()
        );
        assert!(
            !s.claim_submission_attempt(&row, Some("changed-envelope"), None, "sending:stale")
                .await
                .unwrap()
        );
        assert!(
            !s.claim_submission_attempt(&row, None, Some("2999-01-01T00:00:00Z"), "sending:stale")
                .await
                .unwrap()
        );
        let (a, b) = tokio::join!(
            s.claim_submission_attempt(&row, None, None, "sending:a"),
            s.claim_submission_attempt(&row, None, None, "sending:b"),
        );
        let a = a.unwrap();
        let b = b.unwrap();
        assert_ne!(a, b);
        let winner = if a { "sending:a" } else { "sending:b" };
        let loser = if a { "sending:b" } else { "sending:a" };
        assert_eq!(
            s.count_pending_submissions(&row.account_id).await.unwrap(),
            0
        );
        assert!(
            !s.pending_submissions()
                .await
                .unwrap()
                .iter()
                .any(|r| r.id == row.id)
        );
        assert!(
            !s.transition_submission(&row.id, "pending", "canceled")
                .await
                .unwrap()
        );
        assert!(
            !s.finish_submission_attempt(&row.id, loser, "stale", None, "failed")
                .await
                .unwrap()
        );
        assert!(
            s.finish_submission_attempt(
                &row.id,
                winner,
                "delivery status unknown",
                None,
                "uncertain"
            )
            .await
            .unwrap()
        );
        assert!(
            !s.claim_submission_attempt(&row, None, None, "sending:retry")
                .await
                .unwrap()
        );
        assert!(
            !s.pending_submissions()
                .await
                .unwrap()
                .iter()
                .any(|r| r.id == row.id)
        );
        assert_eq!(
            s.get_submission(&row.id)
                .await
                .unwrap()
                .unwrap()
                .undo_status,
            "uncertain"
        );
    }

    #[tokio::test]
    async fn durable_submission_claim() {
        assert_durable_submission_claim(&store().await).await;
    }

    #[tokio::test]
    async fn postgres_durable_submission_claim() {
        let Some(dsn) = pg_dsn() else {
            skip("durable SMTP claim: Postgres");
            return;
        };
        let s = Store::open_postgres(&dsn, crate::ServerKey::generate())
            .await
            .unwrap();
        assert_durable_submission_claim(&s).await;
    }

    #[tokio::test]
    async fn submission_state_machine() {
        assert_submission_state_machine(&store().await).await;
    }

    /// The Postgres half, env-gated like the other legs in this module.
    #[tokio::test]
    async fn postgres_submission_state_machine() {
        let Some(dsn) = pg_dsn() else {
            skip("t24-e7 submission state machine: Postgres path");
            return;
        };
        let s = crate::Store::open_postgres(&dsn, crate::ServerKey::generate())
            .await
            .expect("DATABASE_URL_PG is set but Postgres is not reachable");
        assert_submission_state_machine(&s).await;
    }

    fn pg_dsn() -> Option<String> {
        std::env::var("DATABASE_URL_PG")
            .ok()
            .or_else(|| std::env::var("MW_TEST_PG").ok())
            .filter(|s| !s.trim().is_empty())
    }

    /// A leg that did not run says so on the process's stderr handle, which libtest
    /// does not capture, so a gate log shows it without `--nocapture`.
    ///
    /// This used to be a local re-implementation of that convention. It now defers to
    /// `mw-test-gate`, which is the same code `mw-server/tests/common/gate.rs` runs,
    /// so these legs also honour `MW_REQUIRE_LIVE`: in a job that boots Postgres and
    /// names `DATABASE_URL_PG`, a skip here fails instead of passing quietly. The
    /// local copy could not do that, and it could not be replaced by a `#[path]`
    /// include either — that would put a file from outside this crate into its build
    /// and break `cargo package` for a crate that ships.
    ///
    /// `#[track_caller]` so the `SKIPPED` line names the leg's line, not this one.
    /// The reason names both gate variables because that is what `MW_REQUIRE_LIVE`'s
    /// list form matches against.
    #[track_caller]
    fn skip(what: &str) {
        mw_test_gate::skip(format!(
            "[mw-store] {what} (set DATABASE_URL_PG or MW_TEST_PG to a live postgres:16 \
             to run it). The SQLite path still asserted."
        ));
    }

    // ---- 0029 over a populated database -----------------------------------

    /// The migrator for one dialect, cut off before `version` — the schema an
    /// existing deployment has when it upgrades to the release that adds it.
    fn migrator_before(mut m: sqlx::migrate::Migrator, version: i64) -> sqlx::migrate::Migrator {
        m.migrations.to_mut().retain(|mig| mig.version < version);
        assert!(
            m.migrations.iter().all(|mig| mig.version < version) && !m.migrations.is_empty(),
            "the cut-off migrator holds only earlier migrations"
        );
        m
    }

    /// Rows written at the pre-0029 schema, with raw SQL so nothing in them can
    /// depend on the new columns. Placeholders are `?N`; `q` maps them per dialect.
    async fn seed_pre_0029(s: &Store) -> String {
        let (account_id, _m, sid) = seed_msg(s).await;
        for (id, status, hold) in [
            ("old-pending", "pending", 10_i64),
            ("old-final", "final", 0),
            ("old-canceled", "canceled", 3600),
        ] {
            q("INSERT INTO submissions
                 (id, account_id, email_id, identity_id, send_at, undo_status, hold_seconds, created_at)
               VALUES (?1, ?2, ?3, NULL, NULL, ?4, ?5, '2026-07-01T10:00:00Z')")
            .bind(id)
            .bind(account_id.as_str())
            .bind(sid.as_str())
            .bind(status)
            .bind(hold)
            .execute(&s.backend)
            .await
            .unwrap();
        }
        account_id
    }

    /// What must hold after 0029 has run over those rows: every row survives
    /// unchanged, with no attempts, no error and no backoff — so the pending one
    /// fires exactly as it did before the upgrade — and the new columns work.
    async fn assert_upgraded(s: &Store, account_id: &str) {
        let rows = s.list_submissions(account_id).await.unwrap();
        let mut got: Vec<(String, String, u32)> = rows
            .iter()
            .map(|r| (r.id.clone(), r.undo_status.clone(), r.hold_seconds))
            .collect();
        got.sort();
        assert_eq!(
            got,
            vec![
                ("old-canceled".into(), "canceled".into(), 3600),
                ("old-final".into(), "final".into(), 0),
                ("old-pending".into(), "pending".into(), 10),
            ]
        );
        let attempts = s.list_submission_attempts(account_id).await.unwrap();
        assert_eq!(attempts.len(), 3);
        assert!(
            attempts
                .values()
                .all(|a| *a == SubmissionAttempts::default()),
            "existing rows get the defaults: {attempts:?}"
        );
        let pending: Vec<String> = s
            .pending_submissions()
            .await
            .unwrap()
            .into_iter()
            .map(|r| r.id)
            .collect();
        assert_eq!(pending, vec!["old-pending".to_string()]);
        assert!(
            s.record_submission_failure(
                "old-pending",
                "x",
                Some("2026-07-01T10:01:00Z"),
                "pending"
            )
            .await
            .unwrap()
        );
        assert_eq!(
            s.get_submission_attempts("old-pending")
                .await
                .unwrap()
                .unwrap()
                .attempts,
            1
        );
    }

    /// SQLite: build the database at the pre-0029 schema, write rows, then open it
    /// the way the server does and let the full migrator bring it forward.
    #[tokio::test]
    async fn migration_0029_over_a_populated_sqlite_database() {
        let pool = sqlx::sqlite::SqlitePoolOptions::new()
            .max_connections(1)
            .connect("sqlite::memory:")
            .await
            .unwrap();
        migrator_before(sqlx::migrate!("./migrations"), 29)
            .run(&pool)
            .await
            .unwrap();
        let before = crate::Store {
            backend: crate::backend::Backend::Sqlite(pool.clone().into()),
            key: ServerKey::from_bytes(&[9u8; 32]).unwrap(),
            cache_id: uuid::Uuid::new_v4(),
            background_database: Default::default(),
            uploads: crate::upload::fail_closed_backend(),
        };
        let has_attempts = q("SELECT COUNT(*) AS n FROM pragma_table_info('submissions')
                              WHERE name = 'attempts'")
        .fetch_one(&before.backend)
        .await
        .unwrap()
        .get_i64("n");
        assert_eq!(has_attempts, 0, "the seed really is at the pre-0029 schema");
        let account_id = seed_pre_0029(&before).await;

        let after = Store::init_sqlite(pool, ServerKey::from_bytes(&[9u8; 32]).unwrap())
            .await
            .expect("0029 applies over a populated database");
        assert_upgraded(&after, &account_id).await;
    }

    /// Postgres: the same, inside a schema of its own so an already-migrated
    /// shared test database cannot mask the pre-0029 state. The schema is dropped
    /// afterwards.
    #[tokio::test]
    async fn migration_0029_over_a_populated_postgres_database() {
        let Some(dsn) = pg_dsn() else {
            skip("t24-e7 migration 0029 over a populated database: Postgres path");
            return;
        };
        let schema = format!(
            "t24_e7_mig_{}_{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        );
        let admin = sqlx::postgres::PgPoolOptions::new()
            .max_connections(1)
            .connect(&dsn)
            .await
            .expect("DATABASE_URL_PG is set but Postgres is not reachable");
        sqlx::query(&format!("CREATE SCHEMA {schema}"))
            .execute(&admin)
            .await
            .unwrap();
        let sep = if dsn.contains('?') { '&' } else { '?' };
        let scoped = format!("{dsn}{sep}options=-c%20search_path%3D{schema}");

        let result = async move {
            let pool = sqlx::postgres::PgPoolOptions::new()
                .max_connections(1)
                .connect(&scoped)
                .await
                .unwrap();
            migrator_before(sqlx::migrate!("./migrations_pg"), 29)
                .run(&pool)
                .await
                .unwrap();
            let before = crate::Store {
                backend: crate::backend::Backend::Postgres(pool.clone()),
                key: ServerKey::from_bytes(&[9u8; 32]).unwrap(),
                cache_id: uuid::Uuid::new_v4(),
                background_database: Default::default(),
                uploads: crate::upload::fail_closed_backend(),
            };
            let has_attempts = q("SELECT COUNT(*) AS n FROM information_schema.columns
                                  WHERE table_schema = current_schema()
                                    AND table_name = 'submissions' AND column_name = 'attempts'")
            .fetch_one(&before.backend)
            .await
            .unwrap()
            .get_i64("n");
            assert_eq!(has_attempts, 0, "the seed really is at the pre-0029 schema");
            let account_id = seed_pre_0029(&before).await;
            pool.close().await;

            let after = Store::open_postgres(&scoped, ServerKey::from_bytes(&[9u8; 32]).unwrap())
                .await
                .expect("0029 applies over a populated database");
            let applied: i64 = sqlx::query_scalar("SELECT MAX(version) FROM _sqlx_migrations")
                .fetch_one(after.pg_pool())
                .await
                .unwrap();
            assert!(applied >= 29, "the full migrator ran in the scoped schema");
            assert_upgraded(&after, &account_id).await;
        };
        let outcome = tokio::spawn(result).await;
        sqlx::query(&format!("DROP SCHEMA {schema} CASCADE"))
            .execute(&admin)
            .await
            .unwrap();
        if let Err(e) = outcome {
            std::panic::resume_unwind(e.into_panic());
        }
    }

    async fn assert_identity_owner_is_atomic(store: &Store) {
        let (owner, _, _) = seed_msg(store).await;
        let (other, _, _) = seed_msg(store).await;
        let row = IdentityRow {
            id: format!("identity-{}", crate::seal::random_token()),
            account_id: owner.clone(),
            name: "Owner".into(),
            email: "owner@example.org".into(),
            reply_to: None,
            signature_html: None,
            signature_text: None,
            signature_name: None,
            reply_signature_name: Some("short-reply".into()),
            organization: None,
            auto_bcc: None,
            pgp_key_id: None,
            sent_mailbox_id: None,
            source: "configured".into(),
            ..Default::default()
        };
        store.upsert_identity(&row).await.unwrap();
        let mut foreign = row.clone();
        foreign.account_id = other;
        foreign.name = "Foreign overwrite".into();
        assert!(matches!(
            store.upsert_identity(&foreign).await,
            Err(StoreError::NotFound)
        ));
        assert_eq!(
            store.get_identity(&row.id).await.unwrap(),
            Some(row.clone())
        );
        let mut changed = row.clone();
        changed.name = "Owner edit".into();
        store.upsert_identity(&changed).await.unwrap();
        assert_eq!(store.get_identity(&row.id).await.unwrap(), Some(changed));
        assert!(
            !store
                .delete_identity(&foreign.account_id, &row.id)
                .await
                .unwrap()
        );
        assert!(store.delete_identity(&owner, &row.id).await.unwrap());
        let mut left = row.clone();
        left.id = format!("identity-race-{}", crate::seal::random_token());
        let mut right = foreign.clone();
        right.id = left.id.clone();
        let (first, second) =
            tokio::join!(store.upsert_identity(&left), store.upsert_identity(&right));
        assert_ne!(
            first.is_ok(),
            second.is_ok(),
            "only one owner may claim an identity ID"
        );
        let winner = if first.is_ok() { left } else { right };
        assert_eq!(store.get_identity(&winner.id).await.unwrap(), Some(winner));
    }

    #[tokio::test]
    async fn identity_owner_is_atomic() {
        assert_identity_owner_is_atomic(&store().await).await;
    }

    #[tokio::test]
    async fn postgres_identity_owner_is_atomic() {
        let Some(dsn) = pg_dsn() else {
            skip("identity atomic ownership: Postgres");
            return;
        };
        let store = Store::open_postgres(&dsn, ServerKey::generate())
            .await
            .unwrap();
        assert_identity_owner_is_atomic(&store).await;
    }

    #[tokio::test]
    async fn identities_and_tags_and_saved_searches() {
        let s = store().await;
        let (account_id, _m, _sid) = seed_msg(&s).await;
        s.upsert_identity(&IdentityRow {
            id: "id1".into(),
            account_id: account_id.clone(),
            name: "Me".into(),
            email: "me@x".into(),
            reply_to: None,
            signature_html: None,
            signature_text: Some("--\nMe".into()),
            signature_name: Some("work".into()),
            reply_signature_name: None,
            organization: None,
            auto_bcc: None,
            pgp_key_id: None,
            sent_mailbox_id: None,
            source: "configured".into(),
            ..Default::default()
        })
        .await
        .unwrap();
        assert_eq!(s.list_identities(&account_id).await.unwrap().len(), 1);
        let got = s.get_identity("id1").await.unwrap().unwrap();
        assert_eq!(got.email, "me@x");
        // The named signature template round-trips (0020 signature_name column).
        assert_eq!(got.signature_name.as_deref(), Some("work"));

        s.upsert_tag(&TagRow {
            id: "t1".into(),
            user: account_id.clone(),
            name: "Work".into(),
            color: "#0af".into(),
            icon: None,
        })
        .await
        .unwrap();
        assert_eq!(s.list_tags(&account_id).await.unwrap().len(), 1);

        s.upsert_saved_search(&SavedSearchRow {
            id: "ss1".into(),
            user: account_id.clone(),
            name: "Big".into(),
            query_json: "larger:1000".into(),
            as_folder: true,
        })
        .await
        .unwrap();
        assert!(s.get_saved_search("ss1").await.unwrap().unwrap().as_folder);
        assert_eq!(s.list_saved_searches(&account_id).await.unwrap().len(), 1);
    }

    #[tokio::test]
    async fn change_log_states_and_diff() {
        let s = store().await;
        let (account_id, _m, _sid) = seed_msg(&s).await;
        assert_eq!(s.current_state(&account_id, "Email").await.unwrap(), 0);
        let s1 = s
            .record_change(&account_id, "Email", "e1", "created")
            .await
            .unwrap();
        let s2 = s
            .record_change(&account_id, "Email", "e2", "created")
            .await
            .unwrap();
        let s3 = s
            .record_change(&account_id, "Email", "e1", "updated")
            .await
            .unwrap();
        assert_eq!((s1, s2, s3), (1, 2, 3));
        assert_eq!(s.current_state(&account_id, "Email").await.unwrap(), 3);
        let diff = s.changes_since(&account_id, "Email", 1).await.unwrap();
        assert_eq!(diff.len(), 2); // states 2 and 3
        // A different type has its own counter.
        assert_eq!(
            s.record_change(&account_id, "Mailbox", "m1", "updated")
                .await
                .unwrap(),
            1
        );
    }
}

#[cfg(test)]
#[path = "change_heads_tests.rs"]
mod change_heads_tests;
