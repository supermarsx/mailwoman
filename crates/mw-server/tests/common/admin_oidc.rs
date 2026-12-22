use super::*;
use serde_json::{Value, json};

#[tokio::test]
async fn admin_oidc_limits_roles_and_invalidates_sessions_on_policy_change() {
    let db = db_path();
    let mut user = identity("stable-42", "staff@acme.test");
    user.groups = vec!["Mail auditors".into()];
    let provider = entry(
        SsoKind::Oidc,
        "Example",
        SsoScope::Deployment,
        FirstLoginPolicy::Allowlist,
        user,
        None,
        None,
    );
    let base = spawn(db, vec![("corp-oidc".to_owned(), provider)]).await;
    let admin = reqwest::Client::builder()
        .cookie_store(true)
        .no_proxy()
        .build()
        .unwrap();
    let url = format!("{base}/admin");
    let login = admin
        .post(format!("{url}/login"))
        .json(&json!({"username":"root","password":"pw"}))
        .send()
        .await
        .unwrap();
    assert_eq!(login.status(), 200);
    common::auth::admin_step_up(&admin, &url, "pw", &[]).await;
    let created=admin.post(format!("{url}/admins")).json(&json!({"username":"staff","password":"a sufficiently long password","roles":[{"roleId":"auditor"},{"roleId":"helpdesk"}]})).send().await.unwrap();
    assert_eq!(created.status(), 201);
    let mut config: Value = serde_json::from_str(include_str!(
        "../../../mw-sso/tests/fixtures/admin-sso/console-oidc.json"
    ))
    .unwrap();
    config["claimMap"]["groups"] = json!("groups");
    assert_eq!(
        admin
            .post(format!("{url}/sso"))
            .json(&config)
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    let policy_url = format!("{url}/sso/corp-oidc/admin-login");
    let mut policy: Value = admin
        .get(&policy_url)
        .send()
        .await
        .unwrap()
        .error_for_status()
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(policy["enabled"], false);
    policy["enabled"] = json!(true);
    policy["links"] = json!([{"subject":"stable-42","username":"staff"}]);
    policy["mappings"] = json!([{"group":"Mail auditors","roleId":"super_admin"}]);
    assert_eq!(
        admin
            .put(&policy_url)
            .json(&policy)
            .send()
            .await
            .unwrap()
            .status(),
        422
    );
    policy["mappings"][0]["roleId"] = json!("auditor");
    let mut saved: Value = admin
        .put(&policy_url)
        .json(&policy)
        .send()
        .await
        .unwrap()
        .error_for_status()
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(
        admin
            .put(&policy_url)
            .json(&policy)
            .send()
            .await
            .unwrap()
            .status(),
        409
    );
    let browser = reqwest::Client::builder()
        .no_proxy()
        .cookie_store(true)
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .unwrap();
    let begin = format!("{base}/api/sso/corp-oidc/admin-begin");
    let callback = format!("{base}/api/sso/corp-oidc/callback?code=abc&state={STATE_TOKEN}");
    assert_eq!(browser.get(&begin).send().await.unwrap().status(), 401);
    assert_eq!(
        browser
            .get(&begin)
            .header("x-mw-admin-oidc", "1")
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    assert_eq!(client().get(&callback).send().await.unwrap().status(), 401);
    assert_eq!(
        browser
            .get(&begin)
            .header("x-mw-admin-oidc", "1")
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    let result = browser.get(&callback).send().await.unwrap();
    assert_eq!(result.status(), 303);
    assert_eq!(result.headers()["location"], "/admin");
    assert!(!result.cookies().any(|c| c.name() == "mw_session"));
    assert_eq!(browser.get(&callback).send().await.unwrap().status(), 401);
    let me = format!("{url}/me");
    let info: Value = browser
        .get(&me)
        .send()
        .await
        .unwrap()
        .error_for_status()
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(info["username"], "staff");
    assert_eq!(info["roles"], json!(["Auditor"]));
    assert_eq!(browser.get(&policy_url).send().await.unwrap().status(), 403);
    // The operator approves an immutable account ID as well as a username.
    assert!(
        saved["links"][0]["accountId"]
            .as_str()
            .is_some_and(|id| !id.is_empty())
    );
    saved["enabled"] = json!(false);
    assert_eq!(
        admin
            .put(&policy_url)
            .json(&saved)
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    assert_eq!(browser.get(&me).send().await.unwrap().status(), 401);
    // Saving a replacement issuer must withdraw the approval and links.
    let mut again: Value = admin
        .get(&policy_url)
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    again["enabled"] = json!(true);
    assert_eq!(
        admin
            .put(&policy_url)
            .json(&again)
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    config["config"]["issuerUrl"] = json!("https://other.example.org/application/o/mail/");
    assert_eq!(
        admin
            .post(format!("{url}/sso"))
            .json(&config)
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    let reset: Value = admin
        .get(&policy_url)
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(reset["enabled"], false);
    assert_eq!(reset["links"], json!([]));
    assert_eq!(
        browser
            .get(&begin)
            .header("x-mw-admin-oidc", "1")
            .send()
            .await
            .unwrap()
            .status(),
        401
    );
}
