use std::{sync::Arc, time::Duration};

use mw_activesync::{options::Profile, query::RequestQuery};
use rustls::pki_types::{PrivateKeyDer, PrivatePkcs8KeyDer};
use tokio::{
    io::{AsyncBufRead, AsyncBufReadExt, AsyncReadExt, AsyncWriteExt, BufReader},
    net::TcpListener,
    sync::Mutex,
    task::JoinHandle,
};

use super::*;

// The HTTP CONNECT fixture terminates this public origin locally. Neither its
// address nor the proxy's loopback address needs a production egress exception.
const ORIGIN: &str = "https://8.8.8.8";
const CONNECT_LINE: &str = "CONNECT 8.8.8.8:443 HTTP/1.1";
const DOMAIN: &str = "example.invalid";
const DEVICE: &str = "MailwomanFixture001";
const USER: &str = "alice+sync&DeviceId=other@example.invalid";
const SECRET: &str = "synthetic-secret";
const PROVISION_BODY: &[u8] =
    b"\x03\x01\x6a\x00\x00\x0e\x45\x00\x12\x56\x48\x57\x03Fixture\x00\x01\x01\x01\x00\x0e\x46\x47\x48\x03MS-EAS-Provisioning-WBXML\x00\x01\x01\x01\x01";
const PROVISION_REPLY: &[u8] = b"\x03\x01\x6a\x00\x00\x0e\x45\x4b\x031\x00\x01\x01";
const OPTIONS_HEADERS: &[(&str, &str)] = &[
    ("MS-ASProtocolVersions", "14.1, 16.0, 16.1"),
    (
        "MS-ASProtocolCommands",
        "FolderSync, Provision, Sync, ItemOperations, Settings, FutureCommand",
    ),
];

#[derive(Debug)]
struct Head {
    line: String,
    headers: Vec<(String, String)>,
}

impl Head {
    fn header(&self, name: &str) -> Option<&str> {
        self.headers
            .iter()
            .find_map(|(key, value)| key.eq_ignore_ascii_case(name).then_some(value.as_str()))
    }
}

struct Received {
    head: Head,
    body: Vec<u8>,
}

#[derive(Default)]
struct Transcript {
    connect: Vec<Head>,
    requests: Vec<Received>,
}

struct Reply {
    status: &'static str,
    headers: &'static [(&'static str, &'static str)],
    body: &'static [u8],
}

impl Reply {
    fn options() -> Self {
        Self {
            status: "200 OK",
            headers: OPTIONS_HEADERS,
            body: b"",
        }
    }
}

struct Peer {
    port: u16,
    cert: Vec<u8>,
    transcript: Arc<Mutex<Transcript>>,
    task: JoinHandle<()>,
}

impl Drop for Peer {
    fn drop(&mut self) {
        self.task.abort();
    }
}

async fn read_head(reader: &mut (impl AsyncBufRead + Unpin)) -> std::io::Result<Option<Head>> {
    let mut line = String::new();
    if reader.read_line(&mut line).await? == 0 {
        return Ok(None);
    }
    let mut head = Head {
        line: line.trim_end().to_owned(),
        headers: Vec::new(),
    };
    loop {
        line.clear();
        if reader.read_line(&mut line).await? == 0 {
            return Ok(None);
        }
        if line == "\r\n" {
            return Ok(Some(head));
        }
        let Some((name, value)) = line.split_once(':') else {
            return Err(std::io::ErrorKind::InvalidData.into());
        };
        head.headers
            .push((name.to_owned(), value.trim().to_owned()));
    }
}

