//! Real HTTP admin probe coverage: saved targets, no credentials, private opt-in and rate bounds.
use mw_server::{AppConfig, SecurityConfig, ServerMode, V6Config, build_app_full};
use serde_json::{Value, json};
use std::{
    net::SocketAddr,
    sync::{
        Arc,
        atomic::{AtomicUsize, Ordering},
    },
};
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
mod common;
fn client() -> reqwest::Client {
    reqwest::Client::builder()
        .no_proxy()
        .cookie_store(true)
        .build()
        .unwrap()
}
async fn server() -> (String, reqwest::Client) {
    let (app, _) = build_app_full(
        AppConfig {
            db_path: common::test_db::unique_db_path("domain-probe")
                .to_string_lossy()
                .into(),
            server_key_hex: None,
            web_dir: None,
            cookie_secure: false,
            mode: ServerMode::Engine,
            hardening: Default::default(),
            security: SecurityConfig::default(),
        },
        V6Config {
            admin_enabled: true,
            admin_username: Some("root".into()),
            admin_password: Some("hunter2".into()),
            redis_url: None,
        },
    )
    .await
    .unwrap();
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let base = format!("http://{}", listener.local_addr().unwrap());
    tokio::spawn(async move {
        axum::serve(
            listener,
            app.into_make_service_with_connect_info::<SocketAddr>(),
        )
        .await
        .unwrap();
    });
    let root = client();
    assert_eq!(
        root.post(format!("{base}/admin/login"))
            .json(&json!({"username":"root","password":"hunter2"}))
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    assert_eq!(
        root.post(format!("{base}/admin/step-up"))
            .json(&json!({"password":"hunter2"}))
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    (base, root)
}
async fn imap() -> (u16, Arc<AtomicUsize>, tokio::task::JoinHandle<()>) {
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let port = listener.local_addr().unwrap().port();
    let counter = Arc::new(AtomicUsize::new(0));
    let seen = counter.clone();
    let task = tokio::spawn(async move {
        loop {
            let (stream, _) = listener.accept().await.unwrap();
            seen.fetch_add(1, Ordering::SeqCst);
            tokio::spawn(async move {
                let mut stream = BufReader::new(stream);
                stream
                    .get_mut()
                    .write_all(b"* OK fixture\r\n")
                    .await
                    .unwrap();
                let mut line = String::new();
                stream.read_line(&mut line).await.unwrap();
                assert_eq!(line, "a2 CAPABILITY\r\n", "probe never authenticates");
                stream
                    .get_mut()
                    .write_all(b"* CAPABILITY IMAP4rev1 AUTH=PLAIN\r\na2 OK done\r\n")
                    .await
                    .unwrap();
            });
        }
    });
    (port, counter, task)
}
#[tokio::test]
async fn probes_only_saved_operator_targets_without_credentials_and_bounds_cost() {
    let (base, root) = server().await;
    let (port, opened, task) = imap().await;
    let url = format!("{base}/admin/diag/upstream");
    for route in ["upstream", "dns"] {
        assert_eq!(
            client()
                .post(format!("{base}/admin/diag/{route}"))
                .json(&json!({"domain":"example.test"}))
                .send()
                .await
                .unwrap()
                .status(),
            401
        );
    }
    let response = root.put(format!("{base}/admin/domains/example.test")).json(&json!({"upstream":{"imap":{"host":"127.0.0.1","port":port,"tls":"none","auth":"password","allowPrivate":true}}})).send().await.unwrap();
    assert_eq!(response.status(), 200, "{}", response.text().await.unwrap());
    assert_eq!(
        root.post(&url)
            .json(&json!({"domain":"example.test","host":"169.254.169.254"}))
            .send()
            .await
            .unwrap()
            .status(),
        422
    );
    let response = root
        .post(&url)
        .json(&json!({"domain":"example.test"}))
        .send()
        .await
        .unwrap();
    assert_eq!(response.status(), 200);
    let body: Value = response.json().await.unwrap();
    assert_eq!(body["credentialsSent"], false);
    assert_eq!(body["results"][0]["reachable"], true);
    // t90: a loopback handshake is often under 1 ms; latencyUs keeps it.
    let us = body["results"][0]["latencyUs"].as_u64().expect("latencyUs");
    assert!(us > 0);
    assert_eq!(body["results"][0]["latencyMs"].as_u64().unwrap(), us / 1000);
    assert!(
        body["results"][0]["capabilities"]
            .as_array()
            .unwrap()
            .iter()
            .any(|v| v.as_str().unwrap().contains("IMAP4rev1"))
    );
    assert_eq!(opened.load(Ordering::SeqCst), 1);
    assert!(
        mw_server::domain_probe::cached_reports()
            .iter()
            .any(|report| report["domain"] == "example.test")
    );
    // Hostnames are rechecked after DNS, not merely checked as string literals at save time.
    let response = root.put(format!("{base}/admin/domains/example.test")).json(&json!({"upstream":{"imap":{"host":"localhost.","port":port,"tls":"none","auth":"password","allowPrivate":false}}})).send().await.unwrap();
    assert_eq!(response.status(), 200, "{}", response.text().await.unwrap());
    for _ in 0..5 {
        let response = root
            .post(&url)
            .json(&json!({"domain":"example.test"}))
            .send()
            .await
            .unwrap();
        assert_eq!(response.status(), 200);
        let body: Value = response.json().await.unwrap();
        assert_eq!(body["results"][0]["reachable"], false);
    }
    assert_eq!(
        root.post(&url)
            .json(&json!({"domain":"example.test"}))
            .send()
            .await
            .unwrap()
            .status(),
        429
    );
    assert_eq!(
        opened.load(Ordering::SeqCst),
        1,
        "denied DNS answers never open a socket"
    );
    task.abort();
}
#[tokio::test]
async fn credential_test_checks_only_the_saved_protected_backend_without_enrolling() {
    use rustls::pki_types::{PrivateKeyDer, PrivatePkcs8KeyDer};

    let (base, root) = server().await;
    let fixture = rcgen::generate_simple_self_signed(vec!["127.0.0.1".into()]).unwrap();
    let ca = fixture.cert.pem();
    let tls = rustls::ServerConfig::builder_with_provider(Arc::new(
        rustls::crypto::aws_lc_rs::default_provider(),
    ))
    .with_safe_default_protocol_versions()
    .unwrap()
    .with_no_client_auth()
    .with_single_cert(
        vec![fixture.cert.der().clone()],
        PrivateKeyDer::Pkcs8(PrivatePkcs8KeyDer::from(
            fixture.signing_key.serialize_der(),
        )),
    )
    .unwrap();
    let accept = tokio_rustls::TlsAcceptor::from(Arc::new(tls));
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let port = listener.local_addr().unwrap().port();
    let attempts = Arc::new(AtomicUsize::new(0));
    let observed = attempts.clone();
    let fixture = tokio::spawn(async move {
        while let Ok((stream, _)) = listener.accept().await {
            let Ok(stream) = accept.accept(stream).await else {
                continue;
            };
            let mut stream = BufReader::new(stream);
            stream
                .get_mut()
                .write_all(b"+OK fixture\r\n")
                .await
                .unwrap();
            let mut authenticated = false;
            loop {
                let mut line = String::new();
                if stream.read_line(&mut line).await.unwrap_or_default() == 0 {
                    break;
                }
                let reply: &[u8] = match line.trim_end() {
                    "USER tester@login-probe.test" => b"+OK user\r\n",
                    "PASS fixture-good" => {
                        observed.fetch_add(1, Ordering::SeqCst);
                        authenticated = true;
                        b"+OK proof\r\n"
                    }
                    "PASS fixture-bad" => {
                        observed.fetch_add(1, Ordering::SeqCst);
                        b"-ERR authentication rejected\r\n"
                    }
                    "STAT" if authenticated => b"+OK 0 0\r\n",
                    "QUIT" => {
                        let _ = stream.get_mut().write_all(b"+OK bye\r\n").await;
                        break;
                    }
                    _ => b"-ERR unexpected command\r\n",
                };
                stream.get_mut().write_all(reply).await.unwrap();
            }
        }
    });
    let domain = format!("{base}/admin/domains/login-probe.test");
    let url = format!("{base}/admin/diag/domain-login");
    let response = root.put(&domain)
        .json(&json!({"upstream":{"pop3":{"host":"127.0.0.1","port":port,"tls":"implicit","allowPrivate":true,
            "security":{"mode":"fixed","allowed":["implicit"],"caPem":ca}}}}))
        .send().await.unwrap();
    assert_eq!(response.status(), 200, "{}", response.text().await.unwrap());
    let body = |password: &str| json!({"domain":"login-probe.test","address":"tester@login-probe.test","password":password});
    assert_eq!(
        client()
            .post(&url)
            .json(&body("fixture-good"))
            .send()
            .await
            .unwrap()
            .status(),
        401
    );
    let mismatch = root.post(&url)
        .json(&json!({"domain":"login-probe.test","address":"tester@another.test","password":"fixture-good"}))
        .send().await.unwrap();
    assert_eq!(mismatch.status(), 422);
    assert_eq!(attempts.load(Ordering::SeqCst), 0);
    for (password, authenticated, reason) in [
        ("fixture-bad", false, json!("auth-rejected")),
        ("fixture-good", true, Value::Null),
    ] {
        let response = root.post(&url).json(&body(password)).send().await.unwrap();
        assert_eq!(response.status(), 200);
        assert_eq!(
            response
                .headers()
                .get(reqwest::header::CACHE_CONTROL)
                .unwrap(),
            "no-store"
        );
        let result: Value = response.json().await.unwrap();
        assert_eq!(result["protocol"], "pop3");
        assert_eq!(result["authenticated"], authenticated, "{result}");
        assert_eq!(result["reason"], reason);
        assert!(!result.to_string().contains(password));
    }
    assert_eq!(attempts.load(Ordering::SeqCst), 2);
    let users: Value = root
        .get(format!("{base}/admin/users"))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(users, json!([]));
    let response = root.put(&domain)
        .json(&json!({"upstream":{"pop3":{"host":"127.0.0.1","port":port,"tls":"none","allowPrivate":true}}}))
        .send().await.unwrap();
    assert_eq!(response.status(), 200, "{}", response.text().await.unwrap());
    let result: Value = root
        .post(&url)
        .json(&body("fixture-good"))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(result["authenticated"], false);
    assert_eq!(result["reason"], "unsupported");
    assert_eq!(attempts.load(Ordering::SeqCst), 2);
    fixture.abort();
}

#[tokio::test]
async fn diagnostic_permission_does_not_grant_upstream_network_authority() {
    let (base, root) = server().await;
    assert_eq!(
        root.put(format!("{base}/admin/domains/example.test"))
            .json(&json!({}))
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    let role: Value = root
        .post(format!("{base}/admin/roles"))
        .json(&json!({"name":"Probe viewer", "capabilities":["diagnostics.run"]}))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let response = root.post(format!("{base}/admin/admins")).json(&json!({"username":"probeviewer","password":"long probe password","roles":[{"roleId":role["id"]}]})).send().await.unwrap();
    assert_eq!(response.status(), 201, "{}", response.text().await.unwrap());
    let viewer = client();
    assert_eq!(
        viewer
            .post(format!("{base}/admin/login"))
            .json(&json!({"username":"probeviewer","password":"long probe password"}))
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    for route in ["upstream", "dns"] {
        let response = viewer
            .post(format!("{base}/admin/diag/{route}"))
            .json(&json!({"domain":"example.test"}))
            .send()
            .await
            .unwrap();
        assert_eq!(response.status(), 403);
    }
}
