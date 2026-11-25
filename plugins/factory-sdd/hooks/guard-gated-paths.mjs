#!/usr/bin/env node
// PreToolUse guard: deny writes to human-gated paths during factory agent runs.
// Client-side defense in depth; GitHub rulesets + CODEOWNERS are the real gate.
import { readFileSync, existsSync } from "node:fs";
import { join, relative, isAbsolute } from "node:path";

if (!process.env.FACTORY_ROLE) process.exit(0); // only agent runs are guarded

const DEFAULT_GATED = [
  "infra/", ".github/workflows/", ".github/CODEOWNERS", "CODEOWNERS",
  "AGENTS.md", "CLAUDE.md", ".claude/", "agents/", "factory.json",
];

let input;
try { input = JSON.parse(readFileSync(0, "utf8")); } catch { process.exit(0); }

const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const target = input.tool_input?.file_path || input.tool_input?.notebook_path;
if (!target) process.exit(0);

let gated = DEFAULT_GATED;
const cfg = join(root, "factory.json");
if (existsSync(cfg)) {
  try { gated = JSON.parse(readFileSync(cfg, "utf8")).gatedPaths ?? DEFAULT_GATED; } catch {}
}

const rel = (isAbsolute(target) ? relative(root, target) : target).replaceAll("\\", "/");
// "dir/" gates a subtree; "FILE.md" gates that file at any depth; "a/b" gates one exact path.
const hit = gated.find((p) =>
  p.endsWith("/") ? rel.startsWith(p) : rel === p || (!p.includes("/") && rel.endsWith("/" + p)));

if (hit) {
  process.stderr.write(
    `Blocked: ${rel} is a human-gated path (${hit}). ` +
    `Put this change in a separate PR labeled needs-human and stop.\n`
  );
  process.exit(2);
}
process.exit(0);
