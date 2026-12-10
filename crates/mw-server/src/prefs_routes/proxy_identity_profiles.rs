//! A Compose-only view of personal profiles and their current submission authority.
use super::{AppState, HeaderMap, personal_storage};
use axum::body::Bytes;
use mw_store::{IdentityRow, Session, SignatureRow, personal_identity::resolve_variants};
use serde_json::{Value, json};
use std::collections::HashSet;

#[derive(Clone, Copy, PartialEq, Eq)]
enum ComposeView {
    Legacy,
    Proxy,
    Native,
}

fn compose_call<'a>(session: &Session, request: &'a Value) -> Option<&'a Value> {
    let [call] = request["methodCalls"].as_array()?.as_slice() else {
        return None;
    };
    if call[0] != "Identity/get"
        || call[1]["accountId"].as_str() != Some(session.account_id.as_str())
        || call[1].as_object()?.len() != 2
        || !call[1].get("ids")?.is_null()
    {
        return None;
    }
    Some(&call[2])
}

pub(crate) async fn compose_response(
    state: &AppState,
    session: &Session,
    headers: &HeaderMap,
    request: &Value,
    bytes: &Bytes,
) -> Option<Bytes> {
    let view = match headers.get("x-mailwoman-identity-profile")?.as_bytes() {
        b"compose" => ComposeView::Legacy,
        b"compose-v2" => ComposeView::Proxy,
        _ => return None,
    };
    let call_id = compose_call(session, request)?;
    let mut response: Value = serde_json::from_slice(bytes).ok()?;
    project_response(state, session, headers, call_id, &mut response, view).await?;
    serde_json::to_vec(&response).ok().map(Bytes::from)
}

pub(crate) async fn project_native_compose_response(
    state: &AppState,
    session: &Session,
    headers: &HeaderMap,
    request: &Value,
    response: &mut Value,
) {
    if headers
        .get("x-mailwoman-identity-profile")
        .is_some_and(|header| header.as_bytes() == b"compose-v2")
        && let Some(call_id) = compose_call(session, request)
    {
        project_response(
            state,
            session,
            headers,
            call_id,
            response,
            ComposeView::Native,
        )
        .await;
    }
}

async fn project_response(
    state: &AppState,
    session: &Session,
    headers: &HeaderMap,
    call_id: &Value,
    response: &mut Value,
    view: ComposeView,
) -> Option<()> {
    let [reply] = response["methodResponses"].as_array_mut()?.as_mut_slice() else {
        return None;
    };
    if reply[0] != "Identity/get"
        || reply[1]["accountId"].as_str() != Some(session.account_id.as_str())
        || reply[2] != *call_id
    {
        return None;
    }
    let identities = reply[1]["list"].as_array_mut()?;
    // Older clients submit these IDs directly. Their provider IDs must survive
    // the legacy decoration unchanged during a rolling upgrade.
    if view == ComposeView::Legacy {
        let (_, profiles) = load_profiles(state, session, headers).await?;
        return overlay_profiles(identities, &profiles).then_some(());
    }
    let native = view == ComposeView::Native;
    let Some((profiles, signatures)) =
        profile_data(state, session, headers, identities, native).await
    else {
        reply[0] = json!("error");
        reply[1] =
            json!({"type":"serverFail","description":"Personal sending profiles are unavailable"});
        return Some(());
    };
    *identities = project_profiles(std::mem::take(identities), &profiles, &signatures, native);
    Some(())
}

async fn profile_data(
    state: &AppState,
    session: &Session,
    headers: &HeaderMap,
    identities: &[Value],
    native: bool,
) -> Option<(Vec<IdentityRow>, Vec<SignatureRow>)> {
    let (owner, profiles) = load_profiles(state, session, headers).await?;
    let profiles = resolve_variants(profiles);
    let signatures = if profiles.iter().any(|profile| {
        (!native || native_identity(identities, profile).is_none())
            && profile
                .signature_name
                .iter()
                .chain(&profile.reply_signature_name)
                .any(|name| !name.is_empty())
    }) {
        state.store.list_personal_signatures(&owner).await.ok()?
    } else {
        Vec::new()
    };
    Some((profiles, signatures))
}

async fn load_profiles(
    state: &AppState,
    session: &Session,
    headers: &HeaderMap,
) -> Option<(String, Vec<IdentityRow>)> {
    let owner = personal_storage::record_owner(state, session, headers, false)
        .await
        .ok()?;
    let profiles = state.store.list_personal_identities(&owner).await.ok()?;
    Some((owner, profiles))
}

fn overlay_profiles(identities: &mut [Value], profiles: &[IdentityRow]) -> bool {
    let mut matched = false;
    let mut default = None;
    for (index, identity) in identities.iter_mut().enumerate() {
        if identity["id"].as_str().is_none_or(str::is_empty) {
            continue;
        }
        let profile = profiles
            .iter()
            .filter(|profile| matches_address(identity, profile))
            .min_by_key(|profile| (!profile.is_default, profile.variant_of.is_some()));
        if let Some(profile) = profile {
            matched = true;
            if profile.is_default && default.is_none() {
                default = Some(index);
            }
            identity["name"] = json!(profile.name);
        }
    }
    if let Some(default) = default {
        for (index, identity) in identities.iter_mut().enumerate() {
            if let Some(identity) = identity.as_object_mut() {
                identity.insert("isDefault".to_owned(), json!(index == default));
            }
        }
    }
    matched
}

