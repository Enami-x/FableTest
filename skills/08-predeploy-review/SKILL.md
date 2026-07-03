---
name: stage-08-predeploy-review
description: Stage 8 — pre-deploy review. Walk the staging site against the approved build brief, run automated pre-checks, produce a checklist + punch list, and hold Checkpoint C (pre-deployment gate).
---

# Stage 8 — Pre-Deploy Review ✋ Checkpoint C

**Inputs:** `site/` (staging), `artifacts/07-build-manifest.json`, `06-build-brief.json` (acceptance criteria).
**Output:** `artifacts/08-predeploy-review.json` → schema `predeploy-review`.

## Steps
1. Optional AI first pass: screenshots per page/viewport, link check, brief-vs-site
   diff — so the human verifies exceptions rather than hunting.
2. Fill `checklist[]` (each `pass|fail|n/a` + evidence): brief conformance, copy
   accuracy vs. approved deck, responsive (desktop + mobile), forms/integrations
   tested, and **legal pages present AND non-placeholder** (content authored in Stage 6).
3. Log issues into `punch_list[]`; set overall `verdict`.
4. Validate: `node scripts/validate-artifact.mjs <slug> 08-predeploy-review.json`.

## ✋ Checkpoint C (hard gate, internal — pre-deployment)
Internal reviewer walks the staging site on desktop + mobile against the brief. After
fixes and a passing verdict:
```
node scripts/checkpoint-approve.mjs <slug> C "<reviewer>" "notes"
```
Deployment (Stage 9) requires C approved and not stale.

## Fallback
C keeps failing past the agreed fix-loop bound → stop iterating and reconvene: either
the brief was wrong (back to Checkpoint B artifacts) or the tier was wrong (back to A).

## Tooling
Playwright screenshots · Lighthouse CI · pa11y · linkinator · markdown checklist.
