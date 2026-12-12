//! Versioned, account-bound UI preferences. Appearance retains its existing
//! policy-aware authority in the parent module; this document cannot override it.
use super::*;
use std::collections::{BTreeMap, HashSet};

const FOLDER_ICONS: &[&str] = &[
    "folder",
    "star",
    "flag",
    "tag",
    "clock",
    "calendar",
    "file",
    "image",
    "lock",
    "users",
    "archive",
    "mail",
    "attachment",
    "check",
    "alert",
    "inbox",
    "sent",
    "edit",
    "delete",
    "spam",
    "search",
    "pin",
    "link",
    "shield",
    "unlock",
    "fileAudio",
    "fileVideo",
    "filePdf",
    "fileCode",
    "print",
    "download",
    "preferences",
    "dashboard",
    "analytics",
    "nextcloud",
    "domains",
    "twofactor",
    "assistant",
    "integrations",
    "logs",
    "home",
    "briefcase",
    "heart",
    "shopping",
    "education",
    "travel",
    "coffee",
    "gift",
    "bank",
    "book",
    "camera",
    "music",
    "film",
    "lightbulb",
    "rocket",
    "trophy",
    "leaf",
    "globe",
    "cloud",
    "bookmark",
    "wallet",
    "medical",
    "bell",
    "key",
    "receipt",
    "cart",
    "package",
    "wrench",
    "chart",
    "team",
    "store",
    "office",
    "laptop",
    "crown",
    "family",
    "shapes",
    "clipboard",
    "presentation",
    "hardHat",
    "kanban",
    "target",
    "milestone",
    "handshake",
    "personAdd",
    "teamAdd",
    "idCard",
    "policy",
    "audit",
    "compliance",
    "privacy",
    "roles",
    "admins",
    "certificate",
    "stamp",
    "scales",
    "ballot",
    "passport",
    "creditCard",
    "coins",
    "piggyBank",
    "calculator",
    "basket",
    "barcode",
    "truck",
    "coupon",
    "heartbeat",
    "stethoscope",
    "pill",
    "hospital",
    "firstAid",
    "tooth",
    "microscope",
    "flask",
    "atom",
    "ruler",
    "palette",
    "gamepad",
    "bicycle",
    "dumbbell",
    "guitar",
    "scissors",
    "ball",
    "car",
    "boat",
    "tent",
    "person",
    "heartHome",
    "paw",
    "cat",
    "dog",
    "flower",
    "tree",
    "keyboard",
    "terminal",
    "database",
    "code",
    "chip",
    "network",
    "usb",
    "bug",
    "serverMetadata",
    "diagnostics",
    "bolt",
    "windows",
    "linux",
    "android",
    "apple",
    "github",
    "docker",
    "phone",
    "smartphone",
    "antenna",
    "satellite",
    "router",
    "headset",
    "smile",
    "planet",
    "dice",
    "puzzle",
];

const MAX_BYTES: usize = 65_536;

#[derive(Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Tag {
    name: String,
    color: String,
    icon: String,
}