fn authority_id(identity: &Value) -> Option<&str> {
    identity["id"]
        .as_str()
        .filter(|id| !id.is_empty() && id.len() <= 1024 && !id.chars().any(char::is_control))
}

fn matches_address(identity: &Value, profile: &IdentityRow) -> bool {
    identity["email"]
        .as_str()
        .is_some_and(|email| email.eq_ignore_ascii_case(&profile.email))
}

fn native_identity<'a>(identities: &'a [Value], profile: &IdentityRow) -> Option<&'a Value> {
    identities.iter().find(|identity| {
        authority_id(identity) == Some(profile.id.as_str()) && matches_address(identity, profile)
    })
}

fn project_profiles(
    identities: Vec<Value>,
    profiles: &[IdentityRow],
    signatures: &[SignatureRow],
    native: bool,
) -> Vec<Value> {
    let mut replaced = HashSet::new();
    let profile_ids: HashSet<_> = profiles.iter().map(|profile| profile.id.as_str()).collect();
    let has_profile_default = profiles.iter().any(|profile| profile.is_default);
    let mut result = Vec::with_capacity(profiles.len() + identities.len());
    for profile in profiles {
        if native && let Some(row) = native_identity(&identities, profile) {
            let mut row = row.clone();
            row["submissionIdentityId"] = json!(profile.id);
            replaced.insert(profile.id.as_str());
            result.push(row);
            continue;
        }
        let provider = identities
            .iter()
            .filter(|identity| {
                authority_id(identity).is_some() && matches_address(identity, profile)
            })
            .min_by_key(|identity| {
                (
                    authority_id(identity) != Some(profile.id.as_str()),
                    identity["isDefault"] != true,
                )
            });
        if let Some(id) = provider.and_then(authority_id) {
            replaced.insert(id);
        }
        result.push(profile_value(profile, provider, signatures));
    }
    for row in &identities {
        let Some(id) = authority_id(row) else {
            continue;
        };
        if replaced.contains(id) || profile_ids.contains(id) {
            continue;
        }
        let mut row = row.clone();
        row["submissionIdentityId"] = json!(id);
        if has_profile_default {
            row["isDefault"] = json!(false);
        }
        result.push(row);
    }
    result
}

#[derive(Clone)]
struct Signature {
    html: Option<String>,
    text: Option<String>,
    format: String,
}

fn named_signature(signatures: &[SignatureRow], name: &str) -> Signature {
    let template = signatures
        .iter()
        .find(|template| !name.is_empty() && template.name == name);
    Signature {
        html: template
            .and_then(|template| template.html.as_deref())
            .map(mw_sanitize::sanitize_signature_html),
        text: template.map(|template| {
            template
                .text
                .clone()
                .unwrap_or_else(|| template.body.clone())
        }),
        format: template
            .map(|template| template.effective_format())
            .unwrap_or("plain")
            .to_owned(),
    }
}

fn default_signature(profile: &IdentityRow, provider: Option<&Value>) -> Signature {
    let html = profile.signature_html.as_deref().or_else(|| {
        let row = provider?;
        row["signatureHtml"]
            .as_str()
            .or_else(|| row["htmlSignature"].as_str())
    });
    let text = profile.signature_text.as_deref().or_else(|| {
        let row = provider?;
        row["signatureText"]
            .as_str()
            .or_else(|| row["textSignature"].as_str())
    });
    Signature {
        html: html.map(mw_sanitize::sanitize_signature_html),
        text: text.map(str::to_owned),
        format: if html.is_some_and(|html| !html.trim().is_empty()) {
            "html"
        } else {
            "plain"
        }
        .to_owned(),
    }
}

fn profile_value(
    profile: &IdentityRow,
    provider: Option<&Value>,
    signatures: &[SignatureRow],
) -> Value {
    let signature = profile.signature_name.as_deref().map_or_else(
        || default_signature(profile, provider),
        |name| named_signature(signatures, name),
    );
    let reply_signature = profile.reply_signature_name.as_deref().map_or_else(
        || signature.clone(),
        |name| named_signature(signatures, name),
    );
    let mut row = json!({
        "id": profile.id,
        "submissionIdentityId": provider.and_then(authority_id),
        "name": profile.name,
        "email": profile.email,
        "replyTo": profile.reply_to,
        "organization": profile.organization,
        "autoBcc": profile.auto_bcc,
        "pgpKeyId": profile.pgp_key_id,
        "sentMailboxId": profile.sent_mailbox_id.as_deref().or_else(|| provider.and_then(|row| row["sentMailboxId"].as_str())),
        "signatureHtml": signature.html,
        "signatureText": signature.text,
        "signatureFormat": signature.format,
        "replySignatureHtml": reply_signature.html,
        "replySignatureText": reply_signature.text,
        "replySignatureFormat": reply_signature.format,
        "source": profile.source,
        "isDefault": profile.is_default,
    });
    if let Some(base) = &profile.variant_of {
        row["variantOf"] = json!(base);
        row["label"] = json!(profile.label);
    }
    row
}
