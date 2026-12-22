//! Browser-initiated OIDC sign-out. Local revocation always runs first.
use mw_sso::{SsoConfig, SsoLogin, oidc::FederatedLogout};
use mw_store::Store;

pub(crate) async fn bind(
    store: &Store,
    session: &str,
    admin: bool,
    provider_id: &str,
    provider: &dyn SsoLogin,
) {
    let Some(destination) = provider.federated_logout() else {
        return;
    };
    if let Ok(binding) = serde_json::to_string(&(provider_id, destination))
        && store
            .bind_oidc_logout(session, admin, &binding)
            .await
            .is_err()
    {
        tracing::warn!("Could not bind OIDC logout. Local sign-out remains available.");
    }
}

pub(crate) async fn end(store: &Store, session: &str, admin: bool) -> Option<String> {
    let binding = match store.end_browser_session(session, admin).await {
        Ok(binding) => binding?,
        Err(_) => {
            // An unavailable provider binding must never block local logout.
            if admin {
                let _ = store.delete_admin_session(session).await;
            } else {
                let _ = store.delete_session(session).await;
            }
            return None;
        }
    };
    let (id, destination): (String, FederatedLogout) = serde_json::from_str(&binding).ok()?;
    let row = store.get_sso_config(&id).await.ok()??;
    if !row.enabled || row.kind != "oidc" {
        return None;
    }
    let SsoConfig::Oidc(config) = serde_json::from_str(&row.config_json).ok()? else {
        return None;
    };
    destination.url(&config)
}

pub(crate) fn response(url: Option<String>) -> axum::response::Response {
    use axum::{
        Json,
        http::{StatusCode, header},
        response::IntoResponse,
    };
    match url {
        Some(url) => (
            [(header::CACHE_CONTROL, "no-store")],
            Json(serde_json::json!({"ok":true,"logoutUrl":url})),
        )
            .into_response(),
        None => StatusCode::NO_CONTENT.into_response(),
    }
}