/// Per-folder notes and overrides of the user's own settings (the folder
/// Properties dialog). Which overrides apply is bounded by the administrator's
/// `properties.folder.overrides.allowed`, enforced where they are read.
#[derive(Default, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct FolderView {
    #[serde(skip_serializing_if = "Option::is_none")]
    columns: Option<Vec<String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    column_widths: Option<BTreeMap<String, u16>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    sort: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    group: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    filter: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    filter_query: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    font: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    font_size: Option<u8>,
    #[serde(skip_serializing_if = "Option::is_none")]
    row_spacing: Option<u8>,
    #[serde(skip_serializing_if = "Option::is_none")]
    highlight: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    reading_pane: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    list_width: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    list_height: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    style: Option<String>,
}
fn valid_folder_view(v: &FolderView) -> bool {
    let columns = [
        "sender",
        "subject",
        "received",
        "sent",
        "to",
        "size",
        "importance",
    ];
    v.columns.as_ref().is_none_or(|c| {
        !c.is_empty()
            && c.len() <= 7
            && c.iter().all(|s| columns.contains(&s.as_str()))
            && c.iter().collect::<std::collections::BTreeSet<_>>().len() == c.len()
    }) && v.column_widths.as_ref().is_none_or(|m| {
        m.len() <= 7
            && m.iter()
                .all(|(k, n)| columns.contains(&k.as_str()) && (64..=800).contains(n))
    }) && choices(
        &v.sort,
        &[
            "newest",
            "oldest",
            "sender",
            "sender-desc",
            "subject",
            "subject-desc",
            "sent-newest",
            "sent-oldest",
            "importance",
            "importance-asc",
            "size",
            "size-asc",
        ],
    ) && choices(
        &v.group,
        &[
            "none",
            "received",
            "sent",
            "sender",
            "subject",
            "importance",
            "size",
        ],
    ) && choices(
        &v.filter,
        &[
            "all",
            "unread",
            "read",
            "flagged",
            "attachments",
            "mentions",
        ],
    ) && v
        .filter_query
        .as_ref()
        .is_none_or(|q| q.chars().count() <= 2000 && !q.chars().any(char::is_control))
        && choices(&v.font, &["inherit", "sans", "serif", "mono"])
        && choices(
            &v.highlight,
            &["default", "unread", "flagged", "important", "none"],
        )
        && choices(&v.reading_pane, &["right", "bottom", "off"])
        && choices(&v.style, &["cards", "table"])
        && v.font_size.is_none_or(|n| (11..=24).contains(&n))
        && v.row_spacing.is_none_or(|n| n <= 16)
        && v.list_width.is_none_or(|n| (180..=1200).contains(&n))
        && v.list_height.is_none_or(|n| (160..=1200).contains(&n))
}

#[derive(Default, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct FolderProps {
    #[serde(skip_serializing_if = "Option::is_none")]
    view: Option<FolderView>,
    #[serde(skip_serializing_if = "Option::is_none")]
    notes: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    counters: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    badge_colour: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_colour: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    compact_badge: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    hide_when_empty: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    mark_moved_read: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    notifications: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    sort: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    threading: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    preview_lines: Option<u8>,
    #[serde(skip_serializing_if = "Option::is_none")]
    mark_read_delay_ms: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    reply_identity: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    unified_inbox: Option<bool>,
}

#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct AttachmentPin {
    email_id: String,
    blob_id: String,
}

fn valid_folder_props(props: &FolderProps) -> bool {
    props.view.as_ref().is_none_or(valid_folder_view)
        && props.notes.as_ref().is_none_or(|n| {
            n.chars().count() <= 2000
                && !n
                    .chars()
                    .any(|c| c.is_control() && !matches!(c, '\n' | '\t'))
        })
        && choices(&props.counters, &["none", "unread", "total", "both"])
        && [&props.badge_colour, &props.folder_colour]
            .into_iter()
            .all(|colour| {
                colour.as_ref().is_none_or(|c| {
                    c.len() == 7
                        && c.starts_with('#')
                        && c[1..].bytes().all(|b| b.is_ascii_hexdigit())
                })
            })
        && choices(&props.notifications, &["on", "off", "vips"])
        && choices(&props.sort, &["date", "from", "subject", "size"])
        && props.preview_lines.is_none_or(|n| n <= 5)
        && props.mark_read_delay_ms.is_none_or(|v| v <= 60_000)
        && props.reply_identity.as_ref().is_none_or(|id| valid_id(id))
}

