//! SCIM 2.0 for mailbox directory provisioning. No password, admin, role,
//! upstream mailbox, or mailbox data authority is granted by a SCIM token.
use crate::{
    AppState,
    admin_ctx::{AdminApiError, AdminCtx, AdminJson},
    admin_router::AdminRegistrar,
    capabilities::Capability,
    push_relay::{bearer_token, hash_token},
    step_up::{StepUpAction, require_admin},
};
use axum::{
    Json, Router,
    body::to_bytes,
    extract::{Path, Query, Request, State},
    http::{Method, StatusCode, header},
    response::{IntoResponse, Response},
    routing::any,
};
use base64::Engine as _;
use mw_store::{
    StoreError,
    scim::{Change, MAX_MEMBERS, MAX_PAGE, Resource, Token},
};
use serde::Deserialize;
use serde_json::{Value, json};
use uuid::Uuid;

pub(crate) fn register(r: &mut impl AdminRegistrar) {
    r.admin_endpoint(
        Method::GET,
        "/scim/tokens",
        Capability::SsoRead,
        list_tokens,
    );
    r.admin_endpoint(Method::POST, "/scim/tokens", Capability::SsoWrite, issue);
    r.admin_endpoint(
        Method::DELETE,
        "/scim/tokens/{id}",
        Capability::SsoWrite,
        revoke,
    );
}
async fn list_tokens(
    State(state): State<AppState>,
    _ctx: AdminCtx,
) -> Result<Response, AdminApiError> {
    let tokens = state.store.scim_tokens().await?;
    Ok((
        [(header::CACHE_CONTROL, "private, no-store")],
        Json(json!({"tokens":tokens})),
    )
        .into_response())
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Issue {
    label: String,
    domain: String,
}
async fn issue(
    State(state): State<AppState>,
    ctx: AdminCtx,
    AdminJson(body): AdminJson<Issue>,
) -> Result<Response, AdminApiError> {
    ctx.require_unscoped(Capability::UsersWrite)?;
    ctx.require_unscoped(Capability::UsersFlags)?;
    require_admin(&state, &ctx, StepUpAction::UserManage).await?;
    let label = body.label.trim();
    if label.is_empty() || label.chars().count() > 80 || label.chars().any(char::is_control) {
        return Err(AdminApiError::invalid(
            "invalidLabel",
            "Provide a token label of 1–80 characters.",
            "/label",
        ));
    }
    let invalid = || {
        AdminApiError::invalid(
            "invalidDomain",
            "Use one canonical mailbox domain, without an alias or wildcard.",
            "/domain",
        )
    };
    let domain =
        mw_store::settings_policy::normalize_policy_domain(&body.domain).map_err(|_| invalid())?;
    if state.store.canonical_policy_domain(&domain).await? != domain {
        return Err(invalid());
    }
    let record = Token {
        id: Uuid::new_v4().to_string(),
        domain,
        label: label.to_owned(),
        created_at: chrono::Utc::now().timestamp(),
        last_used_at: None,
        revoked_at: None,
    };
    let token = format!(
        "mwscim_{}",
        base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(rand::random::<[u8; 32]>())
    );
    state
        .store
        .issue_scim_token(&record, &hash_token(&token))
        .await?;
    crate::admin_accounts::audit(
        &state,
        &ctx,
        "scim-token-created",
        &format!("scim:{}", record.id),
        None,
        Some(json!({"domain":record.domain})),
    )
    .await;
    Ok((
        StatusCode::CREATED,
        [(header::CACHE_CONTROL, "private, no-store")],
        Json(json!({"token":token,"record":record})),
    )
        .into_response())
}
async fn revoke(
    State(state): State<AppState>,
    ctx: AdminCtx,
    Path(id): Path<String>,
) -> Result<StatusCode, AdminApiError> {
    require_admin(&state, &ctx, StepUpAction::UserManage).await?;
    let id = Uuid::parse_str(&id)
        .map_err(|_| AdminApiError::not_found("Unknown token."))?
        .to_string();
    state
        .store
        .revoke_scim_token(&id, chrono::Utc::now().timestamp())
        .await?;
    crate::admin_accounts::audit(
        &state,
        &ctx,
        "scim-token-revoked",
        &format!("scim:{id}"),
        None,
        None,
    )
    .await;
    Ok(StatusCode::NO_CONTENT)
}

const USER: &str = "urn:ietf:params:scim:schemas:core:2.0:User";
const GROUP: &str = "urn:ietf:params:scim:schemas:core:2.0:Group";
const MEDIA: &str = "application/scim+json";
pub(crate) fn router() -> Router<AppState> {
    Router::new().route("/scim/v2/{*path}", any(dispatch))
}
fn response(status: StatusCode, body: Value) -> Response {
    (
        status,
        [
            (header::CONTENT_TYPE, MEDIA),
            (header::CACHE_CONTROL, "no-store"),
        ],
        Json(body),
    )
        .into_response()
}
struct Failure(StatusCode, &'static str, &'static str);
type ResultScim<T> = Result<T, Failure>;
impl IntoResponse for Failure {
    fn into_response(self) -> Response {
        let mut body = json!({"schemas":["urn:ietf:params:scim:api:messages:2.0:Error"],"status":self.0.as_u16().to_string(),"detail":self.2});
        if !self.1.is_empty() {
            body["scimType"] = json!(self.1)
        }
        let mut resp = response(self.0, body);
        if self.0 == StatusCode::UNAUTHORIZED {
            resp.headers_mut().insert(
                header::WWW_AUTHENTICATE,
                axum::http::HeaderValue::from_static("Bearer"),
            );
        }
        resp
    }
}
fn invalid() -> Failure {
    Failure(
        StatusCode::BAD_REQUEST,
        "invalidValue",
        "Invalid or unsupported directory attribute.",
    )
}
fn missing() -> Failure {
    Failure(StatusCode::NOT_FOUND, "", "Resource not found.")
}
fn unauthorized() -> Failure {
    Failure(
        StatusCode::UNAUTHORIZED,
        "",
        "Provide a valid SCIM bearer token.",
    )
}
fn conflict() -> Failure {
    Failure(
        StatusCode::CONFLICT,
        "uniqueness",
        "Directory identity already exists.",
    )
}
impl From<StoreError> for Failure {
    fn from(e: StoreError) -> Self {
        match e {
            StoreError::NotFound => missing(),
            StoreError::Invalid("token") => unauthorized(),
            StoreError::Invalid("conflict") => conflict(),
            StoreError::Db(ref err)
                if err
                    .as_database_error()
                    .is_some_and(|db| db.is_unique_violation()) =>
            {
                conflict()
            }
            StoreError::SourceChanged => Failure(
                StatusCode::CONFLICT,
                "",
                "Concurrent change. Fetch the resource and retry.",
            ),
            StoreError::Invalid("adminHold") => Failure(
                StatusCode::CONFLICT,
                "",
                "A local access hold prevents this change.",
            ),
            StoreError::Invalid(_) => invalid(),
            _ => Failure(
                StatusCode::INTERNAL_SERVER_ERROR,
                "",
                "Directory operation failed.",
            ),
        }
    }
}
#[derive(Default, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Options {
    filter: Option<String>,
    start_index: Option<i64>,
    count: Option<i64>,
}
fn list(total: i64, start: i64, rows: Vec<Value>) -> Value {
    json!({"schemas":["urn:ietf:params:scim:api:messages:2.0:ListResponse"],"totalResults":total,"startIndex":start,"itemsPerPage":rows.len(),"Resources":rows})
}
fn discovery(path: &str) -> Option<Value> {
    if path == "ServiceProviderConfig" {
        return Some(
            json!({"schemas":["urn:ietf:params:scim:schemas:core:2.0:ServiceProviderConfig"],
  "patch":{"supported":true},"filter":{"supported":true,"maxResults":MAX_PAGE},
  "bulk":{"supported":false,"maxOperations":0,"maxPayloadSize":0},"changePassword":{"supported":false},
  "sort":{"supported":false},"etag":{"supported":false},
  "authenticationSchemes":[{"type":"oauthbearertoken","name":"Bearer","description":"Domain-scoped SCIM bearer token","primary":true}]}),
        );
    }
    let (endpoint, id) = path
        .split_once('/')
        .map_or((path, None), |(a, b)| (a, Some(b)));
    if !matches!(endpoint, "Schemas" | "ResourceTypes") {
        return None;
    }
    let mut rows = Vec::new();
    for (name, schema) in [("User", USER), ("Group", GROUP)] {
        let resource = if endpoint == "ResourceTypes" {
            json!({"schemas":["urn:ietf:params:scim:schemas:core:2.0:ResourceType"],"id":name,"name":name,"endpoint":format!("/{name}s"),"schema":schema})
        } else {
            let mut attrs = vec![
                json!({"name":"displayName","type":"string","multiValued":false,"required":name=="Group","mutability":"readWrite"}),
            ];
            if name == "User" {
                attrs.extend([json!({"name":"userName","type":"string","required":true,"multiValued":false,"uniqueness":"server"}),
    json!({"name":"active","type":"boolean","required":false,"multiValued":false})]);
            }
            let field = if name == "User" { "emails" } else { "members" };
            attrs.push(json!({"name":field,"type":"complex","multiValued":true,"required":false,"subAttributes":[{"name":"value","type":"string","multiValued":false}]}));
            json!({"schemas":["urn:ietf:params:scim:schemas:core:2.0:Schema"],"id":schema,"name":name,"attributes":attrs})
        };
        if id.is_some_and(|id| resource["id"] == id) {
            return Some(resource);
        }
        rows.push(resource);
    }
    id.is_none().then(|| list(rows.len() as i64, 1, rows))
}
fn render(r: &Resource, prefix: &str) -> Value {
    let mut value = json!({
        "id":r.id,"displayName":r.display_name,
        "meta":{"resourceType":r.kind(),"location":format!("{prefix}/scim/v2/{}s/{}",r.kind(),r.id)}
    });
    if let Some(external) = &r.external_id {
        value["externalId"] = json!(external)
    }
    if let Some(address) = &r.address {
        value["schemas"] = json!([USER]);
        value["userName"] = json!(r.name);
        value["active"] = json!(r.active);
        value["emails"] = json!([{"value":address,"primary":true,"type":"work"}]);
    } else {
        value["schemas"] = json!([GROUP]);
        value["members"] = Value::Array(
            r.members
                .iter()
                .map(|id| json!({"value":id,"type":"User"}))
                .collect(),
        );
    }
    value
}
async fn dispatch(
    State(state): State<AppState>,
    Path(path): Path<String>,
    Query(options): Query<Options>,
    req: Request,
) -> ResultScim<Response> {
    let raw = bearer_token(req.headers())
        .filter(|v| v.starts_with("mwscim_") && v.len() == 50)
        .ok_or_else(unauthorized)?;
    let now = chrono::Utc::now().timestamp();
    let token = state
        .store
        .authenticate_scim(&hash_token(&raw), now)
        .await?
        .ok_or_else(unauthorized)?;
    let path = path.trim_end_matches('/');
    let method = req.method().clone();
    if method == Method::GET
        && let Some(data) = discovery(path)
    {
        return Ok(response(StatusCode::OK, data));
    }
    let (collection, id) = path
        .split_once('/')
        .map_or((path, None), |(a, b)| (a, Some(b)));
    let kind = match collection {
        "Users" => "User",
        "Groups" => "Group",
        _ => return Err(missing()),
    };
    let mut resource = if let Some(id) = id {
        let (_, mut rows) = state
            .store
            .scim_page(&token, kind, ("id", id), 0, 1)
            .await?;
        let r = rows.pop().ok_or_else(missing)?;
        if method == Method::GET {
            return Ok(response(StatusCode::OK, render(&r, &state.base_path)));
        }
        r
    } else if method == Method::GET {
        let (field, value) = parse_filter(options.filter.as_deref(), kind)?;
        let start = options.start_index.unwrap_or(1).max(1);
        let (total, rows) = state
            .store
            .scim_page(
                &token,
                kind,
                (field, &value),
                start - 1,
                options.count.unwrap_or(MAX_PAGE),
            )
            .await?;
        return Ok(response(
            StatusCode::OK,
            list(
                total,
                start,
                rows.iter()
                    .map(|row| render(row, &state.base_path))
                    .collect(),
            ),
        ));
    } else {
        Resource {
            id: Uuid::new_v4().to_string(),
            active: true,
            ..Default::default()
        }
    };
    let change = match (method.clone(), id) {
        (Method::POST, None) => Change::Create,
        (Method::PUT | Method::PATCH, Some(_)) => Change::Replace,
        (Method::DELETE, Some(_)) => Change::Delete,
        _ => {
            return Err(Failure(
                StatusCode::METHOD_NOT_ALLOWED,
                "",
                "Unsupported method.",
            ));
        }
    };
    if change != Change::Delete {
        let bytes = to_bytes(req.into_body(), 1024 * 1024).await.map_err(|_| {
            Failure(
                StatusCode::PAYLOAD_TOO_LARGE,
                "tooLarge",
                "Request exceeds 1 MiB.",
            )
        })?;
        let body: Value = serde_json::from_slice(&bytes).map_err(|_| invalid())?;
        if method == Method::PATCH {
            patch(&mut resource, &body, &token.domain)?
        } else {
            apply(&mut resource, &body, kind, &token.domain, true)?
        }
    }
    let mut native = Vec::new();
    if (!resource.active || change == Change::Delete)
        && let Some(address) = &resource.address
    {
        for binding in state.store.lifecycle_account_bindings(address).await? {
            if state
                .store
                .verified_native_directory_login(&binding, address)
                .await?
                .is_some()
            {
                native.push(binding)
            }
        }
    }
    let sessions = state
        .store
        .save_scim(&token, &resource, change, now)
        .await?;
    for session in sessions {
        state.sessions.forget(&session);
        state.step_up.forget_user(&session);
    }
    if let Some(engine) = &state.engine {
        for account in native {
            let _ = engine.unregister(&account);
        }
    }
    if change == Change::Delete {
        return Ok(StatusCode::NO_CONTENT.into_response());
    }
    let mut resp = response(
        if change == Change::Create {
            StatusCode::CREATED
        } else {
            StatusCode::OK
        },
        render(&resource, &state.base_path),
    );
    let location = format!("{}/scim/v2/{collection}/{}", state.base_path, resource.id);
    resp.headers_mut()
        .insert(header::LOCATION, location.parse().map_err(|_| invalid())?);
    Ok(resp)
}

