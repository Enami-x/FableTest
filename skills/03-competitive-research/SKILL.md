---
name: stage-03-competitive-research
description: Stage 3 — competitive research informed by the onboarding call. Analyze stated + discovered competitors, extract patterns and positioning gaps, and produce the audience profile that drives mood boards and copy.
---

# Stage 3 — Competitive Research

**Inputs:** `artifacts/02-client-profile.json`, `artifacts/01-footprint-report.json`.
**Output:** `artifacts/03-competitive-research.json` → schema `competitive-research`.

## Steps
1. Start from `stated_competitors`; auto-discover a few more via search. Tag each
   `tier: direct|aspirational|adjacent` and `source: auto|manual`.
2. For each, analyze the **website** (design notes, messaging themes, features).
   Capture full-page screenshots to `artifacts/moodboards/` refs where useful.
3. Derive `patterns` (table_stakes, conventions, cliches_to_avoid) and
   `positioning_gaps[]`.
4. Write the single source of truth `audience_profile` (demographics, sophistication,
   decision_drivers, objections) — Stages 5–6 depend on it.
5. Validate: `node scripts/validate-artifact.mjs <slug> 03-competitive-research.json`.
6. **Docs:** append the internal fragment (competitor landscape summary, positioning
   rationale) to `docs/project-record.md` under "Stage 3".

## Source policy
Competitor **websites** are safe to crawl/screenshot. Competitor **social presence**
on ToS-prohibiting platforms (LinkedIn, Instagram, Facebook) is gathered manually —
mark those competitor entries `source: "manual"`.

## Human checkpoint
None here — reviewed as part of Checkpoint A (Stage 4).

## Fallback
Shallow/wrong research → human names 3 competitors and fills the matrix manually;
`audience_profile` can be drafted from call notes alone.

## Tooling
Playwright crawl + screenshots + Claude · Firecrawl · Brave/SerpAPI (free tiers).
