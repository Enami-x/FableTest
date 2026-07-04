---
name: stage-02-questionnaire
description: Stage 2 — auto-generate a tailored onboarding questionnaire + call agenda from the footprint report, then (after the call) normalize answers into a client profile.
---

# Stage 2 — Onboarding Questionnaire & Client Profile

**Inputs:** `artifacts/01-footprint-report.json`.
**Outputs:**
- `artifacts/02-questionnaire.json` → schema `questionnaire` (before the call)
- `artifacts/02-client-profile.json` → schema `client-profile` (after the call)

## Steps
1. **Before call:** generate questions that *skip what the scan already answered* and
   dig into `gaps[]`/red flags. Each question carries a `rationale` and `addresses_gap`.
   Split into `kind: "core"` (stable bank) and `kind: "generated"` (client-specific).
   Build a `call_agenda[]` marking each topic `probe: "form"` or `probe: "live"`.
   Validate: `node scripts/validate-artifact.mjs <slug> 02-questionnaire.json`.
2. Deliver via a form (Tally/Google Forms) and/or use as a live call script. Capture
   answers + transcript/notes into `manual-inputs/`.
3. **After call:** normalize answers into `02-client-profile.json` — goals, audience,
   brand_voice keywords, `scope_signal.suggested_tier` (T1–T4), stated_competitors,
   must_have_features, and `content_ownership` (client supplies vs. we produce).
   Validate: `node scripts/validate-artifact.mjs <slug> 02-client-profile.json`.
4. **Docs:** append the internal fragment (client's stated goals, key quotes from the
   call/form, areas of ambiguity) to `docs/project-record.md` under "Stage 2".

## Human checkpoint
Light async review of the questionnaire draft before it is sent/used (bad questions
damage first-call credibility).

## Fallback
Off-target questionnaire → fall back to the `core` question bank and hand-pick the tail.

## Tooling
Claude generation · Tally/Google Forms/Typeform (free) · Whisper (local) for transcripts.
