//! Host-side Exchange ActiveSync OAuth endpoints and grant handling.
//!
//! The Exchange Online profile targets public-cloud Entra tenants. Exchange
//! on-premises has deployment-specific AD FS or Entra hybrid authorities and
//! requires separate enrollment. The caller owns session/state validation,
//! account admission, and sealed persistence of refresh credentials.

use std::{
    fmt,
    time::{Duration, Instant},
};

use base64::{Engine as _, engine::general_purpose::URL_SAFE_NO_PAD};
use mw_activesync::options::SERVICE_PATH;
use reqwest::Url;
use serde::Deserialize;
use sha2::{Digest, Sha256};
use uuid::Uuid;
use zeroize::Zeroizing;

use crate::v7_mount::oauth_client::{FormPoster, FormResponse, OauthError};

const EXCHANGE_HOST: &str = "outlook.office365.com";
const AUTHORITY_HOST: &str = "login.microsoftonline.com";
const DELEGATED_SCOPE: &str = "EAS.AccessAsUser.All";
pub(crate) const EXCHANGE_SCOPE: &str = "https://outlook.office365.com/EAS.AccessAsUser.All";
const CONSENT_SCOPES: &str = "https://outlook.office365.com/EAS.AccessAsUser.All offline_access";
const MAX_FORM_BYTES: usize = 64 * 1024;
const MAX_TOKEN_BYTES: usize = 16_384 - "Bearer ".len();
const TOKEN_TIMEOUT: Duration = Duration::from_secs(15);

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub(crate) enum Error {
    Configuration,
    Binding,
    Transport,
    TokenRejected,
    Malformed,
    MissingScope,
    MissingRefreshToken,
    Expired,
}

impl fmt::Display for Error {
    fn fmt(&self, out: &mut fmt::Formatter<'_>) -> fmt::Result {
        out.write_str(match self {
            Self::Configuration => "invalid ActiveSync OAuth configuration",
            Self::Binding => "ActiveSync OAuth account or endpoint mismatch",
            Self::Transport => "ActiveSync OAuth egress refused or failed",
            Self::TokenRejected => "Exchange Online rejected the ActiveSync OAuth grant",
            Self::Malformed => "invalid Exchange Online token response",
            Self::MissingScope => "Exchange Online did not grant the ActiveSync scope",
            Self::MissingRefreshToken => {
                "Exchange Online did not issue an ActiveSync refresh token"
            }
            Self::Expired => "the ActiveSync access token has expired",
        })
    }
}

impl std::error::Error for Error {}

/// Bind every grant to one account and one tenant-specific application. A
/// generic Graph credential cache cannot supply grants for this profile.
#[derive(Clone, Eq, PartialEq)]
pub(crate) struct ExchangeOnline {
    tenant_id: Uuid,
    client_id: Uuid,
    account_id: String,
}

impl fmt::Debug for ExchangeOnline {
    fn fmt(&self, out: &mut fmt::Formatter<'_>) -> fmt::Result {
        out.debug_struct("ExchangeOnline").finish_non_exhaustive()
    }
}

impl ExchangeOnline {
    pub(crate) fn new(tenant_id: Uuid, client_id: Uuid, account_id: String) -> Result<Self, Error> {
        if tenant_id.is_nil() || client_id.is_nil() || !bounded_secret(&account_id, 256) {
            return Err(Error::Configuration);
        }
        Ok(Self {
            tenant_id,
            client_id,
            account_id,
        })
    }

    /// The public-cloud Exchange service. Autodiscover and cross-host redirects
    /// require separate authorization and cannot change this token's target.
    pub(crate) fn service_endpoint(&self) -> Url {
        let mut endpoint = Url::parse("https://outlook.office365.com/").expect("constant URL");
        endpoint.set_path(SERVICE_PATH);
        endpoint
    }

    fn authority_endpoint(&self, operation: &str) -> Url {
        let mut endpoint = Url::parse("https://login.microsoftonline.com/").expect("constant URL");
        endpoint.set_path(&format!("/{}/oauth2/v2.0/{operation}", self.tenant_id));
        endpoint
    }

