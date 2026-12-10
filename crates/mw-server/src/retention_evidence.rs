//! Case manifests for verified retention archive exports.

use super::{archive_cfg, no_store};
use crate::{
    AppState,
    admin_ctx::{AdminApiError, AdminCtx, AdminJson},
    admin_router::AdminRegistrar,
    capabilities::Capability as C,
    step_up::{StepUpAction, require_admin},
};
use axum::{
    Json,
    extract::{Path, Query, State},
    http::{HeaderValue, Method, StatusCode, header},
    response::{IntoResponse, Response},
};
use mw_store::{Store, compliance::ComplianceRecord, retention_archive::Segment};
use serde::{Deserialize, Serialize};
use serde_json::json;
use sha2::{Digest, Sha256};
use std::{collections::BTreeSet, path::Path as FilePath, sync::LazyLock};
use tokio::sync::Semaphore;
use uuid::Uuid;

const KIND: &str = "retention-evidence-v1";
const BASE: &str = "/retention/evidence";
const MAX_SEGMENTS: usize = 16;
const PAGE_SIZE: usize = 50;
static READS: LazyLock<Semaphore> = LazyLock::new(|| Semaphore::new(1));

#[derive(Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct Manifest {
    version: u8,
    case_id: Uuid,
    reference: String,
    created_at: i64,
    entries: Vec<Entry>,
}

#[derive(Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
struct Entry {
    segment_id: Uuid,
    store_id: String,
    sequence: i64,
    rows: i64,
    first_at: i64,
    last_at: i64,
    bytes: usize,
    sha256: String,
}

impl Entry {
    fn from_export(segment_id: Uuid, segment: Segment, text: &str) -> Self {
        Self {
            segment_id,
            store_id: segment.store_id,
            sequence: segment.seq,
            rows: segment.row_count,
            first_at: segment.first_ts,
            last_at: segment.last_ts,
            bytes: text.len(),
            sha256: Sha256::digest(text.as_bytes())
                .iter()
                .map(|byte| format!("{byte:02x}"))
                .collect(),
        }
    }
}

pub(super) fn register(r: &mut impl AdminRegistrar) {
    r.admin_endpoint(Method::GET, BASE, C::DataExportRun, list);
    r.admin_endpoint(Method::POST, BASE, C::DataExportRun, create);
    r.admin_endpoint(
        Method::GET,
        "/retention/evidence/{case_id}/manifest",
        C::DataExportRun,
        manifest,
    );
    r.admin_endpoint(
        Method::POST,
        "/retention/evidence/{case_id}/verify",
        C::DataExportRun,
        verify,
    );
    r.admin_endpoint(
        Method::GET,
        "/retention/evidence/{case_id}/segments/{segment_id}",
        C::DataExportRun,
        download,
    );
}

fn require(ctx: &AdminCtx, settings: C) -> Result<(), AdminApiError> {
    // Archive segments may contain records from multiple domains.
    ctx.require_unscoped(C::DataExportRun)?;
    ctx.require_unscoped(settings)
}

fn record_key(case: Uuid) -> String {
    format!("{KIND}:{case}")
}

fn decode(record: ComplianceRecord) -> Result<Manifest, AdminApiError> {
    let manifest: Manifest =
        serde_json::from_str(&record.body_json).map_err(AdminApiError::internal)?;
    if manifest.version != 1
        || record.id != record_key(manifest.case_id)
        || !(1..=MAX_SEGMENTS).contains(&manifest.entries.len())
    {
        return Err(AdminApiError::internal("invalid evidence manifest"));
    }
    Ok(manifest)
}

async fn load(store: &Store, case: Uuid) -> Result<Manifest, AdminApiError> {
    let record = store
        .get_compliance_record(&record_key(case))
        .await
        .map_err(AdminApiError::internal)?
        .filter(|record| record.kind == KIND)
        .ok_or_else(|| AdminApiError::not_found("Evidence case not found."))?;
    decode(record)
}

#[derive(Deserialize)]
struct ListQuery {
    after: Option<Uuid>,
}

