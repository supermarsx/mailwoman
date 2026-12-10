//! EWS integrated authentication stays in the server and uses the same bounded
//! plugin egress transport as Basic and NTLMv2.

use super::config::EwsConfig;
use crate::login_failure::LoginFailureReason;
use mw_plugin::{BasicCredentials, HttpReq, HttpResp};

#[cfg(target_os = "linux")]
#[path = "gssapi.rs"]
mod gssapi;

#[derive(Debug)]
pub(crate) enum NativeError {
    Unavailable,
    #[cfg(target_os = "linux")]
    Busy,
    #[cfg(target_os = "linux")]
    Rejected,
    #[cfg(target_os = "linux")]
    Protocol,
    #[cfg(target_os = "linux")]
    Transport(mw_egress::Refusal),
}

impl NativeError {
    pub(crate) fn reason(&self) -> LoginFailureReason {
        match self {
            Self::Unavailable => LoginFailureReason::Unsupported,
            #[cfg(target_os = "linux")]
            Self::Busy => LoginFailureReason::Policy,
            #[cfg(target_os = "linux")]
            Self::Rejected => LoginFailureReason::Auth,
            #[cfg(target_os = "linux")]
            Self::Protocol => LoginFailureReason::Protocol,
            #[cfg(target_os = "linux")]
            Self::Transport(error) => match error {
                mw_egress::Refusal::Blocked | mw_egress::Refusal::BadRequest(_) => {
                    LoginFailureReason::Policy
                }
                mw_egress::Refusal::Timeout => LoginFailureReason::Timeout,
                mw_egress::Refusal::TooLarge => LoginFailureReason::Protocol,
                _ => LoginFailureReason::Transport,
            },
        }
    }

    pub(crate) fn guest_response(self) -> Result<HttpResp, String> {
        if self.reason() == LoginFailureReason::Auth {
            // The existing bridge translates this status into its typed
            // authentication error. It never receives native security tokens.
            return Ok(HttpResp {
                status: 401,
                body: Vec::new(),
                headers: Vec::new(),
            });
        }
        Err(format!(
            "EWS integrated authentication: {}",
            self.reason().code()
        ))
    }
}

/// Older WASM bridges only need the endpoint when the host manages authentication.
/// Their Basic header for these empty fields is intercepted before egress.
pub(crate) fn guest_credentials(config: &EwsConfig) -> Result<BasicCredentials, String> {
    Ok(BasicCredentials {
        user: String::new(),
        password: String::new(),
        domain: String::new(),
        workstation: String::new(),
        endpoint: config.endpoint()?.to_string(),
    })
}

pub(crate) struct Request<'a> {
    pub plan: &'a mw_egress::plan::EgressPlan,
    pub domain: &'a str,
    pub config: &'a EwsConfig,
    pub username: &'a str,
    pub password: &'a str,
    pub http: HttpReq,
}

#[cfg(not(target_os = "linux"))]
pub(crate) async fn exchange(request: Request<'_>) -> Result<HttpResp, NativeError> {
    let Request {
        plan,
        domain,
        config,
        username,
        password,
        http,
    } = request;
    let _ = (plan, domain, config, username, password, http);
    Err(NativeError::Unavailable)
}

#[cfg(target_os = "linux")]
pub(crate) use linux::exchange;
#[cfg(target_os = "linux")]
use linux::{MAX_TOKEN, Mechanism, Step};

#[cfg(target_os = "linux")]
mod linux {
    use super::{NativeError, Request, gssapi};
    use base64::{Engine as _, engine::general_purpose::STANDARD};
    use mw_domain_config::ews::EwsAuth;
    use mw_plugin::HttpResp;
    use std::sync::{Arc, OnceLock};
    use tokio::sync::Semaphore;
    use zeroize::Zeroizing;

    // The existing plugin header cap is 16 KiB, including scheme and base64.
    pub(super) const MAX_TOKEN: usize = 12_000;

    #[derive(PartialEq, Eq, Clone, Copy)]
    pub(super) enum Mechanism {
        Kerberos,
        NegotiateNtlm,
        Ntlm,
    }

    impl Mechanism {
        pub(super) fn negotiate(self) -> bool {
            self != Self::Ntlm
        }
    }

    pub(super) struct Step {
        pub(super) token: Vec<u8>,
        pub(super) complete: bool,
    }

    struct Response {
        message: HttpResp,
        challenges: Vec<String>,
    }

