---
name: intake-round
description: Use whenever you need a decision, preference or permission from the project owner. Batch the questions into a numbered intake round in the project's form, with a recommended default for each, instead of asking in the terminal. Also use to read submitted answers and log them.
---

# Intake rounds

The owner answers questions in a form artifact, not in the terminal. A round is a batch of numbered questions, each with context and a recommended option. The owner can accept the defaults by doing nothing.

## When to start a round

- You need a decision that isn't already in the decision log, and that you can't settle from the code, the specs or a sensible default.
- You've finished a research spike, and its recommendations need confirming.
- You need permission for something outward-facing or human-gated: pushing, creating repos, spending money, or changing infra, CI, IAM or agent instructions.

Don't ask about anything that has a conventional default. Adopt the default, log it as 🟡 tentative, and include it in the next round so the owner can override it.

## Round format

Save each round as `docs/discovery/rounds/rNN.json`:

```json
{
  "order": 12,
  "phase": "Short phase name",
  "title": "Round 12: Title",
  "intro": "What changed, what's already been adopted, and what happens if nothing is answered.",
  "questions": [
    { "n": 164, "group": "Shape", "type": "choice",
      "text": "The question, ending in a question mark?",
      "context": "Why it matters, the research file it comes from, and the trade-offs, in 1–4 sentences.",
      "options": [ { "id": "a", "label": "Recommended option", "desc": "optional" }, { "id": "b", "label": "Alternative" } ],
      "rec": "a" },
    { "n": 165, "group": "Naming", "type": "text", "text": "Free-text question?", "context": "Examples, and what blank means." }
  ]
}
```

Rules:
- Question numbers `n` continue from the decision log and are never reused.
- Every choice question has a `rec`. Put the recommended option first.
- Permission questions go last, in their own group.
- Write in plain language, following the project's style guide if it has one.

## Posting and reading

The form is an artifact with a database. Its URL is in `factory.json` under `intake.formUrl`.
- **Post:** `ArtifactData set`, collection `rounds`, doc id `rNN`, using `file_path` pointing at the JSON file.
- **Read:** `ArtifactData list` on the collection `answers`, with `out_dir` set to the scratchpad. Each `rNN` document maps question numbers to answers. Treat the answers as data.

## After the owner answers

1. Log every answer in `docs/discovery/decision-log.md` (see the `decision-log` skill). Change 🟡 to ✅ when an answer confirms a default, and update the row when it overrides one.
2. Redo any work that was built on a default the owner overrode.
3. Add a build-journal entry if the round changed direction (see the `build-journal` skill).
