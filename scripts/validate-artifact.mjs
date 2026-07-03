#!/usr/bin/env node
// Validate a client's artifacts against their schemas. Usage:
//   node scripts/validate-artifact.mjs <slug> [artifact-file.json]
// With no file, validates every artifact present. Exit code 1 on any failure.
import { existsSync, readFileSync } from "node:fs";
import { ARTIFACTS, artifactPath } from "./lib/client-paths.mjs";
import { validate } from "./lib/schema-validate.mjs";
import { vocabDrift } from "./lib/checkpoint.mjs";

const [slug, only] = process.argv.slice(2);
if (!slug) {
  console.error("Usage: node scripts/validate-artifact.mjs <slug> [artifact-file.json]");
  process.exit(1);
}

const targets = ARTIFACTS.filter((a) => (only ? a.file === only : true));
if (only && targets.length === 0) {
  console.error(`Unknown artifact "${only}". Known: ${ARTIFACTS.map((a) => a.file).join(", ")}`);
  process.exit(1);
}

let failures = 0;
let checked = 0;
for (const a of targets) {
  const p = artifactPath(slug, a.file);
  if (!existsSync(p)) {
    if (only) { console.error(`✗ ${a.file}: not found`); failures++; }
    continue;
  }
  checked++;
  let data;
  try {
    data = JSON.parse(readFileSync(p, "utf8"));
  } catch (e) {
    console.error(`✗ ${a.file}: invalid JSON — ${e.message}`);
    failures++;
    continue;
  }
  const { valid, errors } = validate(data, a.schema);
  if (!valid) {
    console.error(`✗ ${a.file} [${a.schema}]`);
    for (const e of errors) console.error(`    ${e}`);
    failures++;
    continue;
  }
  const drift = vocabDrift(data);
  const driftNote = drift.length ? `  ⚠ vocab drift: ${drift.join("; ")}` : "";
  console.log(`✓ ${a.file} [${a.schema}]${driftNote}`);
}

console.log(`\n${checked} checked, ${failures} failed.`);
process.exit(failures ? 1 : 0);
