import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveToken } from "@/lib/portal";
import { readArtifact, readMoodboards, getCheckpointStates } from "@/lib/pipeline";
import { PortalHeading, PortalNotice, PortalCard } from "@/components/portal-ui";
import { BriefApproval } from "@/components/BriefApproval";

export const dynamic = "force-dynamic";

// Flatten a token color map into light swatches for the client view.
function swatches(tokens: any): { name: string; hex: string }[] {
  const out: { name: string; hex: string }[] = [];
  const colors = tokens?.colors ?? {};
  for (const [k, v] of Object.entries(colors)) {
    if (typeof v === "string") out.push({ name: k, hex: v });
    else if (v && typeof v === "object") {
      const def = (v as any).DEFAULT;
      if (def) out.push({ name: k, hex: def });
    }
  }
  return out;
}

export default function BriefPage({ params }: { params: { token: string } }) {
  const slug = resolveToken(params.token);
  if (!slug) notFound();

  const brief = readArtifact(slug, "06-build-brief.json").json;
  const selected = readArtifact(slug, "05-selected-direction.json").json;
  const boards = readMoodboards(slug);
  const chosen = boards.find((b) => b.option === selected?.selected_option);
  const bState = getCheckpointStates(slug).find((c) => c.checkpoint === "B" && c.status !== "not-approved");

  if (!brief) {
    return (
      <div>
        <Link href={`/portal/${params.token}`} className="text-sm text-[#8a8378] hover:underline">← Back</Link>
        <div className="mt-4"><PortalNotice tone="warn">Your website plan isn&apos;t ready to review yet. We&apos;ll email you when it is.</PortalNotice></div>
      </div>
    );
  }

  const tokens = brief.design?.tokens ?? chosen?.tokens;
  const pages = (brief.copy?.pages ?? []).filter((p: any) => !p.is_legal);
  const fonts = tokens?.fontFamily ?? {};

  return (
    <div>
      <Link href={`/portal/${params.token}`} className="text-sm text-[#8a8378] hover:underline">← Back</Link>
      <div className="mt-4">
        <PortalHeading
          eyebrow="Step 2 · Your approval"
          title="Your website plan"
          intro="Here's the look and feel we're proposing, and every page we'll build. Have a read, then approve it or tell us what you'd like to change."
        />
      </div>

      {bState?.status === "approved" && (
        <div className="mb-6"><PortalNotice tone="success">You approved this plan — thank you! Your build is underway. You can still review it below.</PortalNotice></div>
      )}
      {bState?.status === "changes-requested" && (
        <div className="mb-6"><PortalNotice tone="info">We received your change requests and we&apos;re working on them. Feel free to add more below.</PortalNotice></div>
      )}

      {/* Design direction */}
      <PortalCard className="mb-6">
        <h2 className="text-lg font-semibold">The look &amp; feel</h2>
        {chosen?.label && <p className="mt-1 text-sm font-medium text-[#b08a5a]">{chosen.label}</p>}
        {chosen?.rationale && <p className="mt-2 text-sm text-[#5f594f]">{chosen.rationale}</p>}
        {tokens && (
          <div className="mt-4 flex flex-wrap gap-3">
            {swatches(tokens).map((c) => (
              <div key={c.name} className="text-center">
                <div className="h-14 w-14 rounded-xl border border-[#e7e2d9]" style={{ background: c.hex }} />
                <div className="mt-1 text-[11px] capitalize text-[#8a8378]">{c.name}</div>
              </div>
            ))}
          </div>
        )}
        {(fonts.heading || fonts.body) && (
          <p className="mt-4 text-sm text-[#5f594f]">
            Typefaces: <strong>{Array.isArray(fonts.heading) ? fonts.heading[0] : fonts.heading}</strong> for headings
            {fonts.body && <> · <strong>{Array.isArray(fonts.body) ? fonts.body[0] : fonts.body}</strong> for text</>}
          </p>
        )}
      </PortalCard>

      {/* Page-by-page plan */}
      <h2 className="mb-3 text-lg font-semibold">The pages we&apos;ll build</h2>
      <div className="mb-8 space-y-4">
        {pages.map((p: any) => (
          <PortalCard key={p.slug}>
            <h3 className="text-base font-semibold">{p.title}</h3>
            {p.purpose && <p className="mt-1 text-sm text-[#5f594f]">{p.purpose}</p>}
            <div className="mt-3 space-y-2">
              {(p.blocks ?? []).map((b: any, k: number) => (
                <div key={k} className="rounded-xl bg-[#f7f5f1] px-4 py-3">
                  {b.heading && <div className="font-medium text-[#2b2b2b]">{b.heading}</div>}
                  {b.subhead && <div className="text-sm text-[#5f594f]">{b.subhead}</div>}
                  {b.body && <div className="mt-1 text-sm text-[#5f594f]">{b.body}</div>}
                  {!b.heading && !b.subhead && !b.body && (
                    <div className="text-sm italic text-[#9a948b]">{b.block_type.replace(/-/g, " ")} section</div>
                  )}
                </div>
              ))}
            </div>
          </PortalCard>
        ))}
      </div>

      {/* Decision */}
      <BriefApproval
        slug={slug}
        pages={pages.map((p: any) => p.title)}
        alreadyApproved={bState?.status === "approved"}
      />
    </div>
  );
}
