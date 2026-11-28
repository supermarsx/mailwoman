//! Content-free assistant metrics. No prompts, message IDs, bodies or credentials.
//! Totals and latency buckets persist in usage_counter; active gauges are local
//! to this process. Percentiles are histogram upper bounds, not raw samples.
use crate::AppState;
use mw_store::Store;
use serde_json::{Value, json};
use std::{
    collections::HashMap,
    sync::{Mutex, OnceLock},
    time::Instant,
};
const DAYS: i64 = 7;
const BUCKETS: [i64; 9] = [100, 500, 1000, 5000, 15000, 60000, 300000, 600000, i64::MAX];
static ACTIVE: OnceLock<Mutex<HashMap<String, u64>>> = OnceLock::new();
fn gauge(owners: &[String], add: bool) {
    let mut values = ACTIVE
        .get_or_init(Default::default)
        .lock()
        .unwrap_or_else(|p| p.into_inner());
    for owner in owners {
        if add {
            *values.entry(owner.clone()).or_default() += 1;
        } else if let Some(value) = values.get_mut(owner) {
            *value = value.saturating_sub(1);
            if *value == 0 {
                values.remove(owner);
            }
        }
    }
}
fn active(owner: &str) -> u64 {
    ACTIVE
        .get_or_init(Default::default)
        .lock()
        .unwrap_or_else(|p| p.into_inner())
        .get(owner)
        .copied()
        .unwrap_or(0)
}
pub(crate) fn owners(quotas: impl Iterator<Item = String>) -> Vec<String> {
    let mut owners = vec!["assist-obs-all".to_owned()];
    owners.extend(quotas.map(|value| value.replacen("assist-", "assist-obs-", 1)));
    owners.sort();
    owners.dedup();
    owners
}
pub(crate) async fn blocked(store: &Store, owners: &[String]) {
    let day = chrono::Utc::now().timestamp().div_euclid(86400);
    persist(
        store.clone(),
        owners
            .iter()
            .map(|owner| (owner.clone(), "assist.obs.blocked".to_owned(), day, 1))
            .collect(),
    )
    .await;
}
async fn persist(store: Store, rows: Vec<(String, String, i64, i64)>) {
    let task = tokio::spawn(async move {
        if store.usage_increment_batch(&rows).await.is_err() {
            tracing::warn!("assistant metric persistence unavailable");
        }
    });
    let _ = task.await;
}
async fn record(
    store: &Store,
    owners: &[String],
    day: i64,
    outcome: &str,
    latency: i64,
    input: u64,
    output: u64,
    estimated: bool,
) {
    let bucket = BUCKETS
        .iter()
        .copied()
        .find(|limit| latency <= *limit)
        .unwrap_or(i64::MAX);
    let mut rows = Vec::new();
    for owner in owners {
        for (key, amount) in [
            (outcome.to_owned(), 1),
            ("latencyMs".into(), latency),
            ("inputTokens".into(), input.min(i64::MAX as u64) as i64),
            ("outputTokens".into(), output.min(i64::MAX as u64) as i64),
            ("estimated".into(), i64::from(estimated)),
            (format!("latency{bucket}"), 1),
        ] {
            if amount > 0 {
                rows.push((owner.clone(), format!("assist.obs.{key}"), day, amount));
            }
        }
    }
    persist(store.clone(), rows).await;
}
pub(crate) struct Observation {
    store: Store,
    owners: Vec<String>,
    started: Instant,
    day: i64,
    input: u64,
    output: u64,
    finished: bool,
}
impl Observation {
    pub(crate) async fn begin(store: &Store, owners: Vec<String>, input: u64, output: u64) -> Self {
        let observation = Self {
            store: store.clone(),
            owners,
            started: Instant::now(),
            day: chrono::Utc::now().timestamp().div_euclid(86400),
            input,
            output,
            finished: false,
        };
        gauge(&observation.owners, true);
        let rows = observation
            .owners
            .iter()
            .map(|owner| {
                (
                    owner.clone(),
                    "assist.obs.requests".to_owned(),
                    observation.day,
                    1,
                )
            })
            .collect();
        persist(store.clone(), rows).await;
        observation
    }

