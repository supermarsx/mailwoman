//! Read-only dashboard aggregation. No credential reads; the Health panel's
//! bounded probes live in [`crate::health_probes`].
use crate::{
    AppState,
    admin_ctx::{AdminApiError, AdminCtx},
    admin_router::AdminRegistrar,
    capabilities::Capability as C,
};
use axum::{
    Json,
    extract::{Extension, Query, State},
    http::{Method, StatusCode, header},
    response::{IntoResponse, Response},
};
use serde_json::{Value, json};
use std::{
    collections::BTreeSet,
    time::{Duration, UNIX_EPOCH},
};

pub(crate) fn register(r: &mut impl AdminRegistrar) {
    r.admin_endpoint(Method::GET, "/dashboard", C::DashboardRead, summary);
    r.admin_endpoint(Method::GET, "/dashboard/health", C::DashboardRead, health);
}

#[derive(serde::Deserialize, Default)]
struct HealthQuery {
    /// `1` skips the few-second cache (the panel's Refresh button).
    #[serde(default)]
    fresh: Option<String>,
}

#[derive(serde::Deserialize, Default)]
struct DashboardQuery {
    view: Option<String>,
}

impl DashboardQuery {
    fn statistics(&self) -> bool {
        self.view.as_deref() == Some("statistics")
    }
}

/// `GET /admin/dashboard/health[?fresh=1]` — the Health panel alone, so it can
/// reload in place. Needs Dashboard read access for all domains (it describes
/// the whole server).
async fn health(
    State(state): State<AppState>,
    ctx: AdminCtx,
    plugins: Option<Extension<crate::plugins::PluginRegistry>>,
    Query(q): Query<HealthQuery>,
) -> Result<Response, AdminApiError> {
    ctx.require_unscoped(C::DashboardRead)?;
    let fresh = q.fresh.as_deref() == Some("1");
    let value = crate::health_probes::health(&state, plugins.as_ref().map(|e| &e.0), fresh).await;
    Ok(([(header::CACHE_CONTROL, "no-store")], Json(value)).into_response())
}

fn counts(
    snapshot: &mw_store::diag::DashboardSnapshot,
    allowed: Option<&BTreeSet<String>>,
) -> Value {
    let admits = |domain: &str| {
        snapshot
            .canonical_domain(domain)
            .is_some_and(|d| allowed.is_none_or(|a| a.contains(&d)))
    };
    let domains = snapshot
        .domains
        .iter()
        .filter(|d| admits(&d.name))
        .collect::<Vec<_>>();
    let exact = |key: &str, value: usize| {
        (!snapshot.limited.contains(key) && !snapshot.limited.contains("aliases")).then_some(value)
    };
    json!({"provisionedUsers":exact("provisionedUsers", snapshot.provisioned_domains.iter().filter(|d| admits(d)).count()),
        "accountsSignedIn24h":exact("signins",snapshot.signed_in_24h.iter().filter(|a|snapshot.address_domain(a).is_some_and(|d|admits(&d))).count()),"accountsSignedIn7d":exact("signins",snapshot.signed_in_7d.iter().filter(|a|snapshot.address_domain(a).is_some_and(|d|admits(&d))).count()),
        "domains":exact("domains",domains.len()),
        "domainsWithUpstream":exact("domains",domains.iter().filter(|d|d.configured).count()),
        "domainsDisabled":exact("domains",domains.iter().filter(|d|!d.enabled).count()),
        "activeSessions":null,
        "activeAdminSessions":if allowed.is_none(){snapshot.active_admin_sessions}else{None}})
}

/// Count non-expired mailbox sessions without touching activity or contacting an upstream.
/// Unknown/truncated results stay unavailable rather than reporting a partial total.
async fn active_webmail_sessions(
    state: &AppState,
    snapshot: &mw_store::diag::DashboardSnapshot,
    allowed: Option<&BTreeSet<String>>,
) -> Result<u64, &'static str> {
    if snapshot.limited.contains("aliases") {
        return Err("Domain alias snapshot is incomplete.");
    }
    let rows = state
        .store
        .dashboard_session_clocks()
        .await
        .map_err(|_| "Session storage is unavailable.")?;
    if rows.len() > 10000 {
        return Err("Session query limit was reached; incomplete totals are not reported.");
    }
    let mut policies = std::collections::BTreeMap::new();
    let now = chrono::Utc::now();
    let mut count = 0;
    for row in rows {
        let Some(domain) = snapshot
            .address_domain(&row.username)
            .and_then(|d| snapshot.canonical_domain(&d))
        else {
            continue;
        };
        if allowed.is_some_and(|domains| !domains.contains(&domain)) {
            continue;
        }
        if snapshot
            .domains
            .iter()
            .any(|configured| configured.name == domain && !configured.enabled)
        {
            continue;
        }
        let key = (row.account_id.clone(), row.username.clone());
        if !policies.contains_key(&key) {
            let policy = crate::security_center::policy(state, &row.account_id, &row.username)
                .await
                .map_err(|_| "Session expiry policy is unavailable.")?;
            let gate = crate::account_gate::for_login(
                &state.store,
                &row.account_id,
                &row.username,
                &row.username,
            )
            .await
            .map_err(|_| "Account access policy is unavailable.")?;
            policies.insert(key.clone(), (policy, gate.disabled));
        }
        let (policy, disabled) = &policies[&key];
        if !disabled
            && !crate::security_center::session_deadline_passed(
                &row.created_at,
                &row.last_activity,
                now,
                policy.idle_secs,
                policy.absolute_secs,
            )
        {
            count += 1;
        }
    }
    Ok(count)
}

