//! Show saved sender names and defaults in Compose while preserving provider identities.
use super::{AppState, HeaderMap, personal_storage};
use axum::body::Bytes;
use mw_store::{IdentityRow, Session};
use serde_json::{Value, json};

pub(crate) async fn compose_response(
    state: &AppState,
    session: &Session,
    headers: &HeaderMap,
    request: &Value,
    bytes: &Bytes,
) -> Option<Bytes> {
    if headers.get("x-mailwoman-identity-profile")?.as_bytes() != b"compose" {
        return None;
    }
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
    let mut response: Value = serde_json::from_slice(bytes).ok()?;
    let [reply] = response["methodResponses"].as_array_mut()?.as_mut_slice() else {
        return None;
    };
    if reply[0] != "Identity/get"
        || reply[1]["accountId"].as_str() != Some(session.account_id.as_str())
        || reply[2] != call[2]
    {
        return None;
    }
    let identities = reply[1]["list"].as_array_mut()?;
    let owner = personal_storage::record_owner(state, session, headers, false)
        .await
        .ok()?;
    let profiles = state.store.list_personal_identities(&owner).await.ok()?;
    if overlay_profiles(identities, &profiles) {
        return serde_json::to_vec(&response).ok().map(Bytes::from);
    }
    None
}

fn overlay_profiles(identities: &mut [Value], profiles: &[IdentityRow]) -> bool {
    let mut matched = false;
    let mut default = None;
    for (index, identity) in identities.iter_mut().enumerate() {
        let Some(email) = identity["email"].as_str() else {
            continue;
        };
        if identity["id"].as_str().is_none_or(str::is_empty) {
            continue;
        }
        let profile = profiles
            .iter()
            .filter(|profile| profile.email.eq_ignore_ascii_case(email))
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