    /// The caller must persist a one-use, session-bound state and verifier,
    /// and supply its registered HTTPS callback URL from trusted configuration.
    pub(crate) fn authorize_url(
        &self,
        callback: &Url,
        state: &str,
        verifier: &str,
    ) -> Result<Url, Error> {
        if !secure_url(callback)
            || callback.query().is_some()
            || !bounded_secret(state, 1024)
            || !valid_verifier(verifier)
        {
            return Err(Error::Configuration);
        }
        let challenge = URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()));
        let mut endpoint = self.authority_endpoint("authorize");
        endpoint
            .query_pairs_mut()
            .append_pair("client_id", &self.client_id.to_string())
            .append_pair("response_type", "code")
            .append_pair("redirect_uri", callback.as_str())
            .append_pair("response_mode", "query")
            .append_pair("scope", CONSENT_SCOPES)
            .append_pair("state", state)
            .append_pair("code_challenge", &challenge)
            .append_pair("code_challenge_method", "S256");
        Ok(endpoint)
    }

    /// Exchange an authorization code after the caller validates one-use
    /// callback state. Mailbox ownership must be verified with Exchange before
    /// the first grant is attached to a live account.
    async fn exchange_code(
        &self,
        poster: &impl FormPoster,
        callback: &Url,
        code: &str,
        verifier: &str,
        client_secret: Option<&str>,
    ) -> Result<ExchangeGrant, Error> {
        if !secure_url(callback)
            || callback.query().is_some()
            || !bounded_secret(code, MAX_TOKEN_BYTES)
            || !valid_verifier(verifier)
        {
            return Err(Error::Configuration);
        }
        self.post_grant(
            poster,
            &[
                ("grant_type", "authorization_code"),
                ("redirect_uri", callback.as_str()),
                ("code", code),
                ("code_verifier", verifier),
            ],
            client_secret,
            None,
        )
        .await
    }

    async fn refresh(
        &self,
        poster: &impl FormPoster,
        prior: &ExchangeGrant,
        client_secret: Option<&str>,
    ) -> Result<ExchangeGrant, Error> {
        if self != &prior.binding {
            return Err(Error::Binding);
        }
        self.post_grant(
            poster,
            &[
                ("grant_type", "refresh_token"),
                ("refresh_token", prior.refresh_token.as_str()),
            ],
            client_secret,
            Some(&prior.refresh_token),
        )
        .await
    }

    async fn post_grant(
        &self,
        poster: &impl FormPoster,
        parameters: &[(&str, &str)],
        client_secret: Option<&str>,
        prior_refresh_token: Option<&str>,
    ) -> Result<ExchangeGrant, Error> {
        let client_id = self.client_id.to_string();
        let mut form = vec![("client_id", client_id.as_str()), ("scope", CONSENT_SCOPES)];
        form.extend(parameters.iter().copied());
        if let Some(secret) = client_secret {
            if !bounded_secret(secret, MAX_TOKEN_BYTES) {
                return Err(Error::Configuration);
            }
            form.push(("client_secret", secret));
        }
        let endpoint = self.authority_endpoint("token");
        let response = poster
            .post_form(endpoint.as_str(), &form)
            .await
            .map_err(|_| Error::Transport)?;
        self.decode_grant(response, prior_refresh_token)
    }

    fn decode_grant(
        &self,
        response: FormResponse,
        prior_refresh_token: Option<&str>,
    ) -> Result<ExchangeGrant, Error> {
        let body = Zeroizing::new(response.body);
        if response.status != 200 {
            return Err(Error::TokenRejected);
        }
        if body.len() > MAX_FORM_BYTES {
            return Err(Error::Malformed);
        }
        let TokenWire {
            token_type,
            access_token,
            refresh_token,
            scope,
            expires_in,
        } = serde_json::from_str(&body).map_err(|_| Error::Malformed)?;
        let access_token = Zeroizing::new(access_token);
        let refresh_token = refresh_token.map(Zeroizing::new);
        if !token_type.eq_ignore_ascii_case("Bearer")
            || !valid_bearer(&access_token)
            || expires_in == 0
        {
            return Err(Error::Malformed);
        }
        // Entra can return the scopes with the resource URI or as short names.
        // A short name is accepted only from the same tenant-specific OAuth
        // exchange that requested this exact Exchange resource.
        let scopes = scope.split_ascii_whitespace();
        if !scopes
            .clone()
            .any(|scope| matches!(scope, DELEGATED_SCOPE | EXCHANGE_SCOPE))
            || scopes
                .into_iter()
                .any(|scope| !matches!(scope, DELEGATED_SCOPE | EXCHANGE_SCOPE | "offline_access"))
        {
            return Err(Error::MissingScope);
        }
        let refresh_token = match refresh_token {
            Some(token) if bounded_secret(&token, MAX_TOKEN_BYTES) => token,
            Some(_) => return Err(Error::Malformed),
            None => Zeroizing::new(
                prior_refresh_token
                    .ok_or(Error::MissingRefreshToken)?
                    .to_owned(),
            ),
        };
        let expires_at = Instant::now()
            .checked_add(Duration::from_secs(expires_in))
            .ok_or(Error::Malformed)?;
        Ok(ExchangeGrant {
            binding: self.clone(),
            access_token,
            refresh_token,
            expires_at,
        })
    }
}

