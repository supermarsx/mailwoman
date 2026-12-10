//! An explicit admin upstream authentication check using transient credentials.
use crate::{
    AppState, UpstreamSessionError,
    admin_ctx::{AdminApiError, AdminCtx},
    admin_router::AdminRegistrar,
    capabilities::Capability as C,
    domain_config::{identity_snapshot, normalize_domain},
    login_failure::{LoginFailure, LoginFailureReason as Reason},
    upstream_resolve::{Configured, Upstream, resolve_configured},
};
use axum::{
    Json,
    extract::{State, rejection::JsonRejection},
    http::{Method, header::CACHE_CONTROL},
    response::{IntoResponse, Response},
};
use serde::Deserialize;
use serde_json::json;
use std::time::{Duration, Instant};
use tokio::sync::Semaphore;
use zeroize::{Zeroize, Zeroizing};

static SLOTS: Semaphore = Semaphore::const_new(4);

pub(super) fn register(r: &mut impl AdminRegistrar) {
    r.admin_endpoint(Method::POST, "/diag/domain-login", C::DiagnosticsRun, check);
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Input {
    domain: String,
    address: String,
    password: String,
}

async fn check(
    State(state): State<AppState>,
    ctx: AdminCtx,
    body: Result<Json<Input>, JsonRejection>,
) -> Result<Response, AdminApiError> {
    let Json(input) = body.map_err(|_| {
        AdminApiError::invalid(
            "invalidBody",
            "Supply the domain, mailbox address and password.",
            "/",
        )
    })?;
    let password = Zeroizing::new(input.password);
    let domain = normalize_domain(&input.domain)
        .map_err(|detail| AdminApiError::invalid("invalidDomain", detail, "/domain"))?;
    ctx.require_domain(&domain)?;
    ctx.require_domain_for(C::DomainsUpstreamWrite, &domain)?;
    if input.address.len() > 254 || !input.address.contains('@') {
        return Err(AdminApiError::invalid(
            "invalidValue",
            "Enter a complete email address.",
            "/address",
        ));
    }
    if password.is_empty() || password.len() > 4096 || password.contains(['\0', '\r', '\n']) {
        return Err(AdminApiError::invalid(
            "invalidValue",
            "Enter a valid password for the upstream sign-in.",
            "/password",
        ));
    }
    let snapshot = identity_snapshot(&state.store, &input.address)
        .await
        .map_err(|_| {
            AdminApiError::invalid(
                "invalidValue",
                "Enter a complete email address.",
                "/address",
            )
        })?;
    if snapshot.identity.domain != domain {
        return Err(AdminApiError::invalid(
            "invalidValue",
            "Use an address in this domain or one of its configured aliases.",
            "/address",
        ));
    }
    let Ok(Configured::Resolved(upstream, Some(config))) =
        resolve_configured(&snapshot, state.engine.is_some(), true)
    else {
        return Err(AdminApiError::conflict(
            "diagnosticUpstreamUnavailable",
            "Save and enable a supported upstream for this domain before testing its login.",
        ));
    };
    super::limit(&ctx.session_hash, "domain-login")?;
    super::limit(&domain, "domain-login-domain")?;
    let _slot = SLOTS.try_acquire().map_err(|_| super::rate_limited())?;
    let start = Instant::now();
    let protocol = match &upstream {
        Upstream::Ews(_) => "ews",
        Upstream::Jmap(_) => "jmap",
        Upstream::Mail(_) => config
            .mail()
            .map(|(_, protocol)| protocol)
            .unwrap_or("mail"),
    };
    let operation = async {
        let address = &snapshot.identity.login_name;
        match upstream {
            Upstream::Ews(_) => {
                crate::domain_provider::diagnostic_authenticate(
                    &state.store,
                    &domain,
                    address,
                    &password,
                )
                .await
            }
            Upstream::Jmap(url) => test_jmap(&state, &url, address, &password).await,
            Upstream::Mail(_) => {
                crate::engine_mode::diagnostic_authenticate(
                    &state.store,
                    config,
                    address,
                    &password,
                )
                .await
            }
        }
    };
    let outcome = tokio::time::timeout(Duration::from_secs(25), operation)
        .await
        .unwrap_or_else(|_| Err(LoginFailure::new(Reason::Timeout)));
    Ok((
        [(CACHE_CONTROL, "no-store")],
        Json(json!({
            "protocol":protocol,
            "authenticated":outcome.is_ok(),
            "reason":outcome.err().map(|failure| failure.reason.code()),
            "latencyMs":start.elapsed().as_millis() as u64,
        })),
    )
        .into_response())
}

async fn test_jmap(
    state: &AppState,
    url: &str,
    address: &str,
    password: &str,
) -> Result<(), LoginFailure> {
    let endpoint =
        reqwest::Url::parse(url).map_err(|_| LoginFailure::new(Reason::NotConfigured))?;
    if endpoint.scheme() != "https" {
        return Err(LoginFailure::new(Reason::Unsupported));
    }
    struct TransientCredentials(mw_store::Credentials);
    impl Drop for TransientCredentials {
        fn drop(&mut self) {
            self.0.password.zeroize();
        }
    }
    let credentials = TransientCredentials(mw_store::Credentials {
        username: address.to_string(),
        password: password.to_string(),
    });
    let result = crate::upstream_session(&state.security, url, &credentials.0).await;
    match result {
        Ok(session) => crate::session_urls_on_origin(url, &session)
            .map_err(|_| LoginFailure::new(Reason::Policy)),
        Err(UpstreamSessionError::Refused(_)) => Err(LoginFailure::new(Reason::Policy)),
        Err(UpstreamSessionError::Jmap(mw_jmap::JmapError::Status(status)))
            if matches!(status.as_u16(), 401 | 403) =>
        {
            Err(LoginFailure::new(Reason::Auth))
        }
        Err(UpstreamSessionError::Jmap(mw_jmap::JmapError::Http(error))) if error.is_timeout() => {
            Err(LoginFailure::new(Reason::Timeout))
        }
        Err(UpstreamSessionError::Jmap(mw_jmap::JmapError::Http(error))) if error.is_connect() => {
            Err(LoginFailure::new(Reason::Connect))
        }
        Err(UpstreamSessionError::Jmap(_)) => Err(LoginFailure::new(Reason::Protocol)),
    }
}
