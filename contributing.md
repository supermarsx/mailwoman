# Contributing to Mailwoman

Read the [code of conduct](code_of_conduct.md) and [engineering practices](docs/engineering-practices.md)
before starting. Report suspected vulnerabilities through [security.md](security.md).

## Report a problem or suggest a feature

Search existing issues first. For a bug, include the version, client, mail protocol
and smallest sequence that reproduces it. For a feature, describe the task you
want to complete and how you would know the change worked.

Use synthetic accounts and messages. Remove addresses, subjects, message bodies,
attachments, cookies, tokens, private keys and server names from screenshots,
logs and traces. Never attach a live mailbox database or a raw network capture.

## Make and verify a change

1. Branch from the current `master`. Keep unrelated changes separate.
2. Use the repository's Rust toolchain and the pnpm version in the relevant
   package manifest. For web work, run `pnpm install --frozen-lockfile` in `apps/web`.
3. Add a regression test that demonstrates the issue. For UI changes, check
   keyboard access, narrow layouts and translated labels.
4. Run checks for the code you changed. For example, from the repository root
   run `cargo fmt --all -- --check` and `cargo test -p mw-observability` for
   observability work. From `apps/web`, run `pnpm typecheck`, `pnpm lint` and
   `pnpm exec vitest run src/screens/Settings/ComposePreferences.test.tsx` for
   compose preferences. Substitute the relevant crate or test file.
5. Update documentation and generated files when their inputs change. See the
   [coverage guide](docs/testing/coverage.md) for the automated checks.

Open a pull request against `master`. Explain the user-visible change, how you
verified it, any checks you could not run and any configuration or migration
steps. For performance claims, include the workload and comparable before and
after measurements.