#[derive(Deserialize)]
struct TokenWire {
    token_type: String,
    access_token: String,
    refresh_token: Option<String>,
    #[serde(default)]
    scope: String,
    expires_in: u64,
}

pub(crate) struct ExchangeGrant {
    binding: ExchangeOnline,
    access_token: Zeroizing<String>,
    refresh_token: Zeroizing<String>,
    expires_at: Instant,
}

impl fmt::Debug for ExchangeGrant {
    fn fmt(&self, out: &mut fmt::Formatter<'_>) -> fmt::Result {
        out.debug_struct("ExchangeGrant").finish_non_exhaustive()
    }
}

impl ExchangeGrant {
    /// Treat the token as opaque (Microsoft Entra's access-token contract).
    /// The same account/tenant registration and exact ActiveSync resource must
    /// be in use when preparing the bearer header.
    pub(crate) fn authorization_for(
        &self,
        binding: &ExchangeOnline,
        target: &Url,
    ) -> Result<Zeroizing<String>, Error> {
        if binding != &self.binding
            || !secure_url(target)
            || target.host_str() != Some(EXCHANGE_HOST)
            || target.port().is_some()
            || target.path() != SERVICE_PATH
        {
            return Err(Error::Binding);
        }
        if Instant::now() >= self.expires_at {
            return Err(Error::Expired);
        }
        Ok(Zeroizing::new(format!(
            "Bearer {}",
            self.access_token.as_str()
        )))
    }
}

/// Accept an explicitly configured, operator-approved on-premises service URL.
/// Password support is independent of on-premises AD FS and hybrid OAuth.
pub(crate) fn on_premises_endpoint(mut endpoint: Url) -> Result<Url, Error> {
    if !secure_url(&endpoint)
        || endpoint.query().is_some()
        || endpoint.host_str().is_some_and(|host| {
            [
                "office365.com",
                "office.com",
                "office365.us",
                "office365.cn",
                "microsoftonline.com",
                "microsoft.com",
            ]
            .iter()
            .any(|cloud| {
                host == *cloud
                    || host
                        .strip_suffix(cloud)
                        .is_some_and(|prefix| prefix.ends_with('.'))
            })
        })
    {
        return Err(Error::Configuration);
    }
    if endpoint.path() == "/" {
        endpoint.set_path(SERVICE_PATH);
    }
    if !endpoint.path().eq_ignore_ascii_case(SERVICE_PATH)
        && !endpoint
            .path()
            .eq_ignore_ascii_case("/Microsoft-Server-ActiveSync/default.eas")
    {
        return Err(Error::Configuration);
    }
    Ok(endpoint)
}

fn secure_url(url: &Url) -> bool {
    url.scheme() == "https"
        && url.host_str().is_some()
        && url.username().is_empty()
        && url.password().is_none()
        && url.fragment().is_none()
}

fn bounded_secret(value: &str, max: usize) -> bool {
    !value.is_empty() && value.len() <= max && value.bytes().all(|byte| byte.is_ascii_graphic())
}

