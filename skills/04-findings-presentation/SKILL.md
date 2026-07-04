---
name: stage-04-findings-presentation
description: Stage 4 — internal findings presentation. Distill all Layer 1 research into a deck + direction-inputs, then hold Checkpoint A (the first hard gate) before any direction work.
---

# Stage 4 — Internal Findings Presentation ✋ Checkpoint A

**Inputs:** `artifacts/01-footprint-report.json`, `02-client-profile.json`, `03-competitive-research.json`.
**Outputs:**
- `artifacts/04-findings-deck.md` (internal deck, human-readable)
- `artifacts/04-direction-inputs.json` → schema `direction-inputs` (the reviewed, distilled subset Layer 2 consumes)

## Steps
1. Write `04-findings-deck.md`: who the client is, what they want, market picture,
   recommended **positioning angle**, proposed **scope tier** (T1–T4 from
   `decisions/scope-tiers.md`), and flagged risks.
2. Produce `04-direction-inputs.json`: `audience_profile`, `positioning_angle`,
   `brand_voice_guardrails`, `scope_tier`, `content_inventory` (exists vs. to_write).
   Stamp `vocabVersions.scopeTiers`.
3. Validate: `node scripts/validate-artifact.mjs <slug> 04-direction-inputs.json`.
4. **Docs:** append the internal fragment (approved direction, scope-tier rationale,
   reviewer notes) to `docs/project-record.md` under "Stage 4" — after the checkpoint,
   so it records the *reviewed* direction.

## ✋ Checkpoint A (hard gate, internal)
Team reviews `04-findings-deck.md`. Corrections are written back into
`04-direction-inputs.json` (the *reviewed* version is what flows on). Checklist
includes **docs coherence**: skim `docs/project-record.md` so far — an incoherent
record is a signal the stage's reasoning was shaky. Then record it:
```
node scripts/checkpoint-approve.mjs <slug> A "<reviewer>" "notes"
```
Any later change to `04-direction-inputs.json` re-arms this gate (reported STALE).

## Fallback
Unusable deck → reviewer writes `04-direction-inputs.json` directly from the raw
Layer 1 files. The deck is a convenience, not a data dependency.

## Tooling
Marp/Slidev (markdown slides) · Gamma (free) · plain markdown.
