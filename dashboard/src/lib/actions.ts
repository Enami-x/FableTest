"use server";

import { existsSync, writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { revalidatePath } from "next/cache";
// @ts-expect-error - plain Node ESM, no types
import { clientDir } from "../../../scripts/lib/client-paths.mjs";
// @ts-expect-error - plain Node ESM, no types
import { recordApproval, sha256File, CHECKPOINT_GATES } from "../../../scripts/lib/checkpoint.mjs";
// @ts-expect-error - plain Node ESM, no types
import { paths, artifactPath } from "../../../scripts/lib/client-paths.mjs";
// @ts-expect-error - plain Node ESM, no types
import { validate } from "../../../scripts/lib/schema-validate.mjs";

export interface CheckpointResult {
  ok: boolean;
  message: string;
}

// Approve — delegates to the pipeline's own recordApproval so the written file is
// byte-identical to what the CLI produces (same hashing, same filename).
export async function approveCheckpoint(
  slug: string,
  gate: "A" | "B" | "C",
  wave: string | null,
  approver: string,
  notes: string,
): Promise<CheckpointResult> {
  try {
    const record = recordApproval(slug, gate, approver || "internal-reviewer", notes || "", wave);
    const { valid, errors } = validate(record, "checkpoint");
    if (!valid) return { ok: false, message: `Recorded but failed schema: ${errors.join("; ")}` };
    revalidatePath(`/clients/${slug}`);
    revalidatePath("/");
    return { ok: true, message: `Checkpoint ${wave ? `${gate} (${wave})` : gate} approved.` };
  } catch (e: any) {
    return { ok: false, message: e.message };
  }
}

// Request changes — writes a checkpoint record with status "changes-requested"
// (an allowed value in checkpoint.schema.json). Mirrors recordApproval's file
// layout so it validates and is picked up by the same loader.
export async function requestChanges(
  slug: string,
  gate: "A" | "B" | "C",
  wave: string | null,
  approver: string,
  notes: string,
): Promise<CheckpointResult> {
  try {
    if (!notes.trim()) return { ok: false, message: "Please describe the changes requested." };
    const files: string[] = CHECKPOINT_GATES[gate];
    const reviewed_artifacts = files.map((file) => {
      const p = artifactPath(slug, file);
      if (!existsSync(p)) throw new Error(`Missing ${file}`);
      return { path: `artifacts/${file}`, sha256: sha256File(p) };
    });
    const record: any = {
      client_slug: slug,
      checkpoint: gate,
      ...(wave ? { wave } : {}),
      status: "changes-requested",
      decided_at: new Date().toISOString(),
      approver: approver || "internal-reviewer",
      notes,
      reviewed_artifacts,
    };
    const { valid, errors } = validate(record, "checkpoint");
    if (!valid) return { ok: false, message: `Failed schema: ${errors.join("; ")}` };
    const dir = paths(slug).checkpoints;
    mkdirSync(dir, { recursive: true });
    const filename = wave ? `checkpoint-${gate}-${wave}.json` : `checkpoint-${gate}.json`;
    writeFileSync(join(dir, filename), JSON.stringify(record, null, 2) + "\n");
    revalidatePath(`/clients/${slug}`);
    revalidatePath("/");
    return { ok: true, message: `Changes requested on Checkpoint ${gate}.` };
  } catch (e: any) {
    return { ok: false, message: e.message };
  }
}

// ---------------------------------------------------------------------------
// Client-facing portal actions. These are reached from a client's public token
// link (no login). They still write into the same clients/<slug>/ workspace.
// ---------------------------------------------------------------------------

// Stage 2: client submits questionnaire answers → onboarding-answers.json.
// No pipeline consumer exists yet and there's no schema for this file, so we
// write a clean, self-describing shape. (Flagged to the team — see note in code.)
export async function submitQuestionnaire(
  slug: string,
  answers: { id: string; question: string; answer: string }[],
): Promise<CheckpointResult> {
  try {
    const answered = answers.filter((a) => a.answer.trim());
    if (answered.length === 0) return { ok: false, message: "Please answer at least one question before submitting." };
    const record = {
      client_slug: slug,
      submitted_at: new Date().toISOString(),
      answers,
    };
    const dir = join(clientDir(slug), "artifacts");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "onboarding-answers.json"), JSON.stringify(record, null, 2) + "\n");
    revalidatePath(`/clients/${slug}`);
    return { ok: true, message: "Thank you — your answers have been sent to the team." };
  } catch (e: any) {
    return { ok: false, message: e.message };
  }
}

// Checkpoint B (client-facing): the client approves the build brief or requests
// changes with feedback tied to specific pages/sections. Delegates to the same
// approve / request-changes writers used internally, composing per-section
// feedback into the (free-text) notes field so it validates against the schema.
export async function submitBriefDecision(
  slug: string,
  decision: "approve" | "changes",
  clientName: string,
  feedbackByPage: { page: string; feedback: string }[],
  generalNote: string,
): Promise<CheckpointResult> {
  const who = clientName.trim() || "client";
  if (decision === "approve") {
    return approveCheckpoint(slug, "B", null, who, generalNote.trim() || "Approved by client via portal.");
  }
  const parts = feedbackByPage
    .filter((f) => f.feedback.trim())
    .map((f) => `[${f.page}] ${f.feedback.trim()}`);
  if (generalNote.trim()) parts.unshift(`[General] ${generalNote.trim()}`);
  const notes = parts.join("\n");
  if (!notes) return { ok: false, message: "Please add at least one comment describing the change you'd like." };
  return requestChanges(slug, "B", null, who, notes);
}
