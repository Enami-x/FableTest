---
name: stage-08-predeploy-review
description: Stage 8 — pre-deploy review, run once per deployment wave. Walk the wave's staging preview against the approved build brief, run automated pre-checks scoped to the wave, produce a checklist + punch list, and hold that wave's Checkpoint C (pre-deployment gate). Approved waves go live while later waves are still being built.
---

# Stage 8 — Pre-Deploy Review ✋ Checkpoint C (per wave)

**Runs once per wave**, not once per project.
**Inputs:** the current wave's staging preview (from `staging_urls[]` /
`06-deployment-waves.json`), `artifacts/07-build-manifest.json`, `06-build-brief.json`
+ `06-deployment-waves.json` (acceptance criteria).
**Output:** `artifacts/08-predeploy-review.json` → schema `predeploy-review`
(re-written per wave; the per-wave approval record is what persists per wave).

## Steps
1. Optional AI first pass: screenshots per page/viewport, link check, brief-vs-site
   diff — **scoped to this wave's pages/components only** — so the human verifies
   exceptions rather than hunting.
2. Fill `checklist[]` (each `pass|fail|n/a` + evidence), scoped to the wave: brief
   conformance, copy accuracy vs. approved deck, responsive (desktop + mobile),
   forms/integrations tested (only those this wave ships), **legal pages present AND
   non-placeholder** (content authored in Stage 6 — checked in whichever wave carries
   them, and before any wave makes the site publicly discoverable), and **docs
   coherence** (do the `docs/` fragments so far hang together? Incoherent record =
   shaky stage reasoning).
3. Log issues into `punch_list[]`; set overall `verdict`. The fix loop runs on this
   wave only — earlier waves stay live in production untouched.
4. Validate: `node scripts/validate-artifact.mjs <slug> 08-predeploy-review.json`.
5. **Docs:** append the internal fragment (this wave's Checkpoint C results,
   punch-list items and resolutions) to `docs/project-record.md` under "Stage 8".

## ✋ Checkpoint C (hard gate, internal — per wave, pre-deployment)
Internal reviewer walks the wave's staging preview on desktop + mobile against the
brief. The gate is unchanged in spirit — **no wave ships without its own approval** —
but an approved wave goes live while later waves are still being built. After fixes
and a passing verdict:
```
node scripts/checkpoint-approve.mjs <slug> C:wave-<n> "<reviewer>" "notes"
```
This writes `checkpoints/checkpoint-C-wave-<n>.json`. (Plain `C` is still accepted
for single-wave T1 builds.) A wave's production deploy requires *its* C approved and
not stale; Stage 9's final handoff requires C approved for every non-descoped wave.

## Fallback
A wave's C keeps failing past the agreed fix-loop bound → first try **descoping the
wave** (Stage 7 fallback: `status: "descoped"` → post-launch enhancement list; earlier
waves stay live, handoff proceeds without it). If it isn't descopeable — it's the core
of the site — stop iterating and reconvene: either the brief was wrong (back to
Checkpoint B artifacts) or the tier was wrong (back to A).

## Tooling
Playwright screenshots · Lighthouse CI · pa11y · linkinator · markdown checklist.
