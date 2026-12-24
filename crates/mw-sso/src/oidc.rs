//! OIDC login backend (t9-e1).
//!
//! Implements [`SsoLogin`] for [`OidcProvider`] over the `openidconnect` crate,
//! wired to the in-tree rustls `reqwest` async client (NOT openidconnect's default
//! native-tls client — see the crate `Cargo.toml` VET note). The flow is:
//!
//! * **discovery** — `.well-known/openid-configuration` + JWKS fetch, via
//!   [`ProviderMetadataWithLogout::discover_async`] so the `end_session_endpoint`
//!   (RP-initiated logout) is learned too.
//! * [`begin`](SsoLogin::begin) — authorization-code + **mandatory PKCE** + nonce +
//!   an opaque `state`; the PKCE verifier + nonce are returned in the
//!   [`PendingState`](crate::state::PendingState) the server persists under the
//!   opaque state token (replay/CSRF binding lives server-side).
//! * [`complete`](SsoLogin::complete) — exchange the code, **validate the ID token**
//!   (JWKS signature, `iss`/`aud`/`exp`, and the nonce from the resolved pending
//!   state), fetch userinfo, and map claims → [`SsoIdentity`] via the config
//!   [`ClaimMap`].
//! * [`logout`](SsoLogin::logout) — RP-initiated logout URL from the discovered
//!   `end_session_endpoint`, if the IdP advertises one (cached from discovery).
//!
//! Every failure returns a [`SsoError`] variant — all of which map to a uniform 401
//! at the route, so a caller never learns which check failed.

use std::sync::{Arc, OnceLock};

use openidconnect::core::{self as oidc_core, CoreAuthenticationFlow};
use openidconnect::http::{Request as HttpRequest, header};
use openidconnect::{
    AccessToken, AsyncHttpClient, AuthorizationCode, ClientId, ClientSecret, CsrfToken,
    EndSessionUrl, EndpointMaybeSet, EndpointNotSet, EndpointSet, IssuerUrl, LogoutHint,
    LogoutRequest, Nonce, OAuth2TokenResponse, PkceCodeChallenge, PkceCodeVerifier,
    ProviderMetadataWithLogout, RedirectUrl, Scope, TokenResponse,
};
use serde_json::Value;

/// Non-secret discovery result captured by the provider that validated this
/// login. A logout request never accepts a destination from the browser.
#[derive(serde::Serialize, serde::Deserialize)]
pub struct FederatedLogout {
    issuer: String,
    client_id: String,
    endpoint: String,
}

impl FederatedLogout {
    /// Recheck operator consent and the issuer/client pairing at sign-out.
    /// No access token, ID token, logout hint, or return URL crosses the browser.
    pub fn url(&self, current: &OidcConfig) -> Option<String> {
        if !current.federated_logout
            || self.issuer != current.issuer_url
            || self.client_id.is_empty()
            || self.client_id != current.client_id
        {
            return None;
        }
        let endpoint = EndSessionUrl::new(self.endpoint.clone()).ok()?;
        let url = endpoint.url();
        if url.scheme() != "https"
            || url.origin() != issuer_url(current).ok()?.url().origin()
            || !url.username().is_empty()
            || url.password().is_some()
            || url.query().is_some()
            || url.fragment().is_some()
        {
            return None;
        }
        Some(
            LogoutRequest::from(endpoint)
                .set_client_id(ClientId::new(self.client_id.clone()))
                .http_get_url()
                .to_string(),
        )
    }
}

// CoreClient discards custom ID-token claims. Keep them inside the library's
// signature-checked claims object for providers with no UserInfo mapping.
#[derive(Clone, Debug, serde::Serialize, serde::Deserialize)]
struct ProviderClaims(serde_json::Map<String, Value>);
impl openidconnect::AdditionalClaims for ProviderClaims {}

type ProviderTokenFields = openidconnect::IdTokenFields<
    ProviderClaims,
    openidconnect::EmptyExtraTokenFields,
    oidc_core::CoreGenderClaim,
    oidc_core::CoreJweContentEncryptionAlgorithm,
    oidc_core::CoreJwsSigningAlgorithm,
>;

/// The client in the endpoint type-state produced by
/// discovery and `set_redirect_uri`: the authorization
/// endpoint is set, the token + userinfo endpoints are "maybe set" (present iff the
/// discovery doc advertised them).
type ConfiguredClient = openidconnect::Client<
    ProviderClaims,
    oidc_core::CoreAuthDisplay,
    oidc_core::CoreGenderClaim,
    oidc_core::CoreJweContentEncryptionAlgorithm,
    oidc_core::CoreJsonWebKey,
    oidc_core::CoreAuthPrompt,
    openidconnect::StandardErrorResponse<oidc_core::CoreErrorResponseType>,
    openidconnect::StandardTokenResponse<ProviderTokenFields, oidc_core::CoreTokenType>,
    oidc_core::CoreTokenIntrospectionResponse,
    oidc_core::CoreRevocableToken,
    oidc_core::CoreRevocationErrorResponse,
    EndpointSet,
    EndpointNotSet,
    EndpointNotSet,
    EndpointNotSet,
    EndpointMaybeSet,
    EndpointMaybeSet,
>;

use crate::state::PendingState;
use crate::{
    BeginRedirect, ClaimMap, Metadata, OidcConfig, Redirect, SsoBackend, SsoCallback, SsoConfig,
    SsoError, SsoIdentity, SsoLogin, state,
};

/// An OIDC relying-party backend implementing [`SsoLogin`].
///
/// Construction validates the config into the `openidconnect` types (issuer URL);
/// discovery + the network-bound flow happen per call in [`begin`](SsoLogin::begin)
/// / [`complete`](SsoLogin::complete). The `end_session_endpoint` learned during a
/// discovery is cached so the synchronous [`logout`](SsoLogin::logout) can build an
/// RP-initiated logout URL.
#[derive(Debug, Clone)]
pub struct OidcProvider {
    backend: SsoBackend,
    /// The `end_session_endpoint` cached from the last successful discovery, so the
    /// synchronous `logout()` can build a redirect without a network round-trip.
    end_session: Arc<OnceLock<String>>,
}

