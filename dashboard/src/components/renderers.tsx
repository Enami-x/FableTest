import { Card, KeyVal, Chip, Empty } from "./ui";

// ---------------------------------------------------------------------------
// Readable renderers: one per artifact type. Each takes the parsed JSON and
// renders a human page — no raw JSON, no jargon dumps. A generic fallback covers
// anything without a bespoke renderer so the UI never breaks on new artifacts.
// ---------------------------------------------------------------------------

function Grid({ children, cols = 2 }: { children: React.ReactNode; cols?: number }) {
  return <div className={`grid gap-4 sm:grid-cols-${cols}`}>{children}</div>;
}

function List({ items }: { items?: (string | null)[] }) {
  const clean = (items ?? []).filter(Boolean) as string[];
  if (clean.length === 0) return <span className="text-faint">—</span>;
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
      {clean.map((i, k) => (
        <li key={k}>{i}</li>
      ))}
    </ul>
  );
}

function Score({ value, label }: { value: number; label: string }) {
  const tone = value >= 80 ? "text-good" : value >= 60 ? "text-warn" : "text-bad";
  return (
    <div className="rounded-lg border border-edge bg-panel2 px-4 py-3">
      <div className={`text-2xl font-semibold ${tone}`}>{value}</div>
      <div className="text-xs text-faint">{label}</div>
    </div>
  );
}

/* ---- Stage 1: Footprint report ---- */
export function FootprintReport({ d }: { d: any }) {
  const w = d.web_presence ?? {};
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <Grid cols={2}>
          <KeyVal label="Business">{d.client?.name}</KeyVal>
          <KeyVal label="Industry (guessed)">{d.client?.industry_guess ?? "—"}</KeyVal>
          <KeyVal label="Location">{d.client?.location ?? "—"}</KeyVal>
          <KeyVal label="Contacts">{(d.client?.contacts ?? []).join(", ") || "—"}</KeyVal>
        </Grid>
      </Card>

      <Card className="p-5">
        <h4 className="mb-3 font-semibold">Current web presence</h4>
        <div className="mb-4 flex flex-wrap gap-3">
          {typeof w.performance_score === "number" && <Score value={w.performance_score} label="Performance" />}
          {typeof w.seo_score === "number" && <Score value={w.seo_score} label="SEO" />}
        </div>
        <Grid cols={2}>
          <KeyVal label="Current site">{w.current_site_url ?? "—"}</KeyVal>
          <KeyVal label="Tech stack">{(w.tech_stack ?? []).map((t: string) => <Chip key={t}>{t}</Chip>)}</KeyVal>
          <KeyVal label="Pages found"><List items={w.page_inventory} /></KeyVal>
        </Grid>
      </Card>

      {(d.socials ?? []).length > 0 && (
        <Card className="p-5">
          <h4 className="mb-3 font-semibold">Social presence</h4>
          <div className="space-y-3">
            {d.socials.map((s: any, k: number) => (
              <div key={k} className="rounded-lg border border-edge bg-panel2 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{s.platform} · {s.handle}</span>
                  <span className="text-xs text-faint">{s.follower_count?.toLocaleString?.() ?? "—"} followers · {s.activity_level} activity</span>
                </div>
                {s.tone_notes && <p className="mt-1 text-sm text-muted">{s.tone_notes}</p>}
              </div>
            ))}
          </div>
        </Card>
      )}

      {(d.gaps ?? []).length > 0 && (
        <Card className="p-5">
          <h4 className="mb-3 font-semibold">Gaps identified</h4>
          <List items={d.gaps} />
        </Card>
      )}
    </div>
  );
}

