//! Persistent, atomic quota admission. Provider quotas and user quotas both apply.
//! Five-hour buckets are epoch aligned; weeks start Monday 00:00 UTC. These are
//! Mailwoman budgets, separate from an upstream subscription's rolling allowance.
use crate::AppState;
use async_trait::async_trait;
use futures_util::StreamExt;
use mw_assist::profiles::UsageLimits;
use mw_assist::{AssistError, ChatPayload, ChatStream, EndpointAdapter, StreamChunk};
use mw_store::Store;
use serde_json::{Value, json};
use std::sync::Arc;

const METRICS: [&str; 5] = [
    "assist.requests.minute",
    "assist.requests.fivehour",
    "assist.requests.week",
    "assist.tokens.fivehour",
    "assist.tokens.week",
];
fn limits(v: &UsageLimits) -> [u64; 5] {
    [
        v.requests_per_minute,
        v.requests_per5h,
        v.requests_per_week,
        v.tokens_per5h,
        v.tokens_per_week,
    ]
}
fn unavailable(_: mw_store::StoreError) -> AssistError {
    AssistError::Endpoint("assistant budgets unavailable".into())
}
pub(crate) async fn user_limits(
    state: &AppState,
    session: &mw_store::Session,
) -> Result<UsageLimits, AssistError> {
    let value = crate::settings_routes::effective_for_session(state, session, "assistant.limits")
        .await
        .map_err(unavailable)?
        .map(|v| v.value)
        .unwrap_or(json!({}));
    let limits: UsageLimits = serde_json::from_value(value).map_err(|_| AssistError::Disabled)?;
    limits.validate().map_err(|_| AssistError::Disabled)?;
    Ok(limits)
}
#[derive(Clone)]
struct Quota {
    address: String,
    limits: UsageLimits,
}
#[derive(Clone)]
struct Held {
    address: String,
    metric: &'static str,
    period: i64,
    amount: i64,
}
struct BudgetAdapter {
    inner: Arc<dyn EndpointAdapter>,
    store: Store,
    quotas: Vec<Quota>,
    max_output: u32,
}
pub(crate) async fn wrap(
    state: &AppState,
    session: &mw_store::Session,
    profile: Option<(&str, UsageLimits)>,
    inner: Arc<dyn EndpointAdapter>,
) -> Result<Arc<dyn EndpointAdapter>, AssistError> {
    let subject = crate::settings_routes::UserSubject::resolved(&state.store, session)
        .await
        .map_err(unavailable)?;
    let user = user_limits(state, session).await?;
    let mut max_output = user
        .max_output_tokens
        .min(inner.hard_output_limit().unwrap_or(u32::MAX));
    let mut quotas = vec![Quota {
        address: format!("assist-user:{}", subject.account_id),
        limits: user,
    }];
    if let Some((id, policy)) = profile {
        max_output = max_output.min(policy.max_output_tokens);
        quotas.push(Quota {
            address: format!("assist-profile:{id}"),
            limits: policy,
        });
    }
    Ok(Arc::new(BudgetAdapter {
        inner,
        store: state.store.clone(),
        quotas,
        max_output,
    }))
}
/// Native search uses a single deployment embedding model. Its authenticated
/// engine account still pays the same user quota, without charging an unrelated
/// assigned chat/subscription profile or mixing embedding vector spaces.
pub(crate) async fn wrap_engine_account(
    store: &Store,
    account_id: &str,
    inner: Arc<dyn EndpointAdapter>,
) -> Result<Arc<dyn EndpointAdapter>, AssistError> {
    if store
        .native_personal_subject(account_id)
        .await
        .map_err(unavailable)?
        .is_none()
    {
        return Err(AssistError::Disabled);
    }
    let account = store.get_account(account_id).await.map_err(unavailable)?;
    let address = account.username.trim().to_ascii_lowercase();
    let domain = address
        .rsplit_once('@')
        .map(|(_, domain)| domain)
        .unwrap_or("");
    let raw = mw_store::settings_policy::SettingSubject {
        personal_owner: None,
        domain,
        account_id,
        address: &address,
    };
    let subject = store
        .canonical_setting_subject(&raw)
        .await
        .map_err(unavailable)?;
    let value =
        crate::settings_registry::effective_for(store, "assistant.limits", &subject.as_subject())
            .await
            .map_err(unavailable)?
            .map(|v| v.value)
            .unwrap_or(json!({}));
    let policy: UsageLimits = serde_json::from_value(value).map_err(|_| AssistError::Disabled)?;
    policy.validate().map_err(|_| AssistError::Disabled)?;
    Ok(Arc::new(BudgetAdapter {
        inner,
        store: store.clone(),
        max_output: policy.max_output_tokens,
        quotas: vec![Quota {
            address: format!("assist-user:{}", subject.account_id),
            limits: policy,
        }],
    }))
}
async fn release(store: &Store, held: &[Held]) {
    for h in held {
        let _ = store
            .usage_release(&h.address, h.metric, h.period, h.amount)
            .await;
    }
}
#[async_trait]
impl EndpointAdapter for BudgetAdapter {
    fn hard_output_limit(&self) -> Option<u32> {
        self.inner
            .hard_output_limit()
            .map(|cap| cap.min(self.max_output))
    }
    async fn chat(&self, payload: &ChatPayload) -> mw_assist::Result<ChatStream> {
        let now = chrono::Utc::now().timestamp();
        // UTF-8 bytes plus framing is a conservative fallback where a provider does
        // not report usage. Reserve the planned reply budget before invoking, refund known unused
        // tokens at successful EOF, and retain reservations on cancellation/failure.
        let input = payload
            .prompt
            .len()
            .saturating_add(payload.system.as_ref().map_or(0, String::len))
            .saturating_add(4096) as u64;
        let reply_budget = payload
            .max_output_tokens
            .unwrap_or(self.max_output)
            .min(self.max_output);
        let reserved = input
            .saturating_add(u64::from(reply_budget))
            .min(i64::MAX as u64) as i64;
        let observer_owners =
            super::observability::owners(self.quotas.iter().map(|quota| quota.address.clone()));
        let mut held = Vec::new();
        for q in &self.quotas {
            for (index, metric) in METRICS.iter().enumerate() {
                let amount = if index < 3 { 1 } else { reserved };
                let period = mw_store::usage::period_of(metric, now);
                match self
                    .store
                    .usage_reserve(
                        &q.address,
                        "",
                        metric,
                        period,
                        amount,
                        limits(&q.limits)[index] as i64,
                    )
                    .await
                {
                    Ok(Some(_)) => held.push(Held {
                        address: q.address.clone(),
                        metric,
                        period,
                        amount,
                    }),
                    Ok(None) => {
                        release(&self.store, &held).await;
                        super::observability::blocked(&self.store, &observer_owners).await;
                        return Err(AssistError::RateLimited);
                    }
                    Err(e) => {
                        release(&self.store, &held).await;
                        return Err(unavailable(e));
                    }
                }
            }
        }
        let mut observation = super::observability::Observation::begin(
            &self.store,
            observer_owners,
            input,
            u64::from(reply_budget),
        )
        .await;
        let mut bounded = payload.clone();
        bounded.max_output_tokens = Some(reply_budget);
        let stream = match self.inner.chat(&bounded).await {
            Ok(s) => s,
            Err(e) => {
                let code = e.to_string();
                let no_generation = matches!(&e, AssistError::RateLimited)
                    || [
                        "egress-refused",
                        "unauthorized",
                        "not-found",
                        "rate-limited",
                        "rejected",
                    ]
                    .iter()
                    .any(|reason| code.contains(reason));
                if no_generation {
                    // Keep admitted attempts counted even if upstream refuses them.
                    // Only the known unused token reservation can be refunded.
                    let tokens: Vec<_> = held
                        .iter()
                        .filter(|hold| hold.metric.contains(".tokens."))
                        .cloned()
                        .collect();
                    release(&self.store, &tokens).await;
                }
                let usage = no_generation.then_some(0);
                observation.finish("errors", usage, usage).await;
                return Err(e);
            }
        };
        let store = self.store.clone();
        let state = (
            stream,
            store,
            held,
            None::<u64>,
            None::<u64>,
            false,
            false,
            observation,
        );
        Ok(futures_util::stream::unfold(
            state,
            |(
                mut stream,
                store,
                held,
                mut input,
                mut output,
                mut saw_done,
                finished,
                mut observation,
            )| async move {
                if finished {
                    return None;
                }
                loop {
                    match stream.next().await {
                        Some(Ok(mut chunk)) => {
                            if let Some(usage) = &chunk.usage {
                                if let Some(value) = usage.input {
                                    input = Some(value);
                                }
                                if let Some(value) = usage.output {
                                    output = Some(value);
                                }
                            }
                            saw_done |= chunk.done;
                            chunk.done = false;
                            if !chunk.delta.is_empty() {
                                return Some((
                                    Ok(chunk),
                                    (
                                        stream,
                                        store,
                                        held,
                                        input,
                                        output,
                                        saw_done,
                                        false,
                                        observation,
                                    ),
                                ));
                            }
                        }
                        Some(Err(e)) => {
                            observation.finish("errors", input, output).await;
                            return Some((
                                Err(e),
                                (
                                    stream,
                                    store,
                                    held,
                                    input,
                                    output,
                                    saw_done,
                                    true,
                                    observation,
                                ),
                            ));
                        }
                        None => {
                            if !saw_done {
                                observation.finish("errors", input, output).await;
                                return Some((
                                    Err(AssistError::Endpoint("incomplete provider stream".into())),
                                    (
                                        stream,
                                        store,
                                        held,
                                        input,
                                        output,
                                        saw_done,
                                        true,
                                        observation,
                                    ),
                                ));
                            }
                            if let (Some(i), Some(o)) = (input, output) {
                                let actual = i.saturating_add(o).min(i64::MAX as u64) as i64;
                                for h in held.iter().filter(|h| h.metric.contains(".tokens.")) {
                                    if actual < h.amount {
                                        let _ = store
                                            .usage_release(
                                                &h.address,
                                                h.metric,
                                                h.period,
                                                h.amount - actual,
                                            )
                                            .await;
                                    } else if actual > h.amount {
                                        let _ = store
                                            .usage_reserve(
                                                &h.address,
                                                "",
                                                h.metric,
                                                h.period,
                                                actual - h.amount,
                                                0,
                                            )
                                            .await;
                                    }
                                }
                            }
                            observation.finish("completed", input, output).await;
                            return Some((
                                Ok(StreamChunk {
                                    delta: String::new(),
                                    done: true,
                                    usage: Some(mw_assist::TokenUsage { input, output }),
                                }),
                                (
                                    stream,
                                    store,
                                    held,
                                    input,
                                    output,
                                    saw_done,
                                    true,
                                    observation,
                                ),
                            ));
                        }
                    }
                }
            },
        )
        .boxed())
    }
    async fn embed(&self, input: &str) -> mw_assist::Result<Vec<f32>> {
        let now = chrono::Utc::now().timestamp();
        let tokens = input.len().saturating_add(64).min(i64::MAX as usize) as i64;
        let owners =
            super::observability::owners(self.quotas.iter().map(|quota| quota.address.clone()));
        let mut held = Vec::new();
        for quota in &self.quotas {
            for (index, metric) in METRICS.iter().enumerate() {
                let amount = if index < 3 { 1 } else { tokens };
                let period = mw_store::usage::period_of(metric, now);
                match self
                    .store
                    .usage_reserve(
                        &quota.address,
                        "",
                        metric,
                        period,
                        amount,
                        limits(&quota.limits)[index] as i64,
                    )
                    .await
                {
                    Ok(Some(_)) => held.push(Held {
                        address: quota.address.clone(),
                        metric,
                        period,
                        amount,
                    }),
                    Ok(None) => {
                        release(&self.store, &held).await;
                        super::observability::blocked(&self.store, &owners).await;
                        return Err(AssistError::RateLimited);
                    }
                    Err(error) => {
                        release(&self.store, &held).await;
                        return Err(unavailable(error));
                    }
                }
            }
        }
        let mut observation =
            super::observability::Observation::begin(&self.store, owners, tokens as u64, 0).await;
        let result = self.inner.embed(input).await;
        observation
            .finish(
                if result.is_ok() {
                    "completed"
                } else {
                    "errors"
                },
                None,
                Some(0),
            )
            .await;
        result
    }
    async fn transcribe(&self, audio: &[u8], mime: &str) -> mw_assist::Result<String> {
        let now = chrono::Utc::now().timestamp();
        let mut held = Vec::new();
        let observer_owners =
            super::observability::owners(self.quotas.iter().map(|quota| quota.address.clone()));
        for quota in &self.quotas {
            for (index, metric) in METRICS.iter().take(3).enumerate() {
                let period = mw_store::usage::period_of(metric, now);
                match self
                    .store
                    .usage_reserve(
                        &quota.address,
                        "",
                        metric,
                        period,
                        1,
                        limits(&quota.limits)[index] as i64,
                    )
                    .await
                {
                    Ok(Some(_)) => held.push(Held {
                        address: quota.address.clone(),
                        metric,
                        period,
                        amount: 1,
                    }),
                    Ok(None) => {
                        release(&self.store, &held).await;
                        super::observability::blocked(&self.store, &observer_owners).await;
                        return Err(AssistError::RateLimited);
                    }
                    Err(e) => {
                        release(&self.store, &held).await;
                        return Err(unavailable(e));
                    }
                }
            }
        }
        let mut observation =
            super::observability::Observation::begin(&self.store, observer_owners, 0, 0).await;
        let result = self.inner.transcribe(audio, mime).await;
        observation
            .finish(
                if result.is_ok() {
                    "completed"
                } else {
                    "errors"
                },
                Some(0),
                Some(0),
            )
            .await;
        result
    }
    fn host(&self) -> String {
        self.inner.host()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use mw_store::ServerKey;
    #[derive(Default)]
    struct Fixture {
        rejected: Option<Arc<std::sync::atomic::AtomicUsize>>,
    }
    #[async_trait]
    impl EndpointAdapter for Fixture {
        async fn chat(&self, _: &ChatPayload) -> mw_assist::Result<ChatStream> {
            if let Some(calls) = &self.rejected {
                calls.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
                return Err(AssistError::Endpoint("rate-limited".into()));
            }
            Ok(futures_util::stream::iter(vec![
                Ok(StreamChunk {
                    delta: "reply".into(),
                    done: false,
                    usage: Some(mw_assist::TokenUsage {
                        input: Some(10),
                        output: Some(2),
                    }),
                }),
                Ok(StreamChunk {
                    delta: String::new(),
                    done: true,
                    usage: None,
                }),
            ])
            .boxed())
        }
        async fn embed(&self, _: &str) -> mw_assist::Result<Vec<f32>> {
            Err(AssistError::Unimplemented)
        }
        async fn transcribe(&self, _: &[u8], _: &str) -> mw_assist::Result<String> {
            Ok("text".into())
        }
        fn host(&self) -> String {
            "fixture.test".into()
        }
    }
    fn payload() -> ChatPayload {
        ChatPayload {
            prompt: "hello".into(),
            system: None,
            max_output_tokens: None,
        }
    }
    fn adapter(store: &Store, user: &str, profile_limit: u64) -> BudgetAdapter {
        BudgetAdapter {
            store: store.clone(),
            inner: Arc::new(Fixture::default()),
            max_output: 16000,
            quotas: vec![
                Quota {
                    address: format!("user:{user}"),
                    limits: UsageLimits::default(),
                },
                Quota {
                    address: "profile:shared".into(),
                    limits: UsageLimits {
                        requests_per_minute: profile_limit,
                        ..Default::default()
                    },
                },
            ],
        }
    }

    #[tokio::test]
    async fn rejected_provider_attempts_count_but_unused_tokens_are_refunded() {
        use std::sync::atomic::{AtomicUsize, Ordering};
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let calls = Arc::new(AtomicUsize::new(0));
        let mut actor = adapter(&store, "rejected", 1);
        actor.inner = Arc::new(Fixture {
            rejected: Some(calls.clone()),
        });
        assert!(matches!(
            actor.chat(&payload()).await,
            Err(AssistError::Endpoint(_))
        ));
        assert!(matches!(
            actor.chat(&payload()).await,
            Err(AssistError::RateLimited)
        ));
        assert_eq!(calls.load(Ordering::SeqCst), 1);
        let now = chrono::Utc::now().timestamp();
        let day = now.div_euclid(86400);
        for metric in [
            "assist.obs.inputTokens",
            "assist.obs.outputTokens",
            "assist.obs.estimated",
        ] {
            assert_eq!(
                store
                    .usage_sum("user:rejected", metric, day, day)
                    .await
                    .unwrap(),
                0
            );
        }
        assert_eq!(
            store
                .usage_sum("user:rejected", "assist.obs.errors", day, day)
                .await
                .unwrap(),
            1
        );
        for (index, metric) in METRICS.iter().enumerate() {
            let period = mw_store::usage::period_of(metric, now);
            assert_eq!(
                store
                    .usage_sum("user:rejected", metric, period, period)
                    .await
                    .unwrap(),
                if index < 3 { 1 } else { 0 }
            );
        }
    }

    #[tokio::test]
    async fn caller_reply_limit_bounds_reserved_tokens() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let actor = adapter(&store, "bounded", 0);
        let mut request = payload();
        request.max_output_tokens = Some(17);
        let stream = actor.chat(&request).await.unwrap();
        let period = mw_store::usage::period_of(METRICS[3], chrono::Utc::now().timestamp());
        assert_eq!(
            store
                .usage_sum("user:bounded", METRICS[3], period, period)
                .await
                .unwrap(),
            5 + 4096 + 17
        );
        drop(stream);
    }
    #[tokio::test]
    async fn profile_pool_limits_different_users_and_rolls_back_partial_admission() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        for name in ["first", "second"] {
            let results = adapter(&store, name, 2)
                .chat(&payload())
                .await
                .unwrap()
                .collect::<Vec<_>>()
                .await;
            assert!(results.iter().all(Result::is_ok));
        }
        assert!(matches!(
            adapter(&store, "third", 2).chat(&payload()).await,
            Err(AssistError::RateLimited)
        ));
        let period = mw_store::usage::period_of(METRICS[0], chrono::Utc::now().timestamp());
        assert_eq!(
            store
                .usage_sum("profile:shared", METRICS[0], period, period)
                .await
                .unwrap(),
            2
        );
        assert_eq!(
            store
                .usage_sum("user:third", METRICS[0], period, period)
                .await
                .unwrap(),
            0
        );
    }
    #[tokio::test]
    async fn known_usage_refunds_unused_tokens_and_cancellation_retains_reservation() {
        let store = Store::open_in_memory(ServerKey::generate()).await.unwrap();
        let actor = adapter(&store, "first", 0);
        actor
            .chat(&payload())
            .await
            .unwrap()
            .collect::<Vec<_>>()
            .await;
        let period = mw_store::usage::period_of(METRICS[3], chrono::Utc::now().timestamp());
        assert_eq!(
            store
                .usage_sum("user:first", METRICS[3], period, period)
                .await
                .unwrap(),
            12
        );
        let stream = actor.chat(&payload()).await.unwrap();
        drop(stream);
        assert!(
            store
                .usage_sum("user:first", METRICS[3], period, period)
                .await
                .unwrap()
                > 16000
        );
    }
}
pub(crate) async fn status(
    state: &AppState,
    session: &mw_store::Session,
) -> Result<Value, AssistError> {
    let subject = crate::settings_routes::UserSubject::resolved(&state.store, session)
        .await
        .map_err(unavailable)?;
    let user = user_limits(state, session).await?;
    let now = chrono::Utc::now().timestamp();
    let mut rows = Vec::new();
    for (index, metric) in METRICS.iter().enumerate() {
        let period = mw_store::usage::period_of(metric, now);
        let used = state
            .store
            .usage_sum(
                &format!("assist-user:{}", subject.account_id),
                metric,
                period,
                period,
            )
            .await
            .map_err(unavailable)?;
        let (seconds, offset) = if metric.ends_with(".minute") {
            (60, 0)
        } else if metric.ends_with(".week") {
            (604800, 345600)
        } else {
            (18000, 0)
        };
        rows.push(json!({"metric":metric,"usedOrReserved":used,"limit":limits(&user)[index],"resetsAt":(period+1)*seconds+offset}));
    }
    Ok(
        json!({"profileId":super::assigned_id(state,session).await.map_err(|_|AssistError::Disabled)?,"limits":user,"windows":rows,"windowType":"fixed-utc","accounting":"provider-reported-or-estimated-reservation"}),
    )
}
