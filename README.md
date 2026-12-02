# Software Factory

A reusable system where AI agents turn an idea into shipped software, with a human approving only the changes that matter most.

> **Status:** scaffold (v0.1.0). The first project it builds is [Human Help Desk](../human-help-desk). The research behind the design is in `docs/research/ai-software-factory-2026.md`.

## The model: a light factory with lit zones

This is level 4 on Dan Shapiro's five-level scale:
- **Agents do the work.** They run intake, decisions, specs, design, build, review and release for application code.
- **The human approves only the lit zones:** infrastructure, CI workflows, IAM and secrets, and the agents' own instructions. Anything irreversible, such as `terraform apply`, always waits for a human.
- **GitHub holds the workflow state.** Issues, labels, PRs, rulesets and Actions are the state machine, so there's no separate orchestrator to run or trust.
- **Every stage has one writer.** One builder agent writes each change. The reviewer and security agents only read, and they start from a clean context.
- **Verification is the product.** Acceptance criteria are traced to tests, mutation testing catches hollow tests, and AI review is only an advisory signal.

```
intake ─▶ decisions ─▶ research ─▶ design ─▶ spec ─▶ build ─▶ review ─▶ gate ─▶ release
  form      log + ADR    spikes     tokens    EARS    1 writer  read-only  human    tagged
                                                       + tests   agents    (lit)
                                  build journal at every step
```

## What's in this repo

| Path | What it is | How projects consume it |
|---|---|---|
| `.claude-plugin/marketplace.json` | A private Claude Code plugin marketplace | `.claude/settings.json` in each project |
| `plugins/factory-core` | Process skills: intake rounds, decision log, research spikes, ADRs, build journal | plugin |
| `plugins/factory-sdd` | Spec-driven development: EARS specs and change folders, the builder, reviewer and security agents, the gated-path guard hook, the AC trace check | plugin |
| `plugins/factory-stack-rust-react` | Stack pack: an Axum and React walking skeleton, and the DTCG token → CSS pipeline | plugin (optional per project) |
| `.github/workflows/` | Reusable workflows (`workflow_call`) for build, review and gates | a stub workflow in each project, pinned to a tag |
| `template/` + `copier.yml` | A Copier template for a new project's thin stubs | `copier copy` and later `copier update` |
| `docs/` | Factory ADRs and research | — |

## Labels: when a person is needed

`needs-human` means the factory has stopped and a person takes over: the respond, fix-checks and auto-merge loops all skip a PR that carries it. A second label says what the person has to do. The factory always keeps `needs-human` next to a reason label, re-adding it if it's removed, so a reason label alone never lets the loops back in.

| Label | Meaning | What you do |
|---|---|---|
| `needs-human-approval` | The PR touches a gated path (`gatedPaths` in `factory.json`), so the ruleset wants a code owner's approval. The reviewer App's approval doesn't count: an App can't be a code owner. | Read the change, approve it, then merge. |
| `needs-human-merge` | A Dependabot or Renovate PR outside the gated paths. No approval is needed, but the factory never auto-merges dependency updates. | Read the review, then merge. |
| `cycle-limit-reached` | The review/respond loop or the check-fix loop used up its rounds (`max-rounds`) and something is still open. | Fix or answer what's left yourself. The loops don't restart, and settle re-adds `needs-human` if it's removed. |

The factory creates these labels the first time it needs them. Other labels: `factory:build` starts a build, `factory:paused` means a build hit the Claude usage limit, and `factory:conflict` means a merge conflict needs a human.

## Start a new project

```bash
pipx install copier
copier copy gh:JonTrotter/SoftwareFactory my-new-project
cd my-new-project && claude    # trust the folder, then /plugin install the factory plugins it lists
```

Later, `copier update` pulls template changes into the project's stubs. Behavior (skills, agents, hooks, workflows) is never copied; projects pin a version of it.

## Roadmap

1. **Gates on the first customer (HHD):** rulesets, CODEOWNERS on the lit zones, the AC trace check.
2. **Mechanical checks:** mutation testing on changed files, Playwright plus axe, holdout acceptance scenarios.
3. **Identities and stages:** one GitHub App per role (builder, reviewer), and label-driven stages.
4. **Extraction:** move each piece that proves generic in HHD into here, following the rule of three.
5. **Proof:** fixed benchmark tasks re-run on every model or prompt change, and a scorecard (cost per merged PR, human interventions, blocked test-gaming attempts).

Decisions for the factory are tracked in HHD's decision log, Round 12 (Q164–Q173).
