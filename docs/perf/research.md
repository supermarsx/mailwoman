# Performance research

## Capacity and load tests

- [Capacity investigations](./layered-capacity.md)
- [Bulk mailbox operations](./bulk-operations.md)
- [October 2026 HTTP baseline](./load-baseline-2026-10-26.md)
- [Loaded-policy baseline](./loaded-policy-release-baseline.md) and [default interface baseline](./ui-default-profile-baseline.md)
- [Transport fixture](./http-fixture-smoke.md), [HTTP fixture](./http-real-fixture-smoke.md), [mail fixtures](./native-http-fixtures.md) and [multi-client checks](./multi-client-debug-smoke.md)
- [Load generator](./native-generator.md), [generator calibration](./generator-calibration.md), [multiprocess calibration](./cluster-generator-calibration.md), [coordinated generators](./coordinated-generator.md), [generator isolation](./external-generator-plan.md) and [benchmark setup](./bench-rig.md)

## Data and indexing

- [Store benchmark](./store-operation-benchmark.md), [SQLite cache](./sqlite-page-cache.md) and [prepared mail data](./prepared-mail-data.md)
- [PostgreSQL usage](./postgresql-audit.md), [flag updates](./postgresql-flag-update-bench.md) and [search indexing](./postgresql-search-index.md)
- [Index publication](./index-publication.md), [publication health](./index-publication-health.md) and [index writer experiments](./index-writer-experiments.md)
- [Authority publication](./authority-publication-foundation.md) and [cache audit](./fixture-cache-audit-diagnostics.md)

## Request processing

- [Per-account settings cache](./account-settings-cache.md), [static asset cache](./public-static-ram-cache.md) and [web delivery](./web-delivery-controls.md)
- [JMAP authentication boundary](./auth-feature-boundary.md), [read retries](./native-read-restart.md) and [policy matching](./policy-matching.md)
- [Admission prerequisites](./composite-native-admission.md), [guard snapshot](./guard-snapshot.md), [guard consumers](./guard-input-consumer.md), [published guard inputs](./published-guard-inputs.md) and [published native inputs](./published-native-inputs.md)
- [WebSocket actions](./websocket-json-actions.md) and [client completion](./websocket-client-completion.md)
- [Workload profiling](./native-cpu-profile.md), [dispatch](./cpu-dispatch.md) and [DLP execution](./dlp-cpu-execution.md)

## Build internals

- [Build profile measurements](./build-profile.md), [Cargo source mirror](./cargo-source-mirror.md) and [size-budget history](./size-budget-revision.md)
- [Server crate boundaries](./server-crates.md) and [server build metadata](./server-build-metadata.md)
