//! Native HTTP/3 transport. HTTP policy and the application router are shared
//! with TCP, while QUIC handles the lifetime and flow control of each stream.
use std::{
    future::Future,
    io,
    net::SocketAddr,
    pin::Pin,
    sync::{
        Arc,
        atomic::{AtomicBool, Ordering},
    },
    task::{Context, Poll},
    time::Duration,
};

use axum::{
    Router,
    body::Body,
    http::{HeaderMap, Method, Request, Response, StatusCode, header},
};
use bytes::{Buf, Bytes};
use futures_util::FutureExt;
use h3::{
    error::Code,
    server::{RequestResolver, RequestStream},
};
use http_body_util::BodyExt;
use hyper::body::{Body as HttpBody, Frame, SizeHint};
use quinn::{Endpoint, VarInt};
use tokio::{sync::Semaphore, task::JoinSet, time::timeout};

use super::{HttpLimits, admission::Admission, dispatch};
use crate::tls::inbound_limits::InboundLimits;

const IDLE_TIMEOUT: Duration = Duration::from_secs(60);

/// Bind QUIC using the same TLS certificate resolver as the TCP listener.
pub fn bind(
    addr: SocketAddr,
    mut tls: rustls::ServerConfig,
    limits: &HttpLimits,
) -> io::Result<Endpoint> {
    tls.alpn_protocols = vec![b"h3".to_vec()];
    // Requests can perform account mutations. Do not accept replayable 0-RTT.
    tls.max_early_data_size = 0;
    let crypto =
        quinn::crypto::rustls::QuicServerConfig::try_from(tls).map_err(io::Error::other)?;
    let mut config = quinn::ServerConfig::with_crypto(Arc::new(crypto));
    let mut transport = quinn::TransportConfig::default();
    transport
        .max_concurrent_bidi_streams(limits.http2_streams.into())
        .max_concurrent_uni_streams(4_u32.into())
        .max_idle_timeout(Some(
            VarInt::from_u32(IDLE_TIMEOUT.as_millis() as u32).into(),
        ))
        .stream_receive_window((256 * 1024_u32).into())
        .receive_window((1024 * 1024_u32).into())
        .send_window(2 * 1024 * 1024)
        .datagram_receive_buffer_size(None);
    config.transport_config(Arc::new(transport));
    Endpoint::server(config, addr)
}

pub(super) async fn serve(
    endpoint: Endpoint,
    router: Router,
    limits: HttpLimits,
    admission: Arc<Admission>,
    shutdown: impl Future<Output = ()> + Send,
) {
    let handshake_limits = match InboundLimits::from_env() {
        Ok(limits) => limits,
        Err(error) => {
            tracing::warn!(%error, "HTTP/3 negotiation limits are unavailable");
            return;
        }
    };
    let (closing_tx, closing_rx) = tokio::sync::oneshot::channel::<()>();
    let closing = async move {
        let _ = closing_rx.await;
    }
    .boxed()
    .shared();
    let mut conns = JoinSet::new();
    let handshakes = Arc::new(Semaphore::new(
        limits.connections.min(handshake_limits.tls_handshakes),
    ));
    tokio::pin!(shutdown);
    loop {
        let incoming = tokio::select! {
            biased;
            _ = &mut shutdown => break,
            _ = conns.join_next(), if !conns.is_empty() => continue,
            incoming = endpoint.accept() => match incoming {
                Some(incoming) => incoming,
                None => {
                    tracing::warn!("HTTP/3 endpoint stopped accepting connections");
                    break;
                }
            },
        };
        let Ok(handshake) = handshakes.clone().try_acquire_owned() else {
            incoming.refuse();
            continue;
        };
        let Some(permit) = admission.try_connection() else {
            incoming.refuse();
            continue;
        };
        let router = router.clone();
        let admission = admission.clone();
        let closing = closing.clone();
        // Keep the address validated by the TLS handshake for application
        // security decisions. Quinn can migrate a connection before validating
        // the new path, so remote_address() may report an unverified address.
        let peer = incoming.remote_address();
        conns.spawn(async move {
            let _permit = permit;
            let result = tokio::select! {
                _ = closing.clone() => return,
                result = timeout(handshake_limits.tls_timeout, incoming) => result,
            };
            drop(handshake);
            if let Ok(Ok(quic)) = result {
                serve_connection(quic, peer, router, limits, admission, closing).await;
            }
        });
    }

    // Stop taking new requests and give existing streams the customary TCP
    // shutdown budget. Close before aborting the tasks that hold permits.
    let _ = closing_tx.send(());
    let _ = timeout(limits.shutdown_timeout, async {
        while conns.join_next().await.is_some() {}
    })
    .await;
    endpoint.close(
        VarInt::from_u32(Code::H3_NO_ERROR.value() as u32),
        b"server stopped",
    );
    conns.shutdown().await;
}

