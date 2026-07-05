"use client";

import { useState, useTransition } from "react";
import { submitQuestionnaire } from "@/lib/actions";
import { PortalCard, PortalButton, PortalNotice } from "./portal-ui";

interface Q {
  id: string;
  text: string;
  rationale?: string;
}

// Client questionnaire form. Renders questions in plain language (no rationale/
// gap jargon shown — that's internal). Submits to onboarding-answers.json.
export function QuestionnaireForm({ slug, questions, prior }: { slug: string; questions: Q[]; prior: { id: string; answer: string }[] }) {
  const priorMap = Object.fromEntries(prior.map((p) => [p.id, p.answer]));
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(questions.map((q) => [q.id, priorMap[q.id] ?? ""])),
  );
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();

  function submit() {
    setResult(null);
    const answers = questions.map((q) => ({ id: q.id, question: q.text, answer: values[q.id] ?? "" }));
    start(async () => {
      const r = await submitQuestionnaire(slug, answers);
      setResult(r);
      if (r.ok) window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  if (result?.ok) {
    return <PortalNotice tone="success">{result.message}</PortalNotice>;
  }

  return (
    <div className="space-y-4">
      {questions.map((q, i) => (
        <PortalCard key={q.id}>
          <label className="block">
            <span className="text-sm font-medium text-[#8a6a2f]">Question {i + 1}</span>
            <span className="mt-1 block text-base font-medium text-[#2b2b2b]">{q.text}</span>
            <textarea
              value={values[q.id] ?? ""}
              onChange={(e) => setValues((v) => ({ ...v, [q.id]: e.target.value }))}
              rows={3}
              placeholder="Your answer…"
              className="mt-3 w-full rounded-xl border border-[#e0dacf] bg-[#fcfbf9] px-4 py-3 text-sm outline-none focus:border-[#3d5a47]"
            />
          </label>
        </PortalCard>
      ))}
      {result && !result.ok && <PortalNotice tone="warn">{result.message}</PortalNotice>}
      <div className="flex items-center gap-3">
        <PortalButton onClick={submit} disabled={pending}>
          {pending ? "Sending…" : "Submit answers"}
        </PortalButton>
        <span className="text-xs text-[#9a948b]">You can come back and edit these anytime.</span>
      </div>
    </div>
  );
}
