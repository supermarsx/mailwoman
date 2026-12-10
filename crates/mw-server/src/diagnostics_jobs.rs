//! Owner-bound, cancellable diagnostic jobs. Only saved targets are accepted.
use super::*;
use crate::domain_selection::{Backend, BackendConfig, Protocol, ServiceRole};
use axum::extract::Path;
use mw_store::diagnostics::DiagnosticRunTarget;
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::sync::{
    Arc,
    atomic::{AtomicBool, Ordering},
};
use tokio::sync::{Notify, Semaphore};

const MAX_CHECKS: usize = 128;
static JOBS: OnceLock<Mutex<HashMap<String, Arc<Job>>>> = OnceLock::new();
/// Most diagnostics job snapshots kept (t63); running ones are one per admin.
const MAX_JOBS: usize = 64;
static PROBES: OnceLock<Arc<Semaphore>> = OnceLock::new();
struct Job {
    owner: String,
    target: Option<DiagnosticRunTarget>,
    created: Instant,
    cancelled: AtomicBool,
    wake: Notify,
    snapshot: Mutex<Value>,
}
fn jobs() -> &'static Mutex<HashMap<String, Arc<Job>>> {
    JOBS.get_or_init(Default::default)
}
fn slots() -> Arc<Semaphore> {
    PROBES.get_or_init(|| Arc::new(Semaphore::new(4))).clone()
}
pub(super) fn register(r: &mut impl AdminRegistrar) {
    r.admin_endpoint(
        Method::GET,
        "/diag/catalogue",
        Capability::DiagnosticsRead,
        catalogue,
    );
    r.admin_endpoint(
        Method::POST,
        "/diag/jobs",
        Capability::DiagnosticsRun,
        start,
    );
    r.admin_endpoint(
        Method::GET,
        "/diag/targets",
        Capability::DiagnosticsRead,
        targets,
    );
    r.admin_endpoint(
        Method::GET,
        "/diag/jobs/{id}",
        Capability::DiagnosticsRead,
        poll,
    );
    r.admin_endpoint(
        Method::POST,
        "/diag/jobs/{id}/cancel",
        Capability::DiagnosticsRun,
        cancel,
    );
    r.admin_endpoint(
        Method::GET,
        "/diag/report",
        Capability::DiagnosticsRead,
        report,
    );
}
/// Only an identical selection in this session can join an existing job.
fn running_for(
    all: &HashMap<String, Arc<Job>>,
    owner: &str,
    target: Option<&DiagnosticRunTarget>,
) -> Result<Option<Value>, AdminApiError> {
    for job in all
        .values()
        .filter(|job| job.owner == owner && job.created.elapsed() < Duration::from_secs(1800))
    {
        let snapshot = job.snapshot.lock().unwrap_or_else(|e| e.into_inner());
        if snapshot["run"]["status"] != "running" {
            continue;
        }
        if job.target.as_ref() != target {
            return Err(AdminApiError::conflict(
                "diagnostics_busy",
                "A different saved-backend diagnostic is running in this session.",
            ));
        }
        let mut snapshot = snapshot.clone();
        snapshot["deduplicated"] = json!(true);
        return Ok(Some(snapshot));
    }
    Ok(None)
}
fn response(value: Value) -> Response {
    ([(header::CACHE_CONTROL, "private, no-store")], Json(value)).into_response()
}
async fn catalogue(ctx: AdminCtx) -> Result<Response, AdminApiError> {
    ctx.require_unscoped(Capability::DiagnosticsRead)?;
    let can_write = ctx.has_unscoped(Capability::DomainsUpstreamWrite);
    Ok(response(
        json!({"canRunBackends":can_write,"canTargetBackend":can_write && ctx.has_unscoped(Capability::DiagnosticsRun),"suites":[{"id":"server","supported":true,"description":"Database, migrations, encryption and default egress policy"},{"id":"backends","supported":true,"description":"Every saved mail/submission/rules backend and DAV URL, including non-selected priorities; no credentials sent"},{"id":"services","supported":false,"reason":"Arbitrary local services, pipes and provider-authenticated operations have no safe diagnostic adapter yet"}],"limits":{"concurrency":4,"checks":MAX_CHECKS,"runSeconds":60,"checkSeconds":15}}),
    ))
}
fn owned(id: &str, ctx: &AdminCtx) -> Result<Arc<Job>, AdminApiError> {
    jobs()
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .get(id)
        .filter(|job| {
            job.owner == ctx.session_hash && job.created.elapsed() < Duration::from_secs(1800)
        })
        .cloned()
        .ok_or_else(|| AdminApiError::not_found("Diagnostic job not found for this session."))
}
async fn poll(ctx: AdminCtx, Path(id): Path<String>) -> Result<Response, AdminApiError> {
    ctx.require_unscoped(Capability::DiagnosticsRead)?;
    let job = owned(&id, &ctx)?;
    let snapshot = job
        .snapshot
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .clone();
    Ok(response(snapshot))
}
async fn cancel(ctx: AdminCtx, Path(id): Path<String>) -> Result<Response, AdminApiError> {
    ctx.require_unscoped(Capability::DiagnosticsRun)?;
    let job = owned(&id, &ctx)?;
    job.cancelled.store(true, Ordering::Release);
    job.wake.notify_one();
    Ok(response(json!({"cancellationRequested":true})))
}
#[derive(Clone)]
struct Target {
    domain: String,
    revision: i64,
    fingerprint: [u8; 32],
    id: String,
    protocol: String,
    enabled: bool,
    backend: Option<Backend>,
    http_url: Option<String>,
}
fn configured(row: &mw_store::DomainConfigRow) -> Result<Vec<Target>, String> {
    let value: Value =
        serde_json::from_str(&row.upstream_json).map_err(|_| "invalid saved JSON")?;
    let dav = crate::domain_config::UpstreamConfig::parse(&row.upstream_json)?.dav;
    let backends = if value.get("version").is_some() {
        let config: BackendConfig =
            serde_json::from_value(value).map_err(|_| "invalid saved backend list")?;
        config.validate()?;
        config.backends
    } else {
        let config = crate::domain_config::UpstreamConfig::parse(&row.upstream_json)?;
        let mut result = Vec::new();
        for (id, protocol, role, endpoint) in [
            ("imap", Protocol::Imap, ServiceRole::Mail, config.imap),
            ("pop3", Protocol::Pop3, ServiceRole::Mail, config.pop3),
            ("smtp", Protocol::Smtp, ServiceRole::Submission, config.smtp),
            ("sieve", Protocol::Sieve, ServiceRole::Rules, config.sieve),
        ] {
            if let Some(endpoint) = endpoint {
                result.push(Backend {
                    id: id.into(),
                    role,
                    protocol,
                    enabled: true,
                    preferred: false,
                    priority: 100,
                    endpoint: Some(endpoint),
                    session_url: None,
                    ews: None,
                    username: Default::default(),
                });
            }
        }
        if let Some(jmap) = config.jmap_submission {
            result.push(Backend {
                id: "jmap-submission".into(),
                role: ServiceRole::Submission,
                protocol: Protocol::Jmap,
                enabled: true,
                preferred: false,
                priority: 100,
                endpoint: None,
                session_url: Some(jmap.session_url),
                ews: None,
                username: Default::default(),
            });
        }
        if let Some(jmap) = config.jmap {
            result.push(Backend {
                id: "jmap".into(),
                role: ServiceRole::Mail,
                protocol: Protocol::Jmap,
                enabled: true,
                preferred: false,
                priority: 100,
                endpoint: None,
                session_url: Some(jmap.session_url),
                ews: None,
                username: Default::default(),
            });
        }
        result
    };
    let fingerprint: [u8; 32] = Sha256::digest(row.upstream_json.as_bytes()).into();
    let mut targets: Vec<Target> = backends
        .into_iter()
        .map(|mut backend| {
            backend.enabled &= row.enabled;
            Target {
                domain: row.name.clone(),
                revision: row.updated_at,
                fingerprint,
                id: backend.id.clone(),
                protocol: serde_json::to_value(backend.protocol)
                    .unwrap()
                    .as_str()
                    .unwrap()
                    .into(),
                enabled: backend.enabled,
                backend: Some(backend),
                http_url: None,
            }
        })
        .collect();
    if let Some(dav) = dav {
        for (protocol, url) in [("caldav", dav.caldav_url), ("carddav", dav.carddav_url)] {
            if let Some(url) = url {
                targets.push(Target {
                    domain: row.name.clone(),
                    revision: row.updated_at,
                    fingerprint,
                    id: protocol.into(),
                    protocol: protocol.into(),
                    enabled: row.enabled,
                    backend: None,
                    http_url: Some(url),
                });
            }
        }
    }
    Ok(targets)
}

