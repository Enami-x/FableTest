"use client";

import { useState, useTransition } from "react";
import { submitBriefDecision } from "@/lib/actions";
import { PortalCard, PortalButton, PortalNotice } from "./portal-ui";

// Client-facing Checkpoint B decision. Approve outright, or request changes with
// feedback tied to specific pages — captured per page, not one vague blob.
export function BriefApproval({ slug, pages, alreadyApproved }: { slug: string; pages: string[]; alreadyApproved?: boolean }) {
  const [mode, setMode] = useState<"idle" | "changes">("idle");
  const [clientName, setClientName] = useState("");
  const [general, setGeneral] = useState("");
  const [byPage, setByPage] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();

  function decide(decision: "approve" | "changes") {
    setResult(null);
    const feedbackByPage = pages.map((p) => ({ page: p, feedback: byPage[p] ?? "" }));
    start(async () => {
      const r = await submitBriefDecision(slug, decision, clientName, feedbackByPage, general);
      setResult(r);
      if (r.ok) window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
    });
  }

  if (result?.ok) return <PortalNotice tone="success">{result.message}</PortalNotice>;

  return (
    <PortalCard>
      <h2 className="text-lg font-semibold">{alreadyApproved ? "Add another note" : "Your decision"}</h2>
      <p className="mt-1 text-sm text-[#5f594f]">
        {alreadyApproved ? "You've approved this plan. You can still send us notes below." : "Happy with the plan? Approve it and we'll start building. Want tweaks? Tell us where."}
      </p>

      <div className="mt-4">
        <label className="block text-sm font-medium text-[#5f594f]">Your name</label>
        <input
          value={clientName}
          onChange={(e) => setClientName(e.target.value)}
          placeholder="So we know who approved"
          className="mt-1 w-full rounded-xl border border-[#e0dacf] bg-[#fcfbf9] px-4 py-2.5 text-sm outline-none focus:border-[#3d5a47]"
        />
      </div>

      {mode === "idle" && !alreadyApproved && (
        <div className="mt-5 flex flex-wrap gap-3">
          <PortalButton onClick={() => decide("approve")} disabled={pending}>
            {pending ? "Sending…" : "Approve this plan"}
          </PortalButton>
          <PortalButton variant="ghost" onClick={() => setMode("changes")} disabled={pending}>
            Request changes
          </PortalButton>
        </div>
      )}

      {(mode === "changes" || alreadyApproved) && (
        <div className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#5f594f]">General comments (optional)</label>
            <textarea
              value={general}
              onChange={(e) => setGeneral(e.target.value)}
              rows={2}
              placeholder="Anything about the overall look, tone, or plan…"
              className="mt-1 w-full rounded-xl border border-[#e0dacf] bg-[#fcfbf9] px-4 py-2.5 text-sm outline-none focus:border-[#3d5a47]"
            />
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-[#5f594f]">Comments on specific pages (optional)</p>
            <div className="space-y-2">
              {pages.map((p) => (
                <div key={p}>
                  <label className="text-xs font-medium text-[#8a8378]">{p}</label>
                  <textarea
                    value={byPage[p] ?? ""}
                    onChange={(e) => setByPage((v) => ({ ...v, [p]: e.target.value }))}
                    rows={2}
                    placeholder={`What would you change about the ${p} page?`}
                    className="mt-1 w-full rounded-xl border border-[#e0dacf] bg-[#fcfbf9] px-4 py-2 text-sm outline-none focus:border-[#3d5a47]"
                  />
                </div>
              ))}
            </div>
          </div>
          {result && !result.ok && <PortalNotice tone="warn">{result.message}</PortalNotice>}
          <div className="flex flex-wrap gap-3">
            <PortalButton onClick={() => decide("changes")} disabled={pending}>
              {pending ? "Sending…" : "Send my feedback"}
            </PortalButton>
            {!alreadyApproved && (
              <PortalButton variant="ghost" onClick={() => setMode("idle")} disabled={pending}>
                Cancel
              </PortalButton>
            )}
          </div>
        </div>
      )}
      {result && !result.ok && mode === "idle" && <div className="mt-3"><PortalNotice tone="warn">{result.message}</PortalNotice></div>}
    </PortalCard>
  );
}