async fn list(
    State(state): State<AppState>,
    ctx: AdminCtx,
    Query(query): Query<ListQuery>,
) -> Result<Response, AdminApiError> {
    require(&ctx, C::SettingsRead)?;
    let after = query.after.map(record_key).unwrap_or_default();
    let records = state
        .store
        .compliance_record_page(KIND, &after)
        .await
        .map_err(AdminApiError::internal)?;
    let has_more = records.len() > PAGE_SIZE;
    let cases: Vec<Manifest> = records
        .into_iter()
        .take(PAGE_SIZE)
        .map(decode)
        .collect::<Result<_, _>>()?;
    let next = cases.last().map(|case| case.case_id).filter(|_| has_more);
    Ok(no_store(Json(json!({"cases": cases, "next": next}))))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct CreateIn {
    reference: String,
    segment_ids: Vec<Uuid>,
}

fn validate(input: CreateIn) -> Result<(String, BTreeSet<Uuid>), AdminApiError> {
    let reference = input.reference.trim();
    if !(1..=128).contains(&reference.chars().count()) || reference.chars().any(char::is_control) {
        return Err(AdminApiError::new(
            StatusCode::UNPROCESSABLE_ENTITY,
            "invalidEvidenceReference",
            "Enter a case reference of up to 128 characters.",
        ));
    }
    let count = input.segment_ids.len();
    let segments: BTreeSet<_> = input.segment_ids.into_iter().collect();
    if !(1..=MAX_SEGMENTS).contains(&count) || segments.len() != count {
        return Err(AdminApiError::new(
            StatusCode::UNPROCESSABLE_ENTITY,
            "invalidEvidenceSegments",
            "Select one to sixteen distinct archive segments.",
        ));
    }
    Ok((reference.to_owned(), segments))
}

fn read_slot() -> Result<tokio::sync::SemaphorePermit<'static>, AdminApiError> {
    READS.try_acquire().map_err(|_| {
        AdminApiError::new(
            StatusCode::SERVICE_UNAVAILABLE,
            "evidenceBusy",
            "Another evidence operation is running. Try again shortly.",
        )
    })
}

async fn read(
    store: &Store,
    dir: &FilePath,
    segment: Uuid,
) -> Result<(Entry, String), AdminApiError> {
    let (metadata, text) = store
        .archive_export_evidence(&segment.to_string(), dir)
        .await
        .map_err(|error| {
            tracing::warn!(%segment, %error, "evidence archive read failed");
            AdminApiError::conflict(
                "evidenceUnavailable",
                "The archive segment is unavailable or failed integrity or size checks.",
            )
        })?;
    Ok((Entry::from_export(segment, metadata, &text), text))
}

async fn audit(
    state: &AppState,
    ctx: &AdminCtx,
    action: &str,
    case: Uuid,
    detail: serde_json::Value,
) -> Result<(), AdminApiError> {
    let roles = ctx.audit_roles();
    let row = mw_store::AuditRow {
        id: Uuid::new_v4().to_string(),
        ts: chrono::Utc::now().to_rfc3339(),
        actor: ctx.username.clone(),
        actor_kind: "admin".into(),
        action: action.to_owned(),
        target: Some(case.to_string()),
        detail_json: mw_admin::redact_detail(&detail),
        ip: None,
    };
    state
        .store
        .append_admin_audit(
            &row,
            (!roles.is_empty()).then_some(roles.as_str()),
            Some(C::DataExportRun.as_str()),
            None,
            None,
        )
        .await
        .map_err(AdminApiError::internal)
}

async fn create(
    State(state): State<AppState>,
    ctx: AdminCtx,
    AdminJson(input): AdminJson<CreateIn>,
) -> Result<Response, AdminApiError> {
    require(&ctx, C::SettingsRead)?;
    require(&ctx, C::SettingsWrite)?;
    let (reference, segments) = validate(input)?;
    require_admin(&state, &ctx, StepUpAction::AdminDataExport).await?;
    let _slot = read_slot()?;
    let cfg = archive_cfg(&state.store).await;
    let mut entries = Vec::with_capacity(segments.len());
    for segment in segments {
        entries.push(read(&state.store, &cfg.dir, segment).await?.0);
    }
    let case = Manifest {
        version: 1,
        case_id: Uuid::new_v4(),
        reference,
        created_at: chrono::Utc::now().timestamp(),
        entries,
    };
    let record = ComplianceRecord {
        id: record_key(case.case_id),
        kind: KIND.into(),
        name: case.reference.clone(),
        body_json: serde_json::to_string(&case).map_err(AdminApiError::internal)?,
        updated_by: ctx.username.clone(),
        updated_at: case.created_at,
    };
    audit(
        &state,
        &ctx,
        "retention-evidence-create-requested",
        case.case_id,
        json!({"segments": case.entries.len()}),
    )
    .await?;
    if !state
        .store
        .insert_compliance_record_once(&record)
        .await
        .map_err(AdminApiError::internal)?
    {
        return Err(AdminApiError::conflict(
            "evidenceCaseExists",
            "Evidence case exists.",
        ));
    }
    Ok(no_store((StatusCode::CREATED, Json(case))))
}

