//! Persisted rotation of the browser entry URL. Only a winning settings
//! transaction may activate the newly staged delivery.
use std::time::Duration;

use axum::http::StatusCode;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Deserializer, Serialize};
use serde_json::{Value, json};

use super::{Config, KEY, conflicts, load, rotation_file};
use crate::{AppState, admin_ctx::AdminApiError, compliance_mail, console_path};

const EMAIL_EVENT: &str = "client-access-url-rotated";

#[derive(Clone, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(super) struct Policy {
    interval_hours: u16,
    delivery: Delivery,
}

#[derive(Clone, PartialEq, Eq, Deserialize, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase", deny_unknown_fields)]
enum Delivery {
    Email { recipient: String },
    File,
}

#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(super) struct Schedule {
    policy: Policy,
    next_at: i64,
    #[serde(default)]
    delivery_pending: bool,
}

impl Schedule {
    pub(super) fn valid(&self) -> bool {
        (1..=8760).contains(&self.policy.interval_hours)
            && DateTime::from_timestamp(self.next_at, 0).is_some()
            && (!self.delivery_pending || self.policy.delivery == Delivery::File)
    }

    fn new(policy: Policy, now: i64) -> Self {
        let next_at = now + i64::from(policy.interval_hours) * 3600;
        Self {
            policy,
            next_at,
            delivery_pending: false,
        }
    }
}

pub(super) fn present_policy<'de, D>(deserializer: D) -> Result<Option<Option<Policy>>, D::Error>
where
    D: Deserializer<'de>,
{
    Option::deserialize(deserializer).map(Some)
}

fn origin(state: &AppState) -> Option<String> {
    let host = state.external.public_host.as_deref()?;
    let scheme = if state.external.public_https? {
        "https"
    } else {
        "http"
    };
    Some(format!("{scheme}://{host}"))
}

fn url(state: &AppState, slug: &str) -> Option<String> {
    Some(format!("{}{}/{slug}", origin(state)?, state.base_path))
}

fn mail_event(revision: &str, address: &str) -> String {
    format!(
        "{EMAIL_EVENT}:{revision}:{}",
        crate::push_relay::hash_token(address)
    )
}

fn matches_mail(cfg: &Config, address: Option<&str>, binding: &str, recipient: &str) -> bool {
    cfg.slug_enabled
        && cfg.rotation.as_ref().is_some_and(|schedule| {
            matches!(&schedule.policy.delivery, Delivery::Email { recipient: current } if current == recipient)
        })
        && address.is_some_and(|address| mail_event(&cfg.revision, address) == binding)
}

/// Rechecked on every delivery attempt, including operator retries.
pub(crate) async fn mail_delivery_is_current(
    state: &AppState,
    event: &str,
    recipient: &str,
) -> anyhow::Result<bool> {
    if event == EMAIL_EVENT {
        return Ok(false);
    }
    if !event
        .strip_prefix(EMAIL_EVENT)
        .is_some_and(|suffix| suffix.starts_with(':'))
    {
        return Ok(true);
    }
    let (_, cfg) = load(&state.store).await?;
    let address = cfg.slug.as_deref().and_then(|slug| url(state, slug));
    Ok(matches_mail(&cfg, address.as_deref(), event, recipient))
}

