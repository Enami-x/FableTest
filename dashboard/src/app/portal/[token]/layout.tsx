// Public client portal shell. Deliberately light, warm, and chrome-free — no
// console navigation, no internal jargon. A client only ever sees their own
// pages, reached by their unique link.
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f7f5f1] text-[#2b2b2b]">
      <div className="mx-auto max-w-2xl px-5 py-10 sm:py-16">{children}</div>
      <footer className="pb-10 text-center text-xs text-[#9a948b]">Powered by PyroSynergy</footer>
    </div>
  );
}
