//! Native TLS startup, the public UDP/TCP socket pair and authenticated HTTP/3.

use axum::http::{Request, Response, StatusCode, Version, header, request};
use bytes::{Buf, Bytes, BytesMut};
use h3::client::SendRequest;
use h3_quinn::OpenStreams;
use http_body_util::{BodyExt, Empty};
use hyper_util::rt::{TokioExecutor, TokioIo};
use rustls::{ClientConfig, RootCertStore, pki_types::ServerName};
use serde_json::{Value, json};
use std::{
    fs,
    net::{Ipv4Addr, SocketAddr, UdpSocket},
    process::{Child, Command, Stdio},
    sync::Arc,
    time::Duration,
};
use tokio::{net::TcpStream, task::JoinHandle, time::timeout};
use tokio_tungstenite::tungstenite::client::IntoClientRequest;

const LOOPBACK: Ipv4Addr = Ipv4Addr::LOCALHOST;
const DEADLINE: Duration = Duration::from_secs(10);
const DOWNLOAD: &str = "/fixture-download.bin";
const DOWNLOAD_BYTES: &[u8] = &[0x35; 768 * 1024];

fn reserve_udp_with_available_tcp_port() -> UdpSocket {
    // UDP-first matters on Windows: an ephemeral TCP port can be part of an
    // OS-reserved UDP range even when no process is listening on that port.
    (0..20)
        .find_map(|_| {
            let udp = UdpSocket::bind((LOOPBACK, 0)).ok()?;
            let tcp = std::net::TcpListener::bind(udp.local_addr().ok()?).ok()?;
            drop(tcp);
            Some(udp)
        })
        .expect("an available loopback UDP and TCP port")
}

fn available_dual_protocol_address() -> SocketAddr {
    reserve_udp_with_available_tcp_port().local_addr().unwrap()
}

struct Running {
    child: Child,
    dir: tempfile::TempDir,
    cert: rcgen::CertifiedKey<rcgen::KeyPair>,
    addr: SocketAddr,
}

impl Drop for Running {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

impl Running {
    async fn start(bind: SocketAddr, upstream: &str, settings: &[(&str, &str)]) -> Self {
        let dir = tempfile::tempdir().unwrap();
        let cert = rcgen::generate_simple_self_signed(vec!["127.0.0.1".into()]).unwrap();
        fs::write(dir.path().join("cert.pem"), cert.cert.pem()).unwrap();
        fs::write(dir.path().join("key.pem"), cert.signing_key.serialize_pem()).unwrap();
        let web = dir.path().join("web");
        fs::create_dir(&web).unwrap();
        fs::write(web.join(&DOWNLOAD[1..]), DOWNLOAD_BYTES).unwrap();
        let log = fs::File::create(dir.path().join("server.log")).unwrap();
        let mut command = Command::new(env!("CARGO_BIN_EXE_mailwoman"));
        command.arg("serve").current_dir(dir.path());
        for (key, _) in std::env::vars_os() {
            if key.to_string_lossy().starts_with("MW_") || key == "DATABASE_URL_PG" {
                command.env_remove(key);
            }
        }
        command
            .env("MW_MODE", "proxy")
            .env("MW_BIND", bind.to_string())
            .env("MW_DB_PATH", dir.path().join("database.db"))
            .env("MW_UPSTREAM_DEFAULT", upstream)
            .env("MW_JMAP_UPSTREAMS", upstream)
            .env("MW_TLS_CERT", dir.path().join("cert.pem"))
            .env("MW_TLS_KEY", dir.path().join("key.pem"))
            .env("MW_RUNTIME_WORKER_THREADS", "2")
            .env("MW_WEB_DIR", &web)
            .env("RUST_LOG", "info")
            .stdout(Stdio::from(log.try_clone().unwrap()))
            .stderr(Stdio::from(log));
        command.envs(settings.iter().copied());
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            command.creation_flags(0x08000000);
            // A debug build's nested request middleware needs more than the
            // default Windows worker stack when the fixture signs in.
            command.env("RUST_MIN_STACK", "33554432");
        }
        let mut server = Self {
            child: command.spawn().unwrap(),
            dir,
            cert,
            addr: bind,
        };
        timeout(Duration::from_secs(60), async {
            loop {
                let logs = server.logs();
                assert!(server.child.try_wait().unwrap().is_none(), "{logs}");
                if let Some(addr) = logs.lines().find_map(|line| {
                    line.split_once("mailwoman listening on https://")?
                        .1
                        .split_whitespace()
                        .next()?
                        .parse()
                        .ok()
                }) {
                    server.addr = addr;
                    break;
                }
                tokio::time::sleep(Duration::from_millis(25)).await;
            }
        })
        .await
        .unwrap_or_else(|_| panic!("HTTPS server did not start: {}", server.logs()));
        server
    }

