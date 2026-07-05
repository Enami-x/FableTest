import Link from "next/link";
import { notFound } from "next/navigation";
import {
  STAGES,
  getClientSummary,
  getArtifactStates,
  getCheckpointStates,
  readArtifact,
  readMoodboards,
  listClientSlugs,
  type StageDef,
} from "@/lib/pipeline";
import { ArtifactView } from "@/components/renderers";
import { Moodboards } from "@/components/Moodboards";
import { RunPanel } from "@/components/RunPanel";
import { CheckpointPanel } from "@/components/CheckpointPanel";
import { PortalLinks } from "@/components/PortalLinks";
import { StatusPill, Card, Chip, Empty } from "@/components/ui";
import { ensureToken, readAnswers } from "@/lib/portal";

export const dynamic = "force-dynamic";

function artStatusMark(status: string) {
  const map: Record<string, string> = {
    valid: "text-good", present: "text-good", invalid: "text-bad",
    "bad-json": "text-bad", missing: "text-faint",
  };
  const sym: Record<string, string> = {
    valid: "●", present: "●", invalid: "✕", "bad-json": "✕", missing: "○",
  };
  return <span className={map[status] ?? "text-faint"}>{sym[status] ?? "○"}</span>;
}

export default async function ClientPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { stage?: string };
}) {
  const { slug } = params;
  if (!listClientSlugs().includes(slug)) notFound();

  const [summary, arts, checkpoints] = await Promise.all([
    getClientSummary(slug),
    getArtifactStates(slug),
    Promise.resolve(getCheckpointStates(slug)),
  ]);

  const selectedStage = Number(searchParams.stage) || summary.currentStage || 1;
  const stage: StageDef = STAGES.find((s) => s.id === selectedStage) ?? STAGES[0];

  const artOf = (file: string) => arts.find((a) => a.file === file);

  // Client-facing portal: ensure a token exists and note questionnaire status.
  const token = ensureToken(slug);
  const answers = readAnswers(slug);

  return (
    <div>
      <div className="mb-6">
        <Link href="/" className="text-xs text-faint hover:text-muted">← All clients</Link>
        <div className="mt-2 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">{summary.name}</h1>
            <p className="text-sm text-faint">
              {summary.domain ?? "no domain"} · <span className="font-mono">{slug}</span>
            </p>
          </div>
          <div className="text-right">
            <StatusPill status={summary.status} />
            <p className="mt-1 text-xs text-faint">{summary.statusDetail || `Stage ${summary.currentStage}/9`}</p>
          </div>
        </div>
      </div>

      <Card className="mb-6 p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Client links</h3>
          <span className="text-xs text-faint">
            Questionnaire: {answers ? <span className="text-good">submitted {new Date(answers.submitted_at).toLocaleDateString()}</span> : <span className="text-faint">not yet</span>}
          </span>
        </div>
        <PortalLinks token={token} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        {/* Stage rail */}
        <nav className="space-y-1">
          {STAGES.map((s) => {
            const active = s.id === selectedStage;
            const reached = s.id <= summary.currentStage;
            return (
              <Link
                key={s.id}
                href={`/clients/${slug}?stage=${s.id}`}
                className={`block rounded-lg border px-3 py-2 text-sm transition ${
                  active ? "border-accent/50 bg-accent/10" : "border-transparent hover:border-edge hover:bg-panel"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={reached ? "text-ink" : "text-faint"}>
                    <span className="mr-1.5 font-mono text-xs text-faint">{s.id}</span>
                    {s.name}
                  </span>
                  {reached && <span className="text-good">●</span>}
                </div>
                {s.gateAfter && <span className="ml-5 text-[10px] uppercase tracking-wide text-warn">gate {s.gateAfter}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Stage detail */}
        <div>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-faint">{stage.layer}</p>
              <h2 className="text-lg font-semibold">Stage {stage.id} · {stage.name}</h2>
            </div>
            {stage.producer.kind === "skill" ? (
              <Chip>via Claude skill · {stage.producer.skill}</Chip>
            ) : (
              <Chip tone="accent">scripted · {stage.producer.script}</Chip>
            )}
          </div>

          {/* Run controls (scripted stages only) */}
          {stage.producer.kind === "script" && (
            <Card className="mb-5 p-4">
              <p className="mb-3 text-sm text-muted">
                Run this stage&apos;s script for <span className="font-mono text-xs">{slug}</span>. Output streams live; artifact states refresh on completion.
              </p>
              <RunPanel slug={slug} script={stage.producer.script.replace(".mjs", "")} label={stage.producer.label} />
            </Card>
          )}
          {stage.producer.kind === "skill" && (
            <Card className="mb-5 p-4">
              <p className="text-sm text-muted">
                This stage is produced by the <span className="font-mono text-xs">{stage.producer.skill}</span> Claude Code skill (reasoning work, no CLI runner). Its artifacts appear below once generated.
              </p>
            </Card>
          )}

          {/* Mood boards for stage 5 */}
          {stage.id === 5 && (
            <div className="mb-5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-muted">Mood board options</h3>
              </div>
              <Moodboards
                boards={readMoodboards(slug)}
                selectedOption={readArtifact(slug, "05-selected-direction.json").json?.selected_option}
              />
              <div className="mt-3">
                <RunPanel slug={slug} script="validate-moodboards" label="Validate mood boards" />
              </div>
            </div>
          )}

          {/* Artifacts */}
          <div className="space-y-6">
            {stage.artifacts.map((file) => {
              const st = artOf(file);
              const { json, text } = st && st.status !== "missing" ? readArtifact(slug, file) : { json: null, text: null };
              return (
                <div key={file}>
                  <div className="mb-2 flex items-center gap-2 text-sm">
                    {artStatusMark(st?.status ?? "missing")}
                    <span className="font-mono text-xs text-faint">{file}</span>
                    {st?.status === "invalid" && <Chip tone="warn">fails schema</Chip>}
                    {st?.mtime && <span className="ml-auto text-[10px] text-faint">{new Date(st.mtime).toLocaleString()}</span>}
                  </div>
                  {!st || st.status === "missing" ? (
                    <Empty>Not generated yet.</Empty>
                  ) : (
                    <ArtifactView file={file} json={json} text={text} />
                  )}
                </div>
              );
            })}
          </div>

          {/* Gate for this stage */}
          {stage.gateAfter && (
            <div className="mt-6">
              <h3 className="mb-2 text-sm font-semibold text-muted">Checkpoint {stage.gateAfter}</h3>
              <div className="grid gap-3">
                {checkpoints
                  .filter((c) => c.checkpoint === stage.gateAfter)
                  .map((c, k) => (
                    <CheckpointPanel key={k} slug={slug} state={c} readOnly={c.checkpoint === "B"} />
                  ))}
              </div>
              {stage.gateAfter === "B" && (
                <p className="mt-2 text-xs text-faint">
                  Checkpoint B is the client-facing build-brief approval — decided from the client&apos;s link (coming in the client-facing phase).
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
