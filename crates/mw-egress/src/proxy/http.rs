//! The HTTP/1.1 exchange that runs **inside** the tunnel.
//!
//! This is the tunnelled twin of [`crate::fetch_hop`] and it deliberately mirrors
//! it field for field: the same normalized `User-Agent`, the same caller-chosen
//! `Accept`, the same `Accept-Encoding: identity`, the same [`MAX_IMAGE_BYTES`] cap
//! applied **while streaming**, and **no automatic redirect following** — a
//! `Location` is handed back to the caller so it re-enters the address gate from
//! the top.
//!
//! The request is constructed here, from the origin URL alone. Nothing from the
//! tunnel-setup phase is carried into it, which is why a proxy credential cannot
//! reach an origin: `Proxy-Authorization` is written by [`super::connect`] onto the
//! `CONNECT` head and never appears in this builder.

use bytes::Bytes;
use http_body_util::{BodyExt, Either, Empty, Full};
use hyper::header;
use hyper_util::rt::TokioIo;
use tokio::io::{AsyncRead, AsyncWrite};

use super::ProxyRefusal;
use crate::{
    Hop, MAX_IMAGE_BYTES, Outgoing, PROXY_UA, Refusal, Timed, TimeoutPhase, declared_media_type,
};

/// A `GET` sends no body at all (no `Content-Length: 0` on the wire, exactly as
/// before bodies existed); a `POST` sends its bytes with a known length.
type ReqBody = Either<Empty<Bytes>, Full<Bytes>>;

#[derive(PartialEq, Eq)]
pub(crate) struct ConnectionScope {
    url: String,
    address: std::net::SocketAddr,
    route: Option<super::ProxyRoute>,
    roots: Vec<Vec<u8>>,
    floor: super::stream::MinTls,
}
impl ConnectionScope {
    pub(crate) fn new(
        target: &crate::Target,
        route: Option<&super::ProxyRoute>,
        roots: &[Vec<u8>],
    ) -> Self {
        Self {
            url: target.url.to_string(),
            address: target.addr,
            route: route.cloned(),
            roots: roots.to_vec(),
            floor: super::stream::min_tls(),
        }
    }
}
pub(crate) struct Connected {
    sender: hyper::client::conn::http1::SendRequest<ReqBody>,
    pump: tokio::task::JoinHandle<()>,
    scope: ConnectionScope,
    opened: std::time::Instant,
    pub(crate) binding: Option<Vec<u8>>,
}
impl Drop for Connected {
    fn drop(&mut self) {
        self.pump.abort();
    }
}

/// Keep one explicitly owned HTTP/1 connection through a challenge/response.
/// A closed socket or a changed route/address/trust policy fails this exchange;
/// an Authenticate token is never silently retried on a new connection.
pub(crate) async fn exchange_connected<S, F>(
    session: &crate::PluginConnection,
    scope: ConnectionScope,
    open: F,
    url: &reqwest::Url,
    out: &Outgoing<'_>,
    timed: Option<Timed<'_>>,
) -> Result<(Hop, Option<String>), ProxyRefusal>
where
    S: AsyncRead + AsyncWrite + Unpin + Send + 'static,
    F: std::future::Future<Output = Result<(S, Option<Vec<u8>>), ProxyRefusal>>,
{
    let mut held = session.inner.lock().await;
    if held.as_ref().is_some_and(|value| {
        value.scope != scope || value.opened.elapsed() > std::time::Duration::from_secs(30)
    }) {
        return Err(ProxyRefusal::Origin(Refusal::BadRequest(
            "authentication connection changed",
        )));
    }
    if held.is_none() {
        let (stream, binding) = open.await?;
        let (sender, conn) = hyper::client::conn::http1::handshake(TokioIo::new(stream))
            .await
            .map_err(|_| ProxyRefusal::OriginHttp("HTTP/1 handshake failed".into()))?;
        let pump = tokio::spawn(async move {
            let _ = conn.await;
        });
        *held = Some(Connected {
            sender,
            pump,
            scope,
            opened: std::time::Instant::now(),
            binding,
        });
    }
    let connected = held.as_mut().unwrap();
    exchange_inner(&mut connected.sender, url, out, timed).await
}