impl OidcProvider {
    /// Build a provider from a resolved [`SsoBackend`]. Errors if the backend is not
    /// OIDC or the issuer URL is malformed (the cheap validation without the
    /// network; discovery happens on the first login).
    pub fn new(backend: SsoBackend) -> Result<Self, SsoError> {
        let cfg = Self::oidc_config(&backend)?;
        // Validate the issuer eagerly so a misconfigured backend fails at build,
        // not mid-login. This also links `openidconnect` into the vetted tree.
        let _issuer = issuer_url(cfg)?;
        Ok(OidcProvider {
            backend,
            end_session: Arc::new(OnceLock::new()),
        })
    }

    /// The resolved backend.
    pub fn backend(&self) -> &SsoBackend {
        &self.backend
    }

    fn oidc_config(backend: &SsoBackend) -> Result<&OidcConfig, SsoError> {
        match &backend.config {
            SsoConfig::Oidc(c) => Ok(c),
            SsoConfig::Saml(_) => Err(SsoError::Config(
                "OidcProvider built from a SAML backend".into(),
            )),
        }
    }

    fn cfg(&self) -> &OidcConfig {
        match &self.backend.config {
            SsoConfig::Oidc(c) => c,
            // `new` rejects the wrong kind, so this is unreachable in practice.
            SsoConfig::Saml(_) => unreachable!("OidcProvider always holds an OIDC config"),
        }
    }

    fn client_secret(&self) -> Option<ClientSecret> {
        self.backend
            .secret
            .as_ref()
            .and_then(|b| String::from_utf8(b.clone()).ok())
            .map(ClientSecret::new)
    }

    /// Build the in-tree rustls `reqwest` async client. Redirects are disabled to
    /// avoid SSRF via the IdP endpoints (per the `openidconnect` guidance).
    fn http_client() -> Result<openidconnect::reqwest::Client, SsoError> {
        openidconnect::reqwest::ClientBuilder::new()
            .redirect(openidconnect::reqwest::redirect::Policy::none())
            // `.no_proxy()`: the token exchange sends the client secret and the
            // authorization code; an ambient `HTTP_PROXY` would route both through a
            // third party and resolve the issuer for us. See `mw_egress::harden_client`.
            .no_proxy()
            .build()
            .map_err(|e| SsoError::Upstream(format!("http client build: {e}")))
    }

    /// Discover the provider metadata (`.well-known/openid-configuration` + JWKS),
    /// caching the `end_session_endpoint` for `logout()`. Generic over the async
    /// HTTP client so tests can inject recorded fixtures.
    async fn discover<C>(&self, http: &C) -> Result<ProviderMetadataWithLogout, SsoError>
    where
        C: for<'a> AsyncHttpClient<'a> + Sync,
    {
        let issuer = issuer_url(self.cfg())?;
        let meta = ProviderMetadataWithLogout::discover_async(issuer, http)
            .await
            .map_err(|e| SsoError::Discovery(e.to_string()))?;
        if let Some(url) = meta.additional_metadata().end_session_endpoint.as_ref() {
            let _ = self.end_session.set(url.url().to_string());
        }
        Ok(meta)
    }

    /// Build the `openidconnect` client from discovered metadata + the config.
    fn build_client(&self, meta: ProviderMetadataWithLogout) -> Result<ConfiguredClient, SsoError> {
        let cfg = self.cfg();
        let redirect = RedirectUrl::new(cfg.redirect_url.clone())
            .map_err(|e| SsoError::Config(format!("bad redirect_url: {e}")))?;
        Ok(openidconnect::Client::from_provider_metadata(
            meta,
            ClientId::new(cfg.client_id.clone()),
            self.client_secret(),
        )
        .set_redirect_uri(redirect))
    }

    /// The generic (fixture-injectable) core of [`begin`](SsoLogin::begin).
    async fn begin_impl<C>(
        &self,
        relay_state: Option<String>,
        http: &C,
    ) -> Result<BeginRedirect, SsoError>
    where
        C: for<'a> AsyncHttpClient<'a> + Sync,
    {
        let meta = self.discover(http).await?;
        let client = self.build_client(meta)?;

        // The opaque `state` doubles as the PendingStore correlator (the server
        // resolves it back to the PendingState on callback).
        let state_token = state::new_state_token();
        let (pkce_challenge, pkce_verifier) = PkceCodeChallenge::new_random_sha256();

        let st = state_token.clone();
        let mut req = client.authorize_url(
            CoreAuthenticationFlow::AuthorizationCode,
            move || CsrfToken::new(st),
            Nonce::new_random,
        );
        // `openidconnect` always adds the `openid` scope; add the rest from config.
        for scope in &self.cfg().scopes {
            if scope != "openid" {
                req = req.add_scope(Scope::new(scope.clone()));
            }
        }
        let (url, _csrf, nonce) = req.set_pkce_challenge(pkce_challenge).url();

        let pending = PendingState::Oidc {
            pkce_verifier: pkce_verifier.into_secret(),
            nonce: nonce.secret().clone(),
            relay_state,
        };
        Ok(BeginRedirect {
            url: url.to_string(),
            state_token,
            pending,
        })
    }

