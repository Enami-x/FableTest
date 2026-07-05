import "server-only";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// ---------------------------------------------------------------------------
// Single source of truth: we reuse the pipeline's OWN libraries rather than
// re-describing the workspace layout. If the CLI changes where artifacts live or
// how staleness is computed, this dashboard follows automatically.
//
// These .mjs files compute paths from their own location (import.meta.url), so
// ROOT resolves to the repo root no matter where Next runs from.
// ---------------------------------------------------------------------------
// @ts-expect-error - plain Node ESM, no types
import { ARTIFACTS, CLIENTS_DIR, paths, clientDir, artifactPath } from "../../../scripts/lib/client-paths.mjs";
// @ts-expect-error - plain Node ESM, no types
import { checkStaleness, CHECKPOINT_GATES, loadCheckpoints } from "../../../scripts/lib/checkpoint.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
// Repo root = three levels up from dashboard/src/lib.
export const REPO_ROOT = join(__dirname, "..", "..", "..");

export type StageId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

// How each stage is produced. Reasoning stages come from Claude Code skills (no
// standalone CLI); mechanical stages have a runnable script. The dashboard shows
// a real Run button ONLY for scripted stages and labels skill stages honestly.
export type Producer =
  | { kind: "script"; script: string; argHint: string; label: string }
  | { kind: "skill"; skill: string };

export interface StageDef {
  id: StageId;
  name: string;
  layer: "Intake & Research" | "Direction Setting" | "Build & QA";
  artifacts: string[]; // filenames under artifacts/
  producer: Producer;
  gateAfter?: "A" | "B" | "C";
}

export const STAGES: StageDef[] = [
  { id: 1, name: "Digital footprint scan", layer: "Intake & Research", artifacts: ["01-footprint-report.json"], producer: { kind: "skill", skill: "01-footprint-scan" } },
  { id: 2, name: "Onboarding questionnaire", layer: "Intake & Research", artifacts: ["02-questionnaire.json", "02-client-profile.json"], producer: { kind: "skill", skill: "02-onboarding" } },
  { id: 3, name: "Competitive research", layer: "Intake & Research", artifacts: ["03-competitive-research.json"], producer: { kind: "skill", skill: "03-competitive-research" } },
  { id: 4, name: "Findings & direction", layer: "Intake & Research", artifacts: ["04-direction-inputs.json", "04-findings-deck.md"], producer: { kind: "skill", skill: "04-findings" }, gateAfter: "A" },
  { id: 5, name: "Mood boards + selection", layer: "Direction Setting", artifacts: ["05-selected-direction.json"], producer: { kind: "skill", skill: "05-moodboards" } },
  { id: 6, name: "Copy + build brief", layer: "Direction Setting", artifacts: ["06-copy-deck.json", "06-build-brief.json", "06-deployment-waves.json"], producer: { kind: "script", script: "assemble-build-brief.mjs", argHint: "<slug>", label: "Assemble build brief" }, gateAfter: "B" },
  { id: 7, name: "Website build", layer: "Build & QA", artifacts: ["07-build-manifest.json"], producer: { kind: "script", script: "build-site.mjs", argHint: "<slug>", label: "Build site" } },
  // Checkpoint C is the pre-deploy gate (PLAN.md): it reviews the built site at
  // Stage 8, even though the hashed artifact is the build manifest from Stage 7.
  { id: 8, name: "Pre-deploy review", layer: "Build & QA", artifacts: ["08-predeploy-review.json"], producer: { kind: "skill", skill: "08-predeploy" }, gateAfter: "C" },
  { id: 9, name: "Stress test & handoff", layer: "Build & QA", artifacts: ["09-qa-report.json", "09-handoff.md"], producer: { kind: "skill", skill: "09-qa-handoff" } },
];

export type ArtifactStatus = "missing" | "valid" | "invalid" | "bad-json" | "present";

export interface ArtifactState {
  file: string;
  stage: number;
  status: ArtifactStatus;
  mtime: string | null;
  isMarkdown: boolean;
}

