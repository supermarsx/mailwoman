//! Bounded HTTP admission and ingress deadlines; response streams have no idle deadline.
//! A request at the concurrency limit waits briefly in a bounded FIFO queue
//! (`admission`) before it is refused.
use axum::{
    Router,
    body::Body,
    extract::ConnectInfo,
    http::{Request, Response, StatusCode, Version, header},
    response::IntoResponse,
    serve::Listener,
};
use bytes::Bytes;
use futures_util::{
    FutureExt,
    future::{BoxFuture, Shared},
};
use hyper::{
    body::{Body as HttpBody, Frame, Incoming, SizeHint},
    service::{Service, service_fn},
};
use hyper_util::{
    rt::{TokioExecutor, TokioIo, TokioTimer},
    server::{conn::auto::Builder, graceful::GracefulShutdown},
    service::TowerToHyperService,
};
use std::{
    convert::Infallible,
    future::Future,
    io,
    net::SocketAddr,
    pin::Pin,
    sync::{
        Arc,
        atomic::{AtomicBool, Ordering},
    },
    task::{Context, Poll},
};
use tokio::{
    io::{AsyncRead, AsyncWrite, ReadBuf},
    sync::oneshot,
    task::JoinSet,
    time::Sleep,
};
#[path = "http_adaptive.rs"]
pub mod adaptive;
#[path = "http_admission.rs"]
pub mod admission;
#[path = "http3.rs"]
pub mod http3;
#[path = "http_limits.rs"]
pub mod limits;
#[path = "http_live.rs"]
pub mod live;
#[path = "http_resources.rs"]
pub mod resources;
use admission::Admission;
pub use limits::HttpLimits;
type Cancellation = Shared<BoxFuture<'static, ()>>;

/// Serve the configured router, retaining trusted peer identity and HTTP upgrades.
pub async fn serve<L, F>(
    listener: L,
    router: Router,
    limits: HttpLimits,
    shutdown: F,
) -> io::Result<()>
where
    L: Listener<Addr = SocketAddr> + Send + 'static,
    L::Io: Send + 'static,
    F: Future<Output = ()> + Send,
{
    serve_transports(listener, router, limits, None, shutdown).await
}

/// Serve HTTPS over TCP and an already bound HTTP/3 endpoint over UDP.
pub async fn serve_with_http3<L, F>(
    listener: L,
    router: Router,
    limits: HttpLimits,
    endpoint: quinn::Endpoint,
    shutdown: F,
) -> io::Result<()>
where
    L: Listener<Addr = SocketAddr> + Send + 'static,
    L::Io: Send + 'static,
    F: Future<Output = ()> + Send,
{
    serve_transports(listener, router, limits, Some(endpoint), shutdown).await
}