#[derive(Default, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(super) struct Preferences {
    /// Folder id -> notes and per-folder overrides.
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_props: Option<BTreeMap<String, FolderProps>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pinned_attachments: Option<Vec<AttachmentPin>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    analytics_consent: Option<bool>,
    /// t63: consent to one browser analytics tag, `<provider>:<loader sha256>`,
    /// or empty. Separate from `analytics_consent` (server-side counts only), so
    /// a provider change or a new loader asks again.
    #[serde(skip_serializing_if = "Option::is_none")]
    analytics_tag_consent: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    keyboard_preset: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    workspace_layout: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_sidebar_mode: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_sidebar_width: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    message_list_width: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    message_list_height: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    reading_pane: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    message_list_collapsed: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    reader_collapsed: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    workspace_split_ratio: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    direction: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    mark_read: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    mark_read_delay_ms: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    offline_budget_mb: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    offline_retention_days: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    eviction: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_pinned: Option<Vec<String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_hidden: Option<Vec<String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    user_folders_collapsed: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_order: Option<Vec<String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_order_locked: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_position_locks: Option<BTreeMap<String, u32>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_icons: Option<BTreeMap<String, String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    tags: Option<BTreeMap<String, Tag>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_labels: Option<BTreeMap<String, Vec<String>>>,
    /// Per parent folder ("_top" for the top level): how its subfolders are ordered.
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_sort: Option<BTreeMap<String, FolderSort>>,
    /// Folders whose subfolders are collapsed in the sidebar tree.
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_collapsed: Option<Vec<String>>,
    /// Visual parent per folder id (a folder id or "_top"); the arrangement made by drag and drop.
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_parent: Option<BTreeMap<String, String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_starred: Option<Vec<String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_nest_mode: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_reorder_enabled: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_grab_handles: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    folder_new_placement: Option<String>,
}

#[derive(Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct FolderSort {
    by: String,
    dir: String,
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub(super) struct Document {
    version: u8,
    preferences: Preferences,
}

#[derive(Serialize, Deserialize)]
struct Stored {
    revision: String,
    document: Document,
}

