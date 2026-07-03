#!/usr/bin/env node
// Record an internal checkpoint approval (hashes the reviewed artifacts). Usage:
//   node scripts/checkpoint-approve.mjs <slug> <A|B|C> "<approver>" ["notes"]
// This is the human gate action — a person runs it after reviewing local files.
import { recordApproval } from "./lib/checkpoint.mjs";
import { validate } from "./lib/schema-validate.mjs";

const [slug, checkpoint, approver, notes = ""] = process.argv.slice(2);
if (!slug || !checkpoint || !approver) {
  console.error('Usage: node scripts/checkpoint-approve.mjs <slug> <A|B|C> "<approver>" ["notes"]');
  process.exit(1);
}
if (!["A", "B", "C"].includes(checkpoint)) {
  console.error(`Checkpoint must be A, B, or C (got "${checkpoint}").`);
  process.exit(1);
}

try {
  const record = recordApproval(slug, checkpoint, approver, notes);
  const { valid, errors } = validate(record, "checkpoint");
  if (!valid) {
    console.error("✗ Recorded checkpoint failed its own schema:");
    for (const e of errors) console.error(`    ${e}`);
    process.exit(1);
  }
  console.log(`✓ Checkpoint ${checkpoint} approved by ${approver}`);
  console.log(`  Hashed ${record.reviewed_artifacts.length} artifact(s):`);
  for (const a of record.reviewed_artifacts) console.log(`    ${a.path}  ${a.sha256.slice(0, 12)}…`);
} catch (e) {
  console.error(`✗ ${e.message}`);
  process.exit(1);
}
