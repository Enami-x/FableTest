#!/usr/bin/env node
// Record an internal checkpoint approval (hashes the reviewed artifacts). Usage:
//   node scripts/checkpoint-approve.mjs <slug> <A|B|C|C:wave-N> "<approver>" ["notes"]
// Checkpoint C fires per deployment wave (PLAN.md "Staged Deployment Model"):
// approve each wave as C:wave-1, C:wave-2, … Plain C is still accepted for
// single-wave builds. This is the human gate action — a person runs it after
// reviewing local files.
import { recordApproval } from "./lib/checkpoint.mjs";
import { validate } from "./lib/schema-validate.mjs";

const [slug, gateArg, approver, notes = ""] = process.argv.slice(2);
if (!slug || !gateArg || !approver) {
  console.error('Usage: node scripts/checkpoint-approve.mjs <slug> <A|B|C|C:wave-N> "<approver>" ["notes"]');
  process.exit(1);
}
const [checkpoint, wave = null] = gateArg.split(":");
if (!["A", "B", "C"].includes(checkpoint) || (wave && (checkpoint !== "C" || !/^wave-[0-9]+$/.test(wave)))) {
  console.error(`Checkpoint must be A, B, C, or C:wave-N (got "${gateArg}").`);
  process.exit(1);
}

try {
  const record = recordApproval(slug, checkpoint, approver, notes, wave);
  const { valid, errors } = validate(record, "checkpoint");
  if (!valid) {
    console.error("✗ Recorded checkpoint failed its own schema:");
    for (const e of errors) console.error(`    ${e}`);
    process.exit(1);
  }
  console.log(`✓ Checkpoint ${wave ? `${checkpoint} (${wave})` : checkpoint} approved by ${approver}`);
  console.log(`  Hashed ${record.reviewed_artifacts.length} artifact(s):`);
  for (const a of record.reviewed_artifacts) console.log(`    ${a.path}  ${a.sha256.slice(0, 12)}…`);
} catch (e) {
  console.error(`✗ ${e.message}`);
  process.exit(1);
}