fn key(account: &str) -> String {
    personal_storage::key("ui-preferences", account)
}
fn valid_id(id: &str) -> bool {
    !id.is_empty() && id.len() <= 256 && !id.chars().any(char::is_control)
}
fn choices(value: &Option<String>, allowed: &[&str]) -> bool {
    value.as_ref().is_none_or(|v| allowed.contains(&v.as_str()))
}
fn valid_ids(value: &Option<Vec<String>>) -> bool {
    valid_id_list(value, 500)
}
fn valid_id_list(value: &Option<Vec<String>>, limit: usize) -> bool {
    value.as_ref().is_none_or(|ids| {
        ids.len() <= limit
            && ids.iter().all(|id| valid_id(id))
            && ids.iter().collect::<HashSet<_>>().len() == ids.len()
    })
}
fn valid(document: &Document) -> bool {
    let p = &document.preferences;
    document.version == 1
        && p.analytics_tag_consent
            .as_deref()
            .is_none_or(crate::analytics_tag::valid_consent_key)
        && choices(
            &p.keyboard_preset,
            &["default", "gmail", "outlook", "vim", "off"],
        )
        && choices(
            &p.workspace_layout,
            &[
                "tabs",
                "side-by-side",
                "stack",
                "masonry-side-by-side",
                "masonry-stack",
            ],
        )
        && choices(&p.folder_sidebar_mode, &["expanded", "compact", "hidden"])
        && p.folder_sidebar_width
            .is_none_or(|v| (160..=600).contains(&v))
        && choices(&p.reading_pane, &["right", "bottom", "off"])
        && p.message_list_height
            .is_none_or(|v| (160..=1200).contains(&v))
        && p.message_list_width
            .is_none_or(|v| (240..=1200).contains(&v))
        && p.workspace_split_ratio
            .is_none_or(|v| v.is_finite() && (0.2..=0.8).contains(&v))
        && choices(&p.direction, &["auto", "ltr", "rtl"])
        && choices(&p.mark_read, &["on-open", "never"])
        && choices(&p.eviction, &["lru", "oldest", "manual"])
        && p.mark_read_delay_ms.is_none_or(|v| v <= 60_000)
        && p.offline_budget_mb.is_none_or(|v| v <= 100_000)
        && p.offline_retention_days.is_none_or(|v| v <= 36_500)
        && valid_ids(&p.folder_pinned)
        && valid_ids(&p.folder_hidden)
        && valid_id_list(&p.folder_order, 5000)
        && p.folder_position_locks.as_ref().is_none_or(|positions| {
            positions.len() <= 500
                && positions
                    .iter()
                    .all(|(id, index)| valid_id(id) && *index < 5000)
        })
        && valid_ids(&p.folder_collapsed)
        && valid_ids(&p.folder_starred)
        && choices(&p.folder_nest_mode, &["ask", "server", "local"])
        && choices(&p.folder_grab_handles, &["hover", "always"])
        && choices(&p.folder_new_placement, &["end", "alphabetical"])
        && p.pinned_attachments.as_ref().is_none_or(|pins| {
            pins.len() <= 100
                && pins
                    .iter()
                    .all(|pin| valid_id(&pin.email_id) && valid_id(&pin.blob_id))
        })
        && p.folder_props.as_ref().is_none_or(|all| {
            all.len() <= 200
                && all
                    .iter()
                    .all(|(id, props)| valid_id(id) && valid_folder_props(props))
        })
        && p.folder_parent.as_ref().is_none_or(|parents| {
            parents.len() <= 500
                && parents
                    .iter()
                    .all(|(id, parent)| valid_id(id) && valid_id(parent) && id != parent)
        })
        && p.folder_sort.as_ref().is_none_or(|sorts| {
            sorts.len() <= 500
                && sorts.iter().all(|(id, sort)| {
                    valid_id(id)
                        && ["name", "unread", "total", "date", "custom"].contains(&sort.by.as_str())
                        && ["asc", "desc"].contains(&sort.dir.as_str())
                })
        })
        && p.folder_labels.as_ref().is_none_or(|folders| {
            folders.len() <= 500
                && folders.iter().all(|(id, labels)| {
                    valid_id(id)
                        && labels.len() <= 32
                        && labels.iter().collect::<HashSet<_>>().len() == labels.len()
                        && labels.iter().all(|keyword| {
                            !keyword.is_empty()
                                && keyword.len() <= 255
                                && keyword.bytes().all(|byte| {
                                    byte.is_ascii_alphanumeric() || b"_-".contains(&byte)
                                })
                        })
                })
        })
        && p.tags.as_ref().is_none_or(|tags| {
            tags.len() <= 100
                && tags.iter().all(|(id, tag)| {
                    !id.is_empty()
                        && id.len() <= 255
                        && id
                            .bytes()
                            .all(|byte| byte.is_ascii_alphanumeric() || b"_-".contains(&byte))
                        && !tag.name.trim().is_empty()
                        && tag.name.chars().count() <= 128
                        && !tag.name.chars().any(char::is_control)
                        && tag.color.len() == 7
                        && tag.color.starts_with('#')
                        && tag.color[1..].bytes().all(|byte| byte.is_ascii_hexdigit())
                        && FOLDER_ICONS.contains(&tag.icon.as_str())
                })
        })
        && p.folder_icons.as_ref().is_none_or(|icons| {
            icons.len() <= 500
                && icons
                    .iter()
                    .all(|(id, icon)| valid_id(id) && FOLDER_ICONS.contains(&icon.as_str()))
        })
}

fn response(document: Document, revision: &str) -> Response {
    let mut response = Json(document).into_response();
    response
        .headers_mut()
        .insert("cache-control", "private, no-store".parse().unwrap());
    response
        .headers_mut()
        .insert("etag", format!("\"{revision}\"").parse().unwrap());
    response
}

