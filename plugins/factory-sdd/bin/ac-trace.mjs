#!/usr/bin/env node
// ac-trace: every acceptance criterion in an approved/implemented spec must be
// referenced by at least one test. Usage: node ac-trace.mjs [projectRoot]
// Exit 0 = all traced, 1 = missing tests, 2 = usage/config error.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, extname } from "node:path";

const root = process.argv[2] || process.cwd();
const SKIP = new Set(["node_modules", "target", "dist", ".git", "changes", "docs", "design"]);
const AC_DEF = /\*\*(AC-\d+-\d+)\*\*/g;
// Tests may write the ID as AC-001-1, or ac_001_1 where identifiers can't contain hyphens (Rust, Python).
// No \b: "_" is a word character, so \b would miss test_ac_001_1. Exclude only a preceding letter or digit.
const AC_REF = /(?<![A-Za-z0-9])AC[-_](\d+)[-_](\d+)/gi;
const STATUS = /^status:\s*(\w+)/m;
const TEST_FILE = /(\.test\.|\.spec\.|_test\.|[\\/]tests?[\\/]|[\\/]e2e[\\/])/;
const CODE_EXT = new Set([".rs", ".ts", ".tsx", ".js", ".mjs", ".py", ".go"]);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

const specDir = join(root, "specs");
if (!existsSync(specDir)) { console.log("ac-trace: no specs/ directory, nothing to check"); process.exit(0); }

const required = new Map(); // AC id -> spec file
for (const f of walk(specDir)) {
  if (extname(f) !== ".md" || f.includes("_template")) continue;
  const text = readFileSync(f, "utf8");
  const status = text.match(STATUS)?.[1];
  if (!["approved", "implemented"].includes(status)) continue;
  for (const m of text.matchAll(AC_DEF)) required.set(m[1], relative(root, f));
}

const referenced = new Set();
for (const f of walk(root)) {
  if (!CODE_EXT.has(extname(f))) continue;
  const text = readFileSync(f, "utf8");
  // Rust unit tests live in src/ under #[cfg(test)]; count those files too.
  if (!TEST_FILE.test(f) && !(extname(f) === ".rs" && text.includes("#[cfg(test)]"))) continue;
  for (const m of text.matchAll(AC_REF)) referenced.add(`AC-${m[1]}-${m[2]}`);
}

const missing = [...required].filter(([id]) => !referenced.has(id));
console.log(`ac-trace: ${required.size} criteria in approved specs, ${required.size - missing.length} traced to tests`);
for (const [id, spec] of missing) console.log(`  MISSING  ${id}  (${spec})`);
process.exit(missing.length ? 1 : 0);
