#!/usr/bin/env node
// Self-test for the pipeline machinery itself (not any client): proves the
// zero-dep validator behaves, all schemas load, and vocab wiring resolves.
// Run: node scripts/selftest.mjs
import { validate, listSchemas, loadSchema } from "./lib/schema-validate.mjs";
import { enumFor, currentVersions } from "./lib/vocab.mjs";

let failed = 0;
function check(name, cond) {
  if (cond) { console.log(`  ✓ ${name}`); }
  else { console.error(`  ✗ ${name}`); failed++; }
}

console.log("Schemas load:");
for (const s of listSchemas()) {
  try { loadSchema(s); check(s, true); } catch (e) { check(`${s} (${e.message})`, false); }
}

console.log("\nValidator behavior:");
// required
check("catches missing required", !validate({}, {
  type: "object", required: ["a"], properties: { a: { type: "string" } },
}).valid);
// additionalProperties: false
check("catches extra property", !validate({ a: "x", b: 1 }, {
  type: "object", additionalProperties: false, properties: { a: { type: "string" } },
}).valid);
// type mismatch
check("catches wrong type", !validate({ a: 5 }, {
  type: "object", properties: { a: { type: "string" } },
}).valid);
// nullable via type array
check("allows null when typed", validate({ a: null }, {
  type: "object", properties: { a: { type: ["string", "null"] } },
}).valid);
// const
check("enforces const", !validate({ stage: 2 }, {
  type: "object", properties: { stage: { const: 1 } },
}).valid);
// enumFromVocab (scope tiers)
check("resolves enumFromVocab (valid)", validate({ t: "T3" }, {
  type: "object", properties: { t: { enumFromVocab: "scopeTiers" } },
}).valid);
check("resolves enumFromVocab (invalid)", !validate({ t: "T9" }, {
  type: "object", properties: { t: { enumFromVocab: "scopeTiers" } },
}).valid);
// minItems
check("enforces minItems", !validate({ a: [] }, {
  type: "object", properties: { a: { type: "array", minItems: 1 } },
}).valid);
// pattern
check("enforces pattern", !validate({ s: "Bad Slug" }, {
  type: "object", properties: { s: { type: "string", pattern: "^[a-z0-9-]+$" } },
}).valid);
// date-time format
check("enforces date-time format", !validate({ d: "not-a-date" }, {
  type: "object", properties: { d: { type: "string", format: "date-time" } },
}).valid);

console.log("\nVocab wiring:");
check("scopeTiers enum present", enumFor("scopeTiers").includes("T1"));
check("blockTypes enum present", enumFor("blockTypes").includes("hero"));
check("current versions stamped", !!currentVersions.scopeTiers && !!currentVersions.blockTypes);

console.log(`\n${failed ? `✗ ${failed} check(s) failed` : "✓ all self-tests passed"}`);
process.exit(failed ? 1 : 0);
