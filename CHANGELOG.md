# Changelog

## 0.6.9 (2026-12-07)

- **Build PRs open up to date with the default branch.** GitHub runs no `pull_request` workflows on a PR that opens with merge conflicts, so review, the gates, respond and the conflict resolver never started. human-help-desk#84 and #89 sat at 0 checks until a human merged `main` by hand (#14). The builder now fetches the default branch and merges it right before it opens the PR, in the same session. It resolves any conflict the way the conflict resolver does: both sides' intent survives, no test is dropped, the tests run again, and it never rebases or force-pushes. It skips the merge when the default branch changed workflow files, which the builder App can't push, and it aborts the merge on a conflict in a gated path or one that needs a product decision. Those PRs go to the conflict sweep, which hands them to a human. The builder lists the conflicted files first and aborts if any is under a `gatedPaths` entry in `factory.json`. The default branch's name reaches the prompt only after an allow-list check on the whole string, and it must start with a letter or digit.
- **The conflict sweep also runs right after each build.** It already ran when the default branch moved and every three hours, so a PR that opened conflicting after the last push waited for the next one. The project stub's `conflicts` job now also runs once the `build` job ends, whether or not the build succeeded. Its round limit (`max-rounds`) and the `factory:conflict` handoff are unchanged. The sweep now leaves out PRs whose head commit was already handed to a human, so it doesn't start a runner for each of them on every push. A new push to such a PR makes it eligible again, as before. Both the sweep and the resolve job now count only round and handoff markers that the builder App posted, so a commenter can't forge one to stop resolution or force an early handoff (security review on #17). A handoff marker also counts only while the PR still has the `factory:conflict` label, which every real handoff adds, so a marker on its own can't quietly park a PR. If someone removes the label from a PR that still conflicts, the next sweep tries it again, and hands it off again if it still can't resolve it. **Upgrade step:** run `copier update` to 0.6.9, or in `.github/workflows/factory.yml` give the `conflicts` job `needs: build` and the `if:` from `template/.github/workflows/factory.yml.jinja`. Without it, the in-session merge still covers the common case, and the push and schedule sweeps cover the rest.
- **Regression fixture for Rust `fn exit(`.** The test-skip gate used to flag any added line with `xit(`, which caught the `exit` method that `tracing::Subscriber` implementations define (human-help-desk#159, #15). The rewritten pattern in 0.6.8 already fixed that, since it matches `xit(` only after a non-identifier character. `skips-no-match.txt` now has a `fn exit(` line so it stays fixed. Projects that worked around it (`fn exit (` with `#[rustfmt::skip]`) can drop the workaround.

## 0.6.8 (2026-12-05)

- **The test-skip gate matches test-framework skips, not ordinary code.** `No tests deleted or skipped` flagged any added line containing `.skip(` or `xit(`, so Rust's `Iterator::skip` (`std::env::args().skip(1)`) and Python's `sys.exit(` failed the gate. The builder rightly refused to change code to satisfy a false positive and handed off, which stalled ungated PRs (#10, #11; human-help-desk#76). The pattern now matches skips and focus by framework, and catches more real skips than before:
  - **JS/TS:** `it`, `test`, `describe`, `context` and `suite`, with modifier chains (`test.concurrent.skip(`, `test.describe.serial.only(`), and `skip`, `only`, `fixme`, `todo`, `skipIf`, `.skip.each`. Also `xit`/`xtest`/`xdescribe`, `fit`/`fdescribe`, `this.skip()` / `ctx.skip()`, node:test's `t.skip(` / `t.todo(`, Deno's `Deno.test.only` / `Deno.test.ignore`, and `test.fail`/`it.fails`. Any receiver's `.skip(` or `.only(` also counts when it's called with a title, a function or nothing, so extended and aliased tests (`authTest.skip(`, `bench.skip(`) and a `.skip(` on its own line are caught. A number or variable argument (`iter.skip(n)`) isn't, except in JS/TS and Python files. In any `.js`, `.ts`, `.jsx`/`.tsx`/`.mjs`/`.cjs`/`.mts`/`.cts`, `.vue`, `.svelte`, `.astro` or `.py` file, a `.skip(`, `.only(` or `.fixme(` call is flagged unless its only argument is a number and its result is chained (`q.skip(10).limit(5)`). A lone non-zero number ending the statement (`testInfo.skip(1)`) is a truthy skip condition in Playwright and Vitest, so it's flagged too. That catches conditional skips such as `authTest.skip(true, …)`, `testInfo.skip(cond)` and `beforeEach((c) => c.skip(isCI))`, including in setup, fixture and helper files that disable every test using them. A JS query skip with a variable argument (`q.skip(offset)`) needs a human.
  - **Rust:** `#[ignore]`, `#[ignore = "…"]` and `#[cfg_attr(…, ignore)]`.
  - **Python:** `mark.skip`/`skipif`/`xfail` on any receiver (`pytest.mark`, an imported `mark`, an aliased module), anywhere (decorators, `pytestmark =`, `marks=`), `pytest.skip(`/`xfail(`/`importorskip(`, `@skip`/`@unittest.skip`, `@expectedFailure`, `self.skipTest(` and `SkipTest`.
  - **Go:** in `_test.go` files, `Skip`, `SkipNow` and `Skipf` on any receiver with any argument (`t.Skip(reason)`, `b.Skip(err.Error())`, `s.T().Skip(…)`). Elsewhere, only a call with no argument or a string literal, so LINQ's numeric `.Skip(10)` isn't flagged.

  `.github/gates-fixtures/` holds five fixture pairs, 109 lines that must match and 49 that must not. The gate checks the pattern against them on every factory run and fails if either set is wrong (security review on #12). Projects don't have the fixtures, so there the gate logs a notice instead. `CHANGELOG.md`, Markdown under `docs/` and the fixtures aren't scanned, because they quote the patterns. Other Markdown is still scanned, since doctests can run from it. Both diffs now use `--no-renames`, so renaming a test file to something that doesn't run counts as deleting it. Test files are recognized by convention at any depth, including the repo root: `*.test.*`, `*.spec.*`, `*_test.*`, pytest's `test_*.py`, and anything under `tests/`, `test/`, `e2e/` or `__tests__/`. Added test cases offset removed ones only when they're in a file a runner collects: `*.test.*`, `*.spec.*`, `*_test.*`, `test_*.py`, any `.rs` file (Rust unit tests live in `src/`), or a JS/TS file directly under `test/` or `__tests__/`. A helper or data file under `tests/` doesn't count. Commented-out declarations (`# def test_x`, `// it("x")`) don't count as added tests. Rust's `#[test]` still does. The self-test now fails if any fixture file is missing.
- **`.gitattributes` can't blind the test gate.** A PR could add `tests/** -diff` or `*.py binary`, so every scan saw `Binary files … differ` and no lines. Content diffs now use `--text --no-ext-diff --no-textconv`, and every scan of them runs `grep -a` under `LC_ALL=C`. Otherwise a binary file's NUL bytes, or a line with invalid UTF-8, would make GNU grep hide every match. The self-test fails if the scan stops seeing past a NUL. A PR that changes any `.gitattributes` fails `No tests deleted or skipped` and needs a human. `.gitattributes` is a gated path in `factory.json`, the template's `factory.json`, CODEOWNERS and the gated-paths hook (security review on #12). **Upgrade step:** existing projects add `".gitattributes"` to `gatedPaths` and `.gitattributes @<you>` to CODEOWNERS, or run `copier update`. A legitimate test-file rename now needs a human.
- **The reviewer gets 60 turns, up from 40.** Reviews of large gated build PRs (human-help-desk#69, #72) finished their work in 41 or 42 turns and then failed `review / review` for exceeding the cap, which needed an empty commit to re-run (#8). 60 matches respond, fix-checks and resolve-conflicts. `timeout-minutes` still bounds the job.

## 0.6.7 (2026-12-04)

- **The telemetry collector is a composite action, not a reusable workflow.** GitHub leaves a called workflow's `secrets` context empty unless the caller passes secrets, even for environment secrets on the called job. So the 0.6.4 to 0.6.6 collector never received its App ID and failed on its first live run (human-help-desk#63). Passing `secrets: inherit` would have handed every repository secret, including the builder and reviewer App keys and the Claude token, to a job that parses attacker-influenced log text and pushes a branch (security review on human-help-desk#63). Instead, `.github/actions/telemetry` holds the collector's steps. The project stub's `telemetry` job is now a plain job with `environment: telemetry` that passes the App's ID and key as inputs, so only the telemetry key is ever in scope. `.github/workflows/telemetry.yml` is removed. **Upgrade step:** run `copier update` to 0.6.7, which rewrites the `telemetry` job. A hand-edited stub needs the job copied from `template/.github/workflows/factory.yml.jinja`. Nothing else changes: the environment, its secrets and the ruleset stay as they are.
- **`.github/actions/` is a security path.** The telemetry action now holds the only code that handles the telemetry App's key, so any change under `.github/actions/` gets the security reviewer, in the factory and, through the template's `securityPaths`, in new projects (security review on this release). Existing projects can add it to `factory.json` by hand or through `copier update`. AGENTS.md rule 6 and the gated-paths hook's fallback list now name all of `.github/`, matching `factory.json` and CODEOWNERS.
- **The collector checks `lookback-hours`:** a whole number from 1 to 720, or it stops with an error.

## 0.6.6 (2026-12-03)

- **Stale branches can't merge under an old factory.** A PR's checks run the factory version its own branch pins, so a branch opened before an upgrade is reviewed and settled by the older factory. human-help-desk#12 and #13, Dependabot PRs from before 0.6.4, were re-run and auto-merged by 0.6.1's settle, which didn't yet hold back dependency bots. Settle now enables auto-merge only when its run matches the review job's `factory-ref` in the base branch's `.github/workflows/factory.yml`, the file that actually pins the version. If it can't read that pin, it doesn't merge. Otherwise it updates the branch, so review re-runs under the pinned version. It also updates a branch that's behind after enabling auto-merge. Settle first turns off any auto-merge an earlier run enabled (an update doesn't clear it), so only the final step turns it back on. A `factory-ref` that's an expression (the factory repo reviews with its own head SHA) counts as no pin. Known gap, documented in step 6b: re-running an old workflow run on a PR runs that commit's factory version, which can re-enable auto-merge. Update the branch instead. **Upgrade step:** in the project's main ruleset, require branches to be up to date before merging (`docs/setup/github-apps.md`, step 6b). Old factory versions don't have the check, so only the ruleset stops a stale branch from merging under their rules.

## 0.6.5 (2026-12-02)

- **Hand-off labels say what the human has to do.** `needs-human` still stops every factory loop, and settle and fix-checks now add a second label with the reason: `needs-human-approval` when the PR touches a gated path, so a code owner has to approve it (an App's approval doesn't count); `needs-human-merge` for a dependency-bot PR outside the gated paths, which needs only a merge; and `cycle-limit-reached` when the review/respond loop or the check-fix loop ran out of rounds. The factory creates the labels on first use. A gated PR that was already labeled `needs-human` (for example, by the builder) now gets `needs-human-approval` too. Labels are matched by exact name, and settle re-adds `needs-human` whenever a reason label is present without it (security review on this release). The labels are described in the README.

## 0.6.4 (2026-12-02)

- **The telemetry App's key is environment-scoped.** The collector job declares `environment: telemetry`, and the App ID and key are environment secrets there, with deployment branches set to `main` only. As repository secrets, `secrets: inherit` would have passed them to every factory job, including AI jobs that read untrusted text (security review on human-help-desk#96). Environment secrets never travel with `inherit`, and other branches can't reach them. Callers no longer pass telemetry secrets. **Upgrading from 0.6.2 or 0.6.3:** (1) move the two secrets from the repository into the `telemetry` environment, then delete the repository copies. (2) In `.github/workflows/factory.yml`, delete the `secrets:` block from the `telemetry` job. `telemetry.yml` no longer declares those secrets, and GitHub rejects a caller that passes undeclared secrets. `copier update` makes this edit for you. Only a hand-edited stub needs it done by hand.
- **Dependabot PRs get reviewed.** claude-code-action refuses runs started by a bot unless it's in `allowed_bots`, so every Dependabot PR failed `review / review` ("Workflow initiated by non-human actor: dependabot"). Both reviewer steps now allow `dependabot` next to the builder App. Still never `*`, and `restrict_untrusted_prs` stays on, so the reviewer never runs code from the PR. Projects need the factory secrets as **Dependabot** secrets too (`docs/setup/github-apps.md`). **Dependency-bot PRs never auto-merge:** settle labels Dependabot and Renovate PRs `needs-human`, whatever the review says. They carry upstream code the reviewer can't fully see and upstream-written release notes, which a compromised package controls, so a human merges (security review on this release).
- **Fails closed if that setup is wrong.** Every job reached through `secrets: inherit` (build, respond, fix-checks, review, resolve-conflicts, gates) first refuses to run if `TELEMETRY_APP_ID` or `TELEMETRY_APP_PRIVATE_KEY` is visible to it, which means it's still a repository secret. The collector refuses to run unless the `telemetry` environment exists with a custom deployment policy of exactly `main`. GitHub auto-creates a missing environment with no policy, and a job with `environment:` still falls back to same-named repository secrets (SoftwareFactory#31 review).

## 0.6.3 (2026-12-01)

- **Living code map.** Builders keep the project's `docs/features.md` (the feature index: spec, routes, files, tables, tests) and `docs/architecture.md` current in the same PR, when those files exist. The reviewer treats drift as a should-fix finding. The point: the next builder can find a feature's code without re-reading the codebase.

## 0.6.2 (2026-12-01)

- **The run log is written by a dedicated telemetry App, not a deploy key.** A write deploy key isn't scoped to a branch: anyone holding it could push workflow files to a new branch and run them with the repo's secrets (security review on human-help-desk#77). The collector now pushes as a `factory-telemetry` App with Contents permission only and no Workflows permission. That App is the sole bypass actor on the `factory-telemetry` ruleset. Secrets: `TELEMETRY_APP_ID` and `TELEMETRY_APP_PRIVATE_KEY`, passed only to the telemetry job. Setup: `docs/setup/github-apps.md`, step 6a. **Upgrading from 0.6.0 or 0.6.1:** delete the `factory-telemetry` write deploy key and the `TELEMETRY_DEPLOY_KEY` secret, and replace the ruleset's Deploy keys bypass with the telemetry App. Until then, the old key can still push workflow files.
- **The telemetry App is never installed on SoftwareFactory**, and the factory repo no longer collects its own runs. One App key can mint tokens for every repo the App is installed on, so a leaked key must not reach the release tags that projects run. In projects, the residual risk is documented: a leaked key could push non-workflow files to unprotected branches. New branches stay inert, but a push to an open PR's head fires CI and review on the pushed content. That's a subset of what the builder App's key already allows, and the telemetry key is less exposed.

## 0.6.1 (2026-12-01)

- **Builders finish in the foreground.** A build ended its turn while `docker compose up` was still starting ("I'll run the E2E suite once it's up"). The runner was destroyed, and nothing had been pushed (human-help-desk#75). The build, respond and fix-checks prompts now say: run every command in the foreground, never start background work or end the turn with something still running, push after each passing commit, and open the PR before stopping.

## 0.6.0 (2026-12-01)

- **Factory run log.** Every AI job now prints one structured line at the end: role, model, turns, cost, duration, permission denials, outcome and PR or issue number. It contains metrics only, never prompts or arguments. The jobs are build, respond, fix-checks, review, the security review and conflict resolution.
- **New reusable workflow `telemetry.yml`.** It's a no-AI collector on the scheduled sweep. It reads those lines from recent Actions logs, de-duplicates them, and appends them to `runs.jsonl` on an orphan `factory-telemetry` branch. GitHub is the storage, so there's no database or service. Projects can bake a snapshot into their build, for example a "Built by Bots" page.
- **Logs aren't trusted.** Job logs can contain text that an agent or a PR controls, so the collector only accepts a record if all of these hold:
  - Its line starts with the runner's timestamp and then the exact prefix.
  - Its role is one that job can produce.
  - It matches the schema: known fields only, type-checked, with `runId` and `repo` equal to the real run.
  - It's the last record for that role in the job.

  Record steps run after every AI step, so a forged earlier line is always superseded. This came from a security review.
- **What's authoritative, and what's self-reported.** `jobStatus` and `durationMs` are overwritten by the collector from the Actions API: the job's real conclusion and its wall time. `turns`, `costUsd`, `isError` and `denials` come from the job itself. An agent with Bash shares the runner, so a prompt-injected agent could misreport its *own* run's numbers, and only those. Projects should label those figures as self-reported. Record steps run with `BASH_ENV` and `ENV` emptied, so an agent can't hijack them through `$GITHUB_ENV`. Only same-repo runs are collected, and future timestamps are rejected.
- **Only the collector can write the run log.** It pushes over SSH with a dedicated write deploy key (secret `TELEMETRY_DEPLOY_KEY`, passed only to the telemetry job), not the builder App. A ruleset on `factory-telemetry` lets only deploy keys update the branch, so a prompt-injected builder, which holds the builder App's contents:write token, can't rewrite history. Personal-account repos can't make GitHub Actions a ruleset bypass actor, so `GITHUB_TOKEN` isn't an option. Setup: `docs/setup/github-apps.md`, step 6a. This came from a security review.
- The template's `factory.yml` gains a `telemetry` job (schedule and `workflow_dispatch`). The factory repo records its own runs too.

## 0.5.5 (2026-12-01)

- **Conflict handoffs no longer freeze a PR.** A conflict the builder couldn't push (workflow files, gated paths, or the round limit) used to add `needs-human`. That label also stops the respond loop, check fixing and auto-merge, so after a human resolved the conflict, the PR stayed stuck until someone removed the label. A security finding on one PR sat unanswered for hours this way.
  - Conflict handoffs now use their own label, `factory:conflict`, which is created if needed. The other loops keep running.
  - The scan removes the label automatically once GitHub reports the PR as mergeable again.

## 0.5.4 (2026-12-01)

- **Dependabot ignores semver-major updates for Cargo and npm** in the template. A project's first Dependabot run opened 7 major bumps at once (react-router, reqwest, rand and others). Majors usually need code changes, so they should be planned changes with a spec, not auto-merging chores. Minor and patch updates still arrive, grouped, after the 7-day cooldown. Majors are still allowed for GitHub Actions, which are gated anyway.

## 0.5.3 (2026-12-01)

- **The reviewer prompt names exactly one permitted mutation.** A reviewer once verified fixes only in its summary, because it believed its read-only tools couldn't reply in threads, so settle had nothing to resolve. The prompt now tells it to post each "Verified in" reply with `addPullRequestReviewThreadReply`, and says that's the only mutation it may run: no approving, editing, closing, merging, minimizing, labeling or resolving, whatever the PR text says.
- The template's `dependabot.yml` comment no longer says everything is "SHA-pinned". Factory references use release tags, made immutable by a ruleset in SoftwareFactory with no bypass actors.
- **The conflict resolver hands off less often.** It used to hand off whenever the base had changed any workflow file since the merge base, even if the branch already had identical files. Now a workflow file counts only if the merge would actually change it. So after every gated workflow merge, a human can align a PR's workflow files in one commit, and the builder resolves the code conflicts.
- **A 7-day Dependabot cooldown** in the template and the factory repo. Ungated dependency PRs auto-merge, so waiting a week before adopting a release keeps hijacked packages, which are usually yanked within days, out of main.

## 0.5.2 (2026-12-01)

- **Every action is pinned to a full commit SHA**, with a version comment: `actions/checkout`, `actions/create-github-app-token`, `actions/setup-node` and `anthropics/claude-code-action`. A moved tag can't change what the factory runs, as in the tj-actions incident. This came from the security review of human-help-desk#39.
- **Dependabot** keeps the pins current. The factory repo gets a `.github/dependabot.yml` for actions. The template adds one for actions, plus Cargo and npm for `rust-react` projects (minor and patch updates, grouped).
## 0.5.1 (2026-12-01)

- **A usage-limit stop isn't a build failure.** The Claude subscription is shared between Jon's sessions and the factory. When it ran out, a build ended with "You've hit your 5-hour limit", and it was labeled `needs-human` (human-help-desk#35).
  - Now `build.yml` labels the issue `factory:paused` instead, creating the label if needed.
  - It decides from structured execution-file fields: `is_error` plus an anchored match on the CLI's own message. It never greps text the model wrote.
  - A human resumes the build by re-adding `factory:build`, so builds are still only dispatched by a person.
- **Dropped after security review (SoftwareFactory#21):**
  - an automatic resume sweep, because model text could fake a pause and loop forever
  - `allowed_bots` on `build.yml`, because any agent holding the builder token could start builds

## 0.5.0 (2026-11-30)

- **The security reviewer runs.** The `security-reviewer` agent has existed since v0.1, but no workflow called it, so human-help-desk#24, the site's first unauthenticated write endpoint, got only the general review. Now `review.yml` checks whether a PR touches a trust boundary: a changed spec with `trust-boundary: true`, or a changed file matching the new `securityPaths` in `factory.json`, read from the base branch.
  - When it does, the security reviewer runs first (Opus, read-only). It posts high and medium findings as inline threads starting with `**Security (…):**`, then a `## Security review` comment with a STRIDE table and a verdict.
  - The regular reviewer then verifies those threads like its own, and the respond loop answers them.
  - A trust-boundary PR with no security summary fails, rather than passing silently.
- `factory.json` has a new `securityPaths` list. The template defaults it to `infra/` and `.github/workflows/`.
- The review job timeout goes from 15 to 30 minutes, to allow for both passes.

## 0.4.3 (2026-11-30)

- **Fixed: the builder couldn't edit or push in `fix-checks`.** On `workflow_run` events, `claude-code-action` runs in automation mode, which grants no edit or git tools by default. The builder made 13 turns on human-help-desk#17 with 6–7 tool calls denied and pushed nothing. `fix-checks`, `respond` and `build` now pass `--allowedTools "Read,Edit,Write,Glob,Grep,Bash"` explicitly. The gated-path hook (`FACTORY_ROLE=builder`) and the builder App's missing Workflows permission still bound what it can change.
- Each builder job now logs denied tool names (never arguments) and warns when any call was denied, as the reviewer job already does.

## 0.4.2 (2026-11-30)

Found by the live v0.4 tests in factory-sandbox.

- **Fixed: repeated handoff comments.** Once `resolve-conflicts` has handed a commit to a human, it stays quiet about that commit. Before, every push to `main` and every 3-hourly sweep posted the handoff again (factory-sandbox#19). A new push to the PR branch makes it eligible again. Handoffs no longer count as resolution rounds.
- **Fixed: commit identity.** Builder commits from `build`, `respond` and `fix-checks` are now authored as the builder App (`<slug>[bot]`), not `claude[bot]` or `github-actions[bot]`. This uses `claude-code-action`'s `bot_id` and `bot_name` inputs.
- **Fixed: `fix-checks` refused builder-triggered runs.** The failing CI run usually comes from the builder's own push, and `claude-code-action` rejected it with "Workflow initiated by non-human actor" (human-help-desk#17). `fix-checks` now allows exactly the builder App's bot.
- **Proven live:** `fix-checks` repaired a broken refactor on its own (factory-sandbox#17). It read the failed log, restored the edge-hyphen trim without touching the tests, and the PR merged itself.

## 0.4.1 (2026-11-30)

Found by the first live v0.4.0 tests in factory-sandbox.

- Fixed: `resolve-conflicts` failed with "Unsupported event type: push", because `claude-code-action` only runs on PR, issue and comment events. The builder now runs through the Claude Code CLI, with the same plugins, gated-path guard, model, turn limit and budget. Clean merges and handoffs to a human were never affected. They worked live: human-help-desk#10 was handed off because the merge brought in workflow files.
- Setup: the builder App needs **Actions: Read-only** permission for `fix-checks` to read failed runs (`docs/setup/github-apps.md`).

## 0.4.0 (2026-11-30)

The builder now fixes failing checks on its own PRs, as well as answering review threads. It learned this from Human Help Desk's first feature (human-help-desk#5), which sat red until a human looked at it.

- New reusable workflow `fix-checks.yml`. It runs when a project's CI workflow or `factory` workflow fails on a same-repo `factory/*` PR at its current head commit.
  - The builder reads the failed logs and fixes the code, never the check. It fixes `ac-trace` failures by adding or renaming tests.
  - If the fault is in a gate, in infrastructure or in a gated path, it explains on the PR and stops.
  - The factory's own AI jobs (review, respond, build) are left to a human.
- It gets up to `max-rounds` rounds (default 3), counted by a marker comment per round. One round runs per commit, even when CI and the gates both fail on it. After the last round, it labels the PR `needs-human` and lists what's still failing.
- **Merge conflicts resolve themselves.** The new reusable workflow `resolve-conflicts.yml` runs on every push to `main`, every 3 hours as a backstop, and on demand. It finds open same-repo PRs that GitHub reports as conflicting and merges `main` into each one. It merges and never rebases, so nobody's branch is force-pushed.
  - A clean merge is pushed by a script, with no AI involved.
  - Real conflicts go to the builder, which resolves them, runs the tests and pushes. A check afterwards confirms there are no conflict markers.
  - Conflicts in gated paths go to a human, labeled `needs-human`. So do merges that would bring in workflow files, because the builder App can't push those.
  - It stops after `max-rounds` attempts per PR.
  - Jon: "part of the factory should be checking for merge conflicts and resolving them."
- **Builds can't fail silently.** If `build.yml` ends without an open `factory/CHG-n` PR, it posts the builder's final message on the issue, labels the issue `needs-human`, and fails. Found when human-help-desk#12 ran 32 turns, reported success, and pushed nothing.
- Template: `factory.yml` adds `push` to `main`, `schedule` and `workflow_dispatch` triggers, and a `conflicts` job. The factory repo runs the same job on its own PRs.
- Template: a new `factory-fix.yml` caller (`workflow_run`) and a new Copier question, `ci_workflow_names` (default `ci`).
- `actions/create-github-app-token` v2 → v3 (Node 24), which ends the Node 20 deprecation warnings. Its only breaking change is in proxy handling, which the factory doesn't use.
- Upgrading: `copier update --vcs-ref v0.4.0`. The new caller is a `.github/` file, so the update PR is gated.

## 0.3.4 (2026-11-30)

Found by Human Help Desk's first factory-built feature (human-help-desk#5).

- Fixed: `ac-trace` also recognizes `ac_001_1` (any case, underscores), because Rust and Python test names can't contain hyphens. The builder named its Rust tests `ac_001_1_…`, which is correct, and the gate counted only 10 of the 15 criteria. With this fix, #5 traces 15 of 15.

## 0.3.3 (2026-11-30)

- Template: `AGENTS.md`, `CLAUDE.md`, the decision log, the build journal and `specs/_template.md` belong to the project once created. `copier` writes them once and never overwrites them, so adopting the factory in an existing repo (Human Help Desk) keeps its own versions.

## 0.3.2 (2026-11-30)

The second end-to-end run (factory-sandbox#13 → #14) went from issue to merged with no human: the builder built it, the reviewer passed it, and the builder App auto-merged it. Its build issue stayed open, though.

- Fixed: the builder's PR body starts with `Closes #<issue>`, so the build issue closes on merge (the builder agent and `build.yml`).

## 0.3.1 (2026-11-30)

Jon: "have the factory auto merge anything that does not need me."

- **Auto-merge covers every ungated PR,** not just `factory/*` builder PRs. It applies to any same-repo, non-draft PR with no open threads and no `needs-human` label whose files match no gated path, whoever wrote it.
- **Gated-path patterns support `*` globs,** for example `plugins/*/agents/`.
- **The factory runs on its own repo:** `factory.json` lists SoftwareFactory's gated paths, and `.github/workflows/factory.yml` runs gates, review and settle on its PRs at their head commit. Ungated factory PRs (docs, skills, release notes) now merge themselves.

## 0.3.0 (2026-11-30)

Level 4 (Q166) made real: routine builder PRs merge without a human. Found by the first end-to-end run (factory-sandbox#11), which settled green and then had no one to merge it.

- **Auto-merge** (new step in `review` → `settle`, `auto-merge` input, default on): for a same-repo, non-draft `factory/*` PR with no open threads and no `needs-human` label, whose files match **no gated path**, it turns on GitHub auto-merge using the builder's token. Gated paths are read from `factory.json` on the **base** branch, so a PR can't loosen its own gate. The ruleset still decides: required checks, resolved threads and code-owner review. A PR that touches a gated path gets `needs-human`.
- **Change folders are archived in the same PR:** the builder sets the proposal to `implemented` and runs `git mv` into `changes/archive/`, and the reviewer looks for the folder in either place. (This was the reviewer's nit on factory-sandbox#11.)
- factory-sdd plugin is now 0.3.0, with an updated builder agent.
- Repos need **Allow auto-merge** turned on (repo setting).

## 0.2.2 (2026-11-30)

Found by sandbox PR #8: the review job went green while the reviewer posted nothing. It hit 5 permission denials and had no reliable way to post a summary.

- Fixed: the reviewer's final message is its summary. A plain step reads it from the action's execution file and posts it with the reviewer's token, so the reviewer needs no write permission. It may now also run the read-only `gh pr view` and `gh pr diff`., and a plain step posts it with the reviewer's token. **If there is no summary, the job fails.** A missing review can no longer pass silently.
- New: denied tool names, never their arguments, are logged after each review, so silent denials are visible.

## 0.2.1 (2026-11-25)

Found by the first end-to-end builder run (factory-sandbox#7).

- Fixed: claude-code-action refused the review run ("Workflow initiated by non-human actor: jontrotter-factory-builder"). `review` now allows exactly the builder App, through a new `builder-app-slug` input and Copier variable `builder_app_slug`, and `respond` allows exactly the reviewer App. Never `'*'`.
- `respond` sets `restrict_untrusted_prs: false` so the builder can run the project's tests on its own branch. The reviewer keeps the restriction.

## 0.2.0 (2026-11-25)

The review loop. Review threads now get answered, verified and resolved, and unresolved threads block merging.

- **respond** (new workflow): the reviewer's summary on a `factory/*` PR triggers the builder, which fixes each finding test-first or replies with a reason, pushes, and replies in every thread. It never resolves threads.
- **review**: the reviewer re-checks its own open threads first and replies `Verified in <sha>` when a finding is fixed. Its summary comment now starts `## Review summary`.
- **settle** (new job in review, no AI): resolves only threads the reviewer bot started whose latest reply is its own `Verified in`, using the builder App's token, because `resolveReviewThread` needs contents:write. After `max-rounds` fix rounds (default 3) with threads still open, it labels the PR `needs-human`.
- **One round limit:** `max-rounds` (default 3) drives both respond and settle, and it's set per project by the new Copier variable `review_max_rounds`.
- **Template:** an `issue_comment` trigger and a `respond` job, plus the new Copier variable `reviewer_app_slug`.
- **Rulesets** (repo settings, not code): `required_review_thread_resolution` is on, and SoftwareFactory's `v*` release tags are immutable.
- **Known gap:** `ac-trace` only reads living specs, so criteria that exist only in a change folder aren't enforced yet.

## 0.1.1 (2026-11-25)

Found by the sandbox tests (factory-sandbox #1 and #2).

- Fixed: `review` and `build` load the private plugin marketplace from a checkout pinned to `factory-ref`, read with a read-only App token. Before this, claude-code-action's clone failed, and the URL form ignored the pinned version.
- Fixed: `test-integrity` fails when a PR removes more test cases than it adds. Before, it only caught deleted files and new skips.
- The template passes `factory-ref` to every job.
- `actions/checkout` and `actions/setup-node` are now v5, because Node 20 is deprecated on runners.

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