    struct Connection<'a> {
        plan: &'a mw_egress::plan::EgressPlan,
        endpoint: reqwest::Url,
        domain: &'a str,
        roots: Vec<Vec<u8>>,
        socket: mw_egress::PluginConnection,
    }

    impl Connection<'_> {
        async fn post(
            &self,
            headers: &[(String, String)],
            bytes: &[u8],
        ) -> Result<Response, NativeError> {
            let metadata = mw_egress::ResponseMetadata::default();
            let request = mw_egress::plan::Request::plugin(
                mw_egress::TrafficClass::Plugins,
                mw_egress::PluginHttp {
                    connection: Some(&self.socket),
                    method: "POST",
                    headers,
                    additional_roots: &self.roots,
                },
                Some(mw_egress::OutBody {
                    content_type: "text/xml",
                    bytes,
                }),
            )
            .map_err(NativeError::Transport)?
            .for_domain(self.domain)
            .capture_response(&metadata);
            let fetched =
                mw_egress::plan::send_with(self.plan, self.endpoint.clone(), &request).await;
            let body = fetched.outcome.map_err(NativeError::Transport)?;
            let head = metadata.snapshot().ok_or(NativeError::Protocol)?;
            let headers = fetched
                .content_type
                .map(|value| vec![("content-type".into(), value)])
                .unwrap_or_default();
            Ok(Response {
                message: HttpResp {
                    status: head.status,
                    headers,
                    body,
                },
                challenges: metadata.authentication_challenges(),
            })
        }
    }

    fn token_for(challenges: &[String], scheme: &str) -> Result<Option<Vec<u8>>, NativeError> {
        let mut matched = None;
        for challenge in challenges.iter().flat_map(|value| value.split(',')) {
            let mut fields = challenge.split_ascii_whitespace();
            if !fields
                .next()
                .is_some_and(|value| value.eq_ignore_ascii_case(scheme))
            {
                continue;
            }
            if matched.is_some() {
                return Err(NativeError::Protocol);
            }
            let token = match fields.next() {
                None => Vec::new(),
                Some(value) => STANDARD.decode(value).map_err(|_| NativeError::Protocol)?,
            };
            if fields.next().is_some() || token.len() > MAX_TOKEN {
                return Err(NativeError::Protocol);
            }
            matched = Some(token);
        }
        Ok(matched)
    }

    fn select(challenges: &[String], auth: &EwsAuth) -> Result<(Mechanism, Vec<u8>), NativeError> {
        if let Some(token) = token_for(challenges, "Negotiate")? {
            let mechanism = match auth {
                EwsAuth::Kerberos => Mechanism::Kerberos,
                EwsAuth::GssapiNtlm => Mechanism::NegotiateNtlm,
                _ => return Err(NativeError::Protocol),
            };
            return Ok((mechanism, token));
        }
        if *auth == EwsAuth::GssapiNtlm
            && let Some(token) = token_for(challenges, "NTLM")?
        {
            return Ok((Mechanism::Ntlm, token));
        }
        Err(NativeError::Rejected)
    }

    async fn step(
        mut context: gssapi::Context,
        challenge: Vec<u8>,
        binding: &Arc<Vec<u8>>,
    ) -> Result<(gssapi::Context, Step), NativeError> {
        let binding = binding.clone();
        tokio::task::spawn_blocking(move || {
            let result = context.step(&challenge, &binding)?;
            Ok((context, result))
        })
        .await
        .map_err(|_| NativeError::Protocol)?
    }

    pub(crate) async fn exchange(request: Request<'_>) -> Result<HttpResp, NativeError> {
        static SLOTS: OnceLock<Arc<Semaphore>> = OnceLock::new();
        let config = request.config;
        let endpoint = config.endpoint().map_err(|_| NativeError::Protocol)?;
        let mut http = request.http;
        if http.method != "POST" || reqwest::Url::parse(&http.url).ok().as_ref() != Some(&endpoint)
        {
            return Err(NativeError::Protocol);
        }
        // Reject other guest credentials and connection metadata. Only the host
        // may construct or dispatch a native-auth request.
        let mut placeholder = false;
        for (name, value) in &http.headers {
            if name.eq_ignore_ascii_case("authorization") {
                if placeholder || value != "Basic Og==" {
                    return Err(NativeError::Protocol);
                }
                placeholder = true;
            } else if name.eq_ignore_ascii_case("x-mailwoman-auth-session") {
                return Err(NativeError::Protocol);
            }
        }
        http.headers
            .retain(|(name, _)| !name.eq_ignore_ascii_case("authorization"));
        let body = http.body.as_deref().ok_or(NativeError::Protocol)?;
        let (user, domain, _) = config
            .credential_identity(request.username)
            .map_err(|_| NativeError::Rejected)?;
        let principal = if config.authentication == EwsAuth::Kerberos {
            user
        } else {
            format!("{domain}\\{user}")
        };
        if principal.is_empty()
            || principal.len() > 512
            || principal.chars().any(char::is_control)
            || request.password.is_empty()
            || request.password.contains('\0')
        {
            return Err(NativeError::Rejected);
        }
        let hostname = endpoint.host_str().ok_or(NativeError::Protocol)?.to_owned();
        let connection = Connection {
            plan: request.plan,
            endpoint,
            domain: request.domain,
            roots: config.roots().map_err(|_| NativeError::Protocol)?,
            socket: mw_egress::PluginConnection::default(),
        };

        let slot = Arc::new(
            SLOTS
                .get_or_init(|| Arc::new(Semaphore::new(8)))
                .clone()
                .try_acquire_owned()
                .map_err(|_| NativeError::Busy)?,
        );
        let initial = connection.post(&http.headers, &[]).await?;
        if initial.message.status != 401 {
            return Err(NativeError::Rejected);
        }
        let (mechanism, mut challenge) = select(&initial.challenges, &config.authentication)?;
        let scheme = if mechanism.negotiate() {
            "Negotiate"
        } else {
            "NTLM"
        };
        let Some(certificate) = connection.socket.tls_server_end_point().await else {
            return Err(NativeError::Protocol);
        };
        let mut binding = b"tls-server-end-point:".to_vec();
        binding.extend(certificate);
        let binding = Arc::new(binding);
        let password = Zeroizing::new(request.password.to_owned());
        let mut context = tokio::task::spawn_blocking(move || {
            gssapi::Context::acquire(mechanism, &hostname, &principal, &password, slot)
        })
        .await
        .map_err(|_| NativeError::Protocol)??;
        let mut headers = http.headers;
        let header_index = headers.len();
        headers.push(("authorization".into(), String::new()));
        for _ in 0..5 {
            let (next_context, current) = step(context, challenge, &binding).await?;
            context = next_context;
            if current.token.is_empty() {
                return Err(NativeError::Protocol);
            }
            headers[header_index].1 = format!("{scheme} {}", STANDARD.encode(&current.token));
            let response = connection.post(&headers, body).await?;
            if response.message.status == 401 {
                if current.complete {
                    return Err(NativeError::Rejected);
                }
                challenge = token_for(&response.challenges, scheme)?
                    .filter(|value| !value.is_empty())
                    .ok_or(NativeError::Rejected)?;
                continue;
            }
            if (200..300).contains(&response.message.status) && !current.complete {
                let final_token = token_for(&response.challenges, scheme)?
                    .filter(|value| !value.is_empty())
                    .ok_or(NativeError::Rejected)?;
                let (_, final_step) = step(context, final_token, &binding).await?;
                if !final_step.complete || !final_step.token.is_empty() {
                    return Err(NativeError::Rejected);
                }
            }
            return Ok(response.message);
        }
        Err(NativeError::Rejected)
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[test]
        fn challenge_is_bounded_and_auth_modes_cannot_downgrade() {
            let offered = ["Basic realm=\"Exchange\", NTLM".into()];
            assert!(select(&offered, &EwsAuth::Kerberos).is_err());
            assert!(select(&offered, &EwsAuth::GssapiNtlm).unwrap().0 == Mechanism::Ntlm);
            let both = ["Negotiate, NTLM".into()];
            assert!(select(&both, &EwsAuth::GssapiNtlm).unwrap().0 == Mechanism::NegotiateNtlm);
            assert!(select(&both, &EwsAuth::Kerberos).unwrap().0 == Mechanism::Kerberos);
            assert!(token_for(&["Negotiate A, Negotiate".into()], "Negotiate").is_err());
            assert!(token_for(&["Negotiate YQ== extra".into()], "Negotiate").is_err());
            assert!(
                token_for(
                    &[format!(
                        "Negotiate {}",
                        STANDARD.encode(vec![1; MAX_TOKEN + 1])
                    )],
                    "Negotiate"
                )
                .is_err()
            );
            assert_eq!(
                token_for(&["nEgOtIaTe YQ==".into()], "Negotiate").unwrap(),
                Some(b"a".to_vec())
            );
        }
    }
}