    /// The generic (fixture-injectable) core of [`complete`](SsoLogin::complete).
    async fn complete_impl<C>(
        &self,
        callback: SsoCallback,
        http: &C,
    ) -> Result<SsoIdentity, SsoError>
    where
        C: for<'a> AsyncHttpClient<'a> + Sync,
    {
        // The server resolved the opaque state token → PendingState BEFORE calling
        // us (one-shot; a miss is already `Replay`). We only trust the OIDC variant.
        let (pkce_verifier, nonce) = match &callback.pending {
            PendingState::Oidc {
                pkce_verifier,
                nonce,
                ..
            } => (pkce_verifier.clone(), nonce.clone()),
            PendingState::Saml { .. } => {
                return Err(SsoError::Replay);
            }
        };

        // If the IdP signalled an error on the redirect, fail closed.
        if let Some(err) = callback.param("error") {
            return Err(SsoError::Upstream(format!("idp error: {err}")));
        }
        let code = callback
            .param("code")
            .ok_or_else(|| SsoError::TokenValidation("missing authorization code".into()))?
            .to_string();

        let meta = self.discover(http).await?;
        let client = self.build_client(meta)?;

        // Exchange the code (PKCE-bound). openssl-free: JWS/PKCE are RustCrypto.
        let token_response = client
            .exchange_code(AuthorizationCode::new(code))
            .map_err(|e| SsoError::Config(format!("token endpoint: {e}")))?
            .set_pkce_verifier(PkceCodeVerifier::new(pkce_verifier))
            .request_async(http)
            .await
            .map_err(|e| SsoError::Upstream(format!("code exchange: {e}")))?;

        // Validate the ID token: signature (JWKS), iss/aud/exp, and the nonce we
        // bound at begin() (carried in the resolved PendingState).
        let id_token = token_response
            .id_token()
            .ok_or_else(|| SsoError::TokenValidation("no id_token in token response".into()))?;
        let verifier = client.id_token_verifier();
        let expected_nonce = Nonce::new(nonce);
        let claims = id_token
            .claims(&verifier, &expected_nonce)
            .map_err(map_claims_error)?;

        let subject = claims.subject().to_string();

        // Raw claim view: the verified ID-token standard claims, enriched with a
        // best-effort userinfo fetch (custom claims like `groups` usually land
        // there). NEVER contains tokens or the assertion.
        let mut id_claims = serde_json::Map::new();
        if let Ok(Value::Object(m)) = serde_json::to_value(claims) {
            id_claims.extend(m);
        }
        let userinfo = self
            .fetch_userinfo(&client, token_response.access_token(), http)
            .await;
        let merged = trusted_claims(
            &subject,
            id_claims,
            userinfo,
            &self.backend.claim_map,
            self.cfg().require_verified_email,
        )?;

        Ok(map_identity(subject, &merged, &self.backend.claim_map))
    }

    /// Best-effort raw userinfo fetch through the same async HTTP client, returning
    /// the JSON object (custom claims such as `groups` included). A missing endpoint
    /// or any error yields `None` — the validated ID token is the authoritative
    /// identity, userinfo is only enrichment.
    async fn fetch_userinfo<C>(
        &self,
        client: &ConfiguredClient,
        access_token: &AccessToken,
        http: &C,
    ) -> Option<serde_json::Map<String, Value>>
    where
        C: for<'a> AsyncHttpClient<'a> + Sync,
    {
        let endpoint = client.user_info_url()?.url().to_string();
        let req = HttpRequest::builder()
            .method("GET")
            .uri(endpoint)
            .header(
                header::AUTHORIZATION,
                format!("Bearer {}", access_token.secret()),
            )
            .header(header::ACCEPT, "application/json")
            .body(Vec::new())
            .ok()?;
        let resp = http.call(req).await.ok()?;
        if !resp.status().is_success() {
            return None;
        }
        match serde_json::from_slice::<Value>(resp.body()) {
            Ok(Value::Object(m)) => Some(m),
            _ => None,
        }
    }
}

/// Map an `openidconnect` claims-verification failure onto the right [`SsoError`]
/// (still a uniform 401 at the route; this only sets the audit reason).
fn map_claims_error(e: openidconnect::ClaimsVerificationError) -> SsoError {
    use openidconnect::ClaimsVerificationError as C;
    match e {
        C::Expired(m) => {
            tracing::debug!(reason = %m, "oidc id-token expired");
            SsoError::Expired
        }
        C::InvalidAudience(m) => {
            tracing::debug!(reason = %m, "oidc id-token audience mismatch");
            SsoError::AudienceMismatch
        }
        C::InvalidNonce(m) => {
            tracing::debug!(reason = %m, "oidc id-token nonce mismatch");
            SsoError::Replay
        }
        C::SignatureVerification(inner) => SsoError::SignatureInvalid(inner.to_string()),
        other => SsoError::TokenValidation(other.to_string()),
    }
}

/// The claims an identity is built from: the verified ID-token claims, enriched with
/// userinfo ONLY when its `sub` equals the ID token's (OIDC Core 5.3.2: otherwise the
/// userinfo values must not be used). When `require_verified_email` is on, a present
/// email claim (the mapped one, else `email`) must come with `email_verified: true`
/// (boolean, or the string `"true"` some IdPs send), or the sign-in is refused: an
/// account is matched by that address, and an IdP that lets users set an address
/// without proving it would otherwise let them sign in as its owner.
fn trusted_claims(
    subject: &str,
    id_claims: serde_json::Map<String, Value>,
    userinfo: Option<serde_json::Map<String, Value>>,
    map: &ClaimMap,
    require_verified_email: bool,
) -> Result<serde_json::Map<String, Value>, SsoError> {
    let mut merged = id_claims;
    if let Some(mut ui) = userinfo {
        if ui.get("sub").and_then(Value::as_str) == Some(subject) {
            // Verification belongs to the address attested by that source.
            // A replacement address must bring its own verification claim.
            let key = map.email.as_deref().unwrap_or("email");
            if !ui.contains_key(key) {
                ui.remove("email_verified");
            } else if ui.get(key) != merged.get(key) {
                merged.remove("email_verified");
            }
            merged.extend(ui);
        } else {
            tracing::warn!("oidc userinfo sub does not match the id token; userinfo ignored");
        }
    }
    if require_verified_email {
        let key = map.email.as_deref().unwrap_or("email");
        let has_email = pick(&merged, key).is_some_and(|e| !e.is_empty());
        let verified = match merged.get("email_verified") {
            Some(Value::Bool(b)) => *b,
            Some(Value::String(s)) => s.eq_ignore_ascii_case("true"),
            _ => false,
        };
        if has_email && !verified {
            return Err(SsoError::TokenValidation(
                "email claim is not verified by the identity provider".into(),
            ));
        }
    }
    Ok(merged)
}

