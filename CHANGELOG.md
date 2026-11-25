# Changelog

## 0.1.0 (2026-11-25)

- The scaffold: a plugin marketplace with three plugins.
  - **factory-core:** intake-round, decision-log, research-spike, adr and build-journal skills.
  - **factory-sdd:** the write-spec skill; the builder, reviewer and security-reviewer agents; the gated-path guard hook; and `ac-trace`.
  - **factory-stack-rust-react:** the design-tokens skill (with the build script) and the walking-skeleton skill.
- Draft reusable workflows: `gates`, `review` and `build`.
- A Copier template for project stubs.
- ADR-0001.
- `.github/CODEOWNERS`, so the factory's own gated paths need human approval.
- Fixed: the gates workflow reads the private factory repo with a reviewer-App token, because the default token can't read it.
- `docs/setup/github-apps.md`: one-time setup for the agent Apps and secrets.