fn attachment(content_type: &'static str, filename: String, data: String) -> Response {
    (
        [
            (header::CONTENT_TYPE, HeaderValue::from_static(content_type)),
            (header::CACHE_CONTROL, HeaderValue::from_static("no-store")),
            (
                header::X_CONTENT_TYPE_OPTIONS,
                HeaderValue::from_static("nosniff"),
            ),
            (
                header::CONTENT_DISPOSITION,
                HeaderValue::from_str(&format!("attachment; filename=\"{filename}\""))
                    .expect("generated UUID-based filename"),
            ),
        ],
        data,
    )
        .into_response()
}

async fn manifest(
    State(state): State<AppState>,
    ctx: AdminCtx,
    Path(case_id): Path<Uuid>,
) -> Result<Response, AdminApiError> {
    require(&ctx, C::SettingsRead)?;
    require_admin(&state, &ctx, StepUpAction::AdminDataExport).await?;
    let manifest = load(&state.store, case_id).await?;
    audit(
        &state,
        &ctx,
        "retention-evidence-manifest-exported",
        case_id,
        json!({}),
    )
    .await?;
    let json = serde_json::to_string_pretty(&manifest).map_err(AdminApiError::internal)?;
    Ok(attachment(
        "application/json",
        format!("evidence-{case_id}.json"),
        json,
    ))
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct VerifyIn {}

async fn verify(
    State(state): State<AppState>,
    ctx: AdminCtx,
    Path(case_id): Path<Uuid>,
    AdminJson(_): AdminJson<VerifyIn>,
) -> Result<Response, AdminApiError> {
    require(&ctx, C::SettingsRead)?;
    require_admin(&state, &ctx, StepUpAction::AdminDataExport).await?;
    let manifest = load(&state.store, case_id).await?;
    let _slot = read_slot()?;
    let cfg = archive_cfg(&state.store).await;
    let mut statuses = Vec::with_capacity(manifest.entries.len());
    let mut matches = 0;
    for expected in manifest.entries {
        let status = match read(&state.store, &cfg.dir, expected.segment_id).await {
            Ok((actual, _)) if actual == expected => {
                matches += 1;
                "match"
            }
            Ok(_) => "changed",
            Err(_) => "unavailable",
        };
        statuses.push(json!({"segmentId": expected.segment_id, "status": status}));
    }
    audit(
        &state,
        &ctx,
        "retention-evidence-verified",
        case_id,
        json!({"matched": matches, "total": statuses.len()}),
    )
    .await?;
    Ok(no_store(Json(
        json!({"entries": statuses, "ok": matches == statuses.len()}),
    )))
}

async fn download(
    State(state): State<AppState>,
    ctx: AdminCtx,
    Path((case_id, segment_id)): Path<(Uuid, Uuid)>,
) -> Result<Response, AdminApiError> {
    require(&ctx, C::SettingsRead)?;
    require_admin(&state, &ctx, StepUpAction::AdminDataExport).await?;
    let manifest = load(&state.store, case_id).await?;
    let expected = manifest
        .entries
        .iter()
        .find(|entry| entry.segment_id == segment_id)
        .ok_or_else(|| AdminApiError::not_found("Segment not in this evidence case."))?;
    let _slot = read_slot()?;
    let cfg = archive_cfg(&state.store).await;
    let (actual, text) = read(&state.store, &cfg.dir, segment_id).await?;
    if &actual != expected {
        return Err(AdminApiError::conflict(
            "evidenceChanged",
            "The archive export differs from the case manifest.",
        ));
    }
    audit(
        &state,
        &ctx,
        "retention-evidence-segment-exported",
        case_id,
        json!({"segmentId": segment_id, "sha256": actual.sha256, "bytes": actual.bytes}),
    )
    .await?;
    Ok(attachment(
        "application/x-ndjson",
        format!("evidence-{case_id}-{segment_id}.ndjson"),
        text,
    ))
}
