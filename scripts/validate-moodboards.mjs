#!/usr/bin/env node
// Validate the 3–4 mood board option files (variable count, live under
// artifacts/moodboards/). Usage: node scripts/validate-moodboards.mjs <slug>
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { paths } from "./lib/client-paths.mjs";
import { validate } from "./lib/schema-validate.mjs";

const slug = process.argv[2];
if (!slug) { console.error("Usage: node scripts/validate-moodboards.mjs <slug>"); process.exit(1); }

const dir = paths(slug).moodboards;
const files = existsSync(dir) ? readdirSync(dir).filter((f) => /^moodboard-\d+\.json$/.test(f)) : [];
if (files.length === 0) { console.error("No mood board JSON files found."); process.exit(1); }
if (files.length < 3 || files.length > 4) {
  console.error(`⚠ Expected 3–4 options, found ${files.length}.`);
}

let failures = 0;
for (const f of files.sort()) {
  const { valid, errors } = validate(JSON.parse(readFileSync(join(dir, f), "utf8")), "moodboard");
  if (valid) console.log(`✓ moodboards/${f} [moodboard]`);
  else { console.error(`✗ moodboards/${f}`); errors.forEach((e) => console.error(`    ${e}`)); failures++; }
}
console.log(`\n${files.length} option(s), ${failures} failed.`);
process.exit(failures ? 1 : 0);
