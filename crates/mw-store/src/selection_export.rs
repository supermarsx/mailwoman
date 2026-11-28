//! One sealed, short-lived selection export per session and mailbox.
use crate::{Store, StoreError, backend::q};
const PURPOSE: &str = "selection-export-v1";
fn aad<'a>(session: &'a str, account: &'a str, token: &'a str) -> [&'a str; 3] {
    [session, account, token]
}
impl Store {
    pub async fn prepare_selection_export(
        &self,
        session: &str,
        account: &str,
        token_hash: &str,
        expires_at: i64,
        ids: &[String],
    ) -> Result<(), StoreError> {
        let sealed = self.key.seal_bound(
            &serde_json::to_vec(ids).expect("string list"),
            PURPOSE,
            &aad(session, account, token_hash),
        )?;
        q("DELETE FROM selection_export WHERE expires_at <= ?1")
            .bind(chrono::Utc::now().timestamp())
            .execute(&self.backend)
            .await?;
        q("INSERT INTO selection_export(session_id,account_id,token_hash,expires_at,ids_sealed) VALUES(?1,?2,?3,?4,?5) ON CONFLICT(session_id,account_id) DO UPDATE SET token_hash=excluded.token_hash,expires_at=excluded.expires_at,ids_sealed=excluded.ids_sealed")
            .bind(session).bind(account).bind(token_hash).bind(expires_at).bind(sealed).execute(&self.backend).await?;
        Ok(())
    }
    pub async fn selection_export_ids(
        &self,
        session: &str,
        account: &str,
        token_hash: &str,
        now: i64,
    ) -> Result<Option<Vec<String>>, StoreError> {
        let Some(row) = q("SELECT ids_sealed FROM selection_export WHERE session_id=?1 AND account_id=?2 AND token_hash=?3 AND expires_at>?4")
            .bind(session).bind(account).bind(token_hash).bind(now).fetch_optional(&self.backend).await? else { return Ok(None); };
        let plain = self.key.open_bound(
            &row.get_blob("ids_sealed"),
            PURPOSE,
            &aad(session, account, token_hash),
        )?;
        // Only this module writes the sealed, bounded string list.
        serde_json::from_slice(&plain)
            .map(Some)
            .map_err(|_| StoreError::Corrupt("invalid export manifest".into()))
    }
}