fn valid_bearer(value: &str) -> bool {
    let token = value.trim_end_matches('=');
    bounded_secret(value, MAX_TOKEN_BYTES)
        && !token.is_empty()
        && token.bytes().all(|byte| {
            byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'.' | b'_' | b'~' | b'+' | b'/')
        })
}

fn valid_verifier(value: &str) -> bool {
    (43..=128).contains(&value.len())
        && value
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'.' | b'_' | b'~'))
}

/// Reuse the host's egress plan for exact tenant token requests. Construct this
/// only after resolving the live account binding and approved policy domain.
pub(crate) struct ExchangePoster<'a> {
    binding: &'a ExchangeOnline,
    policy_domain: &'a str,
    plan: &'a mw_egress::plan::EgressPlan,
}

impl<'a> ExchangePoster<'a> {
    pub(crate) fn new(
        binding: &'a ExchangeOnline,
        policy_domain: &'a str,
        plan: &'a mw_egress::plan::EgressPlan,
    ) -> Self {
        Self {
            binding,
            policy_domain,
            plan,
        }
    }

    pub(crate) async fn exchange_code(
        &self,
        callback: &Url,
        code: &str,
        verifier: &str,
        client_secret: Option<&str>,
    ) -> Result<ExchangeGrant, Error> {
        self.binding
            .exchange_code(self, callback, code, verifier, client_secret)
            .await
    }

    pub(crate) async fn refresh(
        &self,
        prior: &ExchangeGrant,
        client_secret: Option<&str>,
    ) -> Result<ExchangeGrant, Error> {
        self.binding.refresh(self, prior, client_secret).await
    }
}