async fn bounded_session_count(
    state: &AppState,
    snapshot: &mw_store::diag::DashboardSnapshot,
    scope: Option<&BTreeSet<String>>,
) -> Result<u64, &'static str> {
    tokio::time::timeout(
        Duration::from_millis(800),
        active_webmail_sessions(state, snapshot, scope),
    )
    .await
    .unwrap_or(Err("Session count query budget was exceeded."))
}

async fn summary(
    State(state): State<AppState>,
    ctx: AdminCtx,
    plugins: Option<Extension<crate::plugins::PluginRegistry>>,
    Query(query): Query<DashboardQuery>,
) -> Result<Response, AdminApiError> {
    let work = async {
        let now = std::time::SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs() as i64;
        let global = ctx.has_unscoped(C::DashboardRead);
        let statistics = query.statistics();
        let scope = ctx.domain_filter(C::DashboardRead);
        let snapshot = async {
            if statistics {
                state.store.dashboard_statistics_snapshot(now, global).await
            } else {
                state.store.dashboard_snapshot(now, global).await
            }
        };
        let storage = async {
            if !global {
                return Ok(None);
            }
            if statistics {
                return state.store.dashboard_storage_sizes().await.map(Some);
            }
            let diag = state.store.store_diagnostics().await?;
            Ok(Some(mw_store::diag::DashboardStorage {
                db_bytes: diag.db_bytes,
                wal_bytes: diag.wal_bytes,
            }))
        };
        let health = async {
            if global {
                Some(
                    crate::health_probes::health(&state, plugins.as_ref().map(|e| &e.0), false)
                        .await,
                )
            } else {
                None
            }
        };
        let (snapshot, store, health, session_count) = if statistics {
            let counters = async {
                let snapshot = snapshot.await?;
                let count = bounded_session_count(&state, &snapshot, scope).await;
                Ok::<_, mw_store::StoreError>((snapshot, count))
            };
            // These are independent reads. Keep account-session validation
            // tied to its snapshot while allowing health and sizes to overlap.
            let ((snapshot, count), store, health) = tokio::try_join!(counters, storage, async {
                Ok::<_, mw_store::StoreError>(health.await)
            })?;
            (snapshot, store, health, count)
        } else {
            let snapshot = snapshot.await?;
            let store = storage.await?;
            let health = health.await;
            let count = bounded_session_count(&state, &snapshot, scope).await;
            (snapshot, store, health, count)
        };
        let search_bytes = health
            .as_ref()
            .and_then(|h| h["components"]["search"]["metrics"]["bytes"].as_u64());
        let mut unavailable = serde_json::Map::new();
        let active_sessions = match session_count {
            Ok(count) => Some(count),
            Err(reason) => {
                unavailable.insert("counts.activeSessions".into(), json!(reason));
                None
            }
        };
        unavailable.insert("security".into(),json!("Authentication and access summaries are available in their dedicated administration pages."));
        unavailable.insert("blockedAccounts".into(),json!("Domain admission checks are available in Domains; this dashboard does not probe upstreams."));
        for key in &snapshot.limited {
            unavailable.insert(
                format!("bounded.{key}"),
                json!("The bounded query limit was reached; incomplete totals are not reported."),
            );
        }
        if !global {
            for key in [
                "server",
                "traffic",
                "storage",
                "health",
                "recentAudit",
                "counts.activeAdminSessions",
            ] {
                if statistics && matches!(key, "traffic" | "recentAudit") {
                    continue;
                }
                unavailable.insert(
                    key.into(),
                    json!("Requires Dashboard read access for all domains."),
                );
            }
        }
        let mut audit = Vec::new();
        if global && !statistics {
            let mut projection =
                crate::audit_projection::Projection::new(&state.store, &ctx, C::DashboardRead);
            for a in snapshot.audit.iter().take(10) {
                let Some(ts) = chrono::DateTime::parse_from_rfc3339(&a.ts)
                    .map(|t| t.timestamp())
                    .ok()
                    .or_else(|| {
                        chrono::NaiveDateTime::parse_from_str(&a.ts, "%Y-%m-%d %H:%M:%S")
                            .ok()
                            .map(|t| t.and_utc().timestamp())
                    })
                else {
                    continue;
                };
                let row = mw_admin::AuditLogEntry {
                    id: a.id.clone(),
                    ts: a.ts.clone(),
                    actor: a.actor.clone(),
                    actor_kind: match a.actor_kind.as_str() {
                        "admin" => mw_admin::ActorKind::Admin,
                        "user" => mw_admin::ActorKind::User,
                        "api-key" => mw_admin::ActorKind::ApiKey,
                        _ => mw_admin::ActorKind::System,
                    },
                    action: a.action.clone(),
                    target: a.target.clone(),
                    detail_json: a.detail.clone(),
                    ip: None,
                };
                if let Some(value)=projection.decorate(&row,json!({"id":a.id,"ts":ts,"actor":a.actor,"action":a.action,"target":a.target})).await? {audit.push(value);}
            }
        }
        let checklist = if statistics || snapshot.limited.contains("domains") {
            Vec::new()
        } else {
            let domains = snapshot
                .domains
                .iter()
                .filter(|d| scope.is_none_or(|s| s.contains(&d.name)))
                .collect::<Vec<_>>();
            // Console locations follow `MW_ADMIN_PATH`: the web only renders a
            // checklist link whose href is under the console path in force.
            let domains_href = mw_admin::config::admin_route("/domains");
            vec![
                json!({"id":"domain-exists","done":!domains.is_empty(),"href":domains_href}),
                json!({"id":"domain-upstream","done":domains.iter().any(|d|d.enabled&&d.configured),"href":domains_href}),
                json!({"id":"preferred-domain","done":domains.iter().any(|d|d.preferred),"href":domains_href,"optional":true}),
            ]
        };
        // t96: a missing or stale country database while a country policy is
        // active (sign-ins are refused, or classified from old data).
        let warnings = if global && !statistics {
            crate::geoip::dashboard_warnings(&state).await
        } else {
            Vec::new()
        };
        let mut totals = counts(&snapshot, scope);
        totals["activeSessions"] = json!(active_sessions);
        let value = json!({"server":global.then(||json!({"version":env!("CARGO_PKG_VERSION"),"buildSha":state.product_build_info.revision(),"mode":if state.engine.is_some(){"engine"}else{"proxy"},"uptimeSecs":state.started.elapsed().as_secs(),"startedAt":state.started_at.duration_since(UNIX_EPOCH).unwrap_or_default().as_secs(),"basePath":state.base_path.as_ref()})),
            "counts":totals,"security":null,
            "storage":store.as_ref().map(|s|json!({"dbBytes":s.db_bytes,"walBytes":s.wal_bytes,"searchIndexBytes":search_bytes,"dataVolume":null})),
            "health":health,
            "traffic":(global && !statistics).then(||json!({"windowMins":60,"series":crate::http_metrics::traffic_series()})),
            "recentAudit":audit,"blockedAccounts":null,"warnings":warnings,"checklist":checklist,"unavailable":unavailable});
        Ok::<_, AdminApiError>(([(header::CACHE_CONTROL, "no-store")], Json(value)).into_response())
    };
    tokio::time::timeout(Duration::from_secs(3), work)
        .await
        .map_err(|_| {
            AdminApiError::new(
                StatusCode::SERVICE_UNAVAILABLE,
                "dashboardTimeout",
                "Dashboard query budget was exceeded; try again.",
            )
        })?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_statistics_query_opts_in_to_the_lightweight_dashboard() {
        for (uri, statistics) in [
            ("/dashboard", false),
            ("/dashboard?view=full", false),
            ("/dashboard?fresh=1", false),
            ("/dashboard?view=statistics", true),
        ] {
            let Query(query) =
                Query::<DashboardQuery>::try_from_uri(&uri.parse().unwrap()).unwrap();
            assert_eq!(query.statistics(), statistics);
        }
    }

    #[test]
    fn counts_canonicalize_aliases_filter_domains_and_refuse_truncated_totals() {
        use mw_store::diag::{DashboardDomain, DashboardSnapshot};
        let mut snapshot = DashboardSnapshot {
            domains: vec![
                DashboardDomain {
                    name: "a.test".into(),
                    enabled: true,
                    preferred: true,
                    configured: true,
                },
                DashboardDomain {
                    name: "b.test".into(),
                    enabled: false,
                    preferred: false,
                    configured: false,
                },
            ],
            aliases: [("alias.test".into(), "a.test".into())].into(),
            provisioned_domains: vec!["alias.test".into(), "b.test".into()],
            signed_in_24h: vec!["alice@alias.test".into()],
            signed_in_7d: vec!["alice@alias.test".into(), "bob@b.test".into()],
            audit: vec![],
            active_admin_sessions: Some(8),
            enabled_admins: Some(2),
            limited: BTreeSet::new(),
        };
        let allowed = ["a.test".to_owned()].into();
        let limited = counts(&snapshot, Some(&allowed));
        assert_eq!(limited["domains"], 1);
        assert_eq!(limited["provisionedUsers"], 1);
        assert!(limited["activeAdminSessions"].is_null());
        assert_eq!(counts(&snapshot, None)["activeAdminSessions"], 8);
        snapshot.limited.insert("domains");
        assert!(counts(&snapshot, None)["domains"].is_null());
        snapshot.limited.insert("aliases");
        assert!(counts(&snapshot, Some(&allowed))["provisionedUsers"].is_null());
    }
}