/// The `Host` header value for an origin URL: the hostname, plus the port when it
/// is not the scheme default. `reqwest::Url::port` is already `None` for a default
/// port and `host_str` already brackets an IPv6 literal.
fn host_header(url: &reqwest::Url) -> Result<String, ProxyRefusal> {
    let host = url
        .host_str()
        .ok_or(ProxyRefusal::Origin(Refusal::BadRequest("URL has no host")))?;
    Ok(match url.port() {
        Some(p) => format!("{host}:{p}"),
        None => host.to_string(),
    })
}

/// The origin-form request target: path plus query, never the absolute URL (which
/// is the proxy-facing form and would put the hostname back on the wire).
fn request_target(url: &reqwest::Url) -> String {
    match url.query() {
        Some(q) => format!("{}?{}", url.path(), q),
        None => url.path().to_string(),
    }
}

/// Perform one HTTP/1.1 request/response over an established tunnel.
///
/// Returns [`Hop::Redirect`] with the raw `Location` for any 3xx, exactly as the
/// direct path does, so the caller re-validates the new URL rather than this
/// function following it.
pub async fn exchange<S>(stream: S, url: &reqwest::Url, accept: &str) -> Result<Hop, ProxyRefusal>
where
    S: AsyncRead + AsyncWrite + Unpin + Send + 'static,
{
    exchange_with(
        stream,
        url,
        &Outgoing {
            response_metadata: None,
            authorized_plugin: None,
            authorized_api: None,
            authorized_dav: None,
            web_push: None,
            accept,
            user_agent: PROXY_UA,
            body: None,
            response_limit: MAX_IMAGE_BYTES,
            download: None,
            conditional: None,
        },
    )
    .await
}

/// [`exchange`] for any [`Outgoing`]: the caller's `User-Agent`, and a `POST` body
/// when there is one. The same fields the direct path ([`crate::send_hop`]) sends.
pub async fn exchange_with<S>(
    stream: S,
    url: &reqwest::Url,
    out: &Outgoing<'_>,
) -> Result<Hop, ProxyRefusal>
where
    S: AsyncRead + AsyncWrite + Unpin + Send + 'static,
{
    exchange_typed(stream, url, out, None)
        .await
        .map(|(hop, _)| hop)
}

/// [`exchange_with`], also returning the body's declared media type
/// ([`declared_media_type`]); `None` for a redirect.
///
/// Under [`crate::FetchTimeouts`] (t56) the wait for the origin's response headers
/// (from the request being written into the tunnel) and every gap between body
/// frames have their own clocks, as on the direct path.
pub(crate) async fn exchange_typed<S>(
    stream: S,
    url: &reqwest::Url,
    out: &Outgoing<'_>,
    timed: Option<Timed<'_>>,
) -> Result<(Hop, Option<String>), ProxyRefusal>
where
    S: AsyncRead + AsyncWrite + Unpin + Send + 'static,
{
    let (mut sender, conn) = hyper::client::conn::http1::handshake(TokioIo::new(stream))
        .await
        .map_err(|e| ProxyRefusal::OriginHttp(format!("HTTP/1.1 handshake failed: {e}")))?;
    // The connection future must be driven for the exchange to make progress. It is
    // aborted when this hop ends — there is no pooling, so each hop (and each
    // redirect) gets a fresh tunnel, matching the direct path's per-hop isolation.
    struct AbortOnDrop(tokio::task::JoinHandle<()>);
    impl Drop for AbortOnDrop {
        fn drop(&mut self) {
            self.0.abort();
        }
    }
    let pump = AbortOnDrop(tokio::spawn(async move {
        let _ = conn.await;
    }));
    let result = exchange_inner(&mut sender, url, out, timed).await;
    drop(pump);
    result
}

