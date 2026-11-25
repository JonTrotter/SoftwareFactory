---
name: build-journal
description: Use after every milestone (a round answered, a spike done, a feature merged, a problem solved or a direction changed) to add an entry to docs/build-journal.md. The journal is the raw material for the project's story and presentation, so record what happened, why, and what went wrong.
---

# Build journal

`docs/build-journal.md` tells the story of how the project was built. Someone will later turn it into a talk or a case study, so write for that reader.

## Entry format

Add entries under `## Timeline`, oldest first:

```markdown
### YYYY-MM-DD: Short headline

**What happened:** One to three sentences, quoting the owner where their words set the direction.

**Decisions and why:**
- …

**What went wrong:**
- What broke, how it was found, and the fix. Mistakes are the most useful part, so don't hide them.

**Worth telling:**
- Anything surprising, funny or quotable that would work on a slide.
```

Leave out any section that has nothing in it.

## Running stats

Keep a `## Running stats` table (Metric | Value | As of) and update it in the same edit. Good metrics: decisions made, rounds, spikes done, screens, components, lines of agent-written versus hand-written code, merged PRs, cost per merged PR, and human interventions.

## Rules

- Never rewrite old entries. Add a correction as a new entry.
- Leave out private details (emails, tokens, account names) and anything the owner marked sensitive.
