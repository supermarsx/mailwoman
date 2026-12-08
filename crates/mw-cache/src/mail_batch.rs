//! Bounded cache-only mail probes. Authoritative ownership/revisions stay with
//! the caller; these APIs never load or persist durable Store cache entries.
use super::*;

pub const MAX_MAIL_BATCH_KEYS: usize = 64;
const MAX_MAIL_BATCH_KEY_BYTES: usize = 64 * 1024;
const MAX_MAIL_BATCH_BYTES: usize = 8 * 1024 * 1024;
const MAX_REDIS_PIPELINE_KEYS: usize = 8;
const SEALED_VALUE_OVERHEAD: usize = 44;

impl Cache {
    /// Probe already validated mail namespaces, positionally. Missing values
    /// are not cached. Redis probes pipeline byte-limited reads for memory misses.
    pub async fn probe_mail_bytes_batch(
        &self,
        class: CacheClass,
        keys: &[String],
        account: AccountPosture,
        max_value_bytes: usize,
    ) -> CacheResult<PlaintextDerived<Vec<Option<Vec<u8>>>>> {
        if keys.len() > MAX_MAIL_BATCH_KEYS
            || keys.iter().any(|key| key.len() > 4096)
            || keys.iter().map(String::len).sum::<usize>() > MAX_MAIL_BATCH_KEY_BYTES
            || max_value_bytes == 0
            || max_value_bytes > MAIL_ENTRY_BYTES
        {
            return Err(CacheError::Store("mail probe batch limit exceeded".into()));
        }
        let mut output = vec![None; keys.len()];
        let Some((memory, redis, ttl)) = self.mail_placement(class, account) else {
            return Ok(PlaintextDerived(output));
        };
        let mut bytes = 0usize;
        let mut redis_misses = Vec::new();
        for (position, key) in keys.iter().enumerate() {
            let nk = namespaced(class, key);
            if memory
                && let Some(entry) = self.inner.memory_get(crate::Layer::Mail, &nk).await
                && entry.bytes.len() <= max_value_bytes
            {
                bytes += entry.bytes.len();
                if bytes > MAX_MAIL_BATCH_BYTES {
                    return Err(CacheError::Store("mail probe byte budget exceeded".into()));
                }
                output[position] = Some((*entry.bytes).clone());
            } else if redis {
                redis_misses.push((position, nk));
            }
        }
        if let Some(client) = self.inner.redis.as_ref() {
            let max_sealed = max_value_bytes + SEALED_VALUE_OVERHEAD;
            // GETRANGE includes its end offset. One extra byte distinguishes an
            // oversized value from a complete, maximum-sized envelope.
            let keys_per_pipeline = redis_pipeline_keys(max_sealed + 1);
            for chunk in redis_misses.chunks(keys_per_pipeline) {
                let result = async {
                    let pipeline = client.pipeline();
                    for (_, key) in chunk {
                        pipeline
                            .getrange::<(), _>(key.as_str(), 0, max_sealed)
                            .await?;
                    }
                    Ok::<_, FredError>(pipeline.try_all::<Bytes>().await)
                }
                .await;
                let replies = match result {
                    Ok(replies) => replies,
                    Err(error) => {
                        self.note_redis_down(&error);
                        continue;
                    }
                };
                for ((position, key), reply) in chunk.iter().zip(replies) {
                    let sealed = match reply {
                        Ok(sealed) => sealed,
                        Err(error) => {
                            self.note_redis_down(&error);
                            continue;
                        }
                    };
                    if sealed.is_empty() || sealed.len() > max_sealed {
                        continue;
                    }
                    let Some(opened) = self.open_mail_value(key, &sealed) else {
                        continue;
                    };
                    bytes += opened.len();
                    if bytes > MAX_MAIL_BATCH_BYTES {
                        return Err(CacheError::Store("mail probe byte budget exceeded".into()));
                    }
                    if memory {
                        self.mail_put(key, opened.clone(), ttl).await;
                    }
                    output[*position] = Some(opened);
                }
            }
        }
        Ok(PlaintextDerived(output))
    }

    /// Populate only configured ephemeral mail tiers after the caller has
    /// validated every source witness. Request-only legacy fallbacks must not
    /// be passed here. Zero-access remains structurally excluded.
    pub async fn insert_mail_bytes(
        &self,
        class: CacheClass,
        key: &str,
        account: AccountPosture,
        value: PlaintextDerived<&[u8]>,
        max_value_bytes: usize,
    ) -> CacheResult<()> {
        self.insert_mail_bytes_batch(class, account, &[(key, value)], max_value_bytes)
            .await
    }