async fn serve_transports<L, F>(
    mut listener: L,
    router: Router,
    limits: HttpLimits,
    endpoint: Option<quinn::Endpoint>,
    shutdown: F,
) -> io::Result<()>
where
    L: Listener<Addr = SocketAddr> + Send + 'static,
    L::Io: Send + 'static,
    F: Future<Output = ()> + Send,
{
    limits.validate()?;
    // Connection, request, event-stream, probe and admin pools, the bounded wait,
    // the counters and the console values (`server.http.*`).
    let admission = Admission::new(&limits);
    if let Some(store) = crate::t34_modes::held_store() {
        admission.attach_store(store);
        admission.refresh_now().await;
    }
    admission::register(limits, &admission);
    tracing::info!("{}", limits.summary());
    let (live_values, live_sources) = admission.live();
    if live_sources != live::resolve(&limits, &live::Console::default()).1 {
        tracing::info!(
            "HTTP limits from the admin console: {}",
            live::describe(&live_values, &live_sources)
        );
    }
    for warning in limits.warnings() {
        tracing::warn!("{warning}");
    }
    let (h3_stop, h3_shutdown) = oneshot::channel();
    let h3 = if let Some(endpoint) = endpoint {
        let bound_port = endpoint.local_addr()?.port();
        let advertised_port = std::env::var("MW_PUBLIC_URL")
            .ok()
            .and_then(|value| url::Url::parse(&value).ok())
            .filter(|url| url.scheme() == "https")
            .and_then(|url| url.port_or_known_default())
            .unwrap_or(bound_port);
        let advertisement =
            header::HeaderValue::from_str(&format!("h3=\":{advertised_port}\"; ma=300"))
                .expect("a numeric UDP port makes a valid Alt-Svc value");
        let availability = Arc::new(AtomicBool::new(true));
        let running = Http3Availability(availability.clone());
        let app = router.clone();
        let http_admission = admission.clone();
        let task = tokio::spawn(async move {
            let _running = running;
            http3::serve(endpoint, app, limits, http_admission, async move {
                let _ = h3_shutdown.await;
            })
            .await;
        });
        Some((advertisement, availability, task))
    } else {
        None
    };
    let graceful = GracefulShutdown::new();
    let mut tasks = JoinSet::new();
    let (_cancel_tx, cancel_rx) = oneshot::channel::<()>();
    let cancel = async move {
        let _ = cancel_rx.await;
    }
    .boxed()
    .shared();
    tokio::pin!(shutdown);
    loop {
        let (io, peer) = tokio::select! {
            biased;
            _=&mut shutdown=>break,
            _=tasks.join_next(),if !tasks.is_empty()=>continue,
            connection=listener.accept()=>connection,
        };
        // Keep polling the listener even when HTTP capacity is full, so pending
        // TLS deadlines remain live. Refuse the excess socket before any handler.
        let Some(permit) = admission.try_connection() else {
            drop(io);
            continue;
        };
        let http2_streams = admission.http2_streams();
        let first_request = Arc::new(AtomicBool::new(false));
        let io = ConnectionIo {
            inner: io,
            _permit: permit,
            cancel_read: cancel.clone(),
            cancel_write: cancel.clone(),
            first_request: first_request.clone(),
            first_deadline: Box::pin(tokio::time::sleep(limits.header_timeout)),
            linger: None,
            lingered: 0,
        };
        let app = router.clone();
        let admission = admission.clone();
        let h3_advertisement = h3
            .as_ref()
            .filter(|_| !admission.is_trusted_proxy(peer.ip()))
            .map(|(value, availability, _)| (value.clone(), availability.clone()));
        let watcher = graceful.watcher();
        tasks.spawn(async move {
            let service = service_fn(move |request: Request<Incoming>| {
                let app = app.clone();
                let admission = admission.clone();
                let first_request = first_request.clone();
                let h3_advertisement = h3_advertisement.clone();
                async move {
                    first_request.store(true, Ordering::Release);
                    let mut response = dispatch(app, admission, limits, peer, request).await;
                    if let Some((value, available)) = h3_advertisement
                        && available.load(Ordering::Acquire)
                    {
                        response.headers_mut().insert(header::ALT_SVC, value);
                    }
                    Ok::<_, Infallible>(response)
                }
            });
            let mut builder = Builder::new(TokioExecutor::new());
            builder
                .http1()
                .timer(TokioTimer::new())
                .header_read_timeout(limits.header_timeout)
                .max_headers(limits.headers)
                .max_buf_size(limits.header_bytes);
            builder
                .http2()
                .timer(TokioTimer::new())
                .max_concurrent_streams(http2_streams)
                .max_header_list_size(limits.header_bytes as u32)
                .adaptive_window(false)
                .initial_stream_window_size(65535)
                .initial_connection_window_size(1024 * 1024)
                .max_send_buf_size(65536)
                .keep_alive_interval(std::time::Duration::from_secs(15))
                .keep_alive_timeout(std::time::Duration::from_secs(10))
                .enable_connect_protocol();
            let connection = builder.serve_connection_with_upgrades(TokioIo::new(io), service);
            if watcher.watch(connection).await.is_err() {
                tracing::debug!("HTTP connection ended with a protocol or transport error");
            }
        });
    }
    drop(listener);
    if let Some((_, available, _)) = &h3 {
        available.store(false, Ordering::Release);
    }
    let _ = h3_stop.send(());
    let tcp_shutdown = tokio::time::timeout(limits.shutdown_timeout, graceful.shutdown());
    let quic_shutdown = async {
        if let Some((_, _, mut task)) = h3
            && tokio::time::timeout(limits.shutdown_timeout, &mut task)
                .await
                .is_err()
        {
            task.abort();
            let _ = task.await;
        }
    };
    tokio::join!(
        async {
            let _ = tcp_shutdown.await;
        },
        quic_shutdown
    );
    tasks.abort_all();
    while tasks.join_next().await.is_some() {}
    Ok(())
}