type Resolver = RequestResolver<h3_quinn::Connection, Bytes>;
type ReceiveStream = RequestStream<h3_quinn::RecvStream, Bytes>;
type SendStream = RequestStream<h3_quinn::SendStream<Bytes>, Bytes>;

async fn serve_connection(
    quic: quinn::Connection,
    peer: SocketAddr,
    app: Router,
    limits: HttpLimits,
    admission: Arc<Admission>,
    shutdown: impl Future<Output = ()>,
) {
    // Decode an entire header section only inside the same configured budget.
    // Upstream also caps encoded frames before buffering their payload.
    let mut builder = h3::server::builder();
    builder
        .max_field_section_size(limits.header_bytes as u64)
        .max_buffered_extension_streams(0)
        .enable_extended_connect(false);
    let setup = builder.build(h3_quinn::Connection::new(quic.clone()));
    tokio::pin!(setup, shutdown);
    let mut conn = tokio::select! {
        _ = &mut shutdown => return,
        result = timeout(limits.header_timeout, &mut setup) => match result {
            Ok(Ok(conn)) => conn,
            _ => return,
        },
    };
    let first_deadline = tokio::time::sleep(limits.header_timeout);
    tokio::pin!(first_deadline);
    let mut first_request = true;
    let mut streams = JoinSet::new();
    let mut current_stream_limit = limits.http2_streams;
    loop {
        let next = tokio::select! {
            biased;
            _ = &mut shutdown => {
                let inner_drain = async {
                    // This codec adds the allowance to the last accepted ID.
                    // GOAWAY carries the first unaccepted ID (RFC 9114 §5.2).
                    let _ = conn.shutdown(1).await;
                    drain_streams(&mut streams, &quic).await;
                };
                let _ = timeout(limits.shutdown_timeout, inner_drain).await;
                return;
            }
            _ = &mut first_deadline, if first_request => return,
            _ = streams.join_next(), if !streams.is_empty() => continue,
            next = conn.accept() => next,
        };
        let resolver = match next {
            Ok(Some(resolver)) => resolver,
            Ok(None) => {
                let _ = timeout(limits.shutdown_timeout, drain_streams(&mut streams, &quic)).await;
                return;
            }
            Err(_) => return,
        };
        first_request = false;
        let live_limit = admission.http2_streams();
        if live_limit != current_stream_limit {
            quic.set_max_concurrent_bi_streams(live_limit.into());
            current_stream_limit = live_limit;
        }
        let app = app.clone();
        let admission = admission.clone();
        let quic = quic.clone();
        streams.spawn(async move {
            tokio::select! {
                _ = quic.closed() => {}
                _ = handle_request(resolver, app, admission, limits, peer) => {}
            }
        });
    }
}

async fn drain_streams(streams: &mut JoinSet<()>, quic: &quinn::Connection) {
    tokio::select! {
        _ = quic.closed() => {}
        _ = async {
            while streams.join_next().await.is_some() {}
            // FIN is queued when a request task completes. Give the
            // transport a bounded chance to deliver its last packets.
            tokio::time::sleep(quic.rtt().saturating_mul(3).min(Duration::from_secs(1))).await;
        } => {}
    }
}

async fn handle_request(
    resolver: Resolver,
    app: Router,
    admission: Arc<Admission>,
    limits: HttpLimits,
    peer: SocketAddr,
) {
    let Ok(Ok((mut request, mut stream))) =
        timeout(limits.header_timeout, resolver.resolve_request()).await
    else {
        return;
    };
    let Ok(length) = validate_request(&request) else {
        stream.stop_sending(Code::H3_MESSAGE_ERROR);
        stream.stop_stream(Code::H3_MESSAGE_ERROR);
        return;
    };
    normalize_request_headers(&mut request);
    let method = request.method().clone();
    let (mut send, recv) = stream.split();
    let malformed = Arc::new(AtomicBool::new(false));
    let body = IncomingBody {
        recv,
        remaining: length,
        done: false,
        data_done: false,
        malformed: malformed.clone(),
    };
    let response = if method == Method::CONNECT {
        // RFC 9220 is unsupported by this codec. HTTP/1.1 and HTTP/2 upgrade
        // paths remain available, and H3 never advertises Extended CONNECT.
        Response::builder()
            .status(StatusCode::NOT_IMPLEMENTED)
            .body(Body::empty())
            .expect("static response")
    } else {
        dispatch(app, admission, limits, peer, request.map(|()| body)).await
    };
    if malformed.load(Ordering::Acquire) {
        send.stop_stream(Code::H3_MESSAGE_ERROR);
    } else if send_response(&mut send, method, response).await.is_err() {
        send.stop_stream(Code::H3_REQUEST_CANCELLED);
    }
}

