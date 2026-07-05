import type { ReactNode } from "react";

// Shared presentational atoms for the console. Kept tiny and server-safe.

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    approved: "bg-good/15 text-good border-good/30",
    "in-progress": "bg-accent/15 text-accent border-accent/30",
    "awaiting-checkpoint": "bg-warn/15 text-warn border-warn/30",
    blocked: "bg-bad/15 text-bad border-bad/30",
    "not-started": "bg-panel2 text-faint border-edge",
    stale: "bg-warn/15 text-warn border-warn/30",
    "changes-requested": "bg-bad/15 text-bad border-bad/30",
    "not-approved": "bg-panel2 text-faint border-edge",
  };
  const label = status.replace(/-/g, " ");
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${map[status] ?? "bg-panel2 text-faint border-edge"}`}>
      {label}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-edge bg-panel ${className}`}>{children}</div>;
}

export function Section({ title, subtitle, children, actions }: { title: string; subtitle?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="mb-8">
      <div className="mb-3 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {subtitle && <p className="text-sm text-faint">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function KeyVal({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs uppercase tracking-wide text-faint">{label}</dt>
      <dd className="text-sm text-ink">{children}</dd>
    </div>
  );
}

export function Chip({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "accent" | "warn" }) {
  const tones = {
    default: "bg-panel2 text-muted border-edge",
    accent: "bg-accent/10 text-accent border-accent/30",
    warn: "bg-warn/10 text-warn border-warn/30",
  };
  return <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs ${tones[tone]}`}>{children}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-edge bg-panel/40 p-6 text-center text-sm text-faint">{children}</div>;
}
