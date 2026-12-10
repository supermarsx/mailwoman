use std::io;

use axum::{
    Router,
    extract::{Request, State},
    http::{Method, StatusCode, header},
    middleware::{self, Next},
    response::{IntoResponse, Response},
};

/// A dedicated instance can require its own public authority even when the
/// reverse proxy routes traffic from several tenants.
#[derive(Clone)]
pub(crate) struct PublicAuthority {
    canonical: String,
    explicit_default_port: Option<String>,
}

impl PublicAuthority {
    pub(crate) fn from_env() -> io::Result<Option<Self>> {
        let enabled = match std::env::var("MW_REQUIRE_PUBLIC_AUTHORITY") {
            Ok(value) => crate::parse_env_bool(&value)
                .ok_or_else(|| invalid("MW_REQUIRE_PUBLIC_AUTHORITY must be a boolean"))?,
            Err(std::env::VarError::NotPresent) => false,
            Err(_) => return Err(invalid("MW_REQUIRE_PUBLIC_AUTHORITY must be a boolean")),
        };
        if !enabled {
            return Ok(None);
        }
        let public_url = std::env::var("MW_PUBLIC_URL")
            .map_err(|_| invalid("MW_REQUIRE_PUBLIC_AUTHORITY requires MW_PUBLIC_URL"))?;
        Self::parse(public_url.trim()).map(Some)
    }

    fn parse(public_url: &str) -> io::Result<Self> {
        let url = url::Url::parse(public_url)
            .map_err(|_| invalid("MW_PUBLIC_URL must be an absolute HTTP(S) origin"))?;
        if !matches!(url.scheme(), "http" | "https")
            || !url.username().is_empty()
            || url.password().is_some()
            || url.path() != "/"
            || url.query().is_some()
            || url.fragment().is_some()
        {
            return Err(invalid("MW_PUBLIC_URL must be an absolute HTTP(S) origin"));
        }
        let host = url
            .host_str()
            .ok_or_else(|| invalid("MW_PUBLIC_URL must name a host"))?;
        let configured = crate::split_public_url(public_url)
            .map(|(_, authority)| authority)
            .ok_or_else(|| invalid("MW_PUBLIC_URL must be an absolute HTTP(S) origin"))?;
        let authority = match url.port() {
            Some(port) if port != 0 => Self {
                canonical: format!("{host}:{port}"),
                explicit_default_port: None,
            },
            Some(_) => return Err(invalid("MW_PUBLIC_URL port must be nonzero")),
            None => Self {
                canonical: host.to_owned(),
                explicit_default_port: url
                    .port_or_known_default()
                    .map(|port| format!("{host}:{port}")),
            },
        };
        if !authority.matches(&configured) {
            return Err(invalid(
                "MW_PUBLIC_URL must use its canonical HTTP(S) authority",
            ));
        }
        Ok(authority)
    }

    fn matches(&self, authority: &str) -> bool {
        authority.eq_ignore_ascii_case(&self.canonical)
            || self
                .explicit_default_port
                .as_deref()
                .is_some_and(|alias| authority.eq_ignore_ascii_case(alias))
    }

    fn accepts(&self, request: &Request) -> bool {
        let mut hosts = request.headers().get_all(header::HOST).iter();
        let host = hosts.next();
        let authority = request.uri().authority();
        // Check both when present. Forwarded headers cannot replace the original
        // routing authority. Health endpoints keep their separate access policy.
        hosts.next().is_none()
            && (host.is_some() || authority.is_some())
            && host.is_none_or(|value| value.to_str().is_ok_and(|value| self.matches(value)))
            && authority.is_none_or(|value| self.matches(value.as_str()))
    }

    pub(crate) fn protect(self, app: Router) -> Router {
        app.layer(middleware::from_fn_with_state(self, require_authority))
    }
}

async fn require_authority(
    State(authority): State<PublicAuthority>,
    request: Request,
    next: Next,
) -> Response {
    let health_probe = matches!(*request.method(), Method::GET | Method::HEAD)
        && matches!(request.uri().path(), "/healthz" | "/readyz");
    if health_probe || authority.accepts(&request) {
        next.run(request).await
    } else {
        StatusCode::MISDIRECTED_REQUEST.into_response()
    }
}

fn invalid(message: &'static str) -> io::Error {
    io::Error::new(io::ErrorKind::InvalidInput, message)
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::{body::Body, routing::get};
    use tower::ServiceExt;

    #[tokio::test]
    async fn dedicated_router_enforces_public_authority_before_handling_requests() {
        let app = PublicAuthority::parse("https://alpha.example.test")
            .unwrap()
            .protect(
                Router::new()
                    .route("/healthz", get(|| async { "ok" }))
                    .fallback(|| async { "tenant data" }),
            );
        for (uri, hosts, status) in [
            ("/inbox", vec!["ALPHA.example.test:443"], StatusCode::OK),
            ("https://alpha.example.test/inbox", vec![], StatusCode::OK),
            ("/inbox", vec![], StatusCode::MISDIRECTED_REQUEST),
            (
                "/inbox",
                vec!["alpha.example.test:444"],
                StatusCode::MISDIRECTED_REQUEST,
            ),
            (
                "/inbox",
                vec!["bravo.example.test"],
                StatusCode::MISDIRECTED_REQUEST,
            ),
            (
                "https://bravo.example.test/inbox",
                vec!["alpha.example.test"],
                StatusCode::MISDIRECTED_REQUEST,
            ),
            (
                "/inbox",
                vec!["alpha.example.test", "alpha.example.test"],
                StatusCode::MISDIRECTED_REQUEST,
            ),
            ("/healthz", vec!["127.0.0.1:8080"], StatusCode::OK),
        ] {
            let mut request = axum::http::Request::builder()
                .uri(uri)
                .header("x-forwarded-host", "alpha.example.test");
            for host in hosts {
                request = request.header(header::HOST, host);
            }
            let response = app
                .clone()
                .oneshot(request.body(Body::empty()).unwrap())
                .await
                .unwrap();
            assert_eq!(response.status(), status, "{uri}");
        }
    }

    #[test]
    fn authority_config_rejects_noncanonical_origins() {
        let value = PublicAuthority::parse("https://alpha.example.test:8443").unwrap();
        assert!(value.matches("ALPHA.example.test:8443"));
        assert!(!value.matches("alpha.example.test"));
        for invalid in [
            "ftp://alpha.example.test",
            "https://admin@alpha.example.test",
            "https://alpha.example.test:0",
            "https://alpha.example.test/a",
            "https://alpha.example.test/?a",
            "https://alpha.example.test/#a",
            "https:alpha.example.test",
        ] {
            assert!(PublicAuthority::parse(invalid).is_err(), "{invalid}");
        }
    }
}