impl Peer {
    async fn start(replies: Vec<Reply>) -> Self {
        let certified = rcgen::generate_simple_self_signed(vec!["8.8.8.8".to_owned()]).unwrap();
        let cert = certified.cert.der().to_vec();
        let tls = rustls::ServerConfig::builder_with_provider(Arc::new(
            rustls::crypto::aws_lc_rs::default_provider(),
        ))
        .with_safe_default_protocol_versions()
        .unwrap()
        .with_no_client_auth()
        .with_single_cert(
            vec![certified.cert.der().clone()],
            PrivateKeyDer::Pkcs8(PrivatePkcs8KeyDer::from(
                certified.signing_key.serialize_der(),
            )),
        )
        .unwrap();
        let acceptor = tokio_rustls::TlsAcceptor::from(Arc::new(tls));
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let port = listener.local_addr().unwrap().port();
        let transcript = Arc::new(Mutex::new(Transcript::default()));
        let observed = Arc::clone(&transcript);
        let task =
            tokio::spawn(async move {
                let mut replies = replies.into_iter();
                while let Ok((stream, _)) = listener.accept().await {
                    let mut tunnel = BufReader::new(stream);
                    let Ok(Some(head)) = read_head(&mut tunnel).await else {
                        continue;
                    };
                    let expected_origin = head.line == CONNECT_LINE;
                    observed.lock().await.connect.push(head);
                    if !expected_origin {
                        let _ = tunnel.get_mut().write_all(
                        b"HTTP/1.1 502 Unexpected fixture origin\r\nContent-Length: 0\r\n\r\n"
                    ).await;
                        continue;
                    }
                    tunnel
                        .get_mut()
                        .write_all(b"HTTP/1.1 200 Connection established\r\n\r\n")
                        .await
                        .unwrap();
                    let Ok(stream) = acceptor.accept(tunnel.into_inner()).await else {
                        continue;
                    };
                    let mut http = BufReader::new(stream);
                    let Ok(Some(head)) = read_head(&mut http).await else {
                        continue;
                    };
                    let length = head
                        .header("Content-Length")
                        .map_or(0, |value| value.parse::<usize>().unwrap());
                    assert!(length <= 64 * 1024);
                    let mut body = vec![0; length];
                    http.read_exact(&mut body).await.unwrap();
                    observed.lock().await.requests.push(Received { head, body });

                    let reply = replies.next().unwrap_or(Reply {
                        status: "500 Unexpected request",
                        headers: &[],
                        body: b"",
                    });
                    let mut response = format!(
                        "HTTP/1.1 {}\r\nContent-Length: {}\r\nConnection: close\r\n",
                        reply.status,
                        reply.body.len()
                    );
                    for (name, value) in reply.headers {
                        response.push_str(&format!("{name}: {value}\r\n"));
                    }
                    response.push_str("\r\n");
                    http.get_mut().write_all(response.as_bytes()).await.unwrap();
                    http.get_mut().write_all(reply.body).await.unwrap();
                    let _ = http.get_mut().shutdown().await;
                }
            });
        Self {
            port,
            cert,
            transcript,
            task,
        }
    }

    async fn store(&self) -> mw_store::Store {
        let key = mw_store::ServerKey::from_hex(
            "00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff",
        )
        .unwrap();
        let store = mw_store::Store::open_in_memory(key).await.unwrap();
        store
            .put_egress_proxy(&mw_store::EgressProxyRow {
                id: "active-sync-test-proxy".into(),
                kind: "http".into(),
                host: "127.0.0.1".into(),
                port: self.port,
                username: String::new(),
                password: None,
                allow_plaintext: false,
                active: true,
                tls_to_proxy: false,
                remote_dns: false,
                remote_dns_risk_accepted_by: None,
                remote_dns_risk_accepted_at: None,
                tunnel_id: None,
                chain_next_id: None,
                scope: "global".into(),
                traffic_classes: vec!["plugins".into()],
                created_at: "2026-01-01T00:00:00Z".into(),
                updated_at: "2026-01-01T00:00:00Z".into(),
            })
            .await
            .unwrap();
        assert!(
            store
                .set_active_egress_proxy(Some("active-sync-test-proxy"))
                .await
                .unwrap()
        );
        store
    }

    fn make_client(
        &self,
        store: mw_store::Store,
        endpoint: &str,
        credential: Credential,
        trusted: bool,
    ) -> Result<Client, Error> {
        let roots = if trusted {
            vec![self.cert.clone()]
        } else {
            Vec::new()
        };
        Client::new(
            store,
            Url::parse(endpoint).unwrap(),
            DOMAIN.into(),
            USER.into(),
            DEVICE.into(),
            credential,
            roots,
        )
    }
}

fn basic() -> Credential {
    Credential::Basic(Zeroizing::new(SECRET.into()))
}

