# One-time setup: agent identities and secrets

This takes about 20 minutes and is done once per account. Do it signed in as **JonTrotter**. It gives the agents their own GitHub identities, so a human is always the independent approver (ADR-0001, Q167).

You end up with:
- two GitHub Apps, **builder** (writes branches and PRs) and **reviewer** (reads and comments)
- one Claude token
- five repository secrets per project

## 1. Create the builder App

1. Go to **Settings → Developer settings → GitHub Apps → New GitHub App**.
2. Fill in:
   - **GitHub App name:** `jontrotter-factory-builder`. Names are global, so add a suffix if it's taken.
   - **Homepage URL:** `https://github.com/JonTrotter/SoftwareFactory`
   - **Webhook:** untick **Active**. The workflows don't need webhooks.
3. Under **Repository permissions**, set:
   - **Contents:** Read and write
   - **Pull requests:** Read and write
   - **Issues:** Read and write
   - **Actions:** Read-only. `fix-checks` uses it to read failed runs and their logs (v0.4.0).
   - **Metadata:** Read-only (set automatically)

   Leave everything else at **No access**. In particular, **leave Workflows and Administration at No access**. Without Workflows, GitHub itself refuses any builder push that touches `.github/workflows/`.
4. **Where can this GitHub App be installed?** Choose **Only on this account**.
5. Click **Create GitHub App**.
6. On the App's page:
   - Note the **App ID**.
   - Scroll to **Private keys** and click **Generate a private key**. A `.pem` file downloads.

## 2. Create the reviewer App

Same as step 1, with these differences:
- **Name:** `jontrotter-factory-reviewer`
- **Repository permissions:**
  - **Contents:** Read-only
  - **Pull requests:** Read and write (to post review comments)
  - **Issues:** Read-only
  - **Metadata:** Read-only

Note its **App ID** and generate its private key.

## 3. Install both Apps

For each App, open its page and click **Install App → JonTrotter → Only select repositories**. Pick:
- `human-help-desk`, and any other project the factory builds
- `SoftwareFactory`, because the workflows read the private factory repo

Known gap: the builder's Contents write permission also applies on SoftwareFactory. Main there is protected by the ruleset, so the builder can only open PRs. A separate read-only "factory-reader" App would close the gap later.

## 4. Allow projects to call the factory's workflows

In **SoftwareFactory → Settings → Actions → General → Access**, choose **Accessible from repositories owned by the user 'JonTrotter'**, then **Save**. Without this, a project's `uses: JonTrotter/SoftwareFactory/...` fails, because the factory repo is private.

## 5. Create the Claude token

In your own terminal, outside Claude Code (it opens a browser):

```
claude setup-token
```

Copy the token it prints. It uses your Claude subscription (Q169). Treat it like a password, and never paste it into an issue, a PR or a chat.

## 6. Add the secrets to each project

In **human-help-desk → Settings → Secrets and variables → Actions → New repository secret**, add:

| Name | Value |
|---|---|
| `CLAUDE_CODE_OAUTH_TOKEN` | the token from step 5 |
| `BUILDER_APP_ID` | the builder's App ID |
| `BUILDER_APP_PRIVATE_KEY` | the full contents of the builder's `.pem`, including the BEGIN and END lines |
| `REVIEWER_APP_ID` | the reviewer's App ID |
| `REVIEWER_APP_PRIVATE_KEY` | the full contents of the reviewer's `.pem` |

Add the same five under **Secrets and variables → Dependabot** too. GitHub runs workflows on Dependabot PRs with Dependabot secrets only, so without them the gates and review fail on every dependency update. The reviewer accepts Dependabot as a trigger (`allowed_bots`) and never runs code from its PRs. Dependabot PRs are never auto-merged: settle labels them `needs-human`, and you merge them after reading the review.

Then delete the downloaded `.pem` files, or move them somewhere safe. GitHub can generate new keys at any time.

## 6a. Create the telemetry App (factory 0.6.2 and later)

The telemetry collector writes `runs.jsonl` to the `factory-telemetry` branch. Only it may write there: the builder App holds contents:write, so a prompt-injected builder could otherwise rewrite the run log. A dedicated App is used because a write deploy key could push workflow files, and personal-account repos can't make GitHub Actions a ruleset bypass actor.