const CONNECTION_HEADERS: &[&str] = &[
    "connection",
    "keep-alive",
    "proxy-connection",
    "transfer-encoding",
    "upgrade",
];

fn normalize_request_headers(request: &mut Request<()>) {
    // Some handlers read Host directly. Reuse the authority already validated
    // above so origin/session checks and those handlers see the same value.
    if let Some(authority) = request.uri().authority()
        && let Ok(host) = authority.as_str().parse::<axum::http::HeaderValue>()
    {
        request.headers_mut().insert(header::HOST, host);
    }

    // RFC 9114 permits splitting Cookie into multiple fields for QPACK. The
    // application expects one HTTP Cookie field with semicolon delimiters.
    let mut values = request.headers().get_all(header::COOKIE).iter();
    if let (Some(first), Some(second)) = (values.next(), values.next()) {
        let mut joined = first.as_bytes().to_vec();
        for value in std::iter::once(second).chain(values) {
            joined.extend_from_slice(b"; ");
            joined.extend_from_slice(value.as_bytes());
        }
        if let Ok(mut cookie) = axum::http::HeaderValue::from_bytes(&joined) {
            cookie.set_sensitive(true);
            request.headers_mut().insert(header::COOKIE, cookie);
        }
    }
}

fn validate_request(request: &Request<()>) -> Result<Option<u64>, ()> {
    let headers = request.headers();
    if CONNECTION_HEADERS
        .iter()
        .any(|name| headers.contains_key(*name))
        || headers
            .get_all(header::TE)
            .iter()
            .any(|v| !v.as_bytes().eq_ignore_ascii_case(b"trailers"))
        || (request.method() != Method::CONNECT && request.uri().scheme_str() != Some("https"))
    {
        return Err(());
    }
    let mut hosts = headers.get_all(header::HOST).iter();
    if let Some(host) = hosts.next()
        && (hosts.next().is_some()
            || request.uri().authority().is_some_and(|authority| {
                !host
                    .as_bytes()
                    .eq_ignore_ascii_case(authority.as_str().as_bytes())
            }))
    {
        return Err(());
    }
    let mut lengths = headers.get_all(header::CONTENT_LENGTH).iter();
    let length = lengths
        .next()
        .map(|value| {
            let raw = value.to_str().map_err(|_| ())?;
            if raw.is_empty() || !raw.bytes().all(|b| b.is_ascii_digit()) {
                return Err(());
            }
            raw.parse::<u64>().map_err(|_| ())
        })
        .transpose()?;
    if lengths.next().is_some() {
        return Err(());
    }
    Ok(length)
}

struct IncomingBody {
    recv: ReceiveStream,
    remaining: Option<u64>,
    done: bool,
    data_done: bool,
    malformed: Arc<AtomicBool>,
}

impl IncomingBody {
    fn malformed(&mut self, reason: &'static str) -> io::Error {
        self.done = true;
        self.malformed.store(true, Ordering::Release);
        self.recv.stop_sending(Code::H3_MESSAGE_ERROR);
        io::Error::new(io::ErrorKind::InvalidData, reason)
    }

    fn read_trailers(&mut self, cx: &mut Context<'_>) -> Poll<Option<io::Result<Frame<Bytes>>>> {
        let trailers = std::task::ready!(self.recv.poll_recv_trailers(cx));
        self.done = true;
        Poll::Ready(match trailers {
            Ok(Some(trailers)) if forbidden_trailers(&trailers) => {
                Some(Err(self.malformed("Forbidden HTTP/3 trailer field")))
            }
            Ok(trailers) => trailers.map(|trailers| Ok(Frame::trailers(trailers))),
            Err(error) => Some(Err(io::Error::other(error))),
        })
    }
}

impl HttpBody for IncomingBody {
    type Data = Bytes;
    type Error = io::Error;

    fn poll_frame(
        mut self: Pin<&mut Self>,
        cx: &mut Context<'_>,
    ) -> Poll<Option<io::Result<Frame<Bytes>>>> {
        if self.done {
            return Poll::Ready(None);
        }
        if self.data_done {
            return self.read_trailers(cx);
        }
        let data = std::task::ready!(self.recv.poll_recv_data(cx))
            .map(|data| data.map(|mut buf| buf.copy_to_bytes(buf.remaining())));
        match data {
            Ok(Some(data)) => {
                if let Some(remaining) = self.remaining.as_mut() {
                    let Some(rest) = remaining.checked_sub(data.len() as u64) else {
                        return Poll::Ready(Some(Err(
                            self.malformed("Body exceeds Content-Length")
                        )));
                    };
                    *remaining = rest;
                }
                Poll::Ready(Some(Ok(Frame::data(data))))
            }
            Ok(None) if self.remaining.is_some_and(|n| n != 0) => Poll::Ready(Some(Err(
                self.malformed("Body shorter than Content-Length")
            ))),
            Ok(None) => {
                self.data_done = true;
                self.read_trailers(cx)
            }
            Err(error) => {
                self.done = true;
                Poll::Ready(Some(Err(io::Error::other(error))))
            }
        }
    }

