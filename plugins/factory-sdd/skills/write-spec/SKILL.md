---
name: write-spec
description: Use when turning a request or decision into buildable work. Writes or updates a living spec in specs/ with EARS acceptance criteria (AC-<spec>-<n>), and proposes the change as an OpenSpec-style change folder in changes/. Builders work only from approved specs, never from raw issue text.
---

# Writing specs

Specs are **spec-anchored**: the living spec sits beside the code and stays true after the change merges. Each change is proposed as a small folder that's archived when it merges.

## Files

```
specs/SPEC-012-ticket-queue.md          the living spec: what's true now
changes/CHG-031-queue-sla-badges/
  proposal.md                           why, scope, linked decisions
  delta.md                              the ADDED / MODIFIED / REMOVED acceptance criteria
  tasks.md                              a checklist the builder ticks off
changes/archive/                        merged change folders, moved here on merge
```

Use `references/spec-template.md` for a new living spec.

## EARS acceptance criteria

Each criterion gets a stable ID, `AC-<spec number>-<n>`, that's never reused:

| Pattern | Form |
|---|---|
| Ubiquitous | The system shall <response>. |
| Event | When <trigger>, the system shall <response>. |
| State | While <state>, the system shall <response>. |
| Unwanted | If <condition>, then the system shall <response>. |
| Optional | Where <feature is enabled>, the system shall <response>. |

Every criterion must be testable by a machine. Accessibility and performance criteria name the tool and threshold, for example "axe reports 0 violations at 390 and 1440 px in both themes".

## Sizing (avoid ceremony)

- **Small change** (one criterion, no new data or API): `proposal.md` with the delta inline. Skip `tasks.md`.
- **Normal change:** all three files.
- **Trust boundary** (auth, user input, LLM calls, money, secrets): set `trust-boundary: true`. The security agent then adds a STRIDE table.

## Status flow

`draft` → `approved` → `implemented` → `archived`

A change is `approved` once its proposal PR is merged. The builder takes only approved changes. If you're a builder and the spec is ambiguous, stop and open a spec PR. Don't guess in code.