#[async_trait::async_trait]
impl FormPoster for ExchangePoster<'_> {
    async fn post_form(
        &self,
        url: &str,
        form: &[(&str, &str)],
    ) -> Result<FormResponse, OauthError> {
        let failure = || OauthError::Transport(Error::Transport.to_string());
        let target = self.binding.authority_endpoint("token");
        if url != target.as_str()
            || target.host_str() != Some(AUTHORITY_HOST)
            || self.policy_domain.is_empty()
        {
            return Err(OauthError::Config(Error::Binding.to_string()));
        }
        let encoded = Zeroizing::new(
            url::form_urlencoded::Serializer::new(String::new())
                .extend_pairs(form.iter().copied())
                .finish(),
        );
        if encoded.len() > MAX_FORM_BYTES {
            return Err(OauthError::Config(Error::Configuration.to_string()));
        }
        let headers = [(
            "Content-Type".into(),
            "application/x-www-form-urlencoded".into(),
        )];
        let metadata = mw_egress::ResponseMetadata::default();
        let request = mw_egress::plan::Request::plugin(
            mw_egress::TrafficClass::Oauth,
            mw_egress::PluginHttp {
                connection: None,
                additional_roots: &[],
                method: "POST",
                headers: &headers,
            },
            Some(mw_egress::OutBody {
                content_type: "application/x-www-form-urlencoded",
                bytes: encoded.as_bytes(),
            }),
        )
        .map_err(|_| failure())?
        .for_domain(self.policy_domain)
        .response_limit(MAX_FORM_BYTES)
        .capture_response(&metadata);
        let response = tokio::time::timeout(
            TOKEN_TIMEOUT,
            mw_egress::plan::send_with(self.plan, target, &request),
        )
        .await
        .map_err(|_| failure())?;
        let status = metadata.snapshot().ok_or_else(failure)?.status;
        let bytes = response.outcome.map_err(|_| failure())?;
        let body = String::from_utf8(bytes).map_err(|_| failure())?;
        Ok(FormResponse { status, body })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicUsize, Ordering};

    const VERIFIER: &str = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
    const CHALLENGE: &str = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";
    const TENANT: Uuid = Uuid::from_u128(1);
    const CLIENT: Uuid = Uuid::from_u128(2);

    fn binding() -> ExchangeOnline {
        ExchangeOnline::new(TENANT, CLIENT, "local-account".to_owned()).unwrap()
    }

    fn reply(scope: &str, refresh: Option<&str>) -> FormResponse {
        FormResponse {
            status: 200,
            body: serde_json::json!({
                "access_token": "secret.access-token", "refresh_token": refresh,
                "scope": scope, "token_type": "Bearer", "expires_in": 3600,
            })
            .to_string(),
        }
    }

    #[test]
    fn requests_only_exchange_delegated_scope_in_the_named_tenant_with_pkce() {
        let binding = binding();
        let callback = Url::parse("https://webmail.example.test/oauth/exchange").unwrap();
        let url = binding
            .authorize_url(&callback, "opaque-state", VERIFIER)
            .unwrap();
        assert_eq!(url.host_str(), Some(AUTHORITY_HOST));
        assert_eq!(url.path(), format!("/{TENANT}/oauth2/v2.0/authorize"));
        let arguments: std::collections::BTreeMap<_, _> = url.query_pairs().collect();
        assert_eq!(arguments["scope"], CONSENT_SCOPES);
        assert_eq!(arguments["code_challenge"], CHALLENGE);
        assert_eq!(arguments["code_challenge_method"], "S256");
        assert_eq!(arguments["redirect_uri"], callback.as_str());
        assert!(!url.as_str().contains(VERIFIER));
        assert!(ExchangeOnline::new(Uuid::nil(), CLIENT, "local-account".into()).is_err());
        assert_eq!(
            binding.authorize_url(&callback, "opaque-state", "too short"),
            Err(Error::Configuration)
        );
    }

    #[test]
    fn token_requires_the_same_scope_account_tenant_and_exact_service() {
        let binding = binding();
        let grant = binding
            .decode_grant(reply(EXCHANGE_SCOPE, Some("refresh-secret")), None)
            .unwrap();
        let mut endpoint = binding.service_endpoint();
        endpoint.query_pairs_mut().append_pair("Cmd", "FolderSync");
        assert_eq!(
            grant
                .authorization_for(&binding, &endpoint)
                .unwrap()
                .as_str(),
            "Bearer secret.access-token"
        );
        assert!(!format!("{grant:?}").contains("secret"));
        let another_tenant =
            ExchangeOnline::new(Uuid::from_u128(3), CLIENT, "local-account".into()).unwrap();
        let another_account = ExchangeOnline::new(TENANT, CLIENT, "other-account".into()).unwrap();
        for different in [&another_tenant, &another_account] {
            assert_eq!(
                grant.authorization_for(different, &endpoint).unwrap_err(),
                Error::Binding
            );
        }
        for target in [
            "https://graph.microsoft.com/Microsoft-Server-ActiveSync",
            "https://outlook.office365.com.example.test/Microsoft-Server-ActiveSync",
            "https://outlook.office365.com:444/Microsoft-Server-ActiveSync",
            "https://outlook.office365.com/EWS/Exchange.asmx",
            "https://name@outlook.office365.com/Microsoft-Server-ActiveSync",
            "http://outlook.office365.com/Microsoft-Server-ActiveSync",
        ] {
            let target = Url::parse(target).unwrap();
            assert_eq!(
                grant.authorization_for(&binding, &target).unwrap_err(),
                Error::Binding
            );
        }
        for scope in [
            "Mail.Read",
            "https://graph.microsoft.com/EAS.AccessAsUser.All",
            "EAS.AccessAsUser.All https://graph.microsoft.com/Mail.Read",
            "",
        ] {
            assert_eq!(
                binding
                    .decode_grant(reply(scope, Some("refresh-secret")), None)
                    .unwrap_err(),
                Error::MissingScope
            );
        }
    }

    #[test]
    fn refresh_requires_a_bound_grant_and_respects_refresh_rotation() {
        let binding = binding();
        assert_eq!(
            binding
                .decode_grant(reply(DELEGATED_SCOPE, None), None)
                .unwrap_err(),
            Error::MissingRefreshToken
        );
        let old = binding
            .decode_grant(reply(DELEGATED_SCOPE, Some("original")), None)
            .unwrap();
        let kept = binding
            .decode_grant(reply(EXCHANGE_SCOPE, None), Some(&old.refresh_token))
            .unwrap();
        let rotated = binding
            .decode_grant(
                reply(EXCHANGE_SCOPE, Some("replacement")),
                Some(&old.refresh_token),
            )
            .unwrap();
        assert_eq!(kept.refresh_token.as_str(), "original");
        assert_eq!(rotated.refresh_token.as_str(), "replacement");
    }

    #[tokio::test]
    async fn exchange_and_refresh_use_only_the_tenant_token_endpoint() {
        struct TestPoster(AtomicUsize);

        #[async_trait::async_trait]
        impl FormPoster for TestPoster {
            async fn post_form(
                &self,
                url: &str,
                form: &[(&str, &str)],
            ) -> Result<FormResponse, OauthError> {
                assert_eq!(
                    url,
                    format!("https://{AUTHORITY_HOST}/{TENANT}/oauth2/v2.0/token")
                );
                let form: std::collections::BTreeMap<_, _> = form.iter().copied().collect();
                assert_eq!(form["scope"], CONSENT_SCOPES);
                assert_eq!(form["client_id"], CLIENT.to_string());
                let response = match self.0.fetch_add(1, Ordering::Relaxed) {
                    0 => {
                        assert_eq!(form["grant_type"], "authorization_code");
                        assert_eq!(form["code_verifier"], VERIFIER);
                        assert_eq!(
                            form["redirect_uri"],
                            "https://webmail.example.test/oauth/exchange"
                        );
                        reply(EXCHANGE_SCOPE, Some("original"))
                    }
                    1 => {
                        assert_eq!(form["grant_type"], "refresh_token");
                        assert_eq!(form["refresh_token"], "original");
                        reply(EXCHANGE_SCOPE, Some("replacement"))
                    }
                    _ => panic!("unexpected token request"),
                };
                Ok(response)
            }
        }

        let binding = binding();
        let other = ExchangeOnline::new(TENANT, CLIENT, "other-account".to_owned()).unwrap();
        let poster = TestPoster(AtomicUsize::new(0));
        let callback = Url::parse("https://webmail.example.test/oauth/exchange").unwrap();
        let grant = binding
            .exchange_code(&poster, &callback, "code", VERIFIER, None)
            .await
            .unwrap();
        // The concrete transport must reject a malformed verifier and a
        // foreign account grant before any HTTP request can be constructed.
        let plan = mw_egress::plan::EgressPlan::default();
        let transport = ExchangePoster::new(&other, "", &plan);
        assert_eq!(
            transport
                .exchange_code(&callback, "code", "short", None)
                .await
                .unwrap_err(),
            Error::Configuration
        );
        assert_eq!(
            transport.refresh(&grant, None).await.unwrap_err(),
            Error::Binding
        );
        assert_eq!(
            other.refresh(&poster, &grant, None).await.unwrap_err(),
            Error::Binding
        );
        let new_grant = binding.refresh(&poster, &grant, None).await.unwrap();
        assert_eq!(new_grant.refresh_token.as_str(), "replacement");

        use crate::active_sync_upstream::{Client, Error as ClientError};
        use std::sync::Arc;

        let key = mw_store::ServerKey::from_hex(
            "00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff",
        )
        .unwrap();
        let store = mw_store::Store::open_in_memory(key).await.unwrap();
        let new_grant = Arc::new(new_grant);
        let construct = |binding| {
            Client::for_exchange_online(
                store.clone(),
                binding,
                new_grant.clone(),
                "example.test".into(),
                "alice@example.test".into(),
                "FixtureDevice".into(),
            )
        };
        assert_eq!(construct(other).unwrap_err(), ClientError::Credentials);
        assert!(construct(binding).is_ok());
    }

    #[test]
    fn on_premises_requires_an_explicit_tls_service() {
        let endpoint =
            on_premises_endpoint(Url::parse("https://exchange.example.test:8443/").unwrap())
                .unwrap();
        assert_eq!(endpoint.path(), SERVICE_PATH);
        assert_eq!(endpoint.port(), Some(8443));
        for target in [
            "https://outlook.office365.com/Microsoft-Server-ActiveSync",
            "https://outlook.office365.us/Microsoft-Server-ActiveSync",
            "https://exchange.example.test/api/anything",
            "https://exchange.example.test/Microsoft-Server-ActiveSync?Cmd=FolderSync",
            "http://exchange.example.test/Microsoft-Server-ActiveSync",
        ] {
            assert_eq!(
                on_premises_endpoint(Url::parse(target).unwrap()),
                Err(Error::Configuration)
            );
        }
    }
}