    fn logs(&self) -> String {
        fs::read_to_string(self.dir.path().join("server.log")).unwrap_or_default()
    }

    fn url(&self, path: &str) -> String {
        format!("https://{}{path}", self.addr)
    }

    fn request(&self, path: &str) -> request::Builder {
        Request::builder().uri(self.url(path))
    }

    fn tls(&self, alpn: &[u8]) -> ClientConfig {
        self.tls_with_provider(alpn, rustls::crypto::aws_lc_rs::default_provider())
    }

    fn tls_with_provider(
        &self,
        alpn: &[u8],
        provider: rustls::crypto::CryptoProvider,
    ) -> ClientConfig {
        let mut roots = RootCertStore::empty();
        roots.add(self.cert.cert.der().clone()).unwrap();
        let mut tls = ClientConfig::builder_with_provider(Arc::new(provider))
            .with_safe_default_protocol_versions()
            .unwrap()
            .with_root_certificates(roots)
            .with_no_client_auth();
        tls.alpn_protocols = vec![alpn.to_vec()];
        tls
    }

    async fn health_http1(&self) -> reqwest::Response {
        reqwest::Client::builder()
            .no_proxy()
            .http1_only()
            .timeout(DEADLINE)
            .add_root_certificate(
                reqwest::Certificate::from_der(self.cert.cert.der().as_ref()).unwrap(),
            )
            .build()
            .unwrap()
            .get(self.url("/healthz"))
            .send()
            .await
            .unwrap_or_else(|error| panic!("HTTPS probe failed: {error}: {}", self.logs()))
    }

    async fn health_http2(&self) -> Response<hyper::body::Incoming> {
        timeout(DEADLINE, async {
            let tcp = TcpStream::connect(self.addr).await.unwrap();
            let tls = tokio_rustls::TlsConnector::from(Arc::new(self.tls(b"h2")))
                .connect(ServerName::try_from("127.0.0.1").unwrap(), tcp)
                .await
                .unwrap();
            assert_eq!(tls.get_ref().1.alpn_protocol(), Some(b"h2".as_slice()));
            let (mut client, connection) =
                hyper::client::conn::http2::handshake(TokioExecutor::new(), TokioIo::new(tls))
                    .await
                    .unwrap();
            tokio::spawn(connection);
            client
                .send_request(
                    self.request("/healthz")
                        .body(Empty::<Bytes>::new())
                        .unwrap(),
                )
                .await
                .unwrap()
        })
        .await
        .unwrap()
    }

    async fn quic(&self) -> QuicClient {
        self.quic_with(self.tls(b"h3")).await
    }

