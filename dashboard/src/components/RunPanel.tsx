"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

// Triggers a whitelisted pipeline script and streams its stdout/stderr live.
// On completion it refreshes server data so artifact states update in place.
export function RunPanel({ slug, script, label }: { slug: string; script: string; label: string }) {
  const [log, setLog] = useState("");
  const [running, setRunning] = useState(false);
  const boxRef = useRef<HTMLPreElement>(null);
  const router = useRouter();

  async function run() {
    setLog("");
    setRunning(true);
    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ script, slug }),
      });
      if (!res.body) {
        setLog("No response stream.");
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        setLog((prev) => prev + dec.decode(value, { stream: true }));
        requestAnimationFrame(() => {
          if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
        });
      }
    } catch (e: any) {
      setLog((prev) => prev + `\n[client error] ${e.message}`);
    } finally {
      setRunning(false);
      router.refresh();
    }
  }

  return (
    <div>
      <button
        onClick={run}
        disabled={running}
        className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-canvas transition hover:brightness-110 disabled:opacity-50"
      >
        {running ? "Running…" : log ? `Re-run ${label}` : `Run ${label}`}
      </button>
      {log && (
        <pre
          ref={boxRef}
          className="mt-3 max-h-72 overflow-auto rounded-lg border border-edge bg-canvas p-3 font-mono text-xs leading-relaxed text-muted"
        >
          {log}
        </pre>
      )}
    </div>
  );
}