/// The answer to a read, as kept by the settings cache (t135): the encoded
/// document and its ETag (`"<revision>"`, the If-Match validator of `save`).
pub(super) struct Encoded {
    etag: axum::http::HeaderValue,
    body: axum::body::Bytes,
}

/// The stored row (`None`: never saved) as the read answers it.
pub(super) fn encode(raw: Option<&str>) -> Result<(Encoded, usize), ()> {
    let (document, revision) = match raw {
        Some(raw) => {
            let stored = serde_json::from_str::<Stored>(raw).map_err(|_| ())?;
            (stored.document, stored.revision)
        }
        None => (
            Document {
                version: 1,
                preferences: Preferences::default(),
            },
            "0".to_owned(),
        ),
    };
    let etag = axum::http::HeaderValue::from_str(&format!("\"{revision}\"")).map_err(|_| ())?;
    let body = axum::body::Bytes::from(serde_json::to_vec(&document).map_err(|_| ())?);
    let size = body.len() + etag.len();
    Ok((Encoded { etag, body }, size))
}

/// `304` when `If-None-Match` names the current revision, else the document.
fn answer(encoded: &Encoded, headers: &HeaderMap) -> Response {
    let not_modified = encoded
        .etag
        .to_str()
        .is_ok_and(|etag| settings_cache::none_match(headers, etag));
    let mut response = if not_modified {
        StatusCode::NOT_MODIFIED.into_response()
    } else {
        settings_cache::json_bytes(encoded.body.clone())
    };
    let out = response.headers_mut();
    out.insert(
        "cache-control",
        axum::http::HeaderValue::from_static("private, no-store"),
    );
    out.insert("etag", encoded.etag.clone());
    response
}

pub(super) async fn load(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let session = match session_of(&state, &headers).await {
        Ok(v) => v,
        Err(r) => return r,
    };
    let account = match personal_storage::owner(&state, &session, &headers, false).await {
        Ok(owner) => owner,
        Err(response) => return response,
    };
    let mirror = crate::request_inputs::snapshot::mirror(&state);
    match state
        .settings_cache
        .load(mirror.as_deref(), &state.store, &key(&account), encode)
        .await
    {
        Ok(Ok((encoded, _))) => answer(&encoded, &headers),
        Ok(Err(())) | Err(_) => StatusCode::INTERNAL_SERVER_ERROR.into_response(),
    }
}

