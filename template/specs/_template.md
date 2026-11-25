---
id: SPEC-000            # stable, never reused
title: Short imperative title
status: draft           # draft → approved → implemented → archived
touches: [web, api]     # web | api | db | infra | ci | agents  (infra, ci or agents means human approval)
trust-boundary: false   # true means the security agent adds a STRIDE section
decisions: [Q000]       # decision-log refs
---

# SPEC-000: Title

## Why
One paragraph: the user value and the decision it implements.

## Scope
- In:
- Out:

## Acceptance criteria (EARS)
Every criterion needs at least one test whose name or tag contains its ID. The `ac-trace` check enforces this.

- **AC-000-1**: When <trigger>, the system shall <response>.
- **AC-000-2**: While <state>, the system shall <response>.
- **AC-000-3**: If <unwanted condition>, then the system shall <response>.

## Design
Links to the design spec and screens, plus API shapes, data model changes and copy.

## Security (if trust-boundary: true)
A STRIDE table: threat, mitigation, test ID.