/// Build the [`SsoIdentity`] from the merged claim object and the config
/// [`ClaimMap`]. `subject` is the authoritative (validated) ID-token `sub`.
fn map_identity(
    subject: String,
    merged: &serde_json::Map<String, Value>,
    map: &ClaimMap,
) -> SsoIdentity {
    let email = pick(merged, map.email.as_deref().unwrap_or("email"));
    let display_name = pick(merged, map.display.as_deref().unwrap_or("name"));
    let group_key = map.groups.as_deref().unwrap_or("groups");
    // Authentik group names can contain spaces. Never split one name into
    // multiple grants or coerce boolean and numeric claims for gated access.
    let groups = if map.requires_groups() {
        match merged.get(group_key) {
            Some(Value::String(name)) => vec![name.clone()],
            Some(Value::Array(names)) => names
                .iter()
                .filter_map(Value::as_str)
                .map(str::to_owned)
                .collect(),
            _ => Vec::new(),
        }
    } else {
        pick_groups(merged, group_key)
    };

    // The content-free scalar claim view for e3's advanced mapping + audit.
    let mut claims = std::collections::BTreeMap::new();
    for (k, v) in merged {
        if let Some(s) = scalar(v) {
            claims.insert(k.clone(), s);
        }
    }

    SsoIdentity {
        subject,
        email,
        display_name,
        groups,
        claims,
    }
}

/// A single scalar claim value as a string, or `None` for arrays/objects/null.
fn scalar(v: &Value) -> Option<String> {
    match v {
        Value::String(s) => Some(s.clone()),
        Value::Number(n) => Some(n.to_string()),
        Value::Bool(b) => Some(b.to_string()),
        _ => None,
    }
}

/// Pick a scalar claim by name.
fn pick(merged: &serde_json::Map<String, Value>, key: &str) -> Option<String> {
    merged.get(key).and_then(scalar)
}

/// Pick a multi-valued group claim: an array of strings, a single string, or a
/// space/comma-separated string.
fn pick_groups(merged: &serde_json::Map<String, Value>, key: &str) -> Vec<String> {
    match merged.get(key) {
        Some(Value::Array(items)) => items.iter().filter_map(scalar).collect(),
        Some(Value::String(s)) => s
            .split([',', ' '])
            .filter(|g| !g.is_empty())
            .map(str::to_string)
            .collect(),
        _ => Vec::new(),
    }
}

/// Parse the configured issuer into an `openidconnect::IssuerUrl` (the discovery
/// anchor). A real, compiling use of the vetted `openidconnect` tree.
pub fn issuer_url(cfg: &OidcConfig) -> Result<IssuerUrl, SsoError> {
    IssuerUrl::new(cfg.issuer_url.clone())
        .map_err(|e| SsoError::Config(format!("bad issuer_url: {e}")))
}

#[async_trait::async_trait]
impl SsoLogin for OidcProvider {
    async fn begin(&self, relay_state: Option<String>) -> Result<BeginRedirect, SsoError> {
        let http = Self::http_client()?;
        self.begin_impl(relay_state, &http).await
    }

    async fn complete(&self, callback: SsoCallback) -> Result<SsoIdentity, SsoError> {
        let http = Self::http_client()?;
        self.complete_impl(callback, &http).await
    }

    fn metadata(&self) -> Option<Metadata> {
        // OIDC advertises via the IdP discovery doc, not SP metadata.
        None
    }

    fn federated_logout(&self) -> Option<FederatedLogout> {
        let cfg = self.cfg();
        if !self.backend.enabled || !cfg.federated_logout {
            return None;
        }
        let binding = FederatedLogout {
            issuer: cfg.issuer_url.clone(),
            client_id: cfg.client_id.clone(),
            endpoint: self.end_session.get()?.clone(),
        };
        binding.url(cfg)?;
        Some(binding)
    }