async fn exchange_inner(
    sender: &mut hyper::client::conn::http1::SendRequest<ReqBody>,
    url: &reqwest::Url,
    out: &Outgoing<'_>,
    timed: Option<Timed<'_>>,
) -> Result<(Hop, Option<String>), ProxyRefusal> {
    let builder = hyper::Request::builder()
        .uri(request_target(url))
        .header(header::HOST, host_header(url)?)
        .header(header::USER_AGENT, out.user_agent)
        .header(header::ACCEPT, out.accept)
        // One less decompression-bomb surface, identical to the direct path.
        .header(header::ACCEPT_ENCODING, "identity");
    let builder = if let Some(push) = out.web_push {
        push.validate().map_err(ProxyRefusal::Origin)?;
        if out.body.is_none() || out.authorized_dav.is_some() || url.scheme() != "https" {
            return Err(ProxyRefusal::Origin(Refusal::BadRequest(
                "invalid Web Push request",
            )));
        }
        builder
            .header(header::AUTHORIZATION, push.authorization)
            .header("TTL", "2419200")
            .header(header::CONTENT_ENCODING, "aes128gcm")
    } else {
        builder
    };
    let request = if let Some(plugin) = out.authorized_plugin {
        plugin.validate().map_err(ProxyRefusal::Origin)?;
        if out.authorized_api.is_some() || out.authorized_dav.is_some() || out.web_push.is_some() {
            return Err(ProxyRefusal::Origin(Refusal::BadRequest(
                "mixed authorization refused",
            )));
        }
        let mut builder = builder.method(plugin.method);
        for (name, value) in plugin.headers {
            builder = builder.header(name, value);
        }
        match out.body {
            None => builder.body(Either::Left(Empty::<Bytes>::new())),
            Some(body) => {
                builder.body(Either::Right(Full::new(Bytes::copy_from_slice(body.bytes))))
            }
        }
    } else if let Some(api) = out.authorized_api {
        api.validate_target(url).map_err(ProxyRefusal::Origin)?;
        if out.authorized_dav.is_some() || out.web_push.is_some() {
            return Err(ProxyRefusal::Origin(Refusal::BadRequest(
                "mixed authorization refused",
            )));
        }
        let builder = builder
            .method(api.method.as_str())
            .header("as-api-key", api.key);
        match out.body {
            None => builder.body(Either::Left(Empty::<Bytes>::new())),
            Some(body) => builder
                .header(header::CONTENT_TYPE, body.content_type)
                .body(Either::Right(Full::new(Bytes::copy_from_slice(body.bytes)))),
        }
    } else if let Some(dav) = out.authorized_dav {
        dav.validate().map_err(ProxyRefusal::Origin)?;
        dav.validate_target(url).map_err(ProxyRefusal::Origin)?;
        let mut builder = builder
            .method(dav.method.as_str())
            .header(header::AUTHORIZATION, dav.authorization);
        if let Some(depth) = dav.depth {
            builder = builder.header("Depth", depth.to_string());
        }
        if dav.ocs {
            builder = builder.header("OCS-APIRequest", "true");
        }
        if let Some(tag) = dav.if_none_match {
            builder = builder.header("If-None-Match", tag);
        }
        if let Some(tag) = dav.if_match {
            builder = builder.header(header::IF_MATCH, tag);
        }
        if let Some(destination) = dav.destination {
            builder = builder.header("Destination", destination);
        }
        match out.body {
            None => builder.body(Either::Left(Empty::<Bytes>::new())),
            Some(body) => builder
                .header(header::CONTENT_TYPE, body.content_type)
                .body(Either::Right(Full::new(Bytes::copy_from_slice(body.bytes)))),
        }
    } else {
        match out.body {
            None => builder
                .method(hyper::Method::GET)
                .body(Either::Left(Empty::<Bytes>::new())),
            Some(b) => builder
                .method(hyper::Method::POST)
                .header(header::CONTENT_TYPE, b.content_type)
                .body(Either::Right(Full::new(Bytes::copy_from_slice(b.bytes)))),
        }
    }
    .map_err(|e| ProxyRefusal::OriginHttp(format!("request could not be built: {e}")))?;

    let sending = sender.send_request(request);
    let sent = match timed {
        None => sending.await,
        Some(t) => match tokio::time::timeout(t.limits.headers, sending).await {
            Ok(sent) => sent,
            Err(_) => return Err(ProxyRefusal::Origin(t.fired(TimeoutPhase::Headers))),
        },
    };
    let response = sent.map_err(|e| ProxyRefusal::OriginHttp(format!("request failed: {e}")))?;

    let status = response.status();
    if let Some(metadata) = out.response_metadata {
        if let Some(plugin) = out.authorized_plugin {
            metadata.record_authentication(response.headers());
            if plugin.method == "OPTIONS" {
                metadata.record_active_sync_options(response.headers());
            }
        }
        metadata.record(
            status.as_u16(),
            response
                .headers()
                .get(reqwest::header::ETAG)
                .and_then(|v| v.to_str().ok()),
        );
    }
    if status.is_redirection() && out.authorized_plugin.is_none() {
        let location = response
            .headers()
            .get(header::LOCATION)
            .and_then(|v| v.to_str().ok())
            .ok_or(ProxyRefusal::Origin(Refusal::Upstream))?
            .to_string();
        return Ok((Hop::Redirect(location), None));
    }
    if !status.is_success() && out.authorized_plugin.is_none() {
        // The same discriminant the direct path returns, so a caller reads one
        // taxonomy whether or not a route was configured.
        return Err(ProxyRefusal::Origin(Refusal::Status(status.as_u16())));
    }

    // Early refusal from Content-Length when the origin declares one, then the
    // streaming cap regardless of what it declared.
    if let Some(declared) = response
        .headers()
        .get(header::CONTENT_LENGTH)
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.parse::<u64>().ok())
        && declared > out.body_cap() as u64
    {
        return Err(ProxyRefusal::Origin(Refusal::TooLarge));
    }

    let media_type = declared_media_type(
        response
            .headers()
            .get(header::CONTENT_TYPE)
            .and_then(|v| v.to_str().ok()),
    );
    let total = response
        .headers()
        .get(header::CONTENT_LENGTH)
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.parse::<u64>().ok());
    if let Some(metadata) = out.response_metadata {
        metadata.record_progress(0, total);
    }
    let mut body = response.into_body();
    let mut buf: Vec<u8> = Vec::new();
    loop {
        let next = match timed {
            None => body.frame().await,
            Some(t) => match tokio::time::timeout(t.limits.idle, body.frame()).await {
                Ok(next) => next,
                Err(_) => return Err(ProxyRefusal::Origin(t.fired(TimeoutPhase::Idle))),
            },
        };
        let Some(frame) = next else { break };
        let frame = frame.map_err(|_| ProxyRefusal::Origin(Refusal::Upstream))?;
        if let Some(chunk) = frame.data_ref() {
            if buf.len() + chunk.len() > out.body_cap() {
                return Err(ProxyRefusal::Origin(Refusal::TooLarge));
            }
            buf.extend_from_slice(chunk);
            if let Some(metadata) = out.response_metadata {
                metadata.record_progress(buf.len() as u64, total);
            }
        }
    }
    Ok((Hop::Body(buf), media_type))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn plugin_error_json_is_bounded_and_cookie_headers_are_not_forwarded() {
        use tokio::io::{AsyncReadExt, AsyncWriteExt};
        let (client, mut server) = tokio::io::duplex(4096);
        let (release, wait) = tokio::sync::oneshot::channel();
        let received = tokio::spawn(async move {
            let mut bytes = Vec::new();
            while !bytes.ends_with(b"\r\n\r\n") {
                bytes.push(server.read_u8().await.unwrap());
            }
            server.write_all(b"HTTP/1.1 400 Bad Request\r\nContent-Type: application/json\r\nContent-Length: 11\r\nSet-Cookie: upstream=secret\r\nConnection: close\r\n\r\n{\"err").await.unwrap();
            wait.await.unwrap();
            server.write_all(b"or\":1}").await.unwrap();
            String::from_utf8(bytes).unwrap()
        });
        let metadata = crate::ResponseMetadata::default();
        let headers = vec![("Authorization".into(), "Bearer fixture-token".into())];
        let out = Outgoing {
            response_metadata: Some(&metadata),
            authorized_plugin: Some(crate::PluginHttp {
                connection: None,
                additional_roots: &[],
                method: "GET",
                headers: &headers,
            }),
            authorized_api: None,
            authorized_dav: None,
            web_push: None,
            response_limit: 128,
            accept: "application/json",
            user_agent: "Mailwoman",
            body: None,
            download: None,
            conditional: None,
        };
        let destination = url("https://approved.test/token");
        let watch = async {
            tokio::time::timeout(std::time::Duration::from_secs(2), async {
                while metadata.progress().is_none_or(|p| p.received_bytes != 5) {
                    tokio::task::yield_now().await;
                }
            })
            .await
            .unwrap();
            assert_eq!(metadata.progress().unwrap().total_bytes, Some(11));
            release.send(()).unwrap();
        };
        let (response, ()) = tokio::join!(exchange_with(client, &destination, &out), watch);
        let response = response.unwrap();
        assert!(matches!(response, Hop::Body(bytes) if bytes == b"{\"error\":1}"));
        assert_eq!(metadata.snapshot().unwrap().status, 400);
        assert_eq!(metadata.progress().unwrap().received_bytes, 11);
        assert_eq!(metadata.progress().unwrap().total_bytes, Some(11));
        let sent = received.await.unwrap().to_ascii_lowercase();
        assert!(sent.contains("authorization: bearer fixture-token\r\n"));
        assert!(!sent.contains("cookie:") && !sent.contains("proxy-authorization:"));
    }

    #[tokio::test]
    async fn package_api_sends_only_fixed_secret_header_over_verified_test_tls() {
        use rustls_pki_types::{PrivatePkcs8KeyDer, ServerName};
        use std::sync::Arc;
        use tokio::io::{AsyncReadExt, AsyncWriteExt};
        let cert = rcgen::generate_simple_self_signed(vec!["api.aftership.com".into()]).unwrap();
        let provider = Arc::new(rustls::crypto::aws_lc_rs::default_provider());
        let server = rustls::ServerConfig::builder_with_provider(provider.clone())
            .with_safe_default_protocol_versions()
            .unwrap()
            .with_no_client_auth()
            .with_single_cert(
                vec![cert.cert.der().clone()],
                PrivatePkcs8KeyDer::from(cert.signing_key.serialize_der()).into(),
            )
            .unwrap();
        let mut roots = rustls::RootCertStore::empty();
        roots.add(cert.cert.der().clone()).unwrap();
        let client = rustls::ClientConfig::builder_with_provider(provider)
            .with_safe_default_protocol_versions()
            .unwrap()
            .with_root_certificates(roots)
            .with_no_client_auth();
        let (a, b) = tokio::io::duplex(16384);
        let receiver = tokio::spawn(async move {
            let mut stream = tokio_rustls::TlsAcceptor::from(Arc::new(server))
                .accept(b)
                .await
                .unwrap();
            let mut bytes = vec![];
            while !bytes.ends_with(b"\r\n\r\n") {
                bytes.push(stream.read_u8().await.unwrap());
            }
            stream
                .write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\n{}")
                .await
                .unwrap();
            String::from_utf8(bytes).unwrap()
        });
        let stream = tokio_rustls::TlsConnector::from(Arc::new(client))
            .connect(ServerName::try_from("api.aftership.com").unwrap(), a)
            .await
            .unwrap();
        let out = Outgoing {
            response_metadata: None,
            authorized_plugin: None,
            authorized_api: Some(crate::AuthorizedApi {
                method: crate::ApiMethod::Delete,
                key: "fixture-key",
            }),
            authorized_dav: None,
            web_push: None,
            response_limit: 1024,
            accept: "application/json",
            user_agent: PROXY_UA,
            body: None,
            download: None,
            conditional: None,
        };
        assert!(matches!(
            exchange_with(
                stream,
                &url("https://api.aftership.com/tracking/2026-07/trackings/id"),
                &out
            )
            .await
            .unwrap(),
            Hop::Body(_)
        ));
        let request = receiver.await.unwrap().to_ascii_lowercase();
        assert!(request.starts_with("delete /tracking/2026-07/trackings/id http/1.1"));
        assert!(request.contains("as-api-key: fixture-key\r\n"));
        assert!(
            !request.contains("authorization:")
                && !request.contains("cookie:")
                && !request.contains("referer:")
        );
    }
    #[tokio::test]
    async fn caller_limit_rejects_declared_and_streamed_tunnel_bodies() {
        use tokio::io::{AsyncReadExt, AsyncWriteExt};
        for reply in [
            "HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nhello",
            "HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\n5\r\nhello\r\n0\r\n\r\n",
        ] {
            let (client, mut server) = tokio::io::duplex(4096);
            tokio::spawn(async move {
                let mut request = Vec::new();
                loop {
                    let byte = server.read_u8().await.unwrap();
                    request.push(byte);
                    if request.ends_with(b"\r\n\r\n") {
                        break;
                    }
                }
                server.write_all(reply.as_bytes()).await.unwrap();
                server.shutdown().await.unwrap();
            });
            let result = exchange_with(
                client,
                &url("http://example.test/image"),
                &Outgoing {
                    response_metadata: None,
                    authorized_plugin: None,
                    authorized_api: None,
                    authorized_dav: None,
                    web_push: None,
                    accept: "*/*",
                    user_agent: PROXY_UA,
                    body: None,
                    response_limit: 4,
                    download: None,
                    conditional: None,
                },
            )
            .await;
            assert!(
                matches!(result, Err(ProxyRefusal::Origin(Refusal::TooLarge))),
                "{result:?}"
            );
        }
    }

    fn url(s: &str) -> reqwest::Url {
        reqwest::Url::parse(s).unwrap()
    }

    #[test]
    fn host_header_omits_the_default_port_and_keeps_a_custom_one() {
        assert_eq!(
            host_header(&url("https://cdn.example/x.png")).unwrap(),
            "cdn.example"
        );
        assert_eq!(
            host_header(&url("http://cdn.example/x.png")).unwrap(),
            "cdn.example"
        );
        assert_eq!(
            host_header(&url("https://cdn.example:8443/x.png")).unwrap(),
            "cdn.example:8443"
        );
        assert_eq!(
            host_header(&url("http://[2001:db8::1]/x")).unwrap(),
            "[2001:db8::1]"
        );
    }

    #[test]
    fn request_target_is_origin_form_and_never_absolute() {
        assert_eq!(
            request_target(&url("https://cdn.example/a/b.png")),
            "/a/b.png"
        );
        assert_eq!(
            request_target(&url("https://cdn.example/a/b.png?v=2&w=1")),
            "/a/b.png?v=2&w=1"
        );
        assert_eq!(request_target(&url("https://cdn.example")), "/");
        // The hostname must not appear in the request target — that form is what a
        // forward proxy reads, and it would put the name back on the wire.
        assert!(!request_target(&url("https://cdn.example/a")).contains("cdn.example"));
    }
}
