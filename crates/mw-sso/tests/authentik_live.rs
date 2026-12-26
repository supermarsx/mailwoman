//! Requires the disposable local provider described in scripts/authentik.
//! To verify group mapping, assign the test user to a group and set
//! MW_AUTHENTIK_TEST_GROUP to its exact name before running.
use mw_sso::{
    ClaimMap, OidcConfig, OidcProvider, SsoBackend, SsoCallback, SsoConfig, SsoKind, SsoLogin,
    SsoScope,
};
use std::io::Write;
use std::process::{Command, Stdio};

#[tokio::test]
#[ignore = "requires a disposable Authentik instance and Playwright Chromium"]
async fn authentik_browser_login() {
    // Reserve the callback port so a redirect cannot reach another local app.
    let _callback_port = std::net::TcpListener::bind("127.0.0.1:19075").unwrap();
    let provider = OidcProvider::new(SsoBackend {
        id: "authentik".into(),
        kind: SsoKind::Oidc,
        display_name: "Authentik".into(),
        scope: SsoScope::Deployment,
        enabled: true,
        config: SsoConfig::Oidc(OidcConfig {
            issuer_url: "http://127.0.0.1:19073/application/o/mailwoman/".into(),
            client_id: "mailwoman".into(),
            redirect_url: "http://127.0.0.1:19075/api/sso/authentik/callback".into(),
            federated_logout: true,
            ..Default::default()
        }),
        claim_map: ClaimMap {
            require_mailbox_email: true,
            mailbox_all_groups: std::env::var("MW_AUTHENTIK_TEST_GROUP")
                .into_iter()
                .collect(),
            ..Default::default()
        },
        secret: Some(
            std::env::var("MW_AUTHENTIK_TEST_SECRET")
                .unwrap()
                .into_bytes(),
        ),
    })
    .unwrap();
    let begin = provider.begin(None).await.unwrap();
    assert!(
        begin
            .url
            .starts_with("http://127.0.0.1:19073/application/o/authorize/?")
    );
    assert!(begin.url.contains("code_challenge_method=S256"));
    let mut browser = Command::new("node")
        .arg("../../scripts/authentik/login.mjs")
        .env_remove("MW_AUTHENTIK_TEST_SECRET")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()
        .unwrap();
    browser
        .stdin
        .take()
        .unwrap()
        .write_all(begin.url.as_bytes())
        .unwrap();
    let result = browser.wait_with_output().unwrap();
    assert!(result.status.success());
    let callback = SsoCallback {
        params: serde_json::from_slice(&result.stdout).unwrap(),
        pending: begin.pending,
    };
    assert!(callback.params.get("state") == Some(&begin.state_token));
    let identity = provider.complete(callback).await.unwrap();
    assert_eq!(identity.email.as_deref(), Some("ada@example.test"));
    assert_eq!(provider.backend().claim_map.mailbox_denial(&identity), None);
    if let Ok(group) = std::env::var("MW_AUTHENTIK_TEST_GROUP") {
        assert!(identity.groups.contains(&group), "expected group missing");
    }
    let logout = provider.logout("fixture").expect("end-session discovery");
    assert_eq!(
        logout.url.split('?').next(),
        Some("http://127.0.0.1:19073/application/o/mailwoman/end-session/")
    );
    assert!(logout.url.contains("client_id=mailwoman"));
    // This disposable provider runs on HTTP. Never relax the browser's
    // HTTPS-only redirect policy to accommodate the test.
    assert!(provider.federated_logout().is_none());
}