#[tokio::test]
async fn opens_a_provisioned_mailbox_using_the_final_policy_key() {
    let standard_wbxml = &[("Content-Type", WBXML_CONTENT_TYPE)];
    let peer = Peer::start(vec![
        Reply::options(),
        Reply {
            status: "200 OK",
            headers: standard_wbxml,
            body: b"\x03\x01\x6a\x00\x00\x07\x56\x4c\x03142\x00\x01\x01",
        },
        Reply {
            status: "200 OK",
            headers: standard_wbxml,
            body: b"\x03\x01\x6a\x00\x00\x0e\x45\x00\x12\x56\x46\x031\x00\x01\x01\x00\x0e\x4b\x031\x00\x01\x46\x47\x48\x03MS-EAS-Provisioning-WBXML\x00\x01\x4b\x031\x00\x01\x49\x037\x00\x01\x4a\x4d\x4e\x030\x00\x01\x53\x031\x00\x01\x01\x01\x01\x01\x01",
        },
        Reply {
            status: "200 OK",
            headers: standard_wbxml,
            body: b"\x03\x01\x6a\x00\x00\x0e\x45\x4b\x031\x00\x01\x46\x47\x48\x03MS-EAS-Provisioning-WBXML\x00\x01\x4b\x031\x00\x01\x49\x0319\x00\x01\x01\x01\x01",
        },
        Reply {
            status: "200 OK",
            headers: standard_wbxml,
            body: b"\x03\x01\x6a\x00\x00\x07\x56\x4c\x031\x00\x01\x52\x03folders-next\x00\x01\x4e\x57\x031\x00\x01\x4f\x48\x03inbox-id\x00\x01\x49\x030\x00\x01\x47\x03Inbox\x00\x01\x4a\x032\x00\x01\x01\x01\x01",
        },
    ]).await;
    let client = peer
        .make_client(peer.store().await, ORIGIN, basic(), true)
        .unwrap();
    let mailbox = within_test_timeout(client.open(None)).await.unwrap();
    assert_eq!(mailbox.policy_key.map(NonZeroU32::get), Some(19));
    assert_eq!(mailbox.folders.next_request().sync_key, "folders-next");
    let inbox = mailbox.folders.folders().next().unwrap();
    assert_eq!(inbox.server_id, "inbox-id");
    assert_eq!(inbox.folder_type, 2);
    let transcript = peer.transcript.lock().await;
    let requests = &transcript.requests;
    assert_eq!(requests.len(), 5);
    assert_eq!(requests[1].head.header("X-MS-PolicyKey"), Some("0"));
    assert_eq!(requests[2].head.header("X-MS-PolicyKey"), Some("0"));
    assert_eq!(requests[3].head.header("X-MS-PolicyKey"), Some("7"));
    assert_eq!(requests[4].head.header("X-MS-PolicyKey"), Some("19"));
}

#[tokio::test]
async fn runtime_uses_the_authenticated_upstreams_primary_address() {
    let standard_wbxml = &[("Content-Type", WBXML_CONTENT_TYPE)];
    let peer = Peer::start(vec![
        Reply::options(),
        Reply {
            status: "200 OK",
            headers: standard_wbxml,
            body: b"\x03\x01\x6a\x00\x00\x07\x56\x4c\x031\x00\x01\x52\x03folders-next\x00\x01\x01",
        },
        Reply {
            status: "200 OK",
            headers: standard_wbxml,
            body: b"\x03\x01\x6a\x00\x00\x12\x45\x46\x031\x00\x01\x5d\x46\x031\x00\x01\x47\x64\x65\x69\x031\x00\x01\x5e\x5f\x03alice@example.invalid\x00\x01\x63\x03alice@example.invalid\x00\x01\x01\x01\x01\x01\x01\x01",
        },
    ]).await;
    let client = Arc::new(
        peer.make_client(peer.store().await, ORIGIN, basic(), true)
            .unwrap(),
    );
    let (runtime, policy_key) =
        within_test_timeout(client.open_runtime("ALICE@example.invalid", None))
            .await
            .unwrap();
    assert_eq!(runtime.identity, "alice@example.invalid");
    assert_eq!(policy_key, None);
    let transcript = peer.transcript.lock().await;
    assert_eq!(transcript.requests.len(), 3);
    assert!(transcript.requests[2].head.line.contains("Cmd=Settings"));
}