/* ---- Stage 2: Questionnaire ---- */
export function Questionnaire({ d }: { d: any }) {
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h4 className="mb-3 font-semibold">Questions ({(d.questions ?? []).length})</h4>
        <ol className="space-y-4">
          {(d.questions ?? []).map((q: any) => (
            <li key={q.id} className="border-l-2 border-accent/40 pl-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium text-ink">{q.text}</p>
                <Chip tone={q.kind === "core" ? "default" : "accent"}>{q.kind}</Chip>
              </div>
              {q.rationale && <p className="mt-1 text-sm text-faint">Why we ask: {q.rationale}</p>}
              {q.addresses_gap && <p className="mt-1 text-xs text-warn">Addresses gap: {q.addresses_gap}</p>}
            </li>
          ))}
        </ol>
      </Card>
      {(d.call_agenda ?? []).length > 0 && (
        <Card className="p-5">
          <h4 className="mb-3 font-semibold">Call agenda</h4>
          <ul className="space-y-2">
            {d.call_agenda.map((a: any, k: number) => (
              <li key={k} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted">{a.topic}</span>
                <Chip>{a.probe}</Chip>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

/* ---- Stage 2: Client profile ---- */
export function ClientProfile({ d }: { d: any }) {
  return (
    <div className="space-y-5">
      {(d.goals ?? []).length > 0 && (
        <Card className="p-5">
          <h4 className="mb-3 font-semibold">Goals</h4>
          <List items={d.goals} />
        </Card>
      )}
      {d.audience && (
        <Card className="p-5">
          <h4 className="mb-3 font-semibold">Audience</h4>
          {d.audience.description && <p className="mb-3 text-sm text-muted">{d.audience.description}</p>}
          <div className="flex flex-wrap gap-1.5">
            {(d.audience.segments ?? []).map((s: string) => <Chip key={s}>{s}</Chip>)}
          </div>
        </Card>
      )}
      <Card className="p-5">
        <Grid cols={2}>
          <KeyVal label="Brand voice">{(d.brand_voice ?? []).map((v: string) => <Chip key={v}>{v}</Chip>)}</KeyVal>
          <KeyVal label="Scope signal">
            {d.scope_signal ? <><Chip tone="accent">{d.scope_signal.suggested_tier}</Chip> <span className="text-faint">· {d.scope_signal.budget_band} budget</span></> : "—"}
          </KeyVal>
          <KeyVal label="Stated competitors"><List items={d.stated_competitors} /></KeyVal>
          <KeyVal label="Must-have features"><List items={d.must_have_features} /></KeyVal>
        </Grid>
      </Card>
      {d.content_ownership && (
        <Card className="p-5">
          <h4 className="mb-3 font-semibold">Content ownership</h4>
          <Grid cols={2}>
            <KeyVal label="Client supplies"><List items={d.content_ownership.client_supplies} /></KeyVal>
            <KeyVal label="We produce"><List items={d.content_ownership.we_produce} /></KeyVal>
          </Grid>
        </Card>
      )}
    </div>
  );
}

/* ---- Stage 3: Competitive research ---- */
export function CompetitiveResearch({ d }: { d: any }) {
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h4 className="mb-3 font-semibold">Competitors ({(d.competitors ?? []).length})</h4>
        <div className="space-y-3">
          {(d.competitors ?? []).map((c: any, k: number) => (
            <div key={k} className="rounded-lg border border-edge bg-panel2 p-4">
              <div className="flex items-center justify-between">
                <a href={c.url} target="_blank" className="font-medium text-accent hover:underline">{c.name}</a>
                <Chip tone={c.tier === "aspirational" ? "accent" : "default"}>{c.tier}</Chip>
              </div>
              {c.design_notes && <p className="mt-1 text-sm text-muted">{c.design_notes}</p>}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(c.messaging_themes ?? []).map((m: string) => <Chip key={m}>{m}</Chip>)}
              </div>
            </div>
          ))}
        </div>
      </Card>
      {d.audience_profile && (
        <Card className="p-5">
          <h4 className="mb-3 font-semibold">Audience profile</h4>
          <Grid cols={2}>
            <KeyVal label="Demographics">{d.audience_profile.demographics}</KeyVal>
            <KeyVal label="Sophistication">{d.audience_profile.sophistication}</KeyVal>
            <KeyVal label="Decision drivers"><List items={d.audience_profile.decision_drivers} /></KeyVal>
            <KeyVal label="Objections"><List items={d.audience_profile.objections} /></KeyVal>
          </Grid>
        </Card>
      )}
      {(d.positioning_gaps ?? []).length > 0 && (
        <Card className="p-5">
          <h4 className="mb-3 font-semibold">Positioning gaps</h4>
          <List items={d.positioning_gaps} />
        </Card>
      )}
    </div>
  );
}

/* ---- Stage 4: Direction inputs ---- */
export function DirectionInputs({ d }: { d: any }) {
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <KeyVal label="Positioning angle">
          <p className="text-base text-ink">{d.positioning_angle}</p>
        </KeyVal>
        <div className="mt-3">
          <Chip tone="accent">Scope tier {d.scope_tier}</Chip>
        </div>
      </Card>
      {(d.brand_voice_guardrails ?? []).length > 0 && (
        <Card className="p-5">
          <h4 className="mb-3 font-semibold">Brand voice guardrails</h4>
          <List items={d.brand_voice_guardrails} />
        </Card>
      )}
      {d.content_inventory && (
        <Card className="p-5">
          <h4 className="mb-3 font-semibold">Content inventory</h4>
          <Grid cols={2}>
            <KeyVal label="Exists"><List items={d.content_inventory.exists} /></KeyVal>
            <KeyVal label="To write"><List items={d.content_inventory.to_write} /></KeyVal>
          </Grid>
        </Card>
      )}
    </div>
  );
}

/* ---- Stage 5: Selected direction ---- */
export function SelectedDirection({ d }: { d: any }) {
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <Grid cols={2}>
          <KeyVal label="Selected option">#{d.selected_option}</KeyVal>
          <KeyVal label="Imagery direction"><List items={d.imagery_direction} /></KeyVal>
        </Grid>
        {(d.tweaks ?? []).length > 0 && (
          <div className="mt-4">
            <KeyVal label="Tweaks requested"><List items={d.tweaks} /></KeyVal>
          </div>
        )}
      </Card>
      {d.tokens && <TokenSwatches tokens={d.tokens} />}
    </div>
  );
}

export function TokenSwatches({ tokens }: { tokens: any }) {
  const colors = tokens.colors ?? {};
  const flat: { name: string; hex: string }[] = [];
  for (const [k, v] of Object.entries(colors)) {
    if (typeof v === "string") flat.push({ name: k, hex: v });
    else if (v && typeof v === "object") {
      for (const [kk, vv] of Object.entries(v as any)) {
        if (typeof vv === "string") flat.push({ name: `${k}.${kk}`, hex: vv });
      }
    }
  }
  return (
    <Card className="p-5">
      <h4 className="mb-3 font-semibold">Design tokens</h4>
      <div className="flex flex-wrap gap-3">
        {flat.map((c) => (
          <div key={c.name} className="text-center">
            <div className="h-12 w-12 rounded-lg border border-edge" style={{ background: c.hex }} />
            <div className="mt-1 text-[10px] text-faint">{c.name}</div>
          </div>
        ))}
      </div>
      {tokens.fontFamily && (
        <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted">
          {Object.entries(tokens.fontFamily).map(([k, v]: any) => (
            <span key={k}><span className="text-faint">{k}:</span> {Array.isArray(v) ? v[0] : v}</span>
          ))}
        </div>
      )}
    </Card>
  );
}

/* ---- Stage 6: Copy deck ---- */
export function CopyDeck({ d }: { d: any }) {
  return (
    <div className="space-y-4">
      {(d.pages ?? []).map((p: any, k: number) => (
        <Card key={k} className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h4 className="font-semibold">{p.title}</h4>
              <span className="font-mono text-xs text-faint">{p.slug}</span>
            </div>
            <div className="flex gap-1.5">
              {p.is_legal && <Chip>legal</Chip>}
              {p.priority && <Chip tone="accent">{p.priority}</Chip>}
            </div>
          </div>
          {p.purpose && <p className="mb-3 text-sm text-faint">{p.purpose}</p>}
          <div className="space-y-2">
            {(p.blocks ?? []).map((b: any, bk: number) => (
              <div key={bk} className="rounded-lg border border-edge bg-panel2 p-3">
                <div className="mb-1 text-[10px] uppercase tracking-wide text-faint">{b.block_type}</div>
                {b.heading && <div className="font-medium text-ink">{b.heading}</div>}
                {b.subhead && <div className="text-sm text-muted">{b.subhead}</div>}
                {b.body && <div className="mt-1 text-sm text-muted">{b.body}</div>}
                {b.cta && <div className="mt-1 text-xs text-accent">CTA: {b.cta.label} → {b.cta.href}</div>}
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}

/* ---- Stage 6: Build brief ---- */
export function BuildBrief({ d }: { d: any }) {
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <Grid cols={3}>
          <KeyVal label="Client">{d.client_name ?? d.client_slug}</KeyVal>
          <KeyVal label="Scope tier"><Chip tone="accent">{d.scope_tier}</Chip></KeyVal>
          <KeyVal label="Pages">{(d.copy?.pages ?? []).length}</KeyVal>
        </Grid>
      </Card>
      {d.design?.tokens && <TokenSwatches tokens={d.design.tokens} />}
      {(d.copy?.pages ?? []).length > 0 && (
        <Card className="p-5">
          <h4 className="mb-3 font-semibold">Pages in this brief</h4>
          <div className="flex flex-wrap gap-2">
            {d.copy.pages.map((p: any) => <Chip key={p.slug}>{p.title}</Chip>)}
          </div>
        </Card>
      )}
    </div>
  );
}

/* ---- Stage 6: Deployment waves ---- */
export function DeploymentWaves({ d }: { d: any }) {
  return (
    <div className="space-y-4">
      <Card className="p-5">
        <Grid cols={2}>
          <KeyVal label="URL strategy">{d.production_url_strategy?.mode}</KeyVal>
          <KeyVal label="Domain">{d.production_url_strategy?.domain ?? "—"}</KeyVal>
        </Grid>
      </Card>
      {(d.waves ?? []).map((w: any, k: number) => (
        <Card key={k} className="p-5">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="font-semibold">{w.wave_id} · {w.label}</h4>
            <Chip tone={w.status === "shipped" ? "accent" : "default"}>{w.status}</Chip>
          </div>
          <List items={w.pages} />
        </Card>
      ))}
    </div>
  );
}

/* ---- Auto-decided field: a choice the build stage made itself, no human gate.
   Surfaced with a visible "needs review" flag rather than buried in the stack. ---- */
function AutoDecided({ label, value }: { label: string; value: any }) {
  const display = value === null || value === undefined || value === "" ? "none" : String(value);
  return (
    <div className="rounded-lg border border-warn/30 bg-warn/5 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs uppercase tracking-wide text-faint">{label}</span>
        <span className="inline-flex items-center gap-1 rounded-full border border-warn/40 bg-warn/10 px-2 py-0.5 text-[10px] font-medium text-warn">
          ⚑ auto-decided · needs review
        </span>
      </div>
      <div className="mt-1 text-sm text-ink">{display}</div>
    </div>
  );
}

/* ---- Stage 7: Build manifest ---- */
export function BuildManifest({ d }: { d: any }) {
  const stack = d.stack ?? {};
  // Fields the build stage chose without a review gate — every one gets a flag.
  const autoStack = [
    { label: "Backend", value: stack.backend },
    { label: "CMS", value: stack.cms },
    { label: "Hosting target", value: stack.hosting_target },
  ];
  const frontendLooksMislabeled = typeof stack.frontend === "string" && /astro-equivalent|static html/i.test(stack.frontend);
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <Grid cols={3}>
          <KeyVal label="Scope tier"><Chip tone="accent">{d.scope_tier}</Chip></KeyVal>
          <KeyVal label="Site directory"><span className="font-mono text-xs">{d.site_dir}</span></KeyVal>
          <KeyVal label="Staging URL">{d.staging_url ?? "not deployed"}</KeyVal>
        </Grid>
      </Card>

      <Card className="p-5">
        <h4 className="mb-3 font-semibold">Stack</h4>
        <div className="mb-3">
          <KeyVal label="Frontend">{stack.frontend ?? "—"}</KeyVal>
          {frontendLooksMislabeled && (
            <p className="mt-1 rounded-md border border-warn/30 bg-warn/5 px-2 py-1 text-xs text-warn">
              ⚑ Manifest may be stale — this field describes static HTML, but the project on disk uses real .astro components. Re-run the build stage to regenerate.
            </p>
          )}
        </div>
        <KeyVal label="Styling">{stack.styling ?? "—"}</KeyVal>
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-warn">Auto-decided — review before deploy</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {autoStack.map((f) => <AutoDecided key={f.label} label={f.label} value={f.value} />)}
          </div>
        </div>
      </Card>

      {(d.integrations ?? []).length > 0 && (
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="font-semibold">Integrations</h4>
            <span className="inline-flex items-center gap-1 rounded-full border border-warn/40 bg-warn/10 px-2 py-0.5 text-[10px] font-medium text-warn">⚑ auto-decided · needs review</span>
          </div>
          <div className="space-y-2">
            {d.integrations.map((i: any, k: number) => (
              <div key={k} className="rounded-lg border border-edge bg-panel2 p-3 text-sm">
                <span className="font-medium text-ink">{i.name}</span>
                <span className="text-faint"> — {i.purpose}</span>
              </div>
            ))}
          </div>
          {(d.env_vars ?? []).length > 0 && (
            <p className="mt-3 text-xs text-faint">Requires secrets: {d.env_vars.map((e: string) => <code key={e} className="mr-1">{e}</code>)}</p>
          )}
        </Card>
      )}

      <Card className="p-5">
        <h4 className="mb-3 font-semibold">Components built ({(d.components ?? []).length})</h4>
        <div className="flex flex-wrap gap-1.5">{(d.components ?? []).map((c: string) => <Chip key={c}>{c}</Chip>)}</div>
      </Card>

      {(d.known_limitations ?? []).length > 0 && (
        <Card className="p-5">
          <h4 className="mb-3 font-semibold">Known limitations</h4>
          <List items={d.known_limitations} />
        </Card>
      )}
    </div>
  );
}

/* ---- Stage 8: Pre-deploy review ---- */
function ResultBadge({ result }: { result: string }) {
  const map: Record<string, string> = {
    pass: "bg-good/15 text-good border-good/30",
    fail: "bg-bad/15 text-bad border-bad/30",
    "n/a": "bg-panel2 text-faint border-edge",
    warn: "bg-warn/15 text-warn border-warn/30",
  };
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${map[result] ?? "bg-panel2 text-faint border-edge"}`}>{result}</span>;
}

export function PredeployReview({ d }: { d: any }) {
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold">Pre-deploy verdict</h4>
          <Chip tone={d.verdict === "approved" ? "accent" : "warn"}>{d.verdict}</Chip>
        </div>
      </Card>
      <Card className="p-5">
        <h4 className="mb-3 font-semibold">Checklist</h4>
        <div className="space-y-2">
          {(d.checklist ?? []).map((c: any, k: number) => (
            <div key={k} className="rounded-lg border border-edge bg-panel2 p-3">
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm font-medium text-ink">{c.item}</span>
                <ResultBadge result={c.result} />
              </div>
              {c.notes && <p className="mt-1 text-sm text-muted">{c.notes}</p>}
              {c.evidence && <p className="mt-1 text-xs text-faint">Evidence: <code>{c.evidence}</code></p>}
            </div>
          ))}
        </div>
      </Card>
      {(d.punch_list ?? []).length > 0 && (
        <Card className="p-5">
          <h4 className="mb-3 font-semibold">Punch list — before go-live</h4>
          <div className="space-y-2">
            {d.punch_list.map((p: any) => (
              <div key={p.id} className="flex items-start justify-between gap-3 rounded-lg border border-warn/30 bg-warn/5 p-3 text-sm">
                <span><span className="font-mono text-xs text-faint">{p.id}</span> · {p.description}</span>
                <Chip tone="warn">{p.status}</Chip>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

/* ---- Stage 9: QA report ---- */
export function QaReport({ d }: { d: any }) {
  const lh = d.lighthouse ?? {};
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h4 className="font-semibold">QA verdict</h4>
          <Chip tone={d.verdict === "pass" ? "accent" : "warn"}>{d.verdict}</Chip>
        </div>
        {d.data_source && d.data_source !== "measured" && (
          <p className="rounded-md border border-warn/30 bg-warn/5 px-2 py-1 text-xs text-warn">
            ⚑ Data source: <strong>{d.data_source}</strong> — performance/load figures are not live measurements. Link check is real.
          </p>
        )}
      </Card>
      <Card className="p-5">
        <h4 className="mb-3 font-semibold">Lighthouse</h4>
        <div className="flex flex-wrap gap-3">
          {["performance", "accessibility", "best_practices", "seo"].map((k) =>
            typeof lh[k] === "number" ? <Score key={k} value={lh[k]} label={k.replace(/_/g, " ")} /> : null,
          )}
        </div>
      </Card>
      <Grid cols={2}>
        {d.load && (
          <Card className="p-5">
            <h4 className="mb-2 font-semibold">Load</h4>
            <div className="space-y-1 text-sm text-muted">
              <div>Concurrency: {d.load.target_concurrency}</div>
              <div>p95: {d.load.p95_ms} ms</div>
              <div>Error rate: {(d.load.error_rate * 100).toFixed(1)}%</div>
              <div>Result: {d.load.passed ? <span className="text-good">passed</span> : <span className="text-bad">failed</span>}</div>
            </div>
          </Card>
        )}
        {d.links && (
          <Card className="p-5">
            <h4 className="mb-2 font-semibold">Links</h4>
            <p className="text-sm text-muted">{d.links.checked} checked · {(d.links.broken ?? []).length} broken</p>
            {(d.links.broken ?? []).length > 0 && <List items={d.links.broken} />}
          </Card>
        )}
      </Grid>
      {(d.accessibility?.issues ?? []).length > 0 && (
        <Card className="p-5">
          <h4 className="mb-3 font-semibold">Accessibility notes</h4>
          <List items={d.accessibility.issues} />
        </Card>
      )}
    </div>
  );
}

/* ---- Generic fallback: pretty structured view, never a raw blob dump ---- */
export function GenericJson({ d }: { d: any }) {
  return (
    <Card className="p-5">
      <pre className="overflow-auto whitespace-pre-wrap font-mono text-xs text-muted">{JSON.stringify(d, null, 2)}</pre>
    </Card>
  );
}

/* ---- Markdown (findings deck, handoff) ---- */
export function Markdown({ text }: { text: string }) {
  return (
    <Card className="p-6">
      <div className="prose-block" dangerouslySetInnerHTML={{ __html: miniMarkdown(text) }} />
    </Card>
  );
}

// Minimal, dependency-free markdown → HTML for internal decks. Handles headings,
// bold, inline code, links, and bullet/numbered lists. Not a full parser — enough
// for the pipeline's own generated .md files.
function miniMarkdown(src: string): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = (s: string) =>
    esc(s)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/`(.+?)`/g, "<code>$1</code>")
      .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank">$1</a>');
  const lines = src.split(/\r?\n/);
  const out: string[] = [];
  let list: "ul" | "ol" | null = null;
  const closeList = () => { if (list) { out.push(`</${list}>`); list = null; } };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    const ul = line.match(/^[-*]\s+(.*)$/);
    const ol = line.match(/^\d+\.\s+(.*)$/);
    if (h) { closeList(); out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); }
    else if (ul) { if (list !== "ul") { closeList(); out.push("<ul>"); list = "ul"; } out.push(`<li>${inline(ul[1])}</li>`); }
    else if (ol) { if (list !== "ol") { closeList(); out.push("<ol>"); list = "ol"; } out.push(`<li>${inline(ol[1])}</li>`); }
    else if (line.trim() === "") { closeList(); }
    else { closeList(); out.push(`<p>${inline(line)}</p>`); }
  }
  closeList();
  return out.join("\n");
}

/* ---- Dispatch: file → renderer ---- */
export function ArtifactView({ file, json, text }: { file: string; json: any | null; text: string | null }) {
  if (file.endsWith(".md")) return text ? <Markdown text={text} /> : <Empty>File is empty.</Empty>;
  if (!json) return <Empty>Could not read this artifact (invalid JSON).</Empty>;
  switch (file) {
    case "01-footprint-report.json": return <FootprintReport d={json} />;
    case "02-questionnaire.json": return <Questionnaire d={json} />;
    case "02-client-profile.json": return <ClientProfile d={json} />;
    case "03-competitive-research.json": return <CompetitiveResearch d={json} />;
    case "04-direction-inputs.json": return <DirectionInputs d={json} />;
    case "05-selected-direction.json": return <SelectedDirection d={json} />;
    case "06-copy-deck.json": return <CopyDeck d={json} />;
    case "06-build-brief.json": return <BuildBrief d={json} />;
    case "06-deployment-waves.json": return <DeploymentWaves d={json} />;
    case "07-build-manifest.json": return <BuildManifest d={json} />;
    case "08-predeploy-review.json": return <PredeployReview d={json} />;
    case "09-qa-report.json": return <QaReport d={json} />;
    default: return <GenericJson d={json} />;
  }
}
