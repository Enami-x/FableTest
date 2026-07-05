import Link from "next/link";
import { getAllClientSummaries, STAGES } from "@/lib/pipeline";
import { StatusPill, Card, Empty } from "@/components/ui";

export const dynamic = "force-dynamic";

function StageBar({ current }: { current: number }) {
  return (
    <div className="flex items-center gap-1">
      {STAGES.map((s) => (
        <div
          key={s.id}
          title={`Stage ${s.id}: ${s.name}`}
          className={`h-1.5 w-5 rounded-full ${s.id <= current ? "bg-accent" : "bg-edge"}`}
        />
      ))}
    </div>
  );
}

export default async function HomePage() {
  const clients = await getAllClientSummaries();

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Clients</h1>
          <p className="text-sm text-faint">{clients.length} in the pipeline · 9 stages · gates at A / B / C</p>
        </div>
      </div>

      {clients.length === 0 ? (
        <Empty>No clients yet. Scaffold one with the CLI: <code className="font-mono">npm run new-client -- &lt;slug&gt; &quot;Name&quot;</code></Empty>
      ) : (
        <div className="grid gap-3">
          {clients.map((c) => {
            const stage = STAGES.find((s) => s.id === c.currentStage);
            return (
              <Link key={c.slug} href={`/clients/${c.slug}`} className="block">
                <Card className="p-4 transition hover:border-accent/50">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-3">
                        <h3 className="truncate text-base font-semibold">{c.name}</h3>
                        <StatusPill status={c.status} />
                      </div>
                      <p className="mt-0.5 truncate text-sm text-faint">
                        {c.domain ?? "no domain"} · <span className="font-mono text-xs">{c.slug}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <span className="text-sm text-muted">
                        Stage {c.currentStage}/9{stage ? ` · ${stage.name}` : ""}
                      </span>
                      <StageBar current={c.currentStage} />
                    </div>
                  </div>
                  {c.statusDetail && (
                    <p className="mt-3 border-t border-edge/60 pt-2 text-xs text-faint">{c.statusDetail}</p>
                  )}
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