1. Create one telemetry App **per project**, so a leaked key reaches only that project. Name it `<project>-factory-telemetry`, and set it up as in step 1: no webhook, **Repository permissions → Contents: Read and write** and nothing else (no Workflows).
2. Install it on **only the projects that run the collector**, never on SoftwareFactory. The key can mint a token for every repo the App is installed on, and SoftwareFactory's release tags are what projects run.

   Residual risk if the key leaks: the holder can push non-workflow files or tags to unprotected refs in those projects. It can't push to `main` (main ruleset) or `.github/workflows/` (no Workflows permission). A new branch stays inert as long as project workflows stay off `push` events for branches other than `main`, and the App can't open PRs. **A push to an open PR's head does fire `pull_request` workflows** (CI and review) on the pushed content, so a human must still review what they merge. This is a subset of what the builder App's key already allows, and the telemetry key is less exposed, because no AI job receives it.
3. In each project, create an **environment** named `telemetry` (Settings → Environments), set **Deployment branches** to **Selected branches** → `main`, and add its App ID and private key there as the **environment** secrets `TELEMETRY_APP_ID` and `TELEMETRY_APP_PRIVATE_KEY`. Not as repository secrets: `secrets: inherit` passes repository secrets to every factory job, including the AI ones, but never environment secrets.
4. Keep the `telemetry` job in `.github/workflows/factory.yml` exactly as the template writes it: `environment: telemetry`, `permissions: contents: read, actions: read`, and the `factory-telemetry` concurrency group. **These are required.** The collector action can't enforce them, and without `permissions:` the job runs with the repository's default token scope while it parses attacker-influenced log text. The job references only the two `TELEMETRY_*` secrets; never add `secrets: inherit` or other secrets to it.
5. Rulesets (Claude can create these with your token once the App exists):

| Ruleset | Target | Rules | Bypass |
| --- | --- | --- | --- |
| factory-telemetry: only the telemetry App writes | branch `refs/heads/factory-telemetry` | restrict creations, updates and deletions; block force pushes | the telemetry App, always |
| no factory-telemetry tag | tag `refs/tags/factory-telemetry` | restrict creations | none |

The tag rule stops a tag with the same name from shadowing the branch when a build fetches `factory-telemetry`.

**Upgrading from 0.6.0 or 0.6.1**, which used a write deploy key:
1. Delete the `factory-telemetry` deploy key (Settings → Deploy keys).
2. Delete the `TELEMETRY_DEPLOY_KEY` Actions secret.
3. In the `factory-telemetry` ruleset, replace the **Deploy keys** bypass with the telemetry App.

**Upgrading from 0.6.2 or 0.6.3**, which passed the App secrets from the repository:
1. Move `TELEMETRY_APP_ID` and `TELEMETRY_APP_PRIVATE_KEY` into the `telemetry` environment (step 3), then delete the repository copies. Every factory job refuses to run while they're still repository secrets.
2. In `.github/workflows/factory.yml`, replace the `telemetry` job with the plain job from the 0.6.7 template, which runs the `.github/actions/telemetry` action. `copier update` does this for you.

Then, for either upgrade, confirm there are no write deploy keys left: `gh api repos/<owner>/<repo>/keys --jq '.[] | select(.read_only == false) | .title'` prints nothing.

## 6b. Require up-to-date branches (factory 0.6.6 and later)

A PR's checks run the factory version its own branch pins in `.github/workflows/factory.yml`. A branch opened before an upgrade keeps running the older factory, with the older merge rules, until it's brought up to date. So in the project's **main** ruleset, under **Require status checks to pass**, tick **Require branches to be up to date before merging**. A stale branch then can't merge, whatever its old settle decides. Settle (0.6.6) updates a branch that's behind, and refuses to auto-merge when its run doesn't match the version main's `.github/workflows/factory.yml` pins. When the update brings in workflow changes, which the builder App can't push, a human clicks **Update branch**.

**Never re-run an old workflow run on a PR** ("Re-run all jobs" on a run for an earlier commit). A re-run uses that commit's `factory.yml`, so an older factory's settle can turn auto-merge back on after the current one handed the PR to a human. The branch is up to date and the current head's checks are green, so GitHub would merge it. To get fresh checks, click **Update branch** or push a commit. Accepted risk: only someone with write access can re-run, and a required "human gate" check or a required approval would also block every factory PR.

## 7. Tell Claude

Say "apps are set up". Claude checks that the Apps are installed and the secret names exist; it can't read the values. It then runs the first test on a throwaway repo before HHD.

## If something leaks

- **An App key:** on the App's page, delete the key under **Private keys**, then generate a new one.
- **The Claude token:** revoke it at claude.ai (Settings → Claude Code), then run `claude setup-token` again.

Deleting a repo secret doesn't revoke anything; revoke at the source.
