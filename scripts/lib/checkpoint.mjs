// Hash-based checkpoint + staleness, implementing PLAN.md "Re-run semantics":
// an approval records the sha256 of every artifact it approved; if an upstream
// artifact later changes, the checkpoint's hashes no longer match and the gate
// is reported STALE (re-arms). Also flags vocab-version drift (🔒 schema bumps).
import { createHash } from "node:crypto";
import { readFileSync, existsSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { paths, artifactPath } from "./client-paths.mjs";
import { currentVersions } from "./vocab.mjs";

// Which artifacts each hard gate reviews (relative filenames under artifacts/).
export const CHECKPOINT_GATES = {
  A: ["04-direction-inputs.json"],
  B: ["05-selected-direction.json", "06-copy-deck.json", "06-build-brief.json"],
  C: ["07-build-manifest.json"],
};

export function sha256File(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

export function recordApproval(slug, checkpoint, approver, notes = "") {
  const files = CHECKPOINT_GATES[checkpoint];
  if (!files) throw new Error(`Unknown checkpoint "${checkpoint}"`);
  const reviewed_artifacts = files.map((file) => {
    const p = artifactPath(slug, file);
    if (!existsSync(p)) throw new Error(`Cannot approve ${checkpoint}: missing ${file}`);
    return { path: `artifacts/${file}`, sha256: sha256File(p) };
  });
  const record = {
    client_slug: slug,
    checkpoint,
    status: "approved",
    decided_at: new Date().toISOString(),
    approver,
    notes,
    reviewed_artifacts,
  };
  const dir = paths(slug).checkpoints;
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `checkpoint-${checkpoint}.json`), JSON.stringify(record, null, 2) + "\n");
  return record;
}

export function loadCheckpoints(slug) {
  const dir = paths(slug).checkpoints;
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => /^checkpoint-[ABC]\.json$/.test(f))
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));
}

// Returns { checkpoint, status, drifted:[...] } — status "stale" if any reviewed
// artifact's current hash differs from what was approved (or the file vanished).
export function checkStaleness(slug) {
  const clientDir = paths(slug).dir;
  return loadCheckpoints(slug).map((cp) => {
    const drifted = [];
    for (const a of cp.reviewed_artifacts) {
      const abs = join(clientDir, a.path);
      if (!existsSync(abs)) { drifted.push(`${a.path} (deleted)`); continue; }
      if (sha256File(abs) !== a.sha256) drifted.push(`${a.path} (changed)`);
    }
    return {
      checkpoint: cp.checkpoint,
      status: drifted.length ? "stale" : cp.status,
      drifted,
    };
  });
}

// Vocab drift: does an artifact's stamped vocabVersions still match vocab.json?
export function vocabDrift(artifact) {
  const stamped = artifact.vocabVersions || {};
  const drift = [];
  for (const [k, v] of Object.entries(stamped)) {
    if (currentVersions[k] && currentVersions[k] !== v) {
      drift.push(`${k}: artifact ${v} vs current ${currentVersions[k]}`);
    }
  }
  return drift;
}
