// Fixture tests for the ac-trace gate. Run: node --test plugins/factory-sdd/bin/ac-trace.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./ac-trace.mjs", import.meta.url));

function project(criteria, files) {
  const root = mkdtempSync(join(tmpdir(), "ac-trace-"));
  mkdirSync(join(root, "specs"));
  writeFileSync(join(root, "specs", "SPEC-001.md"),
    `---\nstatus: approved\n---\n${criteria.map((id) => `- **${id}**: x`).join("\n")}\n`);
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(join(root, path, ".."), { recursive: true });
    writeFileSync(join(root, path), body);
  }
  const r = spawnSync(process.execPath, [script, root], { encoding: "utf8" });
  return { code: r.status, out: r.stdout };
}

const rustTest = (name) => `#[cfg(test)]\nmod tests {\n  #[test]\n  fn ${name}() {}\n}\n`;

test("hyphenated IDs in JS test names are traced", () => {
  const r = project(["AC-001-1"], { "tests/a.test.mjs": 'test("AC-001-1: works", () => {});' });
  assert.equal(r.code, 0, r.out);
});

test("snake_case IDs in Rust test names are traced, with or without a prefix", () => {
  const r = project(["AC-001-1", "AC-001-2", "AC-001-3"], {
    "src/kb.rs": rustTest("ac_001_1_lists") + rustTest("test_ac_001_2_filters") + rustTest("it_satisfies_ac_001_3"),
  });
  assert.equal(r.code, 0, r.out);
});

test("a prefixed hyphenated ID still counts (foo_AC-001-1)", () => {
  const r = project(["AC-001-1"], { "tests/a.test.mjs": 'test("foo_AC-001-1", () => {});' });
  assert.equal(r.code, 0, r.out);
});

test("an ID glued to a preceding letter or digit doesn't count", () => {
  const r = project(["AC-001-1"], { "tests/a.test.mjs": 'test("xAC-001-1 and 9ac_001_1", () => {});' });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /MISSING\s+AC-001-1/);
});

test("an untested criterion fails the gate and is named", () => {
  const r = project(["AC-001-1", "AC-001-2"], { "tests/a.test.mjs": 'test("AC-001-1", () => {});' });
  assert.equal(r.code, 1);
  assert.match(r.out, /MISSING\s+AC-001-2/);
  assert.doesNotMatch(r.out, /MISSING\s+AC-001-1/);
});

test("IDs in non-test source files don't count", () => {
  const r = project(["AC-001-1"], { "src/a.ts": "// AC-001-1 implemented here" });
  assert.equal(r.code, 1, r.out);
});