    fn logout(&self, subject: &str) -> Option<Redirect> {
        // RP-initiated logout needs the `end_session_endpoint`, learned during a
        // prior discovery (begin/complete) and cached. Best-effort: no id_token
        // hint is available here, so we pass the subject as a logout hint.
        let endpoint = self.end_session.get()?;
        let url = EndSessionUrl::new(endpoint.clone()).ok()?;
        let req = LogoutRequest::from(url)
            .set_client_id(ClientId::new(self.cfg().client_id.clone()))
            .set_logout_hint(LogoutHint::new(subject.to_string()));
        Some(Redirect {
            url: req.http_get_url().to_string(),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{ClaimMap, SsoKind, SsoScope};

    fn oidc_backend(issuer: &str) -> SsoBackend {
        SsoBackend {
            id: "corp-oidc".into(),
            kind: SsoKind::Oidc,
            display_name: "Acme SSO".into(),
            scope: SsoScope::Deployment,
            enabled: true,
            config: SsoConfig::Oidc(OidcConfig {
                issuer_url: issuer.into(),
                client_id: "mailwoman".into(),
                redirect_url: "https://mail.example/api/sso/corp-oidc/callback".into(),
                scopes: vec!["openid".into(), "email".into()],
                ..Default::default()
            }),
            claim_map: ClaimMap::default(),
            secret: Some(b"client-secret".to_vec()),
        }
    }

    #[test]
    fn builds_from_valid_oidc_backend() {
        let p = OidcProvider::new(oidc_backend("https://idp.example")).unwrap();
        assert_eq!(p.backend().id, "corp-oidc");
    }

    #[test]
    fn rejects_bad_issuer_url() {
        assert!(matches!(
            OidcProvider::new(oidc_backend("not a url")),
            Err(SsoError::Config(_))
        ));
    }

    #[test]
    fn rejects_saml_backend() {
        let mut b = oidc_backend("https://idp.example");
        b.config = SsoConfig::Saml(Default::default());
        assert!(matches!(OidcProvider::new(b), Err(SsoError::Config(_))));
    }

    #[test]
    fn federated_logout_requires_consent_and_same_origin_https_discovery() {
        let mut backend = oidc_backend("https://idp.example/application/o/mailwoman/");
        let provider = OidcProvider::new(backend.clone()).unwrap();
        provider
            .end_session
            .set("https://idp.example/logout".into())
            .unwrap();
        assert!(provider.federated_logout().is_none());
        let SsoConfig::Oidc(config) = &mut backend.config else {
            unreachable!()
        };
        config.federated_logout = true;
        let mut current = config.clone();
        let provider = OidcProvider::new(backend.clone()).unwrap();
        assert!(provider.federated_logout().is_none());
        provider
            .end_session
            .set("https://idp.example/application/o/mailwoman/end-session/".into())
            .unwrap();
        let binding = provider.federated_logout().unwrap();
        assert_eq!(
            binding.url(&current).unwrap(),
            "https://idp.example/application/o/mailwoman/end-session/?client_id=mailwoman"
        );
        current.federated_logout = false;
        assert!(binding.url(&current).is_none());
        current.federated_logout = true;
        current.client_id = "another-client".into();
        assert!(binding.url(&current).is_none());
        for endpoint in [
            "http://idp.example/logout",
            "https://idp.example:8443/logout",
            "https://other.example/logout",
            "https://user@idp.example/logout",
            "https://idp.example/logout?next=https://other.example",
            "https://idp.example/logout#token",
        ] {
            let provider = OidcProvider::new(backend.clone()).unwrap();
            provider.end_session.set(endpoint.into()).unwrap();
            assert!(provider.federated_logout().is_none());
        }
    }

    #[test]
    fn federated_logout_wire_defaults_off_and_round_trips() {
        use crate::admin_wire::WireOidc;
        let wire: WireOidc = serde_json::from_str("{}").unwrap();
        assert!(!OidcConfig::from(wire).federated_logout);
        let wire: WireOidc = serde_json::from_str(r#"{"federatedLogout":true}"#).unwrap();
        let stored = OidcConfig::from(wire);
        assert!(stored.federated_logout);
        assert_eq!(
            serde_json::to_value(WireOidc::from(&stored)).unwrap()["federatedLogout"],
            true
        );
    }

    #[test]
    fn logout_none_before_discovery() {
        // No discovery has populated the end_session cache yet.
        let p = OidcProvider::new(oidc_backend("https://idp.example")).unwrap();
        assert!(p.logout("subject").is_none());
    }

    #[test]
    fn logout_builds_rp_initiated_url_when_cached() {
        let p = OidcProvider::new(oidc_backend("https://idp.example")).unwrap();
        p.end_session
            .set("https://idp.example/logout".into())
            .unwrap();
        let r = p.logout("user-123").expect("logout url");
        assert!(r.url.starts_with("https://idp.example/logout"));
        assert!(r.url.contains("client_id=mailwoman"));
    }

    #[test]
    fn map_identity_uses_claim_map_and_defaults() {
        let mut merged = serde_json::Map::new();
        merged.insert("email".into(), Value::String("a@b.test".into()));
        merged.insert("name".into(), Value::String("Ada".into()));
        merged.insert(
            "groups".into(),
            Value::Array(vec![
                Value::String("admins".into()),
                Value::String("users".into()),
            ]),
        );
        let id = map_identity("sub-1".into(), &merged, &ClaimMap::default());
        assert_eq!(id.subject, "sub-1");
        assert_eq!(id.email.as_deref(), Some("a@b.test"));
        assert_eq!(id.display_name.as_deref(), Some("Ada"));
        assert_eq!(id.groups, vec!["admins".to_string(), "users".into()]);
        assert!(id.claims.contains_key("email"));
    }

    #[test]
    fn map_identity_honours_custom_claim_names() {
        let mut merged = serde_json::Map::new();
        merged.insert("mail".into(), Value::String("c@d.test".into()));
        merged.insert("cn".into(), Value::String("Grace".into()));
        merged.insert("roles".into(), Value::String("staff eng".into()));
        let map = ClaimMap {
            email: Some("mail".into()),
            display: Some("cn".into()),
            groups: Some("roles".into()),
            username: None,
            ..Default::default()
        };
        let id = map_identity("sub-2".into(), &merged, &map);
        assert_eq!(id.email.as_deref(), Some("c@d.test"));
        assert_eq!(id.display_name.as_deref(), Some("Grace"));
        assert_eq!(id.groups, vec!["staff".to_string(), "eng".into()]);
    }

    // ── Fixture-driven begin→complete round-trip ────────────────────────────
    //
    // Recorded fixtures (generated offline from a test RSA key — see
    // `tests/fixtures/`): a discovery doc, the matching JWKS, and RS256 ID-token
    // variants. A mock `AsyncHttpClient` serves them so the real openidconnect
    // validation path (discovery, JWKS signature, iss/aud/exp/nonce, userinfo) runs
    // with NO live IdP. Injected via the private `*_impl` seams.

    use std::future::Future;
    use std::pin::Pin;
    use std::task::{Context, Poll};

    use openidconnect::http::Response;
    use openidconnect::{HttpRequest as OidcHttpRequest, HttpResponse};
    use serde_json::json;

    const DISCOVERY: &str = include_str!("../tests/fixtures/discovery.json");
    const JWKS: &str = include_str!("../tests/fixtures/jwks.json");
    const USERINFO: &str = include_str!("../tests/fixtures/userinfo.json");
    const ID_TOKEN_VALID: &str = include_str!("../tests/fixtures/id_token_valid.txt");
    const ID_TOKEN_TAMPERED: &str = include_str!("../tests/fixtures/id_token_tampered.txt");
    const ID_TOKEN_EXPIRED: &str = include_str!("../tests/fixtures/id_token_expired.txt");
    const ID_TOKEN_WRONG_AUD: &str = include_str!("../tests/fixtures/id_token_wrong_aud.txt");
    const ID_TOKEN_WRONG_NONCE: &str = include_str!("../tests/fixtures/id_token_wrong_nonce.txt");

    const FIXTURE_ISSUER: &str = "https://idp.test";
    const FIXTURE_CLIENT: &str = "mailwoman-rp";
    const BOUND_NONCE: &str = "the-bound-nonce";

    /// Minimal `std::error::Error` for the mock client.
    #[derive(Debug)]
    struct FixtureError(String);
    impl std::fmt::Display for FixtureError {
        fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
            write!(f, "fixture: {}", self.0)
        }
    }
    impl std::error::Error for FixtureError {}

    /// A mock HTTP client that serves the recorded fixtures by request path. The
    /// `/token` response embeds whichever ID token the test selected.
    struct FixtureClient {
        id_token: String,
        userinfo: String,
    }

    impl<'c> AsyncHttpClient<'c> for FixtureClient {
        type Error = FixtureError;
        type Future = Pin<Box<dyn Future<Output = Result<HttpResponse, FixtureError>> + 'c>>;

        fn call(&'c self, request: OidcHttpRequest) -> Self::Future {
            let path = request.uri().path().to_string();
            let id_token = self.id_token.clone();
            let userinfo = self.userinfo.clone();
            Box::pin(async move {
                let body: String = match path.as_str() {
                    "/application/o/mailwoman/.well-known/openid-configuration" => json!({
                        "issuer": AUTHENTIK_ISSUER,
                        "authorization_endpoint": "https://idp.test/application/o/authorize/",
                        "token_endpoint": "https://idp.test/application/o/token/",
                        "userinfo_endpoint": "https://idp.test/application/o/userinfo/",
                        "jwks_uri": "https://idp.test/application/o/mailwoman/jwks/",
                        "end_session_endpoint": "https://idp.test/application/o/mailwoman/end-session/",
                        "response_types_supported": ["code"],
                        "subject_types_supported": ["public"],
                        "id_token_signing_alg_values_supported": ["RS256"],
                        "token_endpoint_auth_methods_supported": ["client_secret_basic", "client_secret_post"]
                    }).to_string(),
                    "/application/o/mailwoman/jwks/" => json!({
                        "keys": [crate::issuer::public_jwk(TEST_PEM, "test-key").unwrap()]
                    }).to_string(),
                    "/.well-known/openid-configuration" => DISCOVERY.to_string(),
                    "/jwks" => JWKS.to_string(),
                    "/userinfo" | "/application/o/userinfo/" => userinfo,
                    "/token" | "/application/o/token/" => json!({
                        "access_token": "the-access-token",
                        "token_type": "Bearer",
                        "expires_in": 3600,
                        "id_token": id_token,
                    })
                    .to_string(),
                    other => return Err(FixtureError(format!("unexpected path {other}"))),
                };
                Response::builder()
                    .status(200)
                    .header("content-type", "application/json")
                    .body(body.into_bytes())
                    .map_err(|e| FixtureError(e.to_string()))
            })
        }
    }

    fn block_on<F: Future>(fut: F) -> F::Output {
        let mut fut = std::pin::pin!(fut);
        // A no-op waker so we can drive the fixture futures (which never truly
        // pend — every mock response is immediately ready) without a real async
        // runtime. Nothing observes the wake: the loop below re-polls regardless.
        let waker = std::task::Waker::noop();
        let mut cx = Context::from_waker(waker);
        loop {
            if let Poll::Ready(v) = fut.as_mut().poll(&mut cx) {
                return v;
            }
        }
    }

    fn fixture_provider() -> OidcProvider {
        let backend = SsoBackend {
            id: "corp-oidc".into(),
            kind: SsoKind::Oidc,
            display_name: "Acme SSO".into(),
            scope: SsoScope::Deployment,
            enabled: true,
            config: SsoConfig::Oidc(OidcConfig {
                issuer_url: FIXTURE_ISSUER.into(),
                client_id: FIXTURE_CLIENT.into(),
                redirect_url: "https://mail.example/api/sso/corp-oidc/callback".into(),
                scopes: vec!["openid".into(), "email".into(), "profile".into()],
                ..Default::default()
            }),
            claim_map: ClaimMap::default(),
            secret: Some(b"top-secret".to_vec()),
        };
        OidcProvider::new(backend).unwrap()
    }

    fn callback(id_nonce: &str) -> SsoCallback {
        let mut params = std::collections::BTreeMap::new();
        params.insert("code".to_string(), "auth-code-xyz".to_string());
        params.insert("state".to_string(), "opaque-state".to_string());
        SsoCallback {
            params,
            pending: PendingState::Oidc {
                pkce_verifier: "the-pkce-verifier-value-1234567890abcdef".into(),
                nonce: id_nonce.into(),
                relay_state: Some("/inbox".into()),
            },
        }
    }

    fn complete_with(id_token: &str, nonce: &str) -> Result<SsoIdentity, SsoError> {
        complete_with_userinfo(id_token, nonce, USERINFO)
    }

    fn complete_with_userinfo(
        id_token: &str,
        nonce: &str,
        userinfo: &str,
    ) -> Result<SsoIdentity, SsoError> {
        let p = fixture_provider();
        let http = FixtureClient {
            id_token: id_token.trim().to_string(),
            userinfo: userinfo.to_string(),
        };
        block_on(p.complete_impl(callback(nonce), &http))
    }

    fn userinfo_with(edit: impl FnOnce(&mut serde_json::Map<String, Value>)) -> String {
        let Value::Object(mut m) = serde_json::from_str(USERINFO).unwrap() else {
            panic!()
        };
        edit(&mut m);
        Value::Object(m).to_string()
    }

    #[test]
    fn complete_refuses_an_unverified_email() {
        for v in [json!(false), json!("false"), Value::Null] {
            let ui = userinfo_with(|m| {
                m.insert("email_verified".into(), v.clone());
            });
            let e = complete_with_userinfo(ID_TOKEN_VALID, BOUND_NONCE, &ui).unwrap_err();
            assert!(matches!(e, SsoError::TokenValidation(_)), "{v}: {e:?}");
        }
        let ui = userinfo_with(|m| {
            m.remove("email_verified");
        });
        assert!(complete_with_userinfo(ID_TOKEN_VALID, BOUND_NONCE, &ui).is_err());
        let ui = userinfo_with(|m| {
            m.insert("email_verified".into(), json!("true"));
        });
        assert!(complete_with_userinfo(ID_TOKEN_VALID, BOUND_NONCE, &ui).is_ok());
    }

    #[test]
    fn userinfo_for_another_subject_is_ignored() {
        // A userinfo answer for a different `sub` must not lend its email.
        let ui = userinfo_with(|m| {
            m.insert("sub".into(), json!("someone-else"));
            m.insert("email".into(), json!("victim@corp.test"));
        });
        let id = complete_with_userinfo(ID_TOKEN_VALID, BOUND_NONCE, &ui);
        // The id token's own claims remain; userinfo's email/name are not used.
        match id {
            Ok(id) => {
                assert_ne!(id.email.as_deref(), Some("victim@corp.test"));
                assert_eq!(id.display_name, None, "userinfo name not merged");
            }
            Err(e) => assert!(matches!(e, SsoError::TokenValidation(_)), "{e:?}"),
        }
    }

    #[test]
    fn trusted_claims_opt_out_and_custom_email_claim() {
        let id: serde_json::Map<String, Value> =
            serde_json::from_value(json!({ "sub": "s", "mail": "a@x.test" })).unwrap();
        let map = ClaimMap {
            email: Some("mail".into()),
            ..Default::default()
        };
        assert!(trusted_claims("s", id.clone(), None, &map, true).is_err());
        assert!(trusted_claims("s", id.clone(), None, &map, false).is_ok());
        // No email at all: nothing to verify, matching falls back to username/sub.
        let bare: serde_json::Map<String, Value> =
            serde_json::from_value(json!({ "sub": "s" })).unwrap();
        assert!(trusted_claims("s", bare, None, &ClaimMap::default(), true).is_ok());
    }

    #[test]
    fn userinfo_address_cannot_inherit_another_address_verification() {
        let id = json!({"sub":"s","email":"a@example.test","email_verified":true});
        let ui = json!({"sub":"s","email":"b@example.test"});
        assert!(
            trusted_claims(
                "s",
                id.as_object().unwrap().clone(),
                ui.as_object().cloned(),
                &ClaimMap::default(),
                true
            )
            .is_err()
        );
        let id = json!({"sub":"s","email":"a@example.test","email_verified":false});
        let ui = json!({"sub":"s","email_verified":true});
        assert!(
            trusted_claims(
                "s",
                id.as_object().unwrap().clone(),
                ui.as_object().cloned(),
                &ClaimMap::default(),
                true
            )
            .is_err()
        );
    }

    #[test]
    fn begin_builds_pkce_auth_url_and_pending() {
        let p = fixture_provider();
        let http = FixtureClient {
            id_token: ID_TOKEN_VALID.trim().to_string(),
            userinfo: USERINFO.to_string(),
        };
        let out = block_on(p.begin_impl(Some("/calendar".into()), &http)).unwrap();

        assert!(out.url.starts_with("https://idp.test/authorize"));
        assert!(out.url.contains("code_challenge="));
        assert!(out.url.contains("code_challenge_method=S256"));
        assert!(out.url.contains(&format!("state={}", out.state_token)));
        assert!(out.url.contains("nonce="));
        assert!(out.url.contains("scope=openid"));
        assert_eq!(out.state_token.len(), 64, "256-bit hex correlator");
        match out.pending {
            PendingState::Oidc {
                pkce_verifier,
                nonce,
                relay_state,
            } => {
                assert!(!pkce_verifier.is_empty());
                assert!(!nonce.is_empty());
                assert_eq!(relay_state.as_deref(), Some("/calendar"));
            }
            _ => panic!("expected OIDC pending state"),
        }
        // Discovery during begin() caches the end_session endpoint for logout().
        let logout = p.logout("user-abc-123").expect("rp-initiated logout url");
        assert!(logout.url.starts_with("https://idp.test/logout"));
    }

    #[test]
    fn complete_valid_round_trip_yields_identity() {
        let id = complete_with(ID_TOKEN_VALID, BOUND_NONCE).expect("valid login");
        assert_eq!(id.subject, "user-abc-123");
        assert_eq!(id.email.as_deref(), Some("ada@corp.test"));
        // display_name + groups come from the userinfo enrichment.
        assert_eq!(id.display_name.as_deref(), Some("Ada Lovelace"));
        assert_eq!(id.groups, vec!["admins".to_string(), "staff".into()]);
        // Raw claim view carries scalars, never tokens.
        assert_eq!(
            id.claims.get("sub").map(String::as_str),
            Some("user-abc-123")
        );
        assert!(!id.claims.values().any(|v| v.contains("the-access-token")));
    }

    // Authentik's recommended per-provider issuer has a trailing slash. Discovery
    // and keys are application-specific, while the code exchange is instance-wide.
    const AUTHENTIK_ISSUER: &str = "https://idp.test/application/o/mailwoman/";
    const TEST_PEM: &str = include_str!("../tests/fixtures/test_rsa_2048.pem");

    #[test]
    fn authentik_mailbox_groups_require_exact_names() {
        let map = ClaimMap {
            groups: Some("roles".into()),
            mailbox_any_groups: vec!["Mail users".into(), "true".into()],
            ..Default::default()
        };
        for (roles, allowed) in [
            (json!("Mail users"), true),
            (json!(["Mail users", "Support"]), true),
            (json!("Mail users,Support"), false),
            (json!([true, 123]), false),
            (Value::Null, false),
        ] {
            let data = json!({"roles":roles,"groups":["Mail users"]});
            let identity = map_identity("s".into(), data.as_object().unwrap(), &map);
            assert_eq!(map.mailbox_denial(&identity).is_none(), allowed);
        }
    }

    #[test]
    fn authentik_per_application_issuer_round_trip() {
        let mut backend = oidc_backend(AUTHENTIK_ISSUER);
        backend.id = "authentik".into();
        backend.claim_map.groups = Some("mailwoman_groups".into());
        backend.claim_map.mailbox_any_groups = vec!["Mail users".into()];
        let SsoConfig::Oidc(config) = &mut backend.config else {
            unreachable!()
        };
        config.redirect_url = "https://mail.example/api/sso/authentik/callback".into();
        config.scopes = OidcConfig::default().scopes;
        let provider = OidcProvider::new(backend).unwrap();
        let mut http = FixtureClient {
            id_token: String::new(),
            userinfo: USERINFO.into(),
        };
        let begin = block_on(provider.begin_impl(None, &http)).unwrap();
        assert!(
            begin
                .url
                .starts_with("https://idp.test/application/o/authorize/?")
        );
        assert!(begin.url.contains("code_challenge_method=S256"));
        assert!(!begin.url.contains("client-secret"));
        let PendingState::Oidc { nonce, .. } = &begin.pending else {
            unreachable!()
        };
        let now = chrono::Utc::now().timestamp();
        http.id_token = crate::issuer::sign_id_token(
            TEST_PEM,
            "test-key",
            json!({
                "iss": AUTHENTIK_ISSUER, "sub": "user-abc-123", "aud": "mailwoman",
                "iat": now, "exp": now + 300, "nonce": nonce, "sid": "fixture",
                "mailwoman_groups": ["Mail users", "Support"],
            }),
            "the-access-token",
        )
        .unwrap();
        let identity = block_on(
            provider.complete_impl(
                SsoCallback {
                    params: [
                        ("code".into(), "fixture-code".into()),
                        ("state".into(), begin.state_token),
                    ]
                    .into_iter()
                    .collect(),
                    pending: begin.pending,
                },
                &http,
            ),
        )
        .unwrap();
        assert_eq!(identity.email.as_deref(), Some("ada@corp.test"));
        assert_eq!(identity.groups, ["Mail users", "Support"]);
        assert_eq!(provider.backend().claim_map.mailbox_denial(&identity), None);
        assert!(
            provider
                .logout(&identity.subject)
                .unwrap()
                .url
                .starts_with("https://idp.test/application/o/mailwoman/end-session/?")
        );
    }

    #[test]
    fn complete_rejects_tampered_signature() {
        let e = complete_with(ID_TOKEN_TAMPERED, BOUND_NONCE).unwrap_err();
        assert!(matches!(e, SsoError::SignatureInvalid(_)), "got {e:?}");
        assert_eq!(e.login_status(), 401);
    }

    #[test]
    fn complete_rejects_wrong_audience() {
        let e = complete_with(ID_TOKEN_WRONG_AUD, BOUND_NONCE).unwrap_err();
        assert!(matches!(e, SsoError::AudienceMismatch), "got {e:?}");
    }

    #[test]
    fn complete_rejects_wrong_nonce_as_replay() {
        // Token was minted with a different nonce than the pending state holds.
        let e = complete_with(ID_TOKEN_WRONG_NONCE, BOUND_NONCE).unwrap_err();
        assert!(matches!(e, SsoError::Replay), "got {e:?}");
    }

    #[test]
    fn complete_rejects_expired_token() {
        let e = complete_with(ID_TOKEN_EXPIRED, BOUND_NONCE).unwrap_err();
        assert!(matches!(e, SsoError::Expired), "got {e:?}");
    }

    #[test]
    fn complete_rejects_saml_pending_as_replay() {
        // A resolved SAML pending state on an OIDC provider ⇒ correlation failure.
        let p = fixture_provider();
        let http = FixtureClient {
            id_token: ID_TOKEN_VALID.trim().to_string(),
            userinfo: USERINFO.to_string(),
        };
        let cb = SsoCallback {
            params: std::collections::BTreeMap::new(),
            pending: PendingState::Saml {
                request_id: "_abc".into(),
                relay_state: None,
            },
        };
        let e = block_on(p.complete_impl(cb, &http)).unwrap_err();
        assert!(matches!(e, SsoError::Replay), "got {e:?}");
    }

    #[test]
    fn complete_rejects_missing_code() {
        let p = fixture_provider();
        let http = FixtureClient {
            id_token: ID_TOKEN_VALID.trim().to_string(),
            userinfo: USERINFO.to_string(),
        };
        let cb = SsoCallback {
            params: std::collections::BTreeMap::new(), // no `code`
            pending: PendingState::Oidc {
                pkce_verifier: "v".into(),
                nonce: BOUND_NONCE.into(),
                relay_state: None,
            },
        };
        let e = block_on(p.complete_impl(cb, &http)).unwrap_err();
        assert!(matches!(e, SsoError::TokenValidation(_)), "got {e:?}");
    }
}