    async fn quic_with(&self, config: ClientConfig) -> QuicClient {
        let mut endpoint = quinn::Endpoint::client(SocketAddr::from((LOOPBACK, 0))).unwrap();
        let tls = quinn::crypto::rustls::QuicClientConfig::try_from(config).unwrap();
        endpoint.set_default_client_config(quinn::ClientConfig::new(Arc::new(tls)));
        let conn = timeout(DEADLINE, endpoint.connect(self.addr, "127.0.0.1").unwrap())
            .await
            .unwrap()
            .unwrap();
        let (mut driver, send) = h3::client::new(h3_quinn::Connection::new(conn))
            .await
            .unwrap();
        let driver =
            tokio::spawn(async move { std::future::poll_fn(|cx| driver.poll_close(cx)).await });
        QuicClient {
            send,
            _endpoint: endpoint,
            driver,
        }
    }

    async fn assert_tcp_websocket(&self, cookie: &str) {
        let tcp = TcpStream::connect(self.addr).await.unwrap();
        let tls = tokio_rustls::TlsConnector::from(Arc::new(self.tls(b"http/1.1")))
            .connect(ServerName::try_from("127.0.0.1").unwrap(), tcp)
            .await
            .unwrap();
        let mut request = format!("wss://{}/jmap/ws", self.addr)
            .into_client_request()
            .unwrap();
        request
            .headers_mut()
            .insert(header::COOKIE, cookie.parse().unwrap());
        request
            .headers_mut()
            .insert(header::ORIGIN, self.url("").parse().unwrap());
        request.headers_mut().insert(
            header::SEC_WEBSOCKET_PROTOCOL,
            header::HeaderValue::from_static("jmap"),
        );
        let (mut socket, response) = tokio_tungstenite::client_async(request, tls).await.unwrap();
        assert_eq!(response.status(), StatusCode::SWITCHING_PROTOCOLS);
        assert_eq!(response.headers()[header::SEC_WEBSOCKET_PROTOCOL], "jmap");
        socket.close(None).await.unwrap();
    }
}

struct QuicClient {
    send: SendRequest<OpenStreams, Bytes>,
    _endpoint: quinn::Endpoint,
    driver: JoinHandle<h3::error::ConnectionError>,
}

impl Drop for QuicClient {
    fn drop(&mut self) {
        self.driver.abort();
    }
}

type QuicStream = h3::client::RequestStream<h3_quinn::BidiStream<Bytes>, Bytes>;

async fn recv_body(stream: &mut QuicStream) -> Bytes {
    let mut out = BytesMut::new();
    while let Some(mut data) = stream.recv_data().await.unwrap() {
        out.extend_from_slice(&data.copy_to_bytes(data.remaining()));
    }
    out.freeze()
}

async fn request_h3(
    send: &mut SendRequest<OpenStreams, Bytes>,
    request: Request<()>,
    body: Option<Bytes>,
) -> (Response<()>, Bytes) {
    let mut stream = send.send_request(request).await.unwrap();
    if let Some(body) = body {
        stream.send_data(body).await.unwrap();
    }
    stream.finish().await.unwrap();
    let response = stream.recv_response().await.unwrap();
    assert_eq!(response.version(), Version::HTTP_3);
    (response, recv_body(&mut stream).await)
}

#[tokio::test]
async fn direct_https_negotiates_post_quantum_key_exchange_over_tcp_and_quic() {
    let server = Running::start(available_dual_protocol_address(), "http://127.0.0.1:1", &[]).await;
    let provider = rustls::crypto::aws_lc_rs::default_provider();
    let group = rustls::NamedGroup::X25519MLKEM768;
    let tcp = TcpStream::connect(server.addr).await.unwrap();
    let tls = timeout(
        DEADLINE,
        tokio_rustls::TlsConnector::from(Arc::new(
            server.tls_with_provider(b"h2", provider.clone()),
        ))
        .connect(ServerName::try_from("127.0.0.1").unwrap(), tcp),
    )
    .await
    .unwrap()
    .unwrap();
    assert_eq!(
        tls.get_ref()
            .1
            .negotiated_key_exchange_group()
            .unwrap()
            .name(),
        group
    );

    let mut hybrid_only = provider;
    hybrid_only
        .kx_groups
        .retain(|candidate| candidate.name() == group);
    let mut quic = server
        .quic_with(server.tls_with_provider(b"h3", hybrid_only))
        .await;
    let (response, body) = request_h3(
        &mut quic.send,
        server.request("/healthz").body(()).unwrap(),
        None,
    )
    .await;
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(body, "ok");
}

