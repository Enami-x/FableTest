---
name: stage-09-stress-test-handoff
description: Stage 9 — basic stress/QA testing before handoff (load, performance, accessibility, links) with per-tier thresholds, then assemble the handoff package. Requires Checkpoint C approved.
---

# Stage 9 — Stress Testing & Handoff

**Precondition:** Checkpoint C approved and not stale.
**Inputs:** deployed site (staging → production), `artifacts/07-build-manifest.json`.
**Outputs:**
- `artifacts/09-qa-report.json` → schema `qa-report`
- `artifacts/09-handoff.md` (client-facing "what we built" + credentials/DNS/CMS docs pointers)

## Steps
1. Read the tier's `qa.loadTestRequired` and `qa.targetConcurrency` from
   `decisions/scope-tiers.md`. Only load-test tiers that require it (T3/T4; T1/T2 skip).
2. Run: Lighthouse (performance/accessibility/best_practices/seo), pa11y
   (accessibility issues), linkinator (broken links), and k6 for load where required.
   Set `data_source: "measured"`. If numbers are representative (no deploy/tooling in
   this environment), set `data_source: "representative-fixture"` and say so.
3. Set overall `verdict` against thresholds. Stamp `scope_tier`.
4. Validate: `node scripts/validate-artifact.mjs <slug> 09-qa-report.json`.
5. Assemble `09-handoff.md`. A human confirms the QA report meets thresholds and
   personally sends the handoff (never AI fire-and-forget).

## Human checkpoint
No new hard gate (C already approved deployment). Light gate: human confirms QA + sends handoff.

## Fallback
QA fails → deployment holds; perf issues route back to Stage 7 as punch-list items.
Failure caused by free-tier hosting limits → scope conversation with the client, not a code fix.

## Tooling
k6/autocannon (load) · Lighthouse CI · pa11y-ci · linkinator · UptimeRobot (if monitoring kept).
