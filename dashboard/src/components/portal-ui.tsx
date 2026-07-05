import type { ReactNode } from "react";

// Light, friendly presentational atoms for the client-facing portal. Kept
// separate from the dark console atoms so the two never bleed into each other.

export function PortalCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-[#e7e2d9] bg-white p-6 shadow-sm ${className}`}>{children}</div>;
}

export function PortalHeading({ eyebrow, title, intro }: { eyebrow?: string; title: string; intro?: string }) {
  return (
    <div className="mb-8">
      {eyebrow && <p className="mb-1 text-sm font-medium uppercase tracking-wide text-[#b08a5a]">{eyebrow}</p>}
      <h1 className="text-2xl font-semibold text-[#2b2b2b] sm:text-3xl">{title}</h1>
      {intro && <p className="mt-3 leading-relaxed text-[#5f594f]">{intro}</p>}
    </div>
  );
}

export function PortalButton({
  children,
  variant = "primary",
  ...props
}: { children: ReactNode; variant?: "primary" | "ghost" } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const styles =
    variant === "primary"
      ? "bg-[#3d5a47] text-white hover:brightness-110"
      : "border border-[#d9d2c6] bg-white text-[#5f594f] hover:bg-[#f2efe9]";
  return (
    <button
      {...props}
      className={`rounded-xl px-5 py-2.5 text-sm font-medium transition disabled:opacity-50 ${styles}`}
    >
      {children}
    </button>
  );
}

export function PortalNotice({ tone = "info", children }: { tone?: "info" | "success" | "warn"; children: ReactNode }) {
  const tones = {
    info: "border-[#cdd8e8] bg-[#eef3fa] text-[#3a4a63]",
    success: "border-[#c6e2cd] bg-[#eef7f0] text-[#2f5d3c]",
    warn: "border-[#ecd9b0] bg-[#fbf4e6] text-[#8a6a2f]",
  };
  return <div className={`rounded-xl border px-4 py-3 text-sm ${tones[tone]}`}>{children}</div>;
}