export interface CheckpointState {
  checkpoint: "A" | "B" | "C";
  wave: string | null;
  status: "approved" | "stale" | "rejected" | "not-approved";
  drifted: string[];
  approver?: string;
  notes?: string;
  decided_at?: string;
  reviews: string[]; // which artifacts this gate reviews
}

export interface ClientSummary {
  slug: string;
  name: string;
  domain: string | null;
  currentStage: number; // highest stage with all artifacts present
  status: "in-progress" | "awaiting-checkpoint" | "approved" | "blocked" | "not-started";
  statusDetail: string;
  updatedAt: string | null;
}

function safeRead(p: string): any | null {
  try {
    return JSON.parse(readFileSync(p, "utf8"));
  } catch {
    return null;
  }
}

// Lazy schema validation — reuse the pipeline validator if present, else just
// report presence. We never want a validator import failure to blank the UI.
let _validate: ((data: any, schema: string) => { valid: boolean; errors: string[] }) | null | undefined;
async function getValidate() {
  if (_validate !== undefined) return _validate;
  try {
    // @ts-expect-error - plain Node ESM, no types
    const mod = await import("../../../scripts/lib/schema-validate.mjs");
    _validate = mod.validate;
  } catch {
    _validate = null;
  }
  return _validate;
}

export function listClientSlugs(): string[] {
  if (!existsSync(CLIENTS_DIR)) return [];
  return readdirSync(CLIENTS_DIR).filter((d: string) => {
    try {
      return statSync(join(CLIENTS_DIR, d)).isDirectory();
    } catch {
      return false;
    }
  });
}

export function getIntake(slug: string): any | null {
  return safeRead(join(clientDir(slug), "intake.json"));
}

export async function getArtifactStates(slug: string): Promise<ArtifactState[]> {
  const validate = await getValidate();
  const out: ArtifactState[] = [];
  // JSON artifacts from the canonical list, plus known markdown deliverables.
  const mdArtifacts = [
    { stage: 4, file: "04-findings-deck.md" },
    { stage: 9, file: "09-handoff.md" },
  ];
  const all = [
    ...ARTIFACTS.map((a: any) => ({ stage: a.stage, file: a.file, schema: a.schema, md: false })),
    ...mdArtifacts.map((a) => ({ ...a, schema: null, md: true })),
  ].sort((a, b) => a.file.localeCompare(b.file));

  for (const a of all) {
    const p = artifactPath(slug, a.file);
    if (!existsSync(p)) {
      out.push({ file: a.file, stage: a.stage, status: "missing", mtime: null, isMarkdown: a.md });
      continue;
    }
    const mtime = statSync(p).mtime.toISOString();
    if (a.md) {
      out.push({ file: a.file, stage: a.stage, status: "present", mtime, isMarkdown: true });
      continue;
    }
    const data = safeRead(p);
    if (data === null) {
      out.push({ file: a.file, stage: a.stage, status: "bad-json", mtime, isMarkdown: false });
      continue;
    }
    let status: ArtifactStatus = "present";
    if (validate && a.schema) {
      const { valid } = validate(data, a.schema);
      status = valid ? "valid" : "invalid";
    }
    out.push({ file: a.file, stage: a.stage, status, mtime, isMarkdown: false });
  }
  return out;
}

export function getCheckpointStates(slug: string): CheckpointState[] {
  const stale = checkStaleness(slug) as Array<{ checkpoint: "A" | "B" | "C"; wave: string | null; status: string; drifted: string[] }>;
  const records = loadCheckpoints(slug) as any[];
  const byKey = new Map(records.map((r) => [`${r.checkpoint}:${r.wave ?? ""}`, r]));
  const gates: Array<"A" | "B" | "C"> = ["A", "B", "C"];
  const out: CheckpointState[] = [];
  for (const g of gates) {
    const entries = stale.filter((s) => s.checkpoint === g);
    if (entries.length === 0) {
      out.push({ checkpoint: g, wave: null, status: "not-approved", drifted: [], reviews: CHECKPOINT_GATES[g] });
      continue;
    }
    for (const e of entries) {
      const rec = byKey.get(`${g}:${e.wave ?? ""}`);
      out.push({
        checkpoint: g,
        wave: e.wave,
        status: e.status === "stale" ? "stale" : (rec?.status ?? "approved"),
        drifted: e.drifted,
        approver: rec?.approver,
        notes: rec?.notes,
        decided_at: rec?.decided_at,
        reviews: CHECKPOINT_GATES[g],
      });
    }
  }
  return out;
}

