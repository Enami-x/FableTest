import Link from "next/link";

// Internal console chrome — applies to the dashboard (client list + per-client
// views) but NOT to the public /portal client pages.
export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-edge bg-panel">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-accent" />
            PyroSynergy <span className="font-normal text-faint">Console</span>
          </Link>
          <span className="text-xs text-faint">internal · reads clients/&lt;slug&gt;/</span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </>
  );
}
