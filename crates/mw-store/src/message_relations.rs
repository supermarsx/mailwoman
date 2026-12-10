use crate::backend::Dialect;
use crate::{Store, StoreError, q};

// An indexed relation is useful only while the filed copy remains visible as
// mail. The caller has already confirmed delivery and obtained the copy id
// from filing. Custom Sent destinations are valid.
macro_rules! visible_copy {
    () => {
        "sent.account_id = ?1 AND folder.account_id = ?1
         AND (sent.uidvalidity = 0 OR sent.uidvalidity = folder.uidvalidity)
         AND COALESCE(folder.role, '') NOT IN ('drafts', 'trash', 'junk')"
    };
}

macro_rules! sqlite_not_draft {
    () => {
        "NOT EXISTS (SELECT 1 FROM json_each(sent.flags_json) flag
                     WHERE flag.type = 'text' AND flag.value = 'Draft')"
    };
}

macro_rules! postgres_not_draft {
    () => {
        "NOT (CAST(sent.flags_json AS JSONB) @> '[\"Draft\"]'::JSONB)"
    };
}

macro_rules! insert_relations {
    ($input:literal, $not_draft:expr) => {
        concat!(
            "INSERT INTO message_relations (account_id, source_id, kind, sent_id, submitted_at)
             SELECT ?1, source.stable_id, relation.kind, sent.stable_id,
                    COALESCE(submission.send_at, submission.created_at)
             FROM ", $input,
            " JOIN messages source ON source.stable_id = relation.source_id AND source.account_id = ?1
             JOIN submissions submission ON submission.id = ?2 AND submission.account_id = ?1
                  AND (submission.undo_status = 'final' OR submission.undo_status = ?4)
             JOIN messages sent ON sent.stable_id = ?3
             JOIN mailboxes folder ON folder.id = sent.mailbox_id
             WHERE source.stable_id <> sent.stable_id
               AND relation.kind IN ('answered', 'forwarded')
               AND ", visible_copy!(), " AND ", $not_draft,
            " ON CONFLICT (account_id, source_id, kind, sent_id) DO NOTHING"
        )
    };
}

macro_rules! select_relations {
    ($not_draft:expr) => {
        concat!(
            "SELECT relation.sent_id FROM message_relations relation
             JOIN messages sent ON sent.stable_id = relation.sent_id
             JOIN mailboxes folder ON folder.id = sent.mailbox_id
             WHERE relation.account_id = ?1 AND relation.source_id = ?2 AND relation.kind = ?3
               AND ",
            visible_copy!(),
            " AND ",
            $not_draft,
            " ORDER BY relation.submitted_at DESC, relation.sent_id DESC LIMIT ?4"
        )
    };
}

impl Store {
    /// Associate the sources with a filed, account-owned copy in one write.
    /// The caller can supply its exact sending claim only after the transport
    /// accepted delivery, covering a temporary failure to persist acceptance.
    pub async fn record_message_relations(
        &self,
        account: &str,
        submission: &str,
        sent: &str,
        claim: &str,
        sources: &serde_json::Value,
    ) -> Result<(), StoreError> {
        if !sources
            .as_array()
            .is_some_and(|sources| !sources.is_empty())
        {
            return Ok(());
        }
        let query = match self.backend.dialect() {
            Dialect::Sqlite => insert_relations!(
                "(SELECT json_extract(value, '$[0]') AS source_id,
                         json_extract(value, '$[1]') AS kind FROM json_each(?5)) relation",
                sqlite_not_draft!()
            ),
            Dialect::Postgres => insert_relations!(
                "(SELECT pair->>0 AS source_id, pair->>1 AS kind
                    FROM jsonb_array_elements(CAST(?5 AS JSONB)) AS items(pair)) relation",
                postgres_not_draft!()
            ),
        };
        let serialized = sources.to_string();
        q(query)
            .bind(account)
            .bind(submission)
            .bind(sent)
            .bind(claim)
            .bind(serialized.as_str())
            .execute(&self.backend)
            .await?;
        Ok(())
    }

    /// Resolve only live copies of the requested kind for this account.
    pub async fn related_sent_ids(
        &self,
        account: &str,
        source: &str,
        kind: &str,
        limit: i64,
    ) -> Result<Vec<String>, StoreError> {
        let query = match self.backend.dialect() {
            Dialect::Sqlite => select_relations!(sqlite_not_draft!()),
            Dialect::Postgres => select_relations!(postgres_not_draft!()),
        };
        let rows = q(query)
            .bind(account)
            .bind(source)
            .bind(kind)
            .bind(limit)
            .fetch_all(&self.backend)
            .await?;
        Ok(rows.iter().map(|row| row.get_string("sent_id")).collect())
    }
}
