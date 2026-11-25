---
name: adr
description: Use when a decision is architecturally significant, meaning it's hard to reverse, shapes structure or security, or is an exception to a rule. Writes a MADR-format Architecture Decision Record in docs/adr/NNNN-title.md and links it from the decision log.
---

# Architecture Decision Records

## Format (MADR, trimmed)

Save each ADR as `docs/adr/NNNN-kebab-title.md`, numbered in sequence and never reused:

```markdown
# NNNN: Title as a decision

- Status: proposed | accepted | superseded by NNNN
- Date: YYYY-MM-DD
- Decisions: Q123, Q124

## Context
What forces are at play. Two to six sentences.

## Decision
What we will do, stated plainly.

## Consequences
- Good: …
- Bad: …
- Follow-ups: …

## Alternatives considered
- Option: why not
```

## Rules

- An ADR starts as `proposed`. It becomes `accepted` only when the owner confirms the linked decision.
- To change an accepted ADR, write a new one that supersedes it and update the old one's status. Never edit an accepted ADR's decision.
- Exceptions to standing rules, such as "humans hand-wrote this bootstrap code", always get an ADR.