fn domain_name(raw: &str) -> Result<String, AdminApiError> {
    crate::domain_config::normalize_domain(raw)
        .map_err(|_| AdminApiError::invalid("invalid_domain", "Choose a saved domain.", "/domain"))
}

async fn saved_targets(state: &AppState, domain: &str) -> Result<Vec<Target>, AdminApiError> {
    let row = state
        .store
        .get_domain_config(domain)
        .await?
        .ok_or_else(|| AdminApiError::not_found("Saved domain not found."))?;
    configured(&row).map_err(|_| {
        AdminApiError::conflict(
            "invalid_saved_backends",
            "Saved backend configuration is invalid.",
        )
    })
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct TargetQuery {
    domain: String,
}

async fn targets(
    State(state): State<AppState>,
    ctx: AdminCtx,
    Query(input): Query<TargetQuery>,
) -> Result<Response, AdminApiError> {
    ctx.require_unscoped(Capability::DiagnosticsRead)?;
    ctx.require_unscoped(Capability::DiagnosticsRun)?;
    ctx.require_unscoped(Capability::DomainsUpstreamWrite)?;
    let domain = domain_name(&input.domain)?;
    let inventory = saved_targets(&state, &domain).await?;
    let mut count = HashMap::new();
    for target in &inventory {
        *count.entry(target.id.as_str()).or_insert(0) += 1;
    }
    let targets = inventory
        .iter()
        .filter(|target| count[target.id.as_str()] == 1)
        .map(|target| json!({"domain":domain,"backendId":target.id,"protocol":target.protocol,"enabled":target.enabled}))
        .collect::<Vec<_>>();
    Ok(response(json!({"targets":targets})))
}
/// A backend row. `elapsed` is `None` for a check that never ran: `durationUs`
/// is then null, so the console shows no time rather than a measured zero.
fn item(target: &Target, status: &str, elapsed: Option<Duration>, summary: &str) -> Value {
    let ms = elapsed.map_or(0, |d| d.as_millis().min(u64::MAX as u128) as u64);
    let us = elapsed.map(|d| d.as_micros().min(u64::MAX as u128) as u64);
    json!({"id":format!("{}:{}",target.domain,target.id),"domain":target.domain,"backendId":target.id,"revision":target.revision,"category":"backend","protocol":target.protocol,"status":status,"durationMs":ms,"durationUs":us,"summary":summary,"fixId":"saved-backend-connection"})
}
fn append_target(target: Target, targets: &mut Vec<Target>, results: &mut Vec<Value>) {
    if target.enabled {
        targets.push(target);
    } else {
        results.push(item(
            &target,
            "skipped",
            None,
            "Disabled domain or backend; no connection attempted",
        ));
    }
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct StartInput {
    suite: String,
    domain: Option<String>,
    backend_id: Option<String>,
}

fn selection(input: StartInput) -> Result<Option<DiagnosticRunTarget>, AdminApiError> {
    match (input.domain, input.backend_id) {
        (None, None) => Ok(None),
        (Some(domain), Some(id))
            if (1..=64).contains(&id.len())
                && id
                    .bytes()
                    .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_')) =>
        {
            Ok(Some(DiagnosticRunTarget {
                domain: domain_name(&domain)?,
                backend_id: id,
            }))
        }
        (None, Some(_)) => Err(AdminApiError::invalid(
            "invalid_backend_target",
            "Choose the domain of the saved backend.",
            "/domain",
        )),
        _ => Err(AdminApiError::invalid(
            "invalid_backend_target",
            "Choose a saved backend for the selected domain.",
            "/backendId",
        )),
    }
}

fn select_backend(inventory: Vec<Target>, id: &str) -> Result<Target, AdminApiError> {
    let mut matching = inventory.into_iter().filter(|target| target.id == id);
    let target = matching.next().ok_or_else(|| {
        AdminApiError::not_found("Saved backend not found in the selected domain.")
    })?;
    if matching.next().is_some() {
        return Err(AdminApiError::conflict(
            "ambiguous_backend",
            "More than one saved backend uses this ID. Give the saved backends distinct IDs.",
        ));
    }
    Ok(target)
}
async fn start(
    State(state): State<AppState>,
    ctx: AdminCtx,
    AdminJson(input): AdminJson<StartInput>,
) -> Result<Response, AdminApiError> {
    ctx.require_unscoped(Capability::DiagnosticsRun)?;
    ctx.require_unscoped(Capability::DomainsUpstreamWrite)?;
    if input.suite != "backends" {
        return Err(AdminApiError::invalid(
            "unsupported_suite",
            "Choose the saved backends suite.",
            "/suite",
        ));
    }
    let selected = selection(input)?;
    let active = running_for(
        &jobs().lock().unwrap_or_else(|e| e.into_inner()),
        &ctx.session_hash,
        selected.as_ref(),
    )?;
    if let Some(value) = active {
        return Ok((StatusCode::OK, response(value)).into_response());
    }
    crate::request_budget::diagnostics(&state, &ctx).await?;
    let mut targets = Vec::new();
    let mut results = Vec::new();
    let mut limited = false;
    if let Some(selection) = &selected {
        let inventory = saved_targets(&state, &selection.domain).await?;
        append_target(
            select_backend(inventory, &selection.backend_id)?,
            &mut targets,
            &mut results,
        );
    } else {
        let rows = state.store.list_domain_configs_limited(129).await?;
        limited = rows.len() > 128;
        for row in rows.into_iter().take(128) {
            if targets.len() + results.len() >= MAX_CHECKS {
                limited = true;
                break;
            }
            match configured(&row) {
                Ok(items) => {
                    for target in items {
                        if targets.len() + results.len() >= MAX_CHECKS {
                            limited = true;
                            break;
                        }
                        append_target(target, &mut targets, &mut results);
                    }
                }
                Err(_) => results.push(json!({"id":format!("{}:configuration",row.name),"domain":row.name,"category":"configuration","status":"fail","durationMs":0,"durationUs":null,"summary":"Saved backend configuration is invalid","fixId":"domain-configuration"})),
            }
        }
    }
    let plan = crate::image_proxy::load_plan(&state.store)
        .await
        .map_err(|_| {
            AdminApiError::conflict("egress_unavailable", "Saved egress policy is unavailable.")
        })?;
    let id = uuid::Uuid::new_v4().to_string();
    let started = chrono::Utc::now().timestamp();
    let suite = if selected.is_some() {
        "backend"
    } else {
        "backends"
    };
    let mut run =
        json!({"id":id,"suite":suite,"startedAt":started,"status":"running","results":results});
    if let Some(target) = &selected {
        run["target"] = json!(target);
    }
    let job = Arc::new(Job {
        owner: ctx.session_hash.clone(),
        target: selected.clone(),
        created: Instant::now(),
        cancelled: AtomicBool::new(false),
        wake: Notify::new(),
        snapshot: Mutex::new(
            json!({"run":run,"total":targets.len()+results.len(),"completed":results.len(),"limited":limited,"credentialsSent":false,"historySaved":false}),
        ),
    });
    {
        let mut all = jobs().lock().unwrap_or_else(|e| e.into_inner());
        all.retain(|_, j| j.created.elapsed() < Duration::from_secs(1800));
        // Repeat the exact-target check under the registration lock after
        // preparing the target and egress plan.
        if let Some(value) = running_for(&all, &ctx.session_hash, selected.as_ref())? {
            return Ok((StatusCode::OK, response(value)).into_response());
        }
        // t63: at most MAX_JOBS kept; the oldest finished job gives way first.
        crate::hardening::make_room_by(&mut all, MAX_JOBS, |j| {
            (j.snapshot.lock().unwrap_or_else(|e| e.into_inner())["run"]["status"] != "running")
                .then_some(j.created)
        });
        let running = |j: &&Arc<Job>| {
            j.snapshot.lock().unwrap_or_else(|e| e.into_inner())["run"]["status"] == "running"
        };
        if all.values().filter(running).count() >= 8 || all.len() >= MAX_JOBS {
            return Err(AdminApiError::conflict(
                "diagnostics_busy",
                "Diagnostic capacity is occupied; retry after existing runs finish.",
            ));
        }
        all.insert(id.clone(), job.clone());
    }
    let audit = state
        .v6
        .admin
        .audit(mw_admin::AuditLogEntry {
            id: uuid::Uuid::new_v4().to_string(),
            ts: chrono::Utc::now().to_rfc3339(),
            actor: ctx.username.clone(),
            actor_kind: mw_admin::ActorKind::Admin,
            action: "diagnostics.run".into(),
            target: Some(id.clone()),
            detail_json: json!({"suite":suite,"checks":targets.len(),"selection":selected})
                .to_string(),
            ip: None,
        })
        .await
        .is_ok();
    let snapshot = job
        .snapshot
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .clone();
    tokio::spawn(execute(
        state,
        job,
        targets,
        plan,
        id,
        started,
        ctx.username,
        audit,
    ));
    Ok((StatusCode::ACCEPTED, response(snapshot)).into_response())
}
#[allow(clippy::too_many_arguments)]
async fn execute(
    state: AppState,
    job: Arc<Job>,
    targets: Vec<Target>,
    plan: mw_egress::plan::EgressPlan,
    id: String,
    started: i64,
    actor: String,
    audit: bool,
) {
    let mut work = tokio::task::JoinSet::new();
    for target in targets {
        let plan = plan.clone();
        let slots = slots();
        let store = state.store.clone();
        work.spawn(async move {
            let start = Instant::now();
            let result = tokio::time::timeout(Duration::from_secs(15), async {
                let _permit = slots.acquire_owned().await.map_err(|_| ())?;
                let current = store
                    .get_domain_config(&target.domain)
                    .await
                    .map_err(|_| ())?;
                if current.is_none_or(|row| {
                    !row.enabled
                        || row.updated_at != target.revision
                        || <[u8; 32]>::from(Sha256::digest(row.upstream_json.as_bytes()))
                            != target.fingerprint
                }) {
                    return Err(());
                }
                let detail = if let Some(backend) = &target.backend {
                    crate::domain_probe::diagnostic_backend(&target.domain, backend, &plan).await
                } else {
                    crate::domain_probe::diagnostic_http_service(
                        &target.domain,
                        &target.protocol,
                        target.http_url.as_deref().unwrap_or_default(),
                        &plan,
                    )
                    .await
                };
                Ok::<_, ()>(detail)
            })
            .await;
            let duration = Some(start.elapsed());
            match result {
                Ok(Ok(detail)) => {
                    let (status, summary) = backend_summary(&detail);
                    let mut row = item(&target, status, duration, &summary);
                    row["detail"] = detail;
                    row
                }
                _ => item(
                    &target,
                    "fail",
                    duration,
                    "Check timed out or capacity was unavailable",
                ),
            }
        });
    }
    let deadline = tokio::time::sleep(Duration::from_secs(60));
    tokio::pin!(deadline);
    let mut terminal = "complete";
    loop {
        if job.cancelled.load(Ordering::Acquire) {
            terminal = "cancelled";
            break;
        }
        tokio::select! {
            _=job.wake.notified()=>{terminal="cancelled";break;},
            _=&mut deadline=>{terminal="timed_out";break;},
            result=work.join_next()=>match result{None=>break,Some(result)=>{
                let row=result.unwrap_or_else(|_|json!({"id":"worker","status":"fail","durationMs":0,"durationUs":null,"summary":"Diagnostic worker did not complete"}));
                let mut value=job.snapshot.lock().unwrap_or_else(|e|e.into_inner());value["run"]["results"].as_array_mut().unwrap().push(row);value["completed"]=json!(value["run"]["results"].as_array().unwrap().len());
            }}
        }
    }
    work.abort_all();
    while work.join_next().await.is_some() {}
    let mut value = job
        .snapshot
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .clone();
    let failed = value["run"]["results"]
        .as_array()
        .unwrap()
        .iter()
        .any(|r| r["status"] == "fail");
    if terminal != "complete" {
        value["run"]["results"].as_array_mut().unwrap().push(json!({"id":"run-termination","category":"run","status":"skipped","durationMs":0,"summary":if terminal=="cancelled"{"Cancelled by the requesting session; unfinished checks were stopped"}else{"Run deadline reached; unfinished checks were stopped"},"termination":terminal}));
    }
    let mut omitted = 0;
    while serde_json::to_vec(&value["run"]["results"]).is_ok_and(|bytes| bytes.len() > 60 * 1024) {
        value["run"]["results"].as_array_mut().unwrap().pop();
        omitted += 1;
    }
    if omitted > 0 {
        value["limited"] = json!(true);
        value["run"]["results"].as_array_mut().unwrap().push(json!({"id":"report-limit","status":"skipped","durationMs":0,"summary":"Additional results omitted from the bounded report","omitted":omitted}));
    }
    let status = if terminal == "timed_out" {
        "error"
    } else if terminal == "cancelled" {
        "warn"
    } else if failed {
        "fail"
    } else if value["limited"] == true
        || !value["run"]["results"]
            .as_array()
            .unwrap()
            .iter()
            .any(|row| row["status"] == "pass")
    {
        "warn"
    } else {
        "pass"
    };
    let run = DiagnosticRun {
        id,
        suite: if job.target.is_some() {
            "backend"
        } else {
            "backends"
        }
        .into(),
        target: job.target.clone(),
        started_at: started,
        finished_at: chrono::Utc::now().timestamp(),
        status: status.into(),
        results: value["run"]["results"].clone(),
        triggered_by: actor,
    };
    let saved = state.store.save_diagnostic_run(&run).await.is_ok();
    value["run"] = serde_json::to_value(run).unwrap();
    value["historySaved"] = json!(saved);
    value["retentionApplied"] = json!(super::prune_history(&state.store).await.is_ok());
    value["auditSaved"] = json!(audit);
    value["termination"] = json!(terminal);
    *job.snapshot.lock().unwrap_or_else(|e| e.into_inner()) = value;
}

fn backend_summary(detail: &Value) -> (&'static str, String) {
    if detail["protocol"] == "ews" {
        match detail["httpStatus"].as_u64() {
            Some(status @ (401 | 403)) => return ("pass", format!("EWS endpoint replied with HTTP {status} to the unauthenticated HTTPS request. Sign-in was not tested.")),
            Some(405) => return ("warn", "EWS endpoint is reachable over HTTPS and does not accept HEAD. Sign-in was not tested.".into()),
            Some(status) if detail["reachable"] != true => return ("fail", format!("HTTPS connected, but the saved EWS endpoint returned HTTP {status}. Check the saved EWS path and Exchange service.")),
            _ if detail["selectedReason"] == "ews-invalid-saved-endpoint" => return ("fail", "The saved EWS endpoint or CA bundle is invalid.".into()),
            _ if detail["selectedReason"] == "timeout" => return ("fail", "The EWS HTTPS check timed out.".into()),
            _ => {}
        }
    }
    if detail["reachable"] == true {
        (
            "pass",
            "Saved endpoint handshake completed; authentication not tested".into(),
        )
    } else {
        ("fail", "Connection or security handshake failed; review DNS, route, certificate and saved endpoint".into())
    }
}
#[derive(Deserialize, Default)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct ReportInput {
    #[serde(default)]
    omit_domains: bool,
    #[serde(default)]
    selected: Option<String>,
}
async fn report(
    State(state): State<AppState>,
    ctx: AdminCtx,
    Query(input): Query<ReportInput>,
) -> Result<Response, AdminApiError> {
    ctx.require_unscoped(Capability::DiagnosticsRead)?;
    let cutoff = super::history_cutoff(&state.store).await?;
    let runs = state.store.diagnostic_runs_since(None, 10, cutoff).await?;
    let selected = input
        .selected
        .as_deref()
        .and_then(|id| runs.iter().find(|run| run.id == id))
        .map(|run| serde_json::to_value(run).unwrap_or(Value::Null));
    let included = if input.omit_domains {
        "Allowlisted runtime flags and the latest ten diagnostic results; domain names and backend identifiers are replaced with placeholders"
    } else {
        "Allowlisted runtime flags and the latest ten diagnostic results; domain names and backend identifiers may appear"
    };
    let mut value = json!({"schemaVersion":1,"generatedAt":chrono::Utc::now().to_rfc3339(),"server":{"version":env!("CARGO_PKG_VERSION"),"os":std::env::consts::OS,"architecture":std::env::consts::ARCH,"mode":if state.engine.is_some(){"engine"}else{"proxy"},"uptimeSeconds":state.started_at.elapsed().map(|v|v.as_secs()).unwrap_or_default()},"security":{"strictCsrf":state.hardening.csrf_strict,"coep":state.hardening.coep,"configuredHttps":state.external.declares_https(),"idleTimeoutSeconds":state.hardening.idle_timeout.as_secs(),"absoluteTimeoutSeconds":state.hardening.absolute_timeout.as_secs()},"redaction":{"included":included,"domainsOmitted":input.omit_domains,"excluded":["credentials","tokens","cookies","private keys","raw configuration","user mail","raw upstream greetings"]},"runs":runs});
    if let Some(selected) = selected {
        value["selectedRun"] = selected;
    }
    if input.omit_domains {
        let names = state
            .store
            .list_domain_configs_limited(512)
            .await?
            .into_iter()
            .map(|row| row.name)
            .collect::<Vec<_>>();
        omit_domains(&mut value, &names);
    }
    Ok(response(value))
}

/// Replace domain names (in `domain` fields, `domain:backend` IDs and any text)
/// and backend IDs (in `backendId` fields and those IDs) with stable placeholders
/// `domain-N` / `backend-N`, numbered in order of first appearance.
fn omit_domains(value: &mut Value, saved: &[String]) {
    fn collect(value: &Value, domains: &mut Vec<String>, backends: &mut Vec<String>) {
        match value {
            Value::Object(map) => {
                for (key, item) in map {
                    if let Value::String(text) = item {
                        let list = match key.as_str() {
                            "domain" => &mut *domains,
                            "backendId" => &mut *backends,
                            _ => continue,
                        };
                        if !text.is_empty() && !list.contains(text) {
                            list.push(text.clone());
                        }
                    } else {
                        collect(item, domains, backends);
                    }
                }
            }
            Value::Array(items) => items.iter().for_each(|i| collect(i, domains, backends)),
            _ => {}
        }
    }
    let (mut domains, mut backends) = (Vec::new(), Vec::new());
    collect(value, &mut domains, &mut backends);
    for name in saved {
        if !domains.contains(name) {
            domains.push(name.clone());
        }
    }
    let label = |list: &[String], text: &str, prefix: &str| {
        list.iter()
            .position(|n| n == text)
            .map(|i| format!("{prefix}-{}", i + 1))
    };
    // Longest first, so `mail.example.org` is not half-replaced by `example.org`.
    let mut by_length: Vec<(usize, &String)> = domains.iter().enumerate().collect();
    by_length.sort_by_key(|(_, n)| std::cmp::Reverse(n.len()));
    let scrub = |text: &str| {
        let mut out = text.to_string();
        for (i, name) in &by_length {
            if !name.is_empty() {
                out = replace_ignore_case(&out, name, &format!("domain-{}", i + 1));
            }
        }
        out
    };
    fn walk(value: &mut Value, key: Option<&str>, f: &dyn Fn(Option<&str>, &str) -> String) {
        match value {
            Value::Object(map) => map
                .iter_mut()
                .for_each(|(k, v)| walk(v, Some(k.as_str()), f)),
            Value::Array(items) => items.iter_mut().for_each(|v| walk(v, key, f)),
            Value::String(text) => *text = f(key, text),
            _ => {}
        }
    }
    walk(value, None, &|key, text| match key {
        Some("domain") => label(&domains, text, "domain").unwrap_or_else(|| scrub(text)),
        Some("backendId") => label(&backends, text, "backend").unwrap_or_else(|| "backend".into()),
        Some("id") => match text.split_once(':') {
            Some((d, b)) if domains.iter().any(|n| n == d) => format!(
                "{}:{}",
                label(&domains, d, "domain").unwrap_or_default(),
                label(&backends, b, "backend").unwrap_or_else(|| scrub(b))
            ),
            _ => scrub(text),
        },
        _ => scrub(text),
    });
}

fn replace_ignore_case(text: &str, needle: &str, with: &str) -> String {
    let lower = text.to_ascii_lowercase();
    let needle = needle.to_ascii_lowercase();
    let mut out = String::with_capacity(text.len());
    let mut at = 0;
    while let Some(found) = lower[at..].find(&needle) {
        out.push_str(&text[at..at + found]);
        out.push_str(with);
        at += found + needle.len();
    }
    out.push_str(&text[at..]);
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn inventory_keeps_nonpreferred_and_disabled_without_credentials() {
        let row=mw_store::DomainConfigRow{name:"example.test".into(),upstream_json:json!({"version":2,"backends":[{"id":"primary","protocol":"imap","role":"mail","preferred":true,"endpoint":{"host":"imap.example.test","port":993,"tls":"implicit"}},{"id":"backup","protocol":"pop3","role":"mail","priority":200,"endpoint":{"host":"pop.example.test","port":995,"tls":"implicit"}},{"id":"off","protocol":"smtp","role":"submission","enabled":false,"endpoint":{"host":"smtp.example.test","port":465,"tls":"implicit"}}]}).to_string(),allowlist_json:"[]".into(),blocklist_json:"[]".into(),settings_json:"{}".into(),enabled:true,preferred:false,updated_at:7};
        let inventory = configured(&row).unwrap();
        assert_eq!(inventory.len(), 3);
        assert_eq!(inventory[1].id, "backup");
        assert!(!inventory[2].enabled);
        assert_eq!(inventory[0].revision, 7);
        let report = item(
            &inventory[0],
            "fail",
            Some(Duration::from_micros(1_250)),
            "Handshake failed",
        );
        assert_eq!(report["durationMs"], 1);
        assert_eq!(report["durationUs"], 1_250);
        let never = item(&inventory[2], "skipped", None, "Disabled");
        assert_eq!(never["durationMs"], 0);
        assert!(never["durationUs"].is_null());
        let text = report.to_string();
        assert!(!text.contains("imap.example.test"));
        assert!(!text.contains("username"));
    }
    #[test]
    fn omitting_domains_replaces_names_and_backend_ids_everywhere() {
        let mut value = json!({"runs":[{"target":{"domain":"mail.example.org","backendId":"primary"},"results":[
            {"id":"mail.example.org:primary","domain":"mail.example.org","backendId":"primary","summary":"ok"},
            {"id":"example.org:imap","domain":"example.org","backendId":"imap","summary":"Example.ORG and mail.example.org failed"},
            {"id":"database-write","summary":"Scratch write succeeds"}
        ]}],"selectedRun":{"results":[{"domain":"example.org","backendId":"imap"}]},
        "note":"secret.example.net appears"});
        omit_domains(&mut value, &["secret.example.net".into()]);
        let text = value.to_string();
        for leaked in [
            "example.org",
            "Example.ORG",
            "secret.example.net",
            "\"primary\"",
            "\"imap\"",
        ] {
            assert!(!text.contains(leaked), "{leaked} in {text}");
        }
        let rows = &value["runs"][0]["results"];
        assert_eq!(rows[0]["id"], "domain-1:backend-1");
        assert_eq!(rows[1]["domain"], "domain-2");
        assert_eq!(rows[1]["summary"], "domain-2 and domain-1 failed");
        assert_eq!(rows[2]["id"], "database-write", "other IDs are kept");
        assert_eq!(
            value["runs"][0]["target"],
            json!({"domain":"domain-1","backendId":"backend-1"}),
        );
        assert_eq!(value["selectedRun"]["results"][0]["backendId"], "backend-2");
        assert_eq!(value["note"], "domain-3 appears");
    }
    #[test]
    fn another_session_cannot_observe_or_cancel_job() {
        let mut owner = AdminCtx::all_capabilities("owner");
        owner.session_hash = uuid::Uuid::new_v4().to_string();
        let mut other = AdminCtx::all_capabilities("owner");
        other.session_hash = uuid::Uuid::new_v4().to_string();
        let id = uuid::Uuid::new_v4().to_string();
        let job = Arc::new(Job {
            owner: owner.session_hash.clone(),
            target: None,
            created: Instant::now(),
            cancelled: AtomicBool::new(false),
            wake: Notify::new(),
            snapshot: Mutex::new(json!({})),
        });
        jobs().lock().unwrap().insert(id.clone(), job);
        assert!(owned(&id, &owner).is_ok());
        assert!(owned(&id, &other).is_err());
        jobs().lock().unwrap().remove(&id);
    }

    #[test]
    fn only_the_same_saved_backend_selection_joins_a_running_job() {
        let selection = DiagnosticRunTarget {
            domain: "example.test".into(),
            backend_id: "primary".into(),
        };
        let job = Arc::new(Job {
            owner: "owner".into(),
            target: Some(selection.clone()),
            created: Instant::now(),
            cancelled: AtomicBool::new(false),
            wake: Notify::new(),
            snapshot: Mutex::new(json!({"run":{"id":"job","status":"running"}})),
        });
        let all = HashMap::from([("job".into(), job)]);
        assert_eq!(
            running_for(&all, "owner", Some(&selection))
                .unwrap()
                .unwrap()["deduplicated"],
            true,
        );
        assert!(running_for(&all, "owner", None).is_err());
        let other = DiagnosticRunTarget {
            backend_id: "backup".into(),
            ..selection
        };
        assert!(running_for(&all, "owner", Some(&other)).is_err());
        assert!(
            running_for(&all, "other-session", Some(&other))
                .unwrap()
                .is_none()
        );
    }
}