    /// Populate validated projections in bounded batches.
    pub async fn insert_mail_bytes_batch(
        &self,
        class: CacheClass,
        account: AccountPosture,
        entries: &[(&str, PlaintextDerived<&[u8]>)],
        max_value_bytes: usize,
    ) -> CacheResult<()> {
        if entries.len() > MAX_MAIL_BATCH_KEYS
            || entries.iter().any(|(key, _)| key.len() > 4096)
            || entries.iter().map(|(key, _)| key.len()).sum::<usize>() > MAX_MAIL_BATCH_KEY_BYTES
            || max_value_bytes == 0
            || max_value_bytes > MAIL_ENTRY_BYTES
        {
            return Err(CacheError::Store("mail insertion limit exceeded".into()));
        }
        let Some((memory, redis, ttl)) = self.mail_placement(class, account) else {
            return Ok(());
        };
        let client = self.inner.redis.as_ref().filter(|_| redis);
        for chunk in entries.chunks(redis_pipeline_keys(max_value_bytes + SEALED_VALUE_OVERHEAD)) {
            let pipeline = client.map(|client| client.pipeline());
            let mut queued = false;
            for (key, value) in chunk {
                if value.0.len() > max_value_bytes {
                    continue;
                }
                let nk = namespaced(class, key);
                if memory {
                    self.mail_put(&nk, value.0.to_vec(), ttl).await;
                }
                if let Some(pipeline) = &pipeline
                    && let Some(sealed) = self.seal_mail_value(&nk, value.0)
                {
                    match pipeline
                        .set::<(), _, _>(
                            nk.as_str(),
                            sealed,
                            Some(Expiration::EX(ttl as i64)),
                            None,
                            false,
                        )
                        .await
                    {
                        Ok(()) => queued = true,
                        Err(error) => self.note_redis_down(&error),
                    }
                }
            }
            if queued && let Some(pipeline) = pipeline {
                for error in pipeline
                    .try_all::<()>()
                    .await
                    .into_iter()
                    .filter_map(Result::err)
                {
                    self.note_redis_down(&error);
                }
            }
        }
        Ok(())
    }

    pub(super) fn mail_placement(
        &self,
        class: CacheClass,
        account: AccountPosture,
    ) -> Option<(bool, bool, u64)> {
        if account.is_zero_access()
            || !matches!(class, CacheClass::HeaderWindows | CacheClass::MessageBodies)
        {
            return None;
        }
        let policy = self.policy(class);
        let memory = policy.has(CacheLayer::Memory);
        let redis = policy.has(CacheLayer::Redis) && self.inner.store.is_some();
        let ttl = if policy.ttl_secs == 0 {
            300
        } else {
            policy.ttl_secs.min(3600)
        };
        (memory || redis).then_some((memory, redis, ttl))
    }
}

