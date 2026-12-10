# Performance

Use the deployment guides to tune a running installation. The measurements below describe the workload, build and environment used for each result.

## Deploy and operate

- [Performance modes](../admin/performance-modes.md)
- [Scaling and capacity planning](../deploy/scaling.md)
- [PostgreSQL tuning](../admin/postgresql-tuning.md)
- [Latency metrics](../admin/latency-metrics.md)
- [HTTP load harness and deployment acceptance](../deploy/load-testing.md)
- [WebSocket load testing](../deploy/websocket-load-testing.md)

## Client and server internals

- [Mail cache coherence across replicas](./cache-coherence.md)
- [Database pool sizing and acquisition telemetry](./database-pools.md)
- [Web bootstrap](./web-bootstrap.md)
- [Lazy mailbox panes](./lazy-mailbox-panes.md)
- [List projection batching](./list-projection-batching.md)
- [CPU dispatch and AVX-512](./cpu-dispatch.md)
- [Policy matching measurements](./policy-matching.md)

## Builds and bundle size

- [Build profile + leanness (26.19)](./build-profile.md)
- [Cargo source mirror](./cargo-source-mirror.md)
- [Size-budget revisions](./size-budget-revision.md)

## Benchmarks and fixture results

- [Layered capacity investigations](./layered-capacity.md)
- [October 2026 local HTTP baseline](./load-baseline-2026-10-26.md)
- [Isolated transport smoke results (not application capacity)](./http-fixture-smoke.md)
- [Real HTTP fixture smoke (not production capacity)](./http-real-fixture-smoke.md)
- [Native multi-user and simulated-client fixtures](./native-http-fixtures.md)
- [Multi-client native debug smoke (not production capacity)](./multi-client-debug-smoke.md)
- [Separate load-generator resource budgets](./external-generator-plan.md)
- [Loaded-policy release baseline: 100 users](./loaded-policy-release-baseline.md)
- [UI-default two-worker diagnostic: 100 users](./ui-default-profile-baseline.md)
- [Generator and transport calibration](./generator-calibration.md)
- [Coordinated multi-process generators](./coordinated-generator.md)
- [Bounded guard snapshot](./guard-snapshot.md)