fn parse_filter(raw: Option<&str>, kind: &str) -> ResultScim<(&'static str, String)> {
    let Some(raw) = raw else {
        return Ok(("", "".into()));
    };
    let bad = || {
        Failure(
            StatusCode::BAD_REQUEST,
            "invalidFilter",
            "Expected an equality filter with a supported attribute.",
        )
    };
    let (attr, rest) = raw.trim().split_once(char::is_whitespace).ok_or_else(bad)?;
    let (op, value) = rest
        .trim_start()
        .split_once(char::is_whitespace)
        .ok_or_else(bad)?;
    if !op.eq_ignore_ascii_case("eq") || value.len() > 1024 {
        return Err(bad());
    }
    let value = value.trim();
    let attr = attr.to_ascii_lowercase();
    if attr == "active" && kind == "User" && matches!(value, "true" | "false") {
        return Ok(("active", value.to_owned()));
    }
    let text: String = serde_json::from_str(value).map_err(|_| bad())?;
    if text.chars().any(char::is_control) {
        return Err(bad());
    }
    match attr.as_str() {
        "id" => Ok(("id", text)),
        "externalid" => Ok(("external", text)),
        "username" if kind == "User" => Ok(("name", text.to_lowercase())),
        "displayname" if kind == "Group" => Ok(("name", text.to_lowercase())),
        "emails.value" if kind == "User" => Ok(("address", text.to_lowercase())),
        _ => Err(bad()),
    }
}
fn text(value: &Value) -> ResultScim<String> {
    value
        .as_str()
        .map(str::trim)
        .filter(|s| !s.is_empty() && s.len() <= 256 && !s.chars().any(char::is_control))
        .map(str::to_owned)
        .ok_or_else(invalid)
}
fn member_ids(value: &Value) -> ResultScim<Vec<String>> {
    let rows = value.as_array().ok_or_else(invalid)?;
    if rows.len() > MAX_MEMBERS {
        return Err(invalid());
    }
    let mut ids = Vec::new();
    for row in rows {
        let id = text(&row["value"])?;
        if Uuid::parse_str(&id).is_err() {
            return Err(invalid());
        }
        ids.push(id);
    }
    ids.sort();
    ids.dedup();
    Ok(ids)
}
fn primary_address(name: &str, emails: Option<&Value>, domain: &str) -> ResultScim<String> {
    let raw = if let Some(emails) = emails {
        let rows = emails.as_array().ok_or_else(invalid)?;
        let primary = rows
            .iter()
            .find(|row| row["primary"] == true)
            .or_else(|| rows.first())
            .ok_or_else(invalid)?;
        text(&primary["value"])?
    } else {
        name.to_owned()
    };
    let (local, host) = raw.rsplit_once('@').ok_or_else(invalid)?;
    if local.is_empty()
        || local.len() > 64
        || local.starts_with('.')
        || local.ends_with('.')
        || local.contains("..")
        || !local
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || b".!#$%&'*+-/=?^_`{|}~".contains(&c))
    {
        return Err(invalid());
    }
    if mw_store::settings_policy::normalize_policy_domain(host).map_err(|_| invalid())? != domain {
        return Err(Failure(
            StatusCode::FORBIDDEN,
            "",
            "Mailbox is outside this token's domain.",
        ));
    }
    Ok(format!("{}@{domain}", local.to_ascii_lowercase()))
}
fn apply(r: &mut Resource, body: &Value, kind: &str, domain: &str, full: bool) -> ResultScim<()> {
    let fields = body.as_object().ok_or_else(invalid)?;
    if fields.contains_key("password") {
        return Err(invalid());
    }
    if let Some(value) = fields.get("externalId").filter(|v| !v.is_null()) {
        r.external_id = Some(text(value)?);
    }
    if let Some(value) = fields.get("displayName").filter(|v| !v.is_null()) {
        r.display_name = text(value)?;
    } else if full {
        r.display_name = String::new();
    }
    if kind == "Group" {
        if r.display_name.is_empty() {
            return Err(invalid());
        }
        r.name.clone_from(&r.display_name);
        if let Some(members) = fields.get("members") {
            r.members = member_ids(members)?;
        } else if full {
            r.members.clear();
        }
    } else {
        if full || fields.contains_key("userName") {
            r.name = text(&body["userName"])?;
        }
        if let Some(active) = fields.get("active") {
            r.active = active.as_bool().ok_or_else(invalid)?;
        }
        if full || fields.contains_key("emails") {
            let address = primary_address(&r.name, fields.get("emails"), domain)?;
            if r.address
                .as_ref()
                .is_some_and(|existing| *existing != address)
            {
                return Err(Failure(
                    StatusCode::BAD_REQUEST,
                    "mutability",
                    "Mailbox address changes require a separate provisioning operation.",
                ));
            }
            r.address = Some(address);
        }
        if r.display_name.is_empty() {
            r.display_name.clone_from(&r.name)
        }
    }
    Ok(())
}
fn patch(r: &mut Resource, body: &Value, domain: &str) -> ResultScim<()> {
    let ops = body
        .get("Operations")
        .or_else(|| body.get("operations"))
        .and_then(Value::as_array)
        .filter(|ops| !ops.is_empty() && ops.len() <= 100)
        .ok_or_else(invalid)?;
    for op in ops {
        let action = text(&op["op"])?.to_ascii_lowercase();
        if !matches!(action.as_str(), "add" | "replace" | "remove") {
            return Err(invalid());
        }
        let path = match op.get("path") {
            Some(v) => text(v)?,
            None => String::new(),
        };
        let value = &op["value"];
        let kind = r.kind();
        if kind == "Group"
            && action == "remove"
            && path.starts_with("members[")
            && path.ends_with(']')
        {
            let filter = path[8..path.len() - 1].trim();
            let Some(id) = filter.strip_prefix("value eq ") else {
                return Err(invalid());
            };
            let id: String = serde_json::from_str(id).map_err(|_| invalid())?;
            r.members.retain(|member| *member != id);
        } else if kind == "Group" && path.eq_ignore_ascii_case("members") {
            if action == "remove" && value.is_null() {
                r.members.clear();
                continue;
            }
            let ids = member_ids(value)?;
            match action.as_str() {
                "add" => {
                    r.members.extend(ids);
                    r.members.sort();
                    r.members.dedup();
                }
                "remove" => r
                    .members
                    .retain(|member| ids.binary_search(member).is_err()),
                _ => r.members = ids,
            }
        } else if action == "remove" {
            match path.as_str() {
                "displayName" if kind == "User" => r.display_name.clone_from(&r.name),
                "externalId" => r.external_id = None,
                _ => return Err(invalid()),
            }
        } else {
            let fields = if path.is_empty() {
                value.clone()
            } else {
                json!({(path):value})
            };
            let keys = fields.as_object().ok_or_else(invalid)?;
            if keys.is_empty()
                || !keys.keys().all(|k| {
                    matches!(k.as_str(), "displayName" | "externalId")
                        || kind == "User" && matches!(k.as_str(), "active" | "userName" | "emails")
                        || kind == "Group" && k == "members"
                })
            {
                return Err(invalid());
            }
            apply(r, &fields, kind, domain, false)?;
        }
    }
    Ok(())
}