pub(super) async fn save(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(document): Json<Document>,
) -> Response {
    let session = match session_of(&state, &headers).await {
        Ok(v) => v,
        Err(r) => return r,
    };
    let account = match personal_storage::owner(&state, &session, &headers, true).await {
        Ok(owner) => owner,
        Err(response) => return response,
    };
    if !valid(&document) {
        return bad_request("invalid UI preferences");
    }
    if serde_json::to_vec(&document).map_or(true, |v| v.len() > MAX_BYTES) {
        return payload_too_large("UI preferences are too large");
    }
    let Some(expected) = headers.get("if-match").and_then(|v| v.to_str().ok()) else {
        return StatusCode::PRECONDITION_REQUIRED.into_response();
    };
    let raw = match state.store.get_setting(&key(&account)).await {
        Ok(v) => v,
        Err(_) => return StatusCode::INTERNAL_SERVER_ERROR.into_response(),
    };
    let revision = match raw
        .as_ref()
        .map(|v| serde_json::from_str::<Stored>(v))
        .transpose()
    {
        Ok(Some(v)) => v.revision,
        Ok(None) => "0".into(),
        Err(_) => return StatusCode::INTERNAL_SERVER_ERROR.into_response(),
    };
    if expected != format!("\"{revision}\"") {
        return StatusCode::PRECONDITION_FAILED.into_response();
    }
    let stored = Stored {
        revision: format!("{:032x}", rand::random::<u128>()),
        document,
    };
    let serialized = serde_json::to_string(&stored).expect("preference document serializes");
    match state
        .store
        .compare_and_set_setting(&key(&account), raw.as_deref(), &serialized)
        .await
    {
        Ok(true) => {
            state.settings_cache.invalidate(&key(&account)).await;
            state.push.preferences_changed(Some(&session.account_id));
            // Receipts for the analytics purposes when their state changed.
            let flags = |raw: Option<&str>| {
                let v: serde_json::Value = raw
                    .and_then(|r| serde_json::from_str(r).ok())
                    .unwrap_or_default();
                let p = &v["document"]["preferences"];
                (
                    p["analyticsConsent"] == true,
                    p["analyticsTagConsent"]
                        .as_str()
                        .is_some_and(|s| !s.is_empty()),
                )
            };
            let (before, after) = (flags(raw.as_deref()), flags(Some(&serialized)));
            if before != after {
                crate::consent_ledger::mirror_analytics(&state, &session, before, after).await;
            }
            response(stored.document, &stored.revision)
        }
        Ok(false) => StatusCode::PRECONDITION_FAILED.into_response(),
        Err(_) => StatusCode::INTERNAL_SERVER_ERROR.into_response(),
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn five_workspace_modes_are_valid_but_unknown_layouts_are_rejected() {
        for layout in [
            "tabs",
            "side-by-side",
            "stack",
            "masonry-side-by-side",
            "masonry-stack",
        ] {
            let document: super::Document = serde_json::from_value(
                serde_json::json!({"version":1,"preferences":{"workspaceLayout":layout}}),
            )
            .unwrap();
            assert!(super::valid(&document), "{layout}");
        }
        let document: super::Document = serde_json::from_value(
            serde_json::json!({"version":1,"preferences":{"workspaceLayout":"unsupported"}}),
        )
        .unwrap();
        assert!(!super::valid(&document));
    }
    #[test]
    fn folder_props_accept_overrides_and_notes_and_refuse_bad_values() {
        let ok = |v: serde_json::Value| {
            serde_json::from_value::<super::Document>(
                serde_json::json!({"version":1,"preferences":{"folderProps":v}}),
            )
            .is_ok_and(|d| super::valid(&d))
        };
        assert!(ok(
            serde_json::json!({"a":{"notes":"Quarterly invoices","counters":"both","badgeColour":"#aabbcc","compactBadge":false,"notifications":"vips","sort":"size","threading":true,"previewLines":2,"markReadDelayMs":1500,"markMovedRead":true,"replyIdentity":"id1","unifiedInbox":false}})
        ));
        for value in [true, false] {
            let document: super::Document = serde_json::from_value(serde_json::json!({"version":1,"preferences":{"folderProps":{"a":{"hideWhenEmpty":value}}}})).unwrap();
            assert!(super::valid(&document));
            assert_eq!(
                serde_json::to_value(document).unwrap()["preferences"]["folderProps"]["a"]["hideWhenEmpty"],
                value
            );
        }
        assert!(!ok(serde_json::json!({"a":{"hideWhenEmpty":"false"}})));
        assert!(!ok(serde_json::json!({"a":{"hideWhenEmpty":0}})));
        assert!(!ok(serde_json::json!({"a":{"notes":"x".repeat(2001)}})));
        assert!(!ok(serde_json::json!({"a":{"counters":"everything"}})));
        assert!(!ok(serde_json::json!({"a":{"badgeColour":"red"}})));
        assert!(ok(
            serde_json::json!({"a":{"view":{"columns":["size","subject"],"columnWidths":{"size":90},"sort":"sender-desc","group":"subject","filter":"unread","filterQuery":"from:example.org","font":"mono","fontSize":18,"rowSpacing":4,"highlight":"flagged","readingPane":"bottom","listWidth":420,"listHeight":280,"style":"table"}}})
        ));
        for view in [
            serde_json::json!({"columns":[]}),
            serde_json::json!({"columns":["subject","subject"]}),
            serde_json::json!({"columnWidths":{"subject":1000}}),
            serde_json::json!({"fontSize":50}),
            serde_json::json!({"filter":"unsafe"}),
            serde_json::json!({"filterQuery":"\n"}),
            serde_json::json!({"unknown":true}),
        ] {
            assert!(!ok(serde_json::json!({"a":{"view":view}})));
        }
        assert!(!ok(serde_json::json!({"a":{"previewLines":9}})));
        assert!(!ok(serde_json::json!({"a":{"other":1}})));
        assert!(!ok(serde_json::json!({"":{"notes":"x"}})));
    }
    #[test]
    fn all_native_folder_icons_are_valid_account_preferences() {
        assert_eq!(super::FOLDER_ICONS.len(), 159);
        for icon in super::FOLDER_ICONS {
            let document: super::Document = serde_json::from_value(serde_json::json!({"version":1,"preferences":{"folderIcons":{"inbox":icon},"tags":{"work":{"name":"Work","color":"#112233","icon":icon}}}})).unwrap();
            assert!(super::valid(&document), "{icon}");
        }
    }
    use super::*;
    #[test]
    fn refuses_unknown_authority_secret_and_invalid_fields() {
        for value in [
            json!({"accountId":"other"}),
            json!({"password":"secret"}),
            json!({"appearance":{}}),
        ] {
            assert!(
                serde_json::from_value::<Document>(json!({"version":1,"preferences":value}))
                    .is_err()
            );
        }
        for prefs in [
            json!({"markReadDelayMs":60001}),
            json!({"folderOrder":["a","a"]}),
            json!({"folderPositionLocks":{"":0}}),
            json!({"folderPositionLocks":{"a":5000}}),
            json!({"folderCollapsed":["a","a"]}),
            json!({"folderSort":{"a":{"by":"size","dir":"asc"}}}),
            json!({"folderParent":{"a":"a"}}),
            json!({"folderParent":{"":"b"}}),
            json!({"folderStarred":["a","a"]}),
            json!({"folderNestMode":"always"}),
            json!({"folderGrabHandles":"never"}),
            json!({"folderNewPlacement":"random"}),
            json!({"folderSort":{"a":{"by":"name","dir":"up"}}}),
            json!({"folderIcons":{"a":"https://avatar.invalid"}}),
            json!({"keyboardPreset":"arbitrary"}),
            json!({"tags":{"$seen":{"name":"System","color":"#112233","icon":"tag"}}}),
            json!({"tags":{"work":{"name":"Work","color":"url(https://invalid)","icon":"tag"}}}),
            json!({"tags":{"work":{"name":"Work","color":"#112233","icon":"https://invalid"}}}),
        ] {
            assert!(!valid(
                &serde_json::from_value(json!({"version":1,"preferences":prefs})).unwrap()
            ));
        }
        assert!(valid(
            &serde_json::from_value(
                json!({"version":1,"preferences":{"folderIcons":{"a":"star"},"markRead":"never","folderSort":{"_top":{"by":"unread","dir":"desc"},"a":{"by":"custom","dir":"asc"}},"folderCollapsed":["a"]}})
            )
            .unwrap()
        ));
        let locks = json!({"version":1,"preferences":{"folderOrderLocked":true,"folderPositionLocks":{"a":1}}});
        let document: Document = serde_json::from_value(locks.clone()).unwrap();
        assert!(valid(&document));
        assert_eq!(serde_json::to_value(document).unwrap(), locks);
        assert!(valid(
            &serde_json::from_value(json!({"version":1,"preferences":{"folderParent":{"a":"_top","b":"c"},"folderStarred":["a"],"folderNestMode":"local","folderReorderEnabled":false,"folderGrabHandles":"always","folderNewPlacement":"alphabetical"}})).unwrap()
        ));
        assert!(valid(&serde_json::from_value(json!({"version":1,"preferences":{"tags":{"work":{"name":"Trabalho","color":"#112233","icon":"tag"}}}})).unwrap()));
    }
}
