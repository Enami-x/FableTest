---
name: stage-09-stress-test-handoff
description: Stage 9 — cumulative QA (Lighthouse/pa11y/links after each wave deploys, keyed by wave), a single end-of-project load test once all waves are live, then assemble the handoff documentation from the fragments Stages 1–8 already wrote. Requires Checkpoint C approved for every non-descoped wave.
---

# Stage 9 — Stress Testing & Handoff (cumulative, wave-aware)

**Precondition:** Checkpoint C approved and not stale **for every non-descoped wave**
in `06-deployment-waves.json` (the last wave's approval triggers the handoff pass;
the per-wave QA steps below run earlier, as each wave deploys).
**Inputs:** each wave as it goes live (then the full production site),
`artifacts/07-build-manifest.json`, `06-deployment-waves.json`, and the accumulated
`docs/` tracks.
**Outputs:**
- `artifacts/09-qa-report.json` → schema `qa-report` — per-wave results in `waves[]`
  + full-site results at the end
- `docs/client-guide.md`, assembled → the handoff format (PDF and/or clean HTML page)
- `docs/project-record.md` closing summary (internal, archived with the client folder)
- `artifacts/09-handoff.md` (cover note pointing at the assembled guide + credentials/DNS docs)

## Steps
1. **After each wave deploys:** run Lighthouse (performance/accessibility/
   best_practices/seo), pa11y, and linkinator against the live site, and record the
   results under `waves[]` in `09-qa-report.json` keyed by `wave_id`. A per-wave miss
   routes back to Stage 7 as punch-list items for that wave — earlier waves stay live.
2. **After the last wave is live:** read the tier's `qa.loadTestRequired` and
   `qa.targetConcurrency` from `decisions/scope-tiers.md` and run k6 **once, against
   the full site** (T3/T4; T1/T2 skip) — load numbers only mean anything under
   realistic full-site traffic. Fill the top-level `load`/`lighthouse`/
   `accessibility`/`links` fields with the full-site results.
   Set `data_source: "measured"`; if numbers are representative (no deploy/tooling in
   this environment), set `data_source: "representative-fixture"` and say so.
3. Set overall `verdict` against thresholds (per-wave vs. full-site thresholds:
   PLAN.md Open Decision #40). Stamp `scope_tier`.
   Validate: `node scripts/validate-artifact.mjs <slug> 09-qa-report.json`.
4. **Assemble the client guide:** final pass over `docs/client-guide.md` — add a table
   of contents, resolve placeholder references between fragments, normalize
   formatting, append the **maintenance fragment** (who to contact, what's monitored,
   domain/service renewal dates), then convert to the handoff format (PDF and/or a
   clean HTML page the client can bookmark). Do **not** write the guide from scratch —
   Stages 5–8 already wrote its content.
5. **Close the internal record:** append the QA fragment (results, performance
   baselines, known limitations) and the closing summary (timeline, budget vs.
   actual, lessons learned) to `docs/project-record.md`; it archives with the folder.
6. Write `09-handoff.md` referencing the assembled documentation. A human confirms the
   QA report meets thresholds and personally sends the handoff (never AI
   fire-and-forget) — noting the client has already been seeing (and using) earlier
   waves in production, so the handoff is a conclusion, not a reveal.

## Human checkpoint
No new hard gate (each wave's C already approved its deployment). Light gate: human
confirms QA + sends handoff.

## Fallback
Full-site QA fails → handoff holds; perf issues route back to Stage 7 as punch-list
items on the offending wave. A wave descoped at Stage 8 does not block handoff — it
ships later from the post-launch enhancement list. Failure caused by free-tier hosting
limits → scope conversation with the client, not a code fix.

## Tooling
k6/autocannon (load) · Lighthouse CI · pa11y-ci · linkinator · UptimeRobot (if
monitoring kept) · md→PDF/HTML for the client guide (e.g., pandoc or a print
stylesheet).