#[tokio::test]
async fn direct_https_serves_real_http3_requests_and_keeps_tcp_protocols() {
    let upstream_listener = tokio::net::TcpListener::bind((LOOPBACK, 0)).await.unwrap();
    let upstream = format!("http://{}", upstream_listener.local_addr().unwrap());
    tokio::spawn(async move {
        axum::serve(upstream_listener, mw_mock_jmap::router())
            .await
            .unwrap();
    });
    let server = Running::start(available_dual_protocol_address(), &upstream, &[]).await;
    let h1 = server.health_http1().await;
    assert_eq!(h1.status(), StatusCode::OK);
    assert_eq!(h1.version(), Version::HTTP_11);
    let alt_svc = format!("h3=\":{}\"", server.addr.port());
    assert!(
        h1.headers()[header::ALT_SVC]
            .to_str()
            .unwrap()
            .starts_with(&alt_svc)
    );
    let h2 = server.health_http2().await;
    assert_eq!(h2.status(), StatusCode::OK);
    assert_eq!(h2.version(), Version::HTTP_2);
    assert_eq!(h1.headers()[header::ALT_SVC], h2.headers()[header::ALT_SVC]);
    assert_eq!(h2.into_body().collect().await.unwrap().to_bytes(), "ok");

    timeout(Duration::from_secs(30), async {
        let mut quic = server.quic().await;
        let mut download_sender = quic.send.clone();
        let health = request_h3(
            &mut quic.send,
            server.request("/healthz").body(()).unwrap(),
            None,
        );
        let download = request_h3(
            &mut download_sender,
            server.request(DOWNLOAD).body(()).unwrap(),
            None,
        );
        let ((health, body), (download, content)) = tokio::join!(health, download);
        assert_eq!(health.status(), StatusCode::OK);
        assert_eq!(body, "ok");
        assert_eq!(download.status(), StatusCode::OK);
        assert_eq!(content.as_ref(), DOWNLOAD_BYTES);

        let login = serde_json::to_vec(&json!({
            "username": mw_mock_jmap::USER,
            "password": mw_mock_jmap::PASS
        }))
        .unwrap();
        let (response, body) = request_h3(
            &mut quic.send,
            server
                .request("/api/login")
                .method("POST")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::CONTENT_LENGTH, login.len())
                .header(header::ORIGIN, server.url(""))
                .body(())
                .unwrap(),
            Some(login.into()),
        )
        .await;
        assert_eq!(
            response.status(),
            StatusCode::OK,
            "{}",
            String::from_utf8_lossy(&body)
        );
        let cookie = response
            .headers()
            .get_all(header::SET_COOKIE)
            .iter()
            .filter_map(|value| value.to_str().ok()?.split(';').next())
            .find(|value| value.starts_with("mw_session="))
            .unwrap();
        let login: Value = serde_json::from_slice(&body).unwrap();
        let account_id = login["accountId"].as_str().unwrap();
        server.assert_tcp_websocket(cookie).await;
        let mut event = quic
            .send
            .send_request(
                server
                    .request("/jmap/eventsource")
                    .header(header::COOKIE, cookie)
                    .body(())
                    .unwrap(),
            )
            .await
            .unwrap();
        event.finish().await.unwrap();
        let events = event.recv_response().await.unwrap();
        assert_eq!(events.status(), StatusCode::OK);
        assert_eq!(events.headers()[header::CONTENT_TYPE], "text/event-stream");

        let mut upload = quic
            .send
            .send_request(
                server
                    .request(&format!("/jmap/upload/{account_id}"))
                    .method("POST")
                    .header(header::CONTENT_TYPE, "application/octet-stream")
                    .header(header::CONTENT_LENGTH, DOWNLOAD_BYTES.len())
                    .header(header::ORIGIN, server.url(""))
                    .header(header::COOKIE, "fixture=1")
                    .header(header::COOKIE, cookie)
                    .body(())
                    .unwrap(),
            )
            .await
            .unwrap();
        let (first, rest) = DOWNLOAD_BYTES.split_at(256 * 1024);
        upload.send_data(Bytes::from_static(first)).await.unwrap();
        // The probe must finish while both the SSE stream and upload remain open.
        let (probe, _) = request_h3(
            &mut quic.send,
            server.request("/healthz").body(()).unwrap(),
            None,
        )
        .await;
        assert_eq!(probe.status(), StatusCode::OK);
        upload.send_data(Bytes::from_static(rest)).await.unwrap();
        upload.finish().await.unwrap();
        let uploaded = upload.recv_response().await.unwrap();
        let body = recv_body(&mut upload).await;
        assert_eq!(
            uploaded.status(),
            StatusCode::OK,
            "{}",
            String::from_utf8_lossy(&body)
        );
        let receipt: Value = serde_json::from_slice(&body).unwrap();
        assert_eq!(receipt["accountId"], account_id);
        assert_eq!(receipt["size"], DOWNLOAD_BYTES.len());
        // Cancel only the event stream and keep issuing requests on the connection.
        event.stop_sending(h3::error::Code::H3_REQUEST_CANCELLED);
        drop(event);
        let (probe, _) = request_h3(
            &mut quic.send,
            server.request("/healthz").body(()).unwrap(),
            None,
        )
        .await;
        assert_eq!(probe.status(), StatusCode::OK);
    })
    .await
    .expect("HTTP/3 requests should make progress independently");
}