pub(super) async fn update(
    state: &AppState,
    old: &Config,
    slug: Option<&str>,
    enabled: bool,
    update: Option<Option<Policy>>,
) -> Result<Option<Schedule>, AdminApiError> {
    let Some(update) = update else {
        return Ok(if enabled {
            existing_schedule(old, slug)
        } else {
            None
        });
    };
    let Some(mut policy) = update else {
        return Ok(None);
    };
    if !enabled {
        return Err(AdminApiError::invalid(
            "rotationRequiresEntrySlug",
            "Enable the client entry URL before scheduling rotation",
            "/rotation",
        ));
    }
    if !(1..=8760).contains(&policy.interval_hours) {
        return Err(AdminApiError::invalid(
            "invalidRotationInterval",
            "Use 1–8,760 whole hours",
            "/rotation/intervalHours",
        ));
    }
    if origin(state).is_none() {
        return Err(AdminApiError::invalid(
            "rotationPublicUrlRequired",
            "Configure MW_PUBLIC_URL for background URL delivery",
            "/rotation",
        ));
    }
    match &mut policy.delivery {
        Delivery::Email { recipient } => {
            let trimmed = recipient.trim();
            if trimmed.len() > 254 || mw_smtp::validate_mailbox(trimmed).is_err() {
                return Err(AdminApiError::invalid(
                    "invalidRotationRecipient",
                    "Enter one email address",
                    "/rotation/delivery/recipient",
                ));
            }
            *recipient = trimmed.to_owned();
            if let Some(reason) = compliance_mail::unavailable(state).await {
                return Err(AdminApiError::new(
                    StatusCode::UNPROCESSABLE_ENTITY,
                    "rotationEmailUnavailable",
                    "Configure outbound system email before enabling email delivery",
                )
                .with("reason", json!(reason)));
            }
        }
        Delivery::File => {
            if rotation_file::configured_path().is_none() {
                return Err(AdminApiError::invalid(
                    "rotationFileUnavailable",
                    "Configure MW_CLIENT_ACCESS_ROTATION_FILE for file delivery",
                    "/rotation/delivery",
                ));
            }
        }
    }
    if let Some(previous) = &old.rotation
        && previous.policy == policy
    {
        return Ok(existing_schedule(old, slug));
    }
    let mut schedule = Schedule::new(policy, Utc::now().timestamp());
    // A changed file policy (including initial setup) also publishes the
    // currently active URL. Keep an interrupted publication pending.
    schedule.delivery_pending = schedule.policy.delivery == Delivery::File;
    Ok(Some(schedule))
}

fn existing_schedule(old: &Config, slug: Option<&str>) -> Option<Schedule> {
    let mut schedule = old.rotation.clone()?;
    if schedule.policy.delivery == Delivery::File && old.slug.as_deref() != slug {
        schedule.delivery_pending = true;
    }
    Some(schedule)
}

pub(super) fn tag_data(cfg: &Config) -> Option<Value> {
    let schedule = cfg.rotation.as_ref()?;
    Some(json!({"policy": schedule.policy, "nextAt": schedule.next_at}))
}

pub(super) async fn append_view(state: &AppState, cfg: &Config, view: &mut Value) {
    let rotation = cfg.rotation.as_ref();
    view["rotation"] = json!(rotation.map(|schedule| &schedule.policy));
    view["nextRotationAt"] =
        json!(rotation.and_then(|schedule| DateTime::from_timestamp(schedule.next_at, 0)));
    view["rotationDeliveryPending"] =
        json!(rotation.is_some_and(|schedule| schedule.delivery_pending));
    view["rotationFileAvailable"] = json!(rotation_file::configured_path().is_some());
    view["rotationEmailUnavailable"] = json!(compliance_mail::unavailable(state).await);
    view["rotationPublicUrlConfigured"] = json!(origin(state).is_some());
}

pub(super) fn start(state: AppState) {
    tokio::spawn(async move {
        let mut tick = tokio::time::interval(Duration::from_secs(60));
        tick.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
        loop {
            tick.tick().await;
            if sweep(&state, Utc::now().timestamp()).await.is_err() {
                tracing::warn!("Client access rotation could not complete");
            }
        }
    });
}

