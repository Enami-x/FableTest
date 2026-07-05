"use client";

import { useState, useEffect } from "react";

// Shows the client's public portal links so staff can copy and send them.
// URLs are built from the current origin at render time.
export function PortalLinks({ token }: { token: string }) {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  useEffect(() => setOrigin(window.location.origin), []);

  const links = [
    { label: "Questionnaire", path: `/portal/${token}/questionnaire` },
    { label: "Brief approval", path: `/portal/${token}/brief` },
    { label: "Portal home", path: `/portal/${token}` },
  ];

  async function copy(url: string, label: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(label);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <div className="space-y-2">
      {links.map((l) => {
        const url = origin + l.path;
        return (
          <div key={l.path} className="flex items-center gap-2">
            <span className="w-28 shrink-0 text-xs text-faint">{l.label}</span>
            <code className="flex-1 truncate rounded-md border border-edge bg-canvas px-2 py-1 font-mono text-[11px] text-muted">{url}</code>
            <button
              onClick={() => copy(url, l.label)}
              className="shrink-0 rounded-md border border-edge px-2 py-1 text-xs text-muted transition hover:border-accent hover:text-accent"
            >
              {copied === l.label ? "Copied" : "Copy"}
            </button>
          </div>
        );
      })}
    </div>
  );
}