    pub(crate) async fn finish(&mut self, outcome: &str, input: Option<u64>, output: Option<u64>) {
        if self.finished {
            return;
        }
        self.finished = true;
        gauge(&self.owners, false);
        record(
            &self.store,
            &self.owners,
            self.day,
            outcome,
            self.started.elapsed().as_millis().min(i64::MAX as u128) as i64,
            input.unwrap_or(self.input),
            output.unwrap_or(self.output),
            input.is_none() || output.is_none(),
        )
        .await;
    }
}
impl Drop for Observation {
    fn drop(&mut self) {
        if self.finished {
            return;
        }
        self.finished = true;
        gauge(&self.owners, false);
        let store = self.store.clone();
        let owners = self.owners.clone();
        let day = self.day;
        let input = self.input;
        let output = self.output;
        let latency = self.started.elapsed().as_millis().min(i64::MAX as u128) as i64;
        if let Ok(runtime) = tokio::runtime::Handle::try_current() {
            runtime.spawn(async move {
                record(
                    &store,
                    &owners,
                    day,
                    "cancelled",
                    latency,
                    input,
                    output,
                    true,
                )
                .await;
            });
        }
    }
}
async fn sum(
    store: &Store,
    owner: &str,
    key: &str,
    start: i64,
    end: i64,
) -> Result<i64, mw_store::StoreError> {
    store
        .usage_sum_saturating(owner, &format!("assist.obs.{key}"), start, end)
        .await
}
async fn summary(
    store: &Store,
    owner: &str,
    start: i64,
    end: i64,
) -> Result<Value, mw_store::StoreError> {
    let mut result = json!({"active":active(owner)});
    for key in [
        "requests",
        "completed",
        "errors",
        "cancelled",
        "blocked",
        "inputTokens",
        "outputTokens",
    ] {
        result[key] = json!(sum(store, owner, key, start, end).await?);
    }
    result["estimatedRequests"] = json!(sum(store, owner, "estimated", start, end).await?);
    let outcomes = i128::from(result["completed"].as_i64().unwrap_or(0))
        + i128::from(result["errors"].as_i64().unwrap_or(0))
        + i128::from(result["cancelled"].as_i64().unwrap_or(0));
    let latency = sum(store, owner, "latencyMs", start, end).await?;
    result["latencyMeanMs"] = json!(if outcomes > 0 {
        (i128::from(latency) / outcomes) as i64
    } else {
        0
    });
    let mut count = 0;
    let mut p50 = 0;
    let mut p95 = 0;
    for bucket in BUCKETS {
        count += i128::from(sum(store, owner, &format!("latency{bucket}"), start, end).await?);
        if p50 == 0 && outcomes > 0 && count * 100 >= outcomes * 50 {
            p50 = bucket;
        }
        if p95 == 0 && outcomes > 0 && count * 100 >= outcomes * 95 {
            p95 = bucket;
        }
    }
    result["latencyP50Ms"] = if p50 == i64::MAX {
        Value::Null
    } else {
        json!(p50)
    };
    result["latencyP95Ms"] = if p95 == i64::MAX {
        Value::Null
    } else {
        json!(p95)
    };
    Ok(result)
}
pub(crate) async fn report(
    state: &AppState,
    account: Option<&str>,
) -> Result<Value, mw_store::StoreError> {
    let end = chrono::Utc::now().timestamp().div_euclid(86400);
    let start = end - DAYS + 1;
    let owner = account
        .map(|id| format!("assist-obs-user:{id}"))
        .unwrap_or_else(|| "assist-obs-all".into());
    let mut series = Vec::new();
    for day in start..=end {
        let date = chrono::DateTime::from_timestamp(day * 86400, 0)
            .map(|v| v.format("%Y-%m-%d").to_string())
            .unwrap_or_default();
        let mut row = json!({"date":date});
        for key in ["requests", "errors", "inputTokens", "outputTokens"] {
            row[key] = json!(sum(&state.store, &owner, key, day, day).await?);
        }
        series.push(row);
    }
    let mut result = json!({"windowDays":DAYS,"activeScope":"this-process","percentiles":"histogram-upper-bounds","summary":summary(&state.store,&owner,start,end).await?,"series":series});
    if account.is_none() {
        let profiles = state.store.list_assist_profiles().await?;
        let mut rows = Vec::new();
        for (address, _) in state
            .store
            .usage_top_prefix("assist-obs-profile:", "assist.obs.requests", start, end, 20)
            .await?
        {
            let id = address.strip_prefix("assist-obs-profile:").unwrap_or("");
            let profile = profiles.iter().find(|profile| profile.id == id);
            rows.push(json!({"id":id,"name":profile.map(|p|p.name.as_str()).unwrap_or(id),"provider":profile.map(|p|p.preset.as_str()).unwrap_or("removed"),"summary":summary(&state.store,&address,start,end).await?}));
        }
        result["profiles"] = json!(rows);
        let mut users = Vec::new();
        for (address, _) in state
            .store
            .usage_top_prefix("assist-obs-user:", "assist.obs.requests", start, end, 20)
            .await?
        {
            users.push(json!({"id":address.strip_prefix("assist-obs-user:").unwrap_or(""),"summary":summary(&state.store,&address,start,end).await?}));
        }
        result["users"] = json!(users);
    }
    Ok(result)
}