async fn sweep(state: &AppState, now: i64) -> anyhow::Result<()> {
    let (raw, old) = load(&state.store).await?;
    let Some(schedule) = &old.rotation else {
        return Ok(());
    };
    if schedule.delivery_pending {
        let Some(slug) = old.slug.as_deref() else {
            return Ok(());
        };
        let url = url(state, slug).ok_or_else(|| anyhow::anyhow!("No public URL"))?;
        let staged = stage_url(url).await?;
        if let Some(raw) = raw.as_deref() {
            publish_file(state, old, raw, staged).await?;
        }
        return Ok(());
    }
    if schedule.next_at > now {
        return Ok(());
    }
    let pending_console = state.store.get_setting(console_path::STORED_KEY).await?;
    let slug = uuid::Uuid::new_v4().simple().to_string();
    if old.slug.as_deref() == Some(&slug)
        || conflicts(&slug, &mw_admin::config::admin_path())
        || conflicts(&slug, &state.base_path)
        || pending_console
            .as_deref()
            .is_some_and(|path| conflicts(&slug, path))
    {
        return Ok(());
    }
    let url = url(state, &slug).ok_or_else(|| anyhow::anyhow!("No public URL"))?;
    let mut next = old.clone();
    next.slug = Some(slug);
    next.revision = uuid::Uuid::new_v4().to_string();
    let mut next_schedule = Schedule::new(schedule.policy.clone(), now);
    next_schedule.delivery_pending = schedule.policy.delivery == Delivery::File;
    next.rotation = Some(next_schedule);
    let encoded = serde_json::to_string(&next)?;
    let changed = match &schedule.policy.delivery {
        Delivery::Email { recipient } => {
            if compliance_mail::unavailable(state).await.is_some() {
                anyhow::bail!("System email unavailable");
            }
            let row = compliance_mail::prepare_delivery(
                state,
                &mail_event(&next.revision, &url),
                recipient,
                "Mailwoman client access URL changed",
                &format!(
                    "The new Mailwoman client access URL is:\n\n{url}\n\nKeep this link private."
                ),
                None,
            )
            .await
            .map_err(anyhow::Error::msg)?;
            state
                .store
                .compare_client_entry_and_queue(
                    raw.as_deref(),
                    &encoded,
                    pending_console.as_deref(),
                    &row,
                )
                .await?
        }
        Delivery::File => {
            let staged = stage_url(url).await?;
            if !state
                .store
                .compare_entry_setting(KEY, raw.as_deref(), &encoded, pending_console.as_deref())
                .await?
            {
                return Ok(());
            }
            // A committed pending flag preserves the URL for crash recovery.
            if publish_file(state, next, &encoded, staged).await.is_err() {
                tracing::warn!("Client access rotation file publication will be retried");
            }
            true
        }
    };
    if changed {
        crate::audit::security_event(
            state,
            crate::audit::SecurityEvent::system(EMAIL_EVENT)
                .target("setting:client-access")
                .detail(json!({"channel": if schedule.policy.delivery == Delivery::File { "file" } else { "email" }})),
        ).await;
    }
    Ok(())
}

async fn stage_url(url: String) -> anyhow::Result<rotation_file::StagedFile> {
    let path =
        rotation_file::configured_path().ok_or_else(|| anyhow::anyhow!("File path unavailable"))?;
    Ok(tokio::task::spawn_blocking(move || rotation_file::stage_url(&path, &url)).await??)
}

async fn publish_file(
    state: &AppState,
    mut cfg: Config,
    expected: &str,
    staged: rotation_file::StagedFile,
) -> anyhow::Result<()> {
    if let Some(schedule) = cfg.rotation.as_mut() {
        schedule.delivery_pending = false;
    }
    let encoded = serde_json::to_string(&cfg)?;
    state
        .store
        .publish_client_entry_file(expected, &encoded, move || staged.publish())
        .await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn queued_mail_matches_only_the_active_entry_and_recipient() {
        let recipient = "operator@example.invalid";
        let mut cfg = Config {
            slug_enabled: true,
            slug: Some("example-entry".into()),
            revision: "active-revision".into(),
            rotation: Some(Schedule::new(
                Policy {
                    interval_hours: 24,
                    delivery: Delivery::Email {
                        recipient: recipient.into(),
                    },
                },
                0,
            )),
            ..Config::default()
        };
        let address = "https://example.invalid/mail/example-entry";
        let binding = mail_event(&cfg.revision, address);
        assert!(matches_mail(&cfg, Some(address), &binding, recipient));
        assert!(!matches_mail(
            &cfg,
            Some(address),
            &binding,
            "other@example.invalid"
        ));
        assert!(!matches_mail(
            &cfg,
            Some("https://new.example.invalid/mail/example-entry"),
            &binding,
            recipient
        ));
        cfg.revision = "new-revision".into();
        assert!(!matches_mail(&cfg, Some(address), &binding, recipient));
        let rebinding = mail_event(&cfg.revision, address);
        cfg.rotation = None;
        assert!(!matches_mail(&cfg, Some(address), &rebinding, recipient));
    }
}
