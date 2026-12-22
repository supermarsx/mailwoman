use super::*;
use serde_json::{Value, json};

async fn login(base: &str) -> reqwest::Response {
    let browser = client();
    let begin = browser
        .get(format!("{base}/api/sso/example/begin"))
        .send()
        .await
        .unwrap();
    assert!(begin.status().is_redirection());
    browser
        .get(format!(
            "{base}/api/sso/example/callback?code=abc&state={STATE_TOKEN}"
        ))
        .send()
        .await
        .unwrap()
}

#[tokio::test]
async fn scim_provisioning_admits_and_revokes_mailbox_sso() {
    let db = db_path();
    let address = "managed@acme.test";
    let provider = entry(
        SsoKind::Oidc,
        "Example",
        SsoScope::Domain("acme.test".into()),
        FirstLoginPolicy::Allowlist,
        identity("managed-01", address),
        None,
        None,
    );
    let base = spawn(db.clone(), vec![("example".to_string(), provider)]).await;
    let admin = reqwest::Client::builder()
        .cookie_store(true)
        .no_proxy()
        .build()
        .unwrap();
    let response = admin
        .post(format!("{base}/admin/login"))
        .json(&json!({"username":"root","password":"pw"}))
        .send()
        .await
        .unwrap();
    assert_eq!(response.status(), 200);
    let tokens = format!("{base}/admin/scim/tokens");
    let token_request = json!({"label":"Test provisioning","domain":"acme.test"});
    assert_eq!(
        admin
            .post(&tokens)
            .json(&token_request)
            .send()
            .await
            .unwrap()
            .status(),
        403
    );
    common::auth::admin_step_up(&admin, &format!("{base}/admin"), "pw", &[]).await;
    let issued = admin
        .post(&tokens)
        .json(&token_request)
        .send()
        .await
        .unwrap();
    assert_eq!(issued.status(), 201);
    let issued: Value = issued.json().await.unwrap();
    let secret = issued["token"].as_str().unwrap();
    let listed = admin
        .get(&tokens)
        .send()
        .await
        .unwrap()
        .text()
        .await
        .unwrap();
    assert!(!listed.contains(secret));
    assert!(listed.contains("Test provisioning"));
    let client = client();
    let users = format!("{base}/scim/v2/Users");
    let groups = format!("{base}/scim/v2/Groups");
    assert_eq!(client.get(&users).send().await.unwrap().status(), 401);
    assert_eq!(
        client
            .get(format!("{base}/scim/v2/ServiceProviderConfig"))
            .bearer_auth(secret)
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    assert_eq!(
        client
            .post(&users)
            .bearer_auth(secret)
            .json(&json!({"userName":"x@elsewhere.test"}))
            .send()
            .await
            .unwrap()
            .status(),
        403
    );
    assert_eq!(login(&base).await.status(), 401);
    let body = json!({"userName":"managed","externalId":"managed-01","displayName":"Managed User","emails":[{"primary":true,"value":address}],"active":true});
    let created = client
        .post(&users)
        .bearer_auth(secret)
        .header("content-type", "application/scim+json")
        .body(body.to_string())
        .send()
        .await
        .unwrap();
    assert_eq!(created.status(), 201);
    assert_eq!(created.headers()["content-type"], "application/scim+json");
    let user: Value = created.json().await.unwrap();
    let id = user["id"].as_str().unwrap();
    let url = format!("{users}/{id}");
    assert_eq!(
        client
            .post(&users)
            .bearer_auth(secret)
            .json(&body)
            .send()
            .await
            .unwrap()
            .status(),
        409
    );
    let page: Value = client
        .get(&users)
        .bearer_auth(secret)
        .query(&[("filter", "userName eq \"MANAGED\"")])
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(page["totalResults"], 1);
    assert_eq!(page["Resources"][0]["id"], id);
    let group: Value = client
        .post(&groups)
        .bearer_auth(secret)
        .json(&json!({"displayName":"Team"}))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let group_url = format!("{groups}/{}", group["id"].as_str().unwrap());
    let patch = json!({"Operations":[{"op":"add","path":"members","value":[{"value":id}]}]});
    let group: Value = client
        .patch(&group_url)
        .bearer_auth(secret)
        .json(&patch)
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(group["members"][0]["value"], id);
    let login_response = login(&base).await;
    assert_eq!(login_response.status(), 303);
    let session = login_response
        .headers()
        .get_all("set-cookie")
        .iter()
        .filter_map(|v| v.to_str().ok())
        .find_map(|value| value.split(';').next()?.strip_prefix("mw_session="))
        .unwrap();
    let store = Store::open(&db, ServerKey::from_hex(SERVER_KEY_HEX).unwrap())
        .await
        .unwrap();
    assert!(store.get_session(session).await.is_ok());
    let disable = json!({"Operations":[{"op":"replace","path":"active","value":false}]});
    assert_eq!(
        client
            .patch(&url)
            .bearer_auth(secret)
            .json(&disable)
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    assert!(matches!(
        store.get_session(session).await,
        Err(mw_store::StoreError::NotFound)
    ));
    assert_eq!(login(&base).await.status(), 401);
    assert_eq!(
        client
            .put(&url)
            .bearer_auth(secret)
            .json(&body)
            .send()
            .await
            .unwrap()
            .status(),
        200
    );
    assert_eq!(login(&base).await.status(), 303);
    assert_eq!(
        client
            .delete(&url)
            .bearer_auth(secret)
            .send()
            .await
            .unwrap()
            .status(),
        204
    );
    assert_eq!(login(&base).await.status(), 401);
    assert_eq!(
        client
            .get(&url)
            .bearer_auth(secret)
            .send()
            .await
            .unwrap()
            .status(),
        404
    );
    let group: Value = client
        .get(&group_url)
        .bearer_auth(secret)
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(group["members"], json!([]));
    assert_eq!(
        admin
            .delete(format!(
                "{tokens}/{}",
                issued["record"]["id"].as_str().unwrap()
            ))
            .send()
            .await
            .unwrap()
            .status(),
        204
    );
    assert_eq!(
        client
            .get(&users)
            .bearer_auth(secret)
            .send()
            .await
            .unwrap()
            .status(),
        401
    );
}
