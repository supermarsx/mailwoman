//! Read-only deployment assessment from current runtime and policy authority.
//! No port scan, upstream request, credential material or environment dump.
use crate::{
    AppState,
    admin_ctx::{AdminApiError, AdminCtx},
    admin_router::AdminRegistrar,
    capabilities::Capability,
};
use axum::{
    Json,
    extract::State,
    http::{Extensions, HeaderMap, Method, header},
    response::{IntoResponse, Response},
};
use serde::Serialize;
use serde_json::{Value, json};
#[derive(Serialize)]
pub(crate) struct Check {
    pub id: &'static str,
    pub status: &'static str,
    pub value: Value,
    pub settings: Vec<&'static str>,
}
fn row(id: &'static str, status: &'static str, value: Value, settings: &[&'static str]) -> Check {
    Check {
        id,
        status,
        value,
        settings: settings.to_vec(),
    }
}
fn forwarding_trust(var: impl Fn(&str) -> Option<String>, ignored: bool) -> Check {
    let result = crate::proxy_posture::validate_from(var);
    let valid = result.is_ok();
    let warnings = result.map_or(0, |warnings| warnings.len());
    row(
        "forwardingTrust",
        if !valid || warnings > 0 || ignored {
            "warning"
        } else {
            "info"
        },
        json!({"configurationValid":valid,"ignoredHeadersObserved":ignored,"warnings":warnings}),
        &[],
    )
}

async fn api_key_expiry_policy(state: &AppState) -> Result<Check, AdminApiError> {
    let key = crate::settings_registry::API_KEY_MAX_LIFETIME_DAYS;
    let days = value(state, key).await?.as_u64().unwrap_or(0);
    let (scopes, limited) = state.store.api_key_posture_scopes().await?;
    let mut without_expiry = 0;
    let mut unknown = 0;
    for raw in scopes {
        let scope = raw
            .as_deref()
            .and_then(|raw| serde_json::from_str::<mw_oauth::Scope>(raw).ok());
        match scope {
            Some(scope) => match scope.expires_at {
                None => without_expiry += 1,
                Some(date) if chrono::DateTime::parse_from_rfc3339(&date).is_ok() => {}
                Some(_) => unknown += 1,
            },
            None => unknown += 1,
        }
    }
    Ok(row(
        "apiKeyExpiryPolicy",
        if days == 0 || without_expiry > 0 || unknown > 0 {
            "warning"
        } else if limited {
            "info"
        } else {
            "pass"
        },
        json!({"maxLifetimeDays":days,"recordsWithoutExpiry":without_expiry,"unknownRecords":unknown,"countLimited":limited}),
        &[key],
    ))
}

pub(crate) fn register(r: &mut impl AdminRegistrar) {
    r.admin_endpoint(
        Method::GET,
        "/security/deployment",
        Capability::DiagnosticsRead,
        assessment,
    );
}
async fn value(state: &AppState, key: &str) -> Result<Value, AdminApiError> {
    crate::settings_registry::effective_for(&state.store, key, &Default::default())
        .await?
        .map(|v| v.value)
        .ok_or_else(|| AdminApiError::internal("missing deployment policy"))
}
async fn assessment(
    State(state): State<AppState>,
    ctx: AdminCtx,
    headers: HeaderMap,
    ext: Extensions,
) -> Result<Response, AdminApiError> {
    ctx.require_unscoped(Capability::DiagnosticsRead)?;
    let checks = checks(&state, &headers, &ext).await?;
    Ok(([(header::CACHE_CONTROL,"private, no-store")],Json(json!({"generatedAt":chrono::Utc::now().to_rfc3339(),"scope":"current-process-and-request","checks":checks,"limitations":["no-external-tls-or-firewall-probe","no-upstream-authentication","configured-worker-not-executed","not-a-security-certification"]}))).into_response())
}

/// The deployment checks, also run by the server diagnostics suite.
pub(crate) async fn checks(
    state: &AppState,
    headers: &HeaderMap,
    ext: &Extensions,
) -> Result<Vec<Check>, AdminApiError> {
    let https = state.external.is_https(headers, ext);

    let secure = state
        .external
        .cookie_secure(state.cookie_secure, headers, ext);
    let (idle, absolute) = crate::admin_accounts::session_timeouts(state).await?;
    let cutoff = (chrono::Utc::now() - chrono::Duration::days(90)).to_rfc3339();
    let posture = state.store.security_posture_counts(&cutoff).await?;
    let admin = crate::signin_guard::policy(state, mw_store::AuthSurface::Admin).await?;
    let mailbox = crate::signin_guard::policy(state, mw_store::AuthSurface::Webmail).await?;
    let cooldown = value(state, "signin.retryCooldownSecs").await?;
    let geo_scope = value(state, "security.signin.geoScope").await?;
    let geo_sessions = value(state, "security.signin.geoEnforceSessions").await?;
    let key_expiry = api_key_expiry_policy(state).await?;
    let geo_ready = !matches!(
        mw_engine::security::country_lookup(None),
        mw_engine::security::CountryLookup::DatabaseUnavailable
    );
    let limits = crate::tls::inbound_limits::InboundLimits::from_env()
        .map_err(|_| AdminApiError::internal("invalid startup connection limits"))?;
    // The running listener's effective limits and counters; without one (tests,
    // tools) the configured values with the fixed defaults.
    let (http, admission) = match crate::inbound_http::admission::current() {
        Some(current) => current,
        None => (
            crate::inbound_http::HttpLimits::from_env_without_probe()
                .map_err(|_| AdminApiError::internal("invalid startup HTTP limits"))?,
            serde_json::Value::Null,
        ),
    };
    let derivation = &http.derivation;
    let enc = crate::encryption_status::snapshot(state).await;
    let enc_warnings = enc["warnings"].as_array().map_or(0, Vec::len);
    let enc_enabled = value(state, "encryption.warnings.enabled")
        .await
        .map(|v| v.as_bool().unwrap_or(true))
        .unwrap_or(true);
    let enc_db = enc["stores"][0]["state"]
        .as_str()
        .unwrap_or("unknown")
        .to_string();
    Ok(vec![
        row(
            "httpAdmission",
            "info",
            json!({
                "connections":http.connections,"requests":http.requests,
                "headerBytes":http.header_bytes,"headers":http.headers,
                "headerTimeoutMs":http.header_timeout.as_millis(),"bodyTimeoutMs":http.body_timeout.as_millis(),
                "http2Streams":http.http2_streams,"shutdownTimeoutMs":http.shutdown_timeout.as_millis(),
                "queueWaitMs":http.queue_wait.as_millis(),"queueMax":http.queue_max,
                "requiresRestart":true,"adaptive":http.adaptive,
                "derivedFrom":{
                    "connections":derivation.connections.as_str(),"requests":derivation.requests.as_str(),
                    "http2Streams":derivation.http2_streams.as_str(),"queueMax":derivation.queue_max.as_str(),
                    "cpus":derivation.resources.cpus,"memoryBytes":derivation.resources.memory_bytes,
                    "openFiles":derivation.resources.open_files,"databasePool":derivation.db_pool,
                    "handshakeSlots":derivation.handshakes,"fdReserve":derivation.fd_reserve,
                    "openFilesShort":derivation.fd_short,
                },
                "admission":admission,
                "source":"built-in-listener-startup-configuration",
            }),
            &crate::inbound_http::live::KEYS,
        ),
        row(
            "connectionNegotiation",
            "info",
            json!({
                "tlsTimeoutMs": limits.tls_timeout.as_millis(),
                "tlsMaximum": limits.tls_handshakes,
                "proxyTimeoutMs": limits.proxy_timeout.as_millis(),
                "proxyMaximum": limits.proxy_handshakes,
                "requiresRestart": true,
                "source": "built-in-listener-startup-configuration",
            }),
            &[],
        ),
        row(
            "https",
            if https { "pass" } else { "warning" },
            json!({"effectiveRequestHttps":https,"configuredHttps":state.external.declares_https()}),
            &[],
        ),
        row(
            "secureCookies",
            if secure { "pass" } else { "warning" },
            json!(secure),
            &[],
        ),
        // Console login and session rotation set Secure from this startup
        // value. Webmail above also uses trusted request transport evidence.
        row(
            "adminSecureCookies",
            if state.cookie_secure {
                "pass"
            } else {
                "warning"
            },
            json!(state.cookie_secure),
            &[],
        ),
        forwarding_trust(
            crate::settings_registry::process_env,
            crate::proxy_posture::forwarded_headers_ignored(),
        ),
        row(
            "hsts",
            if state.external.hsts(headers, ext).is_some() {
                "pass"
            } else {
                "info"
            },
            json!(state.external.hsts(headers, ext).is_some()),
            &[],
        ),
        row(
            "csrf",
            if state.hardening.csrf_strict {
                "pass"
            } else {
                "warning"
            },
            json!(state.hardening.csrf_strict),
            &[],
        ),
        row(
            "adminSessions",
            "info",
            json!({"idleSeconds":idle,"absoluteSeconds":absolute}),
            &["admin.session.idleSecs", "admin.session.absoluteSecs"],
        ),
        row(
            "adminFactors",
            if posture["adminsWithoutFactor"].as_i64().unwrap_or(1) == 0 {
                "pass"
            } else {
                "warning"
            },
            posture["adminsWithoutFactor"].clone(),
            &[],
        ),
        row(
            "adminStepUpProof",
            "info",
            json!(crate::step_up::PROOF_TTL.as_secs()),
            &[],
        ),
        key_expiry,
        row(
            "mailboxFactors",
            "info",
            json!({"enrolled":posture["accountsWithFactor"],"knownAccounts":posture["knownAccounts"]}),
            &["twofa.required"],
        ),
        row(
            "signinPacing",
            if cooldown.as_u64().unwrap_or(0) > 0 {
                "pass"
            } else {
                "warning"
            },
            cooldown,
            &["signin.retryCooldownSecs"],
        ),
        row(
            "credentialLocks",
            "pass",
            json!({"administratorLimit":admin.threshold,"mailboxLimit":mailbox.threshold,"windowSeconds":admin.window_secs,"lockSeconds":admin.lock_secs}),
            &[
                "security.signin.adminFailureLimit",
                "security.signin.mailboxFailureLimit",
                "security.signin.failureWindowSecs",
                "security.signin.lockSecs",
            ],
        ),
        row(
            "geography",
            if geo_scope != "off" && !geo_ready {
                "warning"
            } else {
                "info"
            },
            json!({"scope":geo_scope,"existingRequests":geo_sessions,"localDatabaseReady":geo_ready}),
            &[
                "security.signin.geoScope",
                "security.signin.geoEnforceSessions",
            ],
        ),
        row(
            "encryptionAtRest",
            if enc_enabled && enc_warnings > 0 {
                "warning"
            } else if enc_db == "encrypted" {
                "pass"
            } else {
                "info"
            },
            json!({"database": enc_db, "warnings": enc_warnings}),
            &["encryption.rotationDays", "encryption.warnings.enabled"],
        ),
        row(
            "renderIsolation",
            if state.render_jail_required && state.render_bin.is_none() {
                "warning"
            } else {
                "info"
            },
            json!({"jailRequired":state.render_jail_required,"workerConfigured":state.render_bin.is_some()}),
            &[],
        ),
    ])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn forwarding_trust_uses_configuration_and_observation_without_addresses() {
        let report = forwarding_trust(
            |name| match name {
                "MW_PROXY_PROTOCOL" => Some("require".into()),
                "MW_TRUSTED_PROXIES" => Some("10.21.30.0/24".into()),
                _ => None,
            },
            true,
        );
        assert_eq!(report.status, "warning");
        assert_eq!(report.value["configurationValid"], true);
        assert_eq!(report.value["warnings"], 1);
        assert_eq!(report.value["ignoredHeadersObserved"], true);
        assert!(!report.value.to_string().contains("10.21.30.0"));

        let invalid = forwarding_trust(
            |name| (name == "MW_TRUSTED_PROXIES").then(|| "invalid-network-marker".into()),
            false,
        );
        assert_eq!(invalid.status, "warning");
        assert_eq!(invalid.value["configurationValid"], false);
        assert!(!invalid.value.to_string().contains("invalid-network-marker"));
    }
}
