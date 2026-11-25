---
name: decision-log
description: Use when recording, looking up or changing a project decision. Keeps docs/discovery/decision-log.md as the single source of truth, with numbered questions, statuses and sources. Read it before making any assumption about scope, stack or process.
---

# Decision log

`docs/discovery/decision-log.md` is the project's memory of what was decided and why. When the log and your own assumptions disagree, the log wins.

## Format

Group decisions by round (or by phase for early discovery), each as a table:

```markdown
### Round 12: Title (Q164–Q173)

One or two sentences of context: what prompted the round, and where the research is.

| # | Question | Decision | Status |
|---|----------|----------|--------|
| 164 | Short question | **The decision in bold**, plus a short reason | 🟡 |
```

Statuses:
- ✅ decided by the owner
- 🟡 a tentative default, adopted so work can continue, that the owner can override
- ⏳ waiting on the owner, with nothing built on it yet
- ⏭️ deferred to a named later workstream
- ❌ superseded, pointing at the decision that replaces it

## Rules

- **Never renumber or delete a decision.** To change one, mark it ❌ and add the new decision, or add a note pointing to the decision that changes it.
- **Decisions that need research** go in the `## Research Backlog` table. When the spike finishes, link its file (see the `research-spike` skill).
- **Architecturally significant decisions** also get an ADR (see the `adr` skill). The log row links to it.
- **Cite decisions by number** everywhere else: in specs (`decisions: [Q164]`), ADRs, commits and PR descriptions.