#[tokio::test]
async fn registered_runtime_syncs_and_persists_the_exact_upstream_message() {
    use mw_store::{AccountKind, Credentials, NewAccount};

    const BASELINE: &[u8] = b"\x03\x01\x6a\x00\x45\x5c\x4f\x4b\x03key-1\x00\x01\x52\x035\x00\x01\x4e\x031\x00\x01\x01\x01\x01";
    const CHANGES: &[u8] = b"\x03\x01\x6a\x00\x45\x5c\x4f\x4b\x03key-2\x00\x01\x52\x035\x00\x01\x4e\x031\x00\x01\x56\x47\x4d\x035:1\x00\x01\x5d\x00\x02\x55\x031\x00\x01\x01\x01\x01\x01\x01\x01";
    const MIME: &[u8] = b"From: sender@example.invalid\r\nTo: alice@example.invalid\r\nMessage-ID: <active-sync@example.invalid>\r\nSubject: ActiveSync fixture\r\n\r\nRecorded MIME\r\n";
    const FETCH: &[u8] = b"\x03\x01\x6a\x00\x00\x14\x45\x4d\x031\x00\x01\x4e\x46\x4d\x031\x00\x01\x00\x00\x52\x035\x00\x01\x4d\x035:1\x00\x01\x00\x14\x4b\x00\x11\x4a\x46\x034\x00\x01\x4b\x03From: sender@example.invalid\r\nTo: alice@example.invalid\r\nMessage-ID: <active-sync@example.invalid>\r\nSubject: ActiveSync fixture\r\n\r\nRecorded MIME\r\n\x00\x01\x01\x01\x01\x01\x01";
    let wbxml = |body: &'static [u8]| Reply {
        status: "200 OK",
        headers: &[("Content-Type", WBXML_CONTENT_TYPE)],
        body,
    };
    let peer = Peer::start(vec![
        Reply::options(),
        wbxml(b"\x03\x01\x6a\x00\x00\x07\x56\x4c\x031\x00\x01\x52\x03folders-1\x00\x01\x4e\x57\x031\x00\x01\x4f\x48\x035\x00\x01\x49\x030\x00\x01\x47\x03Inbox\x00\x01\x4a\x032\x00\x01\x01\x01\x01"),
        wbxml(b"\x03\x01\x6a\x00\x00\x12\x45\x46\x031\x00\x01\x5d\x46\x031\x00\x01\x47\x64\x65\x69\x031\x00\x01\x5e\x5f\x03alice@example.invalid\x00\x01\x63\x03alice@example.invalid\x00\x01\x01\x01\x01\x01\x01\x01"),
        wbxml(b"\x03\x01\x6a\x00\x00\x07\x56\x4c\x031\x00\x01\x52\x03folders-2\x00\x01\x01"),
        wbxml(BASELINE),
        wbxml(CHANGES),
        wbxml(FETCH),
        wbxml(b"\x03\x01\x6a\x00\x00\x07\x56\x4c\x031\x00\x01\x52\x03folders-3\x00\x01\x01"),
        wbxml(b""),
    ]).await;
    let store = peer.store().await;
    let alice = "alice@example.invalid";
    let account = store
        .create_account(
            &NewAccount {
                kind: AccountKind::Imap,
                host: "fixture.example.invalid",
                port: 443,
                tls: "implicit",
                username: alice,
                sync_policy_json: "{}",
            },
            &Credentials {
                username: alice.into(),
                password: SECRET.into(),
            },
        )
        .await
        .unwrap();
    let client = Arc::new(
        Client::for_on_premises(
            store.clone(),
            Url::parse(ORIGIN).unwrap(),
            DOMAIN.into(),
            alice.into(),
            DEVICE.into(),
            Zeroizing::new(SECRET.into()),
            vec![peer.cert.clone()],
        )
        .unwrap(),
    );
    let (runtime, _) = within_test_timeout(client.open_runtime(alice, None))
        .await
        .unwrap();
    let engine = mw_engine::Engine::new(store.clone());
    engine.register_backend(account.clone(), runtime);
    within_test_timeout(engine.resync(&account)).await.unwrap();

    let folders = store.list_mailboxes(&account).await.unwrap();
    let inbox = folders
        .iter()
        .find(|folder| folder.role.as_deref() == Some("inbox"))
        .unwrap();
    let ids = store.list_message_ids(&inbox.id, 10, 0).await.unwrap();
    assert_eq!(ids.len(), 1);
    let stored = store.get_message(&ids[0]).await.unwrap();
    let blob = stored.blob_ref.as_deref().unwrap();
    assert_eq!(store.get_body(blob).await.unwrap().as_deref(), Some(MIME));
    assert!(
        store
            .load_cursor(&account, &inbox.id)
            .await
            .unwrap()
            .is_some()
    );
    within_test_timeout(engine.resync(&account)).await.unwrap();
    assert_eq!(store.list_message_ids(&inbox.id, 10, 0).await.unwrap(), ids);
    let transcript = peer.transcript.lock().await;
    assert_eq!(transcript.requests.len(), 9);
    let resumed = mw_activesync::sync::Request::decode(&transcript.requests[8].body).unwrap();
    assert_eq!(resumed.collections[0].sync_key, "key-2");
}