struct Http3Availability(Arc<AtomicBool>);

impl Drop for Http3Availability {
    fn drop(&mut self) {
        self.0.store(false, Ordering::Release);
    }
}

pub(super) async fn dispatch<B>(
    app: Router,
    admission: Arc<Admission>,
    limits: HttpLimits,
    peer: SocketAddr,
    request: Request<B>,
) -> Response<Body>
where
    B: HttpBody<Data = Bytes> + Send + Unpin + 'static,
    B::Error: Into<axum::BoxError>,
{
    let version = request.version();
    let header_bytes = request.headers().iter().fold(
        request.uri().to_string().len() + request.method().as_str().len() + 12,
        |sum, (key, value)| sum.saturating_add(key.as_str().len() + value.len() + 4),
    );
    if request.headers().len() > limits.headers || header_bytes > limits.header_bytes {
        return refusal(
            StatusCode::REQUEST_HEADER_FIELDS_TOO_LARGE,
            "Request headers exceed configured limits",
            version,
        );
    }
    // At the request limit this waits (bounded, FIFO) for a slot;
    // a client that goes away while waiting drops this future and
    // with it its place in the queue.
    let (pool, sampled) = admission::classify(request.uri().path());
    let mut permit = match admission
        .admit_from(
            pool,
            sampled,
            request.uri().path(),
            Some(peer.ip()),
            request.headers(),
        )
        .await
    {
        Ok(permit) => permit,
        // Deadline, full queue, or a full stream or probe pool.
        Err(_) => {
            let mut response = refusal(
                StatusCode::SERVICE_UNAVAILABLE,
                "Server request capacity reached",
                version,
            );
            response
                .headers_mut()
                .insert(header::RETRY_AFTER, header::HeaderValue::from_static("1"));
            return response;
        }
    };
    let (mut parts, body) = request.into_parts();
    parts.extensions.insert(ConnectInfo(peer));
    let complete = Arc::new(AtomicBool::new(body.is_end_stream()));
    let expired = Arc::new(AtomicBool::new(false));
    let body = IngressBody {
        inner: body,
        deadline: Box::pin(tokio::time::sleep(limits.body_timeout)),
        complete: complete.clone(),
        expired: expired.clone(),
        finished: false,
    };
    let service = TowerToHyperService::new(app);
    let mut response = service
        .call(Request::from_parts(parts, Body::new(body)))
        .await
        .unwrap_or_else(|error| match error {});
    permit.headers_ready();
    if expired.load(Ordering::Acquire) {
        response = refusal(
            StatusCode::REQUEST_TIMEOUT,
            "Request body timed out",
            version,
        );
    }
    if is_http1(version) && !complete.load(Ordering::Acquire) {
        // Do not let Hyper drain an abandoned slow HTTP1 body
        // outside the ingress deadline wrapper.
        if response.status() == StatusCode::SWITCHING_PROTOCOLS {
            response = refusal(
                StatusCode::BAD_REQUEST,
                "Upgrade request body must be empty",
                version,
            );
        }
        response.headers_mut().insert(
            header::CONNECTION,
            header::HeaderValue::from_static("close"),
        );
    }
    response.map(|body| {
        Body::new(ResponseLease {
            inner: body,
            _permit: permit,
        })
    })
}