#[tokio::test]
async fn occupied_udp_port_keeps_https_working_and_unadvertised() {
    let occupied = reserve_udp_with_available_tcp_port();
    let addr = occupied.local_addr().unwrap();
    let server = Running::start(addr, "http://127.0.0.1:9", &[]).await;
    let response = server.health_http1().await;
    assert_eq!(response.status(), StatusCode::OK);
    assert!(!response.headers().contains_key(header::ALT_SVC));
    let response = server.health_http2().await;
    assert_eq!(response.status(), StatusCode::OK);
    assert!(!response.headers().contains_key(header::ALT_SVC));
}

#[tokio::test]
async fn alt_svc_advertises_the_configured_public_https_port() {
    let server = Running::start(
        available_dual_protocol_address(),
        "http://127.0.0.1:9",
        &[("MW_PUBLIC_URL", "https://127.0.0.1:4433")],
    )
    .await;
    let response = server.health_http1().await;
    assert_eq!(response.status(), StatusCode::OK);
    assert_ne!(server.addr.port(), 4433);
    assert!(
        response.headers()[header::ALT_SVC]
            .to_str()
            .unwrap()
            .starts_with("h3=\":4433\"")
    );
}

async fn assert_tcp_only(settings: &[(&str, &str)]) {
    let server = Running::start(
        available_dual_protocol_address(),
        "http://127.0.0.1:9",
        settings,
    )
    .await;
    let response = server.health_http1().await;
    assert_eq!(response.status(), StatusCode::OK);
    assert!(!response.headers().contains_key(header::ALT_SVC));
    UdpSocket::bind(server.addr).expect("disabled HTTP/3 must leave the UDP port free");
}

#[tokio::test]
async fn native_http3_opt_out_leaves_the_udp_port_available() {
    assert_tcp_only(&[("MW_HTTP3", "false")]).await;
}

#[tokio::test]
async fn tcp_proxy_protocol_does_not_open_an_unattributed_udp_listener() {
    assert_tcp_only(&[
        ("MW_PROXY_PROTOCOL", "accept"),
        ("MW_TRUSTED_PROXIES", "127.0.0.1/32"),
    ])
    .await;
}
