//! Optional path rotation at startup, before the admin routes are built.
use chrono::{DateTime, Utc};
use mw_store::Store;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use super::{STORED_KEY, audit_system, fingerprint, store_console_path};

const ENV: &str = "MW_ADMIN_PATH_ROTATION_HOURS";
const ANCHOR_KEY: &str = "admin.consolePath.rotationAnchor";
const MAX_HOURS: u16 = 8_760;

pub(super) fn configured_hours() -> anyhow::Result<Option<u16>> {
    match std::env::var(ENV) {
        Ok(raw) => parse_hours(&raw),
        Err(std::env::VarError::NotPresent) => Ok(None),
        Err(_) => Err(invalid_hours()),
    }
}

fn invalid_hours() -> anyhow::Error {
    anyhow::anyhow!("{ENV} must be 0 (off) or a whole number from 1 to {MAX_HOURS}")
}

fn parse_hours(raw: &str) -> anyhow::Result<Option<u16>> {
    if raw.is_empty() || raw == "0" {
        return Ok(None);
    }
    if !raw.bytes().all(|byte| byte.is_ascii_digit()) {
        return Err(invalid_hours());
    }
    raw.parse::<u16>()
        .ok()
        .filter(|value| (1..=MAX_HOURS).contains(value))
        .map(Some)
        .ok_or_else(invalid_hours)
}

#[derive(Deserialize, Serialize)]
pub(super) struct Anchor {
    path_fingerprint: String,
    at: i64,
}

fn path_fingerprint(path: &str) -> String {
    Sha256::digest(path.as_bytes())
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect()
}

impl Anchor {
    pub(super) fn next_at(&self, current: &str, hours: u16) -> Option<DateTime<Utc>> {
        if self.path_fingerprint != path_fingerprint(current) {
            return None;
        }
        DateTime::from_timestamp(self.at.checked_add(i64::from(hours) * 3_600)?, 0)
    }
}

pub(super) async fn load(store: &Store) -> anyhow::Result<Option<Anchor>> {
    Ok(store
        .get_setting(ANCHOR_KEY)
        .await?
        .and_then(|raw| serde_json::from_str::<Anchor>(&raw).ok())
        .filter(|anchor| DateTime::from_timestamp(anchor.at, 0).is_some()))
}

/// Keep an earlier deadline across early restarts. A new manually applied
/// path, a successful rotation or the first enabled startup starts a new interval.
pub(super) async fn record(
    store: &Store,
    anchor: Option<&Anchor>,
    enabled: bool,
    active_path: &str,
    now: i64,
) -> anyhow::Result<()> {
    if enabled {
        let path_fingerprint = path_fingerprint(active_path);
        if anchor.is_none_or(|anchor| anchor.path_fingerprint != path_fingerprint) {
            let raw = serde_json::to_string(&Anchor {
                path_fingerprint,
                at: now,
            })?;
            store.set_setting(ANCHOR_KEY, &raw).await?;
        }
    } else if anchor.is_some() {
        store.set_setting(ANCHOR_KEY, "").await?;
    }
    Ok(())
}

/// A pending manual path always takes precedence. Concurrent starters also
/// converge on the first persisted replacement rather than generating two.
pub(super) async fn rotate_if_due(
    store: &Store,
    path: String,
    applied: Option<&str>,
    anchor: Option<&Anchor>,
    hours: u16,
    now: i64,
    base: &str,
) -> anyhow::Result<String> {
    if applied != Some(path.as_str())
        || !anchor
            .and_then(|anchor| anchor.next_at(&path, hours))
            .is_some_and(|due| due.timestamp() <= now)
    {
        return Ok(path);
    }
    let next =
        mw_admin::config::generate_admin_path().map_err(|error| anyhow::anyhow!("{error}"))?;
    crate::admin_apply::check_admin_path_against_base(&next, base)?;
    if store_console_path(store, &next, Some(&path)).await? {
        audit_system(
            store,
            "system",
            "admin-console-path-rotated",
            serde_json::json!({"from": fingerprint(&path), "to": fingerprint(&next)}),
        )
        .await;
        return Ok(next);
    }
    // A competing path edit or rotation won the compare-and-set. Apply that
    // stored path, subject to the same validation as the initial snapshot.
    let current = store.get_setting(STORED_KEY).await?.unwrap_or(path);
    mw_admin::config::validate_admin_path(&current).map_err(|why| anyhow::anyhow!("{why}"))?;
    crate::admin_apply::check_admin_path_against_base(&current, base)?;
    Ok(current)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rotation_hours_are_opt_in_and_bounded() {
        for raw in ["", "0"] {
            assert_eq!(parse_hours(raw).unwrap(), None);
        }
        assert_eq!(parse_hours("24").unwrap(), Some(24));
        assert_eq!(parse_hours("8760").unwrap(), Some(MAX_HOURS));
        for raw in ["-1", "+1", "1.5", "8761", "24h"] {
            assert!(parse_hours(raw).is_err());
        }
    }

    #[tokio::test]
    async fn due_rotation_preserves_manual_pending_paths_and_resets_the_clock() {
        let store = Store::open_in_memory(mw_store::ServerKey::generate())
            .await
            .unwrap();
        let initial = "/first-console-path";
        store.set_setting(STORED_KEY, initial).await.unwrap();
        assert!(load(&store).await.unwrap().is_none());
        assert_eq!(
            rotate_if_due(&store, initial.into(), Some(initial), None, 2, 1_000, "")
                .await
                .unwrap(),
            initial
        );
        record(&store, None, true, initial, 1_000).await.unwrap();
        assert!(
            !store
                .get_setting(ANCHOR_KEY)
                .await
                .unwrap()
                .unwrap()
                .contains(initial)
        );
        let anchor = load(&store).await.unwrap().unwrap();
        assert_eq!(anchor.next_at(initial, 2).unwrap().timestamp(), 8_200);
        assert_eq!(
            rotate_if_due(
                &store,
                initial.into(),
                Some(initial),
                Some(&anchor),
                2,
                8_199,
                ""
            )
            .await
            .unwrap(),
            initial
        );

        let manual = "/manual-console-path";
        store.set_setting(STORED_KEY, manual).await.unwrap();
        assert_eq!(
            rotate_if_due(
                &store,
                manual.into(),
                Some(initial),
                Some(&anchor),
                2,
                8_200,
                ""
            )
            .await
            .unwrap(),
            manual
        );
        record(&store, Some(&anchor), true, manual, 8_200)
            .await
            .unwrap();
        let anchor = load(&store).await.unwrap().unwrap();
        let next = rotate_if_due(
            &store,
            manual.into(),
            Some(manual),
            Some(&anchor),
            2,
            15_400,
            "",
        )
        .await
        .unwrap();
        assert_ne!(next, manual);
        assert_eq!(
            store.get_setting(STORED_KEY).await.unwrap().as_deref(),
            Some(next.as_str())
        );
        // A caller whose read preceded the rotation converges on the winner.
        assert_eq!(
            rotate_if_due(
                &store,
                manual.into(),
                Some(manual),
                Some(&anchor),
                2,
                15_400,
                ""
            )
            .await
            .unwrap(),
            next
        );
        record(&store, Some(&anchor), true, &next, 15_400)
            .await
            .unwrap();
        let anchor = load(&store).await.unwrap().unwrap();
        assert_eq!(anchor.next_at(&next, 2).unwrap().timestamp(), 22_600);
        record(&store, Some(&anchor), false, &next, 15_500)
            .await
            .unwrap();
        assert!(load(&store).await.unwrap().is_none());
    }
}