async fn within_test_timeout<T>(future: impl Future<Output = T>) -> T {
    tokio::time::timeout(Duration::from_secs(8), future)
        .await
        .expect("ActiveSync fixture timeout")
}

#[tokio::test]
async fn configuration_rejects_embedded_authority_and_ambiguous_device_ids() {
    let peer = Peer::start(vec![]).await;
    let store = peer.store().await;
    for endpoint in [
        "http://8.8.8.8",
        "https://a:b@8.8.8.8",
        "https://8.8.8.8/?Cmd=Sync",
        "https://8.8.8.8/#anchor",
    ] {
        assert!(matches!(
            peer.make_client(store.clone(), endpoint, basic(), true),
            Err(Error::Configuration)
        ));
    }
    for device_id in ["", "a&Cmd=Sync", "a+b", "a%00", "dévice-1", &"a".repeat(33)] {
        assert!(matches!(
            Client::new(
                store.clone(),
                Url::parse(ORIGIN).unwrap(),
                DOMAIN.into(),
                USER.into(),
                device_id.into(),
                basic(),
                vec![],
            ),
            Err(Error::Configuration)
        ));
    }
    assert!(peer.transcript.lock().await.connect.is_empty());
}

#[tokio::test]
async fn options_and_post_use_guarded_tls_and_exact_wire_fields() {
    let peer = Peer::start(vec![
        Reply::options(),
        Reply {
            status: "200 OK",
            headers: &[("Content-Type", WBXML_CONTENT_TYPE)],
            body: PROVISION_REPLY,
        },
    ])
    .await;
    let client = peer
        .make_client(peer.store().await, ORIGIN, basic(), true)
        .unwrap();
    let capabilities = within_test_timeout(client.options()).await.unwrap();
    let profile = Profile {
        version: VERSION,
        required_commands: &[Command::FolderSync, Command::Provision],
    };
    assert_eq!(capabilities.negotiate(&[profile]), Some(VERSION));
    assert!(!capabilities.supports_command(Command::SendMail));
    let key = NonZeroU32::new(2147483654);
    let response = within_test_timeout(client.command(Command::Provision, key, PROVISION_BODY))
        .await
        .unwrap();
    assert_eq!(response, PROVISION_REPLY);

    let transcript = peer.transcript.lock().await;
    assert_eq!(transcript.connect.len(), 2);
    for connect in &transcript.connect {
        assert_eq!(connect.line, CONNECT_LINE);
        assert_eq!(connect.header("Authorization"), None);
    }
    let [options, post] = transcript.requests.as_slice() else {
        panic!("expected exactly OPTIONS and POST")
    };
    let authorization = format!("Basic {}", STANDARD.encode(format!("{USER}:{SECRET}")));
    assert_eq!(
        options.head.line,
        format!("OPTIONS {SERVICE_PATH} HTTP/1.1")
    );
    assert_eq!(
        options.head.header("Authorization"),
        Some(authorization.as_str())
    );
    assert_eq!(options.head.header("MS-ASProtocolVersion"), None);
    assert_eq!(options.head.header("X-MS-PolicyKey"), None);
    assert!(options.body.is_empty());

    let method_and_target: Vec<_> = post.head.line.split_whitespace().collect();
    assert_eq!(method_and_target[0], "POST");
    let (path, query) = method_and_target[1].split_once('?').unwrap();
    assert_eq!(path, SERVICE_PATH);
    assert!(query.contains("User=alice%2Bsync%26DeviceId%3Dother%40example.invalid"));
    let request = RequestQuery::parse(
        query,
        post.head.header("MS-ASProtocolVersion"),
        post.head.header("X-MS-PolicyKey"),
    )
    .unwrap();
    assert_eq!(request.command, Command::Provision);
    assert_eq!(request.version, ProtocolVersion::V16_1);
    assert_eq!(request.policy_key, key.map(NonZeroU32::get));
    assert_eq!(request.device_id, DEVICE);
    assert_eq!(request.device_type, DEVICE_TYPE);
    assert_eq!(request.user.as_deref(), Some(USER));
    assert_eq!(post.body, PROVISION_BODY);
    assert_eq!(
        post.head.header("Authorization"),
        Some(authorization.as_str())
    );
    assert_eq!(post.head.header("Content-Type"), Some(WBXML_CONTENT_TYPE));
    assert_eq!(post.head.header("Cookie"), None);
}

