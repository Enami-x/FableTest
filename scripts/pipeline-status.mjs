#!/usr/bin/env node
// Show pipeline progress for a client: which artifacts exist + validate, the
// three checkpoint gates, and any staleness/vocab drift. Usage:
//   node scripts/pipeline-status.mjs <slug>
import { existsSync, readFileSync } from "node:fs";
import { ARTIFACTS, artifactPath, clientDir } from "./lib/client-paths.mjs";
import { validate } from "./lib/schema-validate.mjs";
import { checkStaleness, CHECKPOINT_GATES } from "./lib/checkpoint.mjs";

const slug = process.argv[2];
if (!slug) {
  console.error("Usage: node scripts/pipeline-status.mjs <slug>");
  process.exit(1);
}
if (!existsSync(clientDir(slug))) {
  console.error(`No client workspace for "${slug}".`);
  process.exit(1);
}

console.log(`\nPipeline status — ${slug}\n${"=".repeat(40)}`);

const GATE_AFTER = { "04-direction-inputs.json": "A", "06-deployment-waves.json": "B", "07-build-manifest.json": "C (per wave)" };

for (const a of ARTIFACTS) {
  const p = artifactPath(slug, a.file);
  if (!existsSync(p)) {
    console.log(`  ·  ${a.file}  (not started)`);
  } else {
    let mark = "✓", detail = "";
    try {
      const { valid, errors } = validate(JSON.parse(readFileSync(p, "utf8")), a.schema);
      if (!valid) { mark = "✗"; detail = `  INVALID (${errors.length} errors)`; }
    } catch (e) { mark = "✗"; detail = `  bad JSON`; }
    console.log(`  ${mark}  ${a.file}${detail}`);
  }
  if (GATE_AFTER[a.file]) console.log(`     ── ✋ Checkpoint ${GATE_AFTER[a.file]} ──`);
}

console.log(`\nCheckpoints\n${"-".repeat(40)}`);
const staleness = checkStaleness(slug);
for (const cp of ["A", "B", "C"]) {
  const entries = staleness.filter((s) => s.checkpoint === cp);
  if (entries.length === 0) {
    const perWave = cp === "C" ? "; fires per wave — approve as C:wave-N" : "";
    console.log(`  Checkpoint ${cp}: not yet approved  (reviews: ${CHECKPOINT_GATES[cp].join(", ")}${perWave})`);
    continue;
  }
  for (const found of entries) {
    const label = found.wave ? `${cp} (${found.wave})` : cp;
    if (found.status === "stale") {
      console.log(`  Checkpoint ${label}: ⚠ STALE — re-approval needed. Drifted: ${found.drifted.join(", ")}`);
    } else {
      console.log(`  Checkpoint ${label}: ${found.status}`);
    }
  }
}
console.log("");
