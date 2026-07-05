"use client";

import { useState, useTransition } from "react";
import { approveCheckpoint, requestChanges } from "@/lib/actions";
import type { CheckpointState } from "@/lib/pipeline";
import { StatusPill } from "./ui";

// Internal gate control for Checkpoints A and C. Captures reviewer + notes and
// writes the checkpoint record (same file the CLI writes). B is client-facing and
// handled elsewhere; it renders read-only here.
export function CheckpointPanel({ slug, state, readOnly }: { slug: string; state: CheckpointState; readOnly?: boolean }) {
  const [approver, setApprover] = useState("");
  const [notes, setNotes] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const gate = state.checkpoint;
  const wave = state.wave;

  function submit(kind: "approve" | "changes") {
    setMsg(null);
    start(async () => {
      const fn = kind === "approve" ? approveCheckpoint : requestChanges;
      const r = await fn(slug, gate, wave, approver, notes);
      setMsg(r.message);
      if (r.ok && kind === "changes") setNotes("");
    });
  }

  return (
    <div className="rounded-xl border border-edge bg-panel p-5">
      <div className="mb-2 flex items-center justify-between">
        <h4 className="font-semibold">
          Checkpoint {gate}{wave ? ` · ${wave}` : ""}
        </h4>
        <StatusPill status={state.status} />
      </div>
      <p className="mb-3 text-xs text-faint">
        Reviews: {state.reviews.map((r) => r.replace("06-", "").replace("07-", "").replace(".json", "")).join(", ")}
      </p>

      {state.status === "stale" && state.drifted.length > 0 && (
        <p className="mb-3 rounded-lg border border-warn/30 bg-warn/10 p-2 text-xs text-warn">
          Upstream changed — re-approval needed: {state.drifted.join(", ")}
        </p>
      )}
      {state.approver && (
        <p className="mb-3 text-xs text-faint">
          Last decision by <span className="text-muted">{state.approver}</span>
          {state.decided_at ? ` · ${new Date(state.decided_at).toLocaleString()}` : ""}
          {state.notes ? ` — “${state.notes}”` : ""}
        </p>
      )}

      {readOnly ? (
        <p className="text-xs text-faint">Client-facing gate — decided from the client&apos;s approval link.</p>
      ) : (
        <div className="space-y-2">
          <input
            value={approver}
            onChange={(e) => setApprover(e.target.value)}
            placeholder="Your name (reviewer)"
            className="w-full rounded-lg border border-edge bg-canvas px-3 py-1.5 text-sm outline-none focus:border-accent"
          />
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes / reason (required to request changes)"
            rows={2}
            className="w-full rounded-lg border border-edge bg-canvas px-3 py-1.5 text-sm outline-none focus:border-accent"
          />
          <div className="flex gap-2">
            <button
              onClick={() => submit("approve")}
              disabled={pending}
              className="rounded-lg bg-good/90 px-3 py-1.5 text-sm font-medium text-canvas transition hover:brightness-110 disabled:opacity-50"
            >
              Approve
            </button>
            <button
              onClick={() => submit("changes")}
              disabled={pending}
              className="rounded-lg border border-bad/40 bg-bad/10 px-3 py-1.5 text-sm font-medium text-bad transition hover:bg-bad/20 disabled:opacity-50"
            >
              Request changes
            </button>
          </div>
          {msg && <p className="text-xs text-muted">{msg}</p>}
        </div>
      )}
    </div>
  );
}