fn redis_pipeline_keys(max_payload_bytes: usize) -> usize {
    (MAX_MAIL_BATCH_BYTES / max_payload_bytes).clamp(1, MAX_REDIS_PIPELINE_KEYS)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn probes_keep_order_duplicates_limits_and_existing_scalar_compatibility() {
        let cache = Cache::default();
        cache
            .get_mail_bytes(
                CacheClass::HeaderWindows,
                "first",
                AccountPosture::Standard,
                || async { Ok(Some(b"one".to_vec())) },
            )
            .await
            .unwrap();
        cache
            .insert_mail_bytes(
                CacheClass::HeaderWindows,
                "second",
                AccountPosture::Standard,
                PlaintextDerived::new(b"two".as_slice()),
                128,
            )
            .await
            .unwrap();
        let keys = ["second", "missing", "first", "second"].map(String::from);
        assert_eq!(
            cache
                .probe_mail_bytes_batch(
                    CacheClass::HeaderWindows,
                    &keys,
                    AccountPosture::Standard,
                    128
                )
                .await
                .unwrap()
                .into_inner(),
            vec![
                Some(b"two".to_vec()),
                None,
                Some(b"one".to_vec()),
                Some(b"two".to_vec())
            ]
        );
        let scalar = cache
            .get_mail_bytes(
                CacheClass::HeaderWindows,
                "second",
                AccountPosture::Standard,
                || async { panic!("batch insertion must share the existing scalar namespace") },
            )
            .await
            .unwrap();
        assert_eq!(scalar.into_inner(), Some(b"two".to_vec()));
        assert!(
            cache
                .probe_mail_bytes_batch(
                    CacheClass::HeaderWindows,
                    &vec!["x".into(); 65],
                    AccountPosture::Standard,
                    128
                )
                .await
                .is_err()
        );
        assert!(
            cache
                .probe_mail_bytes_batch(
                    CacheClass::HeaderWindows,
                    &["x".repeat(4097)],
                    AccountPosture::Standard,
                    128
                )
                .await
                .is_err()
        );
        assert_eq!(
            cache
                .probe_mail_bytes_batch(
                    CacheClass::HeaderWindows,
                    &["first".into()],
                    AccountPosture::Standard,
                    2
                )
                .await
                .unwrap()
                .into_inner(),
            vec![None]
        );
    }

    #[tokio::test]
    async fn probes_and_insertion_obey_zero_access_disabled_classes_and_store_exclusion() {
        let store = Store::open_in_memory(mw_store::ServerKey::generate())
            .await
            .unwrap();
        let cache = Cache::with_store(ScopeMatrix::spec_defaults(), store.clone());
        for (class, posture) in [
            (CacheClass::HeaderWindows, AccountPosture::ZeroAccess),
            (CacheClass::Sessions, AccountPosture::Standard),
        ] {
            cache
                .insert_mail_bytes(
                    class,
                    "excluded",
                    posture,
                    PlaintextDerived::new(b"secret".as_slice()),
                    128,
                )
                .await
                .unwrap();
            assert!(!cache.memory_contains(class, "excluded"));
            assert_eq!(
                cache
                    .probe_mail_bytes_batch(class, &["excluded".into()], posture, 128)
                    .await
                    .unwrap()
                    .into_inner(),
                vec![None]
            );
        }
        cache.apply_override(ClassPolicy {
            class: CacheClass::HeaderWindows,
            layers: vec![CacheLayer::Store],
            ttl_secs: 300,
        });
        cache
            .insert_mail_bytes(
                CacheClass::HeaderWindows,
                "disabled",
                AccountPosture::Standard,
                PlaintextDerived::new(b"value".as_slice()),
                128,
            )
            .await
            .unwrap();
        assert!(!cache.memory_contains(CacheClass::HeaderWindows, "disabled"));
        assert!(
            store
                .get_setting(&store_key(&namespaced(
                    CacheClass::HeaderWindows,
                    "disabled"
                )))
                .await
                .unwrap()
                .is_none()
        );
    }

    #[tokio::test]
    async fn batch_insert_preserves_configured_ttl_and_rejects_oversized_values() {
        let cache = Cache::default();
        cache.apply_override(ClassPolicy {
            class: CacheClass::HeaderWindows,
            layers: vec![CacheLayer::Memory],
            ttl_secs: 1,
        });
        cache
            .insert_mail_bytes(
                CacheClass::HeaderWindows,
                "short",
                AccountPosture::Standard,
                PlaintextDerived::new(b"value".as_slice()),
                128,
            )
            .await
            .unwrap();
        cache
            .insert_mail_bytes(
                CacheClass::HeaderWindows,
                "large",
                AccountPosture::Standard,
                PlaintextDerived::new(b"too-large".as_slice()),
                2,
            )
            .await
            .unwrap();
        assert!(!cache.memory_contains(CacheClass::HeaderWindows, "large"));
        assert!(
            cache
                .probe_mail_bytes_batch(
                    CacheClass::HeaderWindows,
                    &["short".into()],
                    AccountPosture::Standard,
                    128
                )
                .await
                .unwrap()
                .into_inner()[0]
                .is_some()
        );
        tokio::time::sleep(Duration::from_millis(1100)).await;
        assert!(
            cache
                .probe_mail_bytes_batch(
                    CacheClass::HeaderWindows,
                    &["short".into()],
                    AccountPosture::Standard,
                    128
                )
                .await
                .unwrap()
                .into_inner()[0]
                .is_none()
        );
    }

    #[tokio::test]
    async fn batch_probe_rejects_total_bytes_before_cloning_a_second_large_entry() {
        let cache = Cache::default();
        let bytes = vec![1u8; MAIL_ENTRY_BYTES];
        for key in ["large-one", "large-two"] {
            cache
                .insert_mail_bytes(
                    CacheClass::MessageBodies,
                    key,
                    AccountPosture::Standard,
                    PlaintextDerived::new(bytes.as_slice()),
                    MAIL_ENTRY_BYTES,
                )
                .await
                .unwrap();
        }
        // MessageBodies is Store-only by default; enable memory explicitly,
        // then populate through the same policy-gated path.
        cache.apply_override(ClassPolicy {
            class: CacheClass::MessageBodies,
            layers: vec![CacheLayer::Memory],
            ttl_secs: 300,
        });
        for key in ["large-one", "large-two"] {
            cache
                .insert_mail_bytes(
                    CacheClass::MessageBodies,
                    key,
                    AccountPosture::Standard,
                    PlaintextDerived::new(bytes.as_slice()),
                    MAIL_ENTRY_BYTES,
                )
                .await
                .unwrap();
        }
        assert!(
            cache
                .probe_mail_bytes_batch(
                    CacheClass::MessageBodies,
                    &["large-one".into(), "large-two".into()],
                    AccountPosture::Standard,
                    MAIL_ENTRY_BYTES
                )
                .await
                .is_err()
        );
    }

    /// A real remote cache is required: an ignored test invoked explicitly
    /// without its private fixture URL must fail rather than report a skip.
    #[tokio::test]
    #[ignore = "requires owned Redis/Valkey fixture via MW_TEST_REDIS_URL"]
    async fn live_mail_batch_roundtrip_is_encrypted_scoped_and_expiring() {
        let url = std::env::var("MW_TEST_REDIS_URL")
            .expect("MW_TEST_REDIS_URL must name the owned live fixture");
        let store = Store::open_in_memory(mw_store::ServerKey::generate())
            .await
            .unwrap();
        let mut matrix = ScopeMatrix::spec_defaults();
        matrix.apply_override(ClassPolicy {
            class: CacheClass::HeaderWindows,
            // No memory: the second instance must actually read Redis.
            // Store here must never activate durable mail-cache fallback.
            layers: vec![CacheLayer::Redis, CacheLayer::Store],
            ttl_secs: 30,
        });
        let config = CacheConfig {
            matrix,
            redis_url: Some(url),
            ..Default::default()
        };
        let first = Cache::connect(config.clone(), Some(store.clone())).await;
        let second = Cache::connect(config.clone(), Some(store.clone())).await;
        assert!(first.inner.redis.is_some(), "live fixture unavailable");
        assert!(second.inner.redis.is_some(), "live fixture unavailable");
        let suffix = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let key = format!("batch-live-{}-{suffix}", std::process::id());
        let denied_key = format!("{key}-denied");
        let plaintext = b"private account-bound header metadata";
        first
            .insert_mail_bytes(
                CacheClass::HeaderWindows,
                &key,
                AccountPosture::Standard,
                PlaintextDerived::new(plaintext.as_slice()),
                128,
            )
            .await
            .unwrap();
        assert!(!first.memory_contains(CacheClass::HeaderWindows, &key));
        let namespace = namespaced(CacheClass::HeaderWindows, &key);
        let raw = first
            .inner
            .redis
            .as_ref()
            .unwrap()
            .get::<Option<Bytes>, _>(&namespace)
            .await
            .unwrap()
            .unwrap();
        assert!(raw.starts_with(b"MWB1"));
        assert!(
            !raw.windows(plaintext.len())
                .any(|window| window == plaintext)
        );
        assert_eq!(
            second
                .probe_mail_bytes_batch(
                    CacheClass::HeaderWindows,
                    &[key.clone(), denied_key.clone()],
                    AccountPosture::Standard,
                    128,
                )
                .await
                .unwrap()
                .into_inner(),
            vec![Some(plaintext.to_vec()), None]
        );
        // A different Store encryption key cannot authenticate the same Redis
        // entry; corrupt/foreign sealed values remain ordinary misses.
        let foreign = Cache::connect(
            config,
            Some(
                Store::open_in_memory(mw_store::ServerKey::generate())
                    .await
                    .unwrap(),
            ),
        )
        .await;
        assert!(foreign.inner.redis.is_some(), "live fixture unavailable");
        assert_eq!(
            foreign
                .probe_mail_bytes_batch(
                    CacheClass::HeaderWindows,
                    std::slice::from_ref(&key),
                    AccountPosture::Standard,
                    128,
                )
                .await
                .unwrap()
                .into_inner(),
            vec![None]
        );
        assert_eq!(
            second
                .probe_mail_bytes_batch(
                    CacheClass::HeaderWindows,
                    std::slice::from_ref(&key),
                    AccountPosture::ZeroAccess,
                    128,
                )
                .await
                .unwrap()
                .into_inner(),
            vec![None]
        );
        second
            .insert_mail_bytes(
                CacheClass::HeaderWindows,
                &denied_key,
                AccountPosture::ZeroAccess,
                PlaintextDerived::new(plaintext.as_slice()),
                128,
            )
            .await
            .unwrap();
        assert!(
            first
                .inner
                .redis
                .as_ref()
                .unwrap()
                .get::<Option<Bytes>, _>(namespaced(CacheClass::HeaderWindows, &denied_key))
                .await
                .unwrap()
                .is_none()
        );
        assert_eq!(
            second
                .probe_mail_bytes_batch(
                    CacheClass::HeaderWindows,
                    std::slice::from_ref(&key),
                    AccountPosture::Standard,
                    2,
                )
                .await
                .unwrap()
                .into_inner(),
            vec![None]
        );
        second.apply_override(ClassPolicy {
            class: CacheClass::HeaderWindows,
            layers: vec![CacheLayer::Store],
            ttl_secs: 1,
        });
        assert_eq!(
            second
                .probe_mail_bytes_batch(
                    CacheClass::HeaderWindows,
                    std::slice::from_ref(&key),
                    AccountPosture::Standard,
                    128,
                )
                .await
                .unwrap()
                .into_inner(),
            vec![None]
        );
        second
            .insert_mail_bytes(
                CacheClass::HeaderWindows,
                &denied_key,
                AccountPosture::Standard,
                PlaintextDerived::new(plaintext.as_slice()),
                128,
            )
            .await
            .unwrap();
        for item in [&key, &denied_key] {
            assert!(
                store
                    .get_setting(&store_key(&namespaced(CacheClass::HeaderWindows, item,)))
                    .await
                    .unwrap()
                    .is_none()
            );
        }
        assert!(
            first
                .inner
                .redis
                .as_ref()
                .unwrap()
                .get::<Option<Bytes>, _>(namespaced(CacheClass::HeaderWindows, &denied_key))
                .await
                .unwrap()
                .is_none()
        );
        // Start a distinct short lifetime after all key-isolation checks;
        // fixture startup/schema creation must not consume the TTL assertion.
        first.apply_override(ClassPolicy {
            class: CacheClass::HeaderWindows,
            layers: vec![CacheLayer::Redis],
            ttl_secs: 1,
        });
        first
            .insert_mail_bytes(
                CacheClass::HeaderWindows,
                &key,
                AccountPosture::Standard,
                PlaintextDerived::new(plaintext.as_slice()),
                128,
            )
            .await
            .unwrap();
        let remote = first.inner.redis.as_ref().unwrap();
        let initial_pttl = remote.pttl::<i64, _>(&namespace).await.unwrap();
        assert!(
            initial_pttl > 0 && initial_pttl <= 1000,
            "configured one-second TTL was not applied: PTTL={initial_pttl}ms"
        );
        // Expiry belongs to Valkey's clock, not the Windows host timer. Prove
        // its actual expiry within a bounded deadline rather than assuming a
        // host sleep advances a Docker VM clock by precisely the same amount.
        tokio::time::timeout(Duration::from_secs(5), async {
            loop {
                let remaining = remote.pttl::<i64, _>(&namespace).await.unwrap();
                if remaining == -2 {
                    break;
                }
                assert!(
                    (0..=1000).contains(&remaining),
                    "remote TTL disappeared or increased unexpectedly: PTTL={remaining}ms"
                );
                tokio::time::sleep(Duration::from_millis(50)).await;
            }
        })
        .await
        .expect("Valkey did not expire the confirmed one-second entry within five seconds");
        assert_eq!(
            first
                .probe_mail_bytes_batch(
                    CacheClass::HeaderWindows,
                    std::slice::from_ref(&key),
                    AccountPosture::Standard,
                    128,
                )
                .await
                .unwrap()
                .into_inner(),
            vec![None]
        );
        assert!(
            first
                .inner
                .redis
                .as_ref()
                .unwrap()
                .get::<Option<Bytes>, _>(&namespace)
                .await
                .unwrap()
                .is_none()
        );
    }
}
