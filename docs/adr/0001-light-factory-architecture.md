# 0001: A light factory on Claude Code and GitHub

- Status: proposed
- Date: 2026-11-25
- Decisions: Q164–Q173 (HHD decision log, Round 12)

## Context
Jon wants a reusable software factory, with Human Help Desk as its first product. The 2026 research (`docs/research/ai-software-factory-2026.md`) found:
- Hosted agents tie you to their model and their process.
- Teams of role agents splitting one change lose context; Anthropic and Cognition both say so.
- Verification, not code generation, is the bottleneck.
- Every CI coding agent has leaked secrets through prompt injection, so gates must be enforced outside the prompt.
- A solo developer can't satisfy "someone else must approve" when agents commit as them.

## Decision
- **Autonomy:** Shapiro level 4, with lit zones (infra, CI, IAM and secrets, agent instructions) that need human approval.
- **Agents:** Claude Code is the only agent. Each change has one builder; the reviewer and security agents only read and start from a clean context.
- **State and gates:** GitHub is the state machine and the gate: labels, PRs, rulesets, CODEOWNERS and Actions. There's no separate orchestrator service.
- **Distribution:**
  - **Behavior lives here and is versioned:** a Claude Code plugin marketplace (factory-core, factory-sdd, factory-stack-rust-react) and reusable workflows.
  - **Projects get thin stubs** from a Copier template, which `copier update` keeps current.
- **Identity:** one custom GitHub App per role, owned by Jon's personal account (Q167), with least privilege and no ruleset bypass, so the human is always the independent approver.
- **Specs:** EARS acceptance criteria with IDs in living specs, plus OpenSpec-style change folders, sized to the change.

## Consequences
- **Good:**
  - There's nothing to host.
  - Every gate is a GitHub feature that can be audited.
  - Model upgrades only change prompts and plugins.
  - The same plugin works in local sessions and in CI.
- **Bad:**
  - Tied to Claude Code and GitHub. Skills follow the open Agent Skills format, so they carry over to other tools, but hooks and agents don't.
  - The per-role App setup is assembled from documented features, not a published case study, so it must be proven on a scratch repo first.
  - The Claude Code sandbox doesn't run on native Windows, so local runs rely on hooks and permission rules.
- **Follow-ups:**
  - golden-task evals re-run on every model or prompt change
  - a scorecard (the factory stays private, Q171)
  - mutation testing in the gates
  - holdout acceptance scenarios

## Alternatives considered
- **Adopt Spec Kit, BMAD or Kiro whole.** They add heavier ceremony, and Kiro replaces Claude Code rather than plugging into it.
- **Hosted agents** (Devin, Factory, Codex cloud). Lock-in and per-task cost, and the gates and journal that make the portfolio story would be lost.
- **A LangGraph or Agent SDK orchestrator service.** More to run and secure. GitHub Agentic Workflows shows the GitHub-native pattern is now first-party.