fn refusal(status: StatusCode, message: &'static str, version: Version) -> Response<Body> {
    let mut response = (status, message).into_response();
    if is_http1(version) {
        response.headers_mut().insert(
            header::CONNECTION,
            header::HeaderValue::from_static("close"),
        );
    }
    response
}

fn is_http1(version: Version) -> bool {
    matches!(
        version,
        Version::HTTP_09 | Version::HTTP_10 | Version::HTTP_11
    )
}

struct ConnectionIo<I> {
    inner: I,
    _permit: admission::ConnectionLease,
    cancel_read: Cancellation,
    cancel_write: Cancellation,
    first_request: Arc<AtomicBool>,
    first_deadline: Pin<Box<Sleep>>,
    /// Set once the write half is shut: the deadline of the lingering close.
    linger: Option<Pin<Box<Sleep>>>,
    /// Bytes discarded while lingering.
    lingered: usize,
}
/// How long a closing connection keeps reading what the client still sends.
const LINGER_TIMEOUT: std::time::Duration = std::time::Duration::from_secs(2);
/// How much of it is read and discarded before the socket is closed anyway.
const LINGER_BYTES: usize = 1024 * 1024;
impl<I: AsyncRead + Unpin> AsyncRead for ConnectionIo<I> {
    fn poll_read(
        self: Pin<&mut Self>,
        cx: &mut Context<'_>,
        buf: &mut ReadBuf<'_>,
    ) -> Poll<io::Result<()>> {
        let this = self.get_mut();
        if Pin::new(&mut this.cancel_read).poll(cx).is_ready() {
            return Poll::Ready(Err(io::Error::new(
                io::ErrorKind::ConnectionAborted,
                "server stopped",
            )));
        }
        if !this.first_request.load(Ordering::Acquire)
            && this.first_deadline.as_mut().poll(cx).is_ready()
        {
            return Poll::Ready(Err(io::Error::new(
                io::ErrorKind::TimedOut,
                "HTTP opening deadline elapsed",
            )));
        }
        Pin::new(&mut this.inner).poll_read(cx, buf)
    }
}
impl<I: AsyncRead + AsyncWrite + Unpin> AsyncWrite for ConnectionIo<I> {
    fn poll_write(
        self: Pin<&mut Self>,
        cx: &mut Context<'_>,
        bytes: &[u8],
    ) -> Poll<io::Result<usize>> {
        let this = self.get_mut();
        if Pin::new(&mut this.cancel_write).poll(cx).is_ready() {
            return Poll::Ready(Err(io::Error::new(
                io::ErrorKind::ConnectionAborted,
                "server stopped",
            )));
        }
        Pin::new(&mut this.inner).poll_write(cx, bytes)
    }
    fn poll_flush(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<io::Result<()>> {
        let this = self.get_mut();
        if Pin::new(&mut this.cancel_write).poll(cx).is_ready() {
            return Poll::Ready(Err(io::Error::new(
                io::ErrorKind::ConnectionAborted,
                "server stopped",
            )));
        }
        Pin::new(&mut this.inner).poll_flush(cx)
    }
    fn poll_shutdown(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<io::Result<()>> {
        let this = self.get_mut();
        if Pin::new(&mut this.cancel_write).poll(cx).is_ready() {
            return Poll::Ready(Ok(()));
        }
        if this.linger.is_none() {
            std::task::ready!(Pin::new(&mut this.inner).poll_shutdown(cx))?;
            this.linger = Some(Box::pin(tokio::time::sleep(LINGER_TIMEOUT)));
        }
        // Lingering close (RFC 9112 §9.6). A response that refuses a request
        // (431 for an oversized head, 408, Connection: close) can leave request
        // bytes unread; closing a socket with unread input sends a TCP reset, and
        // macOS and Windows clients then report the reset instead of the response
        // already in their buffer. So after the FIN, read and discard until the
        // client closes, bounded in time and bytes.
        let mut scratch = [0u8; 8192];
        loop {
            if this.lingered >= LINGER_BYTES {
                return Poll::Ready(Ok(()));
            }
            if let Some(deadline) = this.linger.as_mut()
                && deadline.as_mut().poll(cx).is_ready()
            {
                return Poll::Ready(Ok(()));
            }
            let mut buf = ReadBuf::new(&mut scratch);
            match Pin::new(&mut this.inner).poll_read(cx, &mut buf) {
                Poll::Ready(Ok(())) if buf.filled().is_empty() => return Poll::Ready(Ok(())),
                Poll::Ready(Ok(())) => this.lingered += buf.filled().len(),
                Poll::Ready(Err(_)) => return Poll::Ready(Ok(())),
                Poll::Pending => return Poll::Pending,
            }
        }
    }
    fn is_write_vectored(&self) -> bool {
        self.inner.is_write_vectored()
    }
    fn poll_write_vectored(
        self: Pin<&mut Self>,
        cx: &mut Context<'_>,
        bufs: &[io::IoSlice<'_>],
    ) -> Poll<io::Result<usize>> {
        let this = self.get_mut();
        if Pin::new(&mut this.cancel_write).poll(cx).is_ready() {
            return Poll::Ready(Err(io::Error::new(
                io::ErrorKind::ConnectionAborted,
                "server stopped",
            )));
        }
        Pin::new(&mut this.inner).poll_write_vectored(cx, bufs)
    }
}
struct IngressBody<B> {
    inner: B,
    deadline: Pin<Box<Sleep>>,
    complete: Arc<AtomicBool>,
    expired: Arc<AtomicBool>,
    finished: bool,
}
impl<B> HttpBody for IngressBody<B>
where
    B: HttpBody<Data = Bytes> + Unpin,
    B::Error: Into<axum::BoxError>,
{
    type Data = Bytes;
    type Error = Box<dyn std::error::Error + Send + Sync>;
    fn poll_frame(
        self: Pin<&mut Self>,
        cx: &mut Context<'_>,
    ) -> Poll<Option<Result<Frame<Bytes>, Self::Error>>> {
        let this = self.get_mut();
        if this.finished {
            return Poll::Ready(None);
        }
        if this.inner.is_end_stream() {
            this.finished = true;
            this.complete.store(true, Ordering::Release);
            return Poll::Ready(None);
        }
        if this.deadline.as_mut().poll(cx).is_ready() {
            this.finished = true;
            this.expired.store(true, Ordering::Release);
            crate::request_protection::observe(
                mw_store::request_protection_model::Signal::BodyDeadline,
            );
            return Poll::Ready(Some(Err(Box::new(io::Error::new(
                io::ErrorKind::TimedOut,
                "request body deadline elapsed",
            )))));
        }
        match Pin::new(&mut this.inner).poll_frame(cx) {
            Poll::Ready(Some(Ok(frame))) => {
                if this.inner.is_end_stream() {
                    this.complete.store(true, Ordering::Release);
                }
                Poll::Ready(Some(Ok(frame)))
            }
            Poll::Ready(Some(Err(error))) => {
                this.finished = true;
                Poll::Ready(Some(Err(error.into())))
            }
            Poll::Ready(None) => {
                this.finished = true;
                this.complete.store(true, Ordering::Release);
                Poll::Ready(None)
            }
            Poll::Pending => Poll::Pending,
        }
    }
    fn is_end_stream(&self) -> bool {
        self.finished || self.inner.is_end_stream()
    }
    fn size_hint(&self) -> SizeHint {
        self.inner.size_hint()
    }
}
struct ResponseLease {
    inner: Body,
    _permit: admission::Lease,
}
impl HttpBody for ResponseLease {
    type Data = Bytes;
    type Error = axum::Error;
    fn poll_frame(
        self: Pin<&mut Self>,
        cx: &mut Context<'_>,
    ) -> Poll<Option<Result<Frame<Bytes>, Self::Error>>> {
        Pin::new(&mut self.get_mut().inner).poll_frame(cx)
    }
    fn is_end_stream(&self) -> bool {
        self.inner.is_end_stream()
    }
    fn size_hint(&self) -> SizeHint {
        self.inner.size_hint()
    }
}