export async function getClientSummary(slug: string): Promise<ClientSummary> {
  const intake = getIntake(slug);
  const arts = await getArtifactStates(slug);
  const checkpoints = getCheckpointStates(slug);

  // Current stage = highest stage whose (JSON) artifacts are all present.
  let currentStage = 0;
  for (const st of STAGES) {
    const required = st.artifacts.filter((f) => f.endsWith(".json"));
    const present = required.every((f) => {
      const a = arts.find((x) => x.file === f);
      return a && a.status !== "missing";
    });
    if (present && required.length > 0) currentStage = st.id;
  }

  // Status reflects EVERY gate the client has reached, not just the latest stage's.
  // A gate is "reached" once the stage it guards has its artifacts present. This
  // way a pending/stale Checkpoint B is never silently dropped just because the
  // client has since produced a later (ungated) stage's artifact.
  const anyInvalid = arts.some((a) => a.status === "invalid" || a.status === "bad-json");
  let status: ClientSummary["status"] = currentStage === 0 ? "not-started" : "in-progress";
  let statusDetail = "";

  // Evaluate each reached gate in order (A, then B, then C).
  const reachedGates = STAGES.filter((s) => s.gateAfter && s.id <= currentStage).map((s) => s.gateAfter!);
  const gateStatus = (gate: "A" | "B" | "C") => {
    const cp = checkpoints.filter((c) => c.checkpoint === gate);
    if (cp.some((c) => c.status === "stale")) return "stale" as const;
    if (cp.some((c) => c.status === "changes-requested") && !cp.some((c) => c.status === "approved")) return "changes-requested" as const;
    if (cp.some((c) => c.status === "approved")) return "approved" as const;
    return "pending" as const;
  };

  if (anyInvalid) {
    status = "blocked";
    statusDetail = "An artifact fails its schema";
  } else if (reachedGates.length > 0) {
    // First unresolved gate (stale > changes-requested > pending) drives the badge.
    const stale = reachedGates.find((g) => gateStatus(g) === "stale");
    const changes = reachedGates.find((g) => gateStatus(g) === "changes-requested");
    const pending = reachedGates.find((g) => gateStatus(g) === "pending");
    if (stale) {
      status = "awaiting-checkpoint";
      statusDetail = `Checkpoint ${stale} stale — needs re-approval`;
    } else if (changes) {
      status = "blocked";
      statusDetail = `Checkpoint ${changes}: changes requested`;
    } else if (pending) {
      status = "awaiting-checkpoint";
      statusDetail = `Awaiting Checkpoint ${pending}`;
    } else {
      status = "approved";
      statusDetail = `Checkpoints ${reachedGates.join(", ")} approved`;
    }
  }

  const updatedAt = arts.reduce<string | null>((max, a) => {
    if (a.mtime && (!max || a.mtime > max)) return a.mtime;
    return max;
  }, null);

  return {
    slug,
    name: intake?.name ?? slug,
    domain: intake?.domain ?? null,
    currentStage,
    status,
    statusDetail,
    updatedAt,
  };
}

export async function getAllClientSummaries(): Promise<ClientSummary[]> {
  const slugs = listClientSlugs();
  const summaries = await Promise.all(slugs.map(getClientSummary));
  return summaries.sort((a, b) => a.name.localeCompare(b.name));
}

// Raw artifact JSON/markdown for the readable renderers.
export function readArtifact(slug: string, file: string): { json: any | null; text: string | null } {
  const p = artifactPath(slug, file);
  if (!existsSync(p)) return { json: null, text: null };
  const text = readFileSync(p, "utf8");
  if (file.endsWith(".md")) return { json: null, text };
  return { json: safeRead(p), text };
}

export function readMoodboards(slug: string): any[] {
  const dir = paths(slug).moodboards;
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f: string) => /^moodboard-\d+\.json$/.test(f))
    .sort()
    .map((f: string) => safeRead(join(dir, f)))
    .filter(Boolean);
}
