# Engineering practices

Use these rules when changing the code or verifying a fix.

<a id="_1-a-check-that-cannot-see-the-thing-returns-a-clean-looking-answer"></a>

## Check that the test can detect the failure

Run a negative control before trusting a passing result. Confirm that a search
includes every equivalent call site and that a test observes the event or data
it is meant to check. For performance regressions, prefer counts such as
statements, calls or state transitions when they express the invariant. For
example, checking that a query count stays constant as a page grows catches an
N+1 regression even when both counts fit under a generous limit.

<a id="the-same-shape-at-the-level-of-a-measurement"></a>

### Measure the failing configuration

Reproduce the conditions that expose the problem, including the relevant cache
state and test suite scope. Check which timeout or budget applies before
changing it.

<a id="_2-verify-the-file-not-the-commit-you-were-handed"></a>

## Verify the current file

Read the behavior in the current revision. Use `git log --oneline -- <path>` to
check changes to a file even when the working tree is clean. Verify historical
warnings against the current code before repeating them.

<a id="_3-a-struct-that-holds-a-secret-unsealed-writes-its-own-debug"></a>

## Redact secrets in Debug output

Implement `Debug` by hand for stored and request types that hold plaintext
credentials. Render the secret as `<redacted>`. In a redaction test, first
verify that the underlying value is present, then verify that the formatted
output conceals it.

<a id="audit-log-is-append-only-by-design"></a>

### Write safe audit events

Keep credentials and message content out of audit events at the point where
they are emitted. Audit maintenance implements retention and privacy operations
on specific data. Take care that each event is safe to persist when it is
created.

<a id="_4-shared-tree-rules"></a>

## Shared-tree rules

- Commit with an explicit pathspec using `git commit -- <paths>`. Avoid
  `git add .` and `git commit -a`.
- Avoid `git stash`, `git commit --amend`, and `git reset` in a shared checkout.
- Format your own Rust files with `rustfmt`. Use `cargo fmt -p <crate>` when
  you own changes throughout the crate. Keep `cargo fmt --all` out of shared
  checkouts.
- `cargo fmt --all --check` is read-only. Check the reported paths before
  attributing a failure to your change.

<a id="_4a-running-the-gate"></a>

## Running the gate

```sh
cargo gate
cargo gate-core
cargo lint
cargo fmt --all --check
```

`cargo gate` runs the full workspace tests. `cargo gate-core` runs the lean
CI gate with the desktop and mobile shells excluded. Both aliases pass
`--test-threads=1` to avoid contention over shared test migration state.
`cargo lint` runs Clippy across all targets of the lean workspace with warnings
treated as errors. Use the full workspace gate for integration verification
after focused test runs.

Give every concurrent test worktree a separate `CARGO_TARGET_DIR` so runs
cannot overwrite one another's binaries. When debugging a run that opened an
unexpected database, check for stale fixtures from prior runs.

<a id="_5-flake-policy-no-blanket-retry"></a>

## Flake policy

Keep retries off for the web test suite. Reproduce the failure, identify which
timeout applies, and remove avoidable work from the assertion. For example, put
a deferred module import in test setup if the assertion is about behavior after
the module is present. If the tested work itself needs more time, adjust that
test's timeout and preserve its workload.

<a id="_6-migrations-a-retired-number-stays-retired"></a>

## Migrations

Keep version `0024` vacant in SQLite and PostgreSQL. SQLx can apply a newly
added `0024` after `0025` on an existing database while running the same files
in numeric order on a fresh install. The migration tombstone test keeps
`0024` absent and verifies that the two dialects have the same version set.

<a id="_7-writing-an-assertion-that-means-something"></a>

## Writing an assertion that means something

- Assert an expected successful result explicitly.
- Show that the harness can observe the unwanted result. Pair absence checks
  with a control that produces the event or state.
- Assert that the test observed fixtures or operations before checking
  properties of that set.
- Check whether a field is present when the requirement is omission. A
  truthiness check accepts empty strings and `null`.
- Write characterization tests against the existing behavior before a
  refactor.
- For a path that must avoid a dependency, use a test double that fails when
  called.
- For a bug fix, confirm that the new regression test fails on the unfixed
  code.