#[tokio::test]
async fn redirects_are_reported_without_replaying_credentials_or_a_request_body() {
    let peer = Peer::start(vec![
        Reply {
            status: "307 Temporary Redirect",
            headers: &[("Location", "/redirect-target")],
            body: b"",
        },
        Reply {
            status: "302 Found",
            headers: &[("Location", "https://1.1.1.1/redirect-target")],
            body: b"",
        },
    ])
    .await;
    let credential = Credential::Bearer(Zeroizing::new(SECRET.into()));
    let client = peer
        .make_client(
            peer.store().await,
            "https://8.8.8.8/custom.eas",
            credential,
            true,
        )
        .unwrap();
    assert_eq!(
        within_test_timeout(client.command(Command::Provision, None, PROVISION_BODY)).await,
        Err(Error::Http(307))
    );
    assert_eq!(
        within_test_timeout(client.options()).await,
        Err(Error::Http(302))
    );

    let transcript = peer.transcript.lock().await;
    assert_eq!(transcript.connect.len(), 2);
    assert!(
        transcript
            .connect
            .iter()
            .all(|head| head.line == CONNECT_LINE && head.header("Authorization").is_none())
    );
    let [post, options] = transcript.requests.as_slice() else {
        panic!("unexpected redirected request")
    };
    assert!(
        post.head
            .line
            .starts_with("POST /custom.eas?Cmd=Provision&")
    );
    assert_eq!(post.head.header("X-MS-PolicyKey"), Some("0"));
    assert_eq!(post.body, PROVISION_BODY);
    assert_eq!(options.head.line, "OPTIONS /custom.eas HTTP/1.1");
    let authorization = format!("Bearer {SECRET}");
    for request in &transcript.requests {
        assert_eq!(
            request.head.header("Authorization"),
            Some(authorization.as_str())
        );
    }
}

#[tokio::test]
async fn untrusted_tls_and_private_origins_do_not_receive_authorization() {
    let peer = Peer::start(vec![Reply::options()]).await;
    let store = peer.store().await;
    let untrusted = peer
        .make_client(store.clone(), ORIGIN, basic(), false)
        .unwrap();
    assert_eq!(
        within_test_timeout(untrusted.options()).await,
        Err(Error::Egress)
    );
    let private = peer
        .make_client(store, "https://127.0.0.1", basic(), true)
        .unwrap();
    assert_eq!(
        within_test_timeout(private.options()).await,
        Err(Error::Egress)
    );
    let transcript = peer.transcript.lock().await;
    assert_eq!(transcript.connect.len(), 1);
    assert_eq!(transcript.connect[0].line, CONNECT_LINE);
    assert_eq!(transcript.connect[0].header("Authorization"), None);
    assert!(transcript.requests.is_empty());
}

#[tokio::test]
async fn refuses_unadvertised_options_and_non_wbxml_command_reply() {
    let peer = Peer::start(vec![
        Reply {
            status: "200 OK",
            headers: &[("MS-ASProtocolVersions", "16.1")],
            body: b"",
        },
        Reply {
            status: "200 OK",
            headers: &[("Content-Type", "text/html")],
            body: b"<html>not WBXML</html>",
        },
    ])
    .await;
    let client = peer
        .make_client(peer.store().await, ORIGIN, basic(), true)
        .unwrap();
    assert_eq!(
        within_test_timeout(client.options()).await,
        Err(Error::Protocol)
    );
    assert_eq!(
        within_test_timeout(client.command(Command::Provision, None, PROVISION_BODY)).await,
        Err(Error::Protocol)
    );
    assert_eq!(peer.transcript.lock().await.requests.len(), 2);
}