#[cfg(test)]
mod tests {
    use super::*;
    async fn store() -> Store {
        Store::open_in_memory(mw_store::ServerKey::generate())
            .await
            .unwrap()
    }

    #[tokio::test]
    async fn observations_persist_once_in_user_profile_and_global_scopes() {
        let store = store().await;
        let scopes = owners(
            [
                "assist-user:metrics-alice".into(),
                "assist-profile:metrics-shared".into(),
                "assist-user:metrics-alice".into(),
            ]
            .into_iter(),
        );
        assert_eq!(scopes.len(), 3);
        let mut observation = Observation::begin(&store, scopes.clone(), 100, 200).await;
        for owner in &scopes {
            if owner != "assist-obs-all" {
                assert_eq!(active(owner), 1);
            }
        }
        observation.finish("completed", Some(11), Some(7)).await;
        observation.finish("errors", None, None).await;
        for owner in &scopes {
            let summary = summary(&store, owner, observation.day, observation.day)
                .await
                .unwrap();
            assert_eq!(summary["requests"], 1);
            assert_eq!(summary["completed"], 1);
            assert_eq!(summary["errors"], 0);
            assert_eq!(summary["inputTokens"], 11);
            assert_eq!(summary["outputTokens"], 7);
            assert_eq!(summary["estimatedRequests"], 0);
            if owner != "assist-obs-all" {
                assert_eq!(active(owner), 0);
            }
        }
        assert_eq!(
            summary(
                &store,
                "assist-obs-user:metrics-bob",
                observation.day,
                observation.day
            )
            .await
            .unwrap()["requests"],
            0
        );
    }

    #[tokio::test]
    async fn dropped_observation_releases_gauge_and_persists_estimated_cancellation() {
        let store = store().await;
        let owner = "assist-obs-user:metrics-cancelled".to_owned();
        let observation = Observation::begin(&store, vec![owner.clone()], 31, 41).await;
        let day = observation.day;
        assert_eq!(active(&owner), 1);
        drop(observation);
        assert_eq!(active(&owner), 0);
        tokio::time::timeout(std::time::Duration::from_secs(5), async {
            loop {
                if sum(&store, &owner, "cancelled", day, day).await.unwrap() == 1 {
                    break;
                }
                tokio::task::yield_now().await;
            }
        })
        .await
        .unwrap();
        let summary = summary(&store, &owner, day, day).await.unwrap();
        assert_eq!(summary["inputTokens"], 31);
        assert_eq!(summary["outputTokens"], 41);
        assert_eq!(summary["estimatedRequests"], 1);
    }

    #[tokio::test]
    async fn histogram_bounds_and_large_counts_do_not_overflow() {
        let store = store().await;
        let owner = "assist-obs-user:metrics-overflow";
        let day = 42;
        store
            .usage_increment_batch(&[
                (owner.into(), "assist.obs.completed".into(), day, i64::MAX),
                (owner.into(), "assist.obs.errors".into(), day, 1),
                (owner.into(), "assist.obs.latency100".into(), day, i64::MAX),
            ])
            .await
            .unwrap();
        let summary = summary(&store, owner, day, day).await.unwrap();
        assert_eq!(summary["latencyP50Ms"], 100);
        assert_eq!(summary["latencyP95Ms"], 100);
        let tail = "assist-obs-user:metrics-tail";
        record(
            &store,
            &[tail.into()],
            day,
            "completed",
            600001,
            0,
            0,
            false,
        )
        .await;
        let summary = super::summary(&store, tail, day, day).await.unwrap();
        assert!(summary["latencyP50Ms"].is_null());
        assert!(summary["latencyP95Ms"].is_null());
        assert_eq!(summary["latencyMeanMs"], 600001);
    }
}