    fn size_hint(&self) -> SizeHint {
        self.remaining
            .map_or_else(SizeHint::new, SizeHint::with_exact)
    }

    fn is_end_stream(&self) -> bool {
        self.done
    }
}

impl Drop for IncomingBody {
    fn drop(&mut self) {
        if !self.done {
            self.recv.stop_sending(Code::H3_NO_ERROR);
        }
    }
}

fn forbidden_trailers(trailers: &HeaderMap) -> bool {
    CONNECTION_HEADERS
        .iter()
        .any(|name| trailers.contains_key(*name))
        || trailers.contains_key(header::CONTENT_LENGTH)
        || trailers.contains_key(header::HOST)
        || trailers.contains_key(header::TE)
}

async fn send_response(
    stream: &mut SendStream,
    method: Method,
    response: Response<Body>,
) -> anyhow::Result<()> {
    let (mut parts, mut body) = response.into_parts();
    let connection_fields: Vec<_> = parts
        .headers
        .get_all(header::CONNECTION)
        .iter()
        .filter_map(|value| value.to_str().ok())
        .flat_map(|value| value.split(','))
        .filter_map(|name| header::HeaderName::from_bytes(name.trim().as_bytes()).ok())
        .collect();
    for name in connection_fields {
        parts.headers.remove(name);
    }
    for name in CONNECTION_HEADERS {
        parts.headers.remove(*name);
    }
    let no_content = parts.status.is_informational() || parts.status == StatusCode::NO_CONTENT;
    if no_content {
        parts.headers.remove(header::CONTENT_LENGTH);
    }
    let send_body =
        method != Method::HEAD && !no_content && parts.status != StatusCode::NOT_MODIFIED;
    stream
        .send_response(Response::from_parts(parts, ()))
        .await?;
    if send_body {
        while let Some(frame) = body.frame().await {
            let frame = frame?;
            if let Some(data) = frame.data_ref()
                && !data.is_empty()
            {
                stream.send_data(data.clone()).await?;
            } else if let Ok(trailers) = frame.into_trailers() {
                if forbidden_trailers(&trailers) {
                    anyhow::bail!("Forbidden HTTP/3 response trailer");
                }
                stream.send_trailers(trailers).await?;
            }
        }
    }
    stream.finish().await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::http::HeaderValue;

    #[test]
    fn normalizes_single_authority_and_split_cookie_fields() {
        let mut request = Request::builder()
            .uri("https://mail.example.test:8443/jmap")
            .header(header::HOST, "MAIL.example.test:8443")
            .header(header::COOKIE, "preference=dark")
            .header(header::COOKIE, "mw_session=fixture")
            .body(())
            .unwrap();
        assert_eq!(validate_request(&request), Ok(None));
        normalize_request_headers(&mut request);
        assert_eq!(request.headers()[header::HOST], "mail.example.test:8443");
        assert_eq!(
            request.headers()[header::COOKIE],
            "preference=dark; mw_session=fixture"
        );
        assert_eq!(request.headers().get_all(header::COOKIE).iter().count(), 1);
        assert!(request.headers()[header::COOKIE].is_sensitive());
    }

    #[test]
    fn rejects_ambiguous_authority_and_message_framing() {
        for (name, value) in [
            (header::HOST, "unexpected.example.test"),
            (header::CONNECTION, "close"),
            (header::TRANSFER_ENCODING, "chunked"),
            (header::TE, "gzip"),
            (header::CONTENT_LENGTH, "+12"),
            (header::CONTENT_LENGTH, "18446744073709551616"),
        ] {
            let request = Request::builder()
                .uri("https://mail.example.test/upload")
                .header(name, value)
                .body(())
                .unwrap();
            assert_eq!(validate_request(&request), Err(()));
        }
        let mut request = Request::builder()
            .uri("https://mail.example.test/upload")
            .header(header::TE, "trailers")
            .header(header::CONTENT_LENGTH, "12")
            .body(())
            .unwrap();
        assert_eq!(validate_request(&request), Ok(Some(12)));
        request
            .headers_mut()
            .append(header::CONTENT_LENGTH, HeaderValue::from_static("13"));
        assert_eq!(validate_request(&request), Err(()));
    }
}
