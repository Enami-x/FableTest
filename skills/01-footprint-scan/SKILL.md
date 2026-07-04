---
name: stage-01-footprint-scan
description: Stage 1 — pre-call digital footprint scan. Given a client's name/domain/socials, produce a footprint report (web presence, SEO, socials, reviews, gaps). Run before the onboarding call.
---

# Stage 1 — Pre-call Digital Footprint Scan

**Inputs:** `clients/<slug>/intake.json` (name, domain, socials, notes).
**Output:** `clients/<slug>/artifacts/01-footprint-report.json` → schema `footprint-report`.

## Steps
1. Read `intake.json`. Confirm you have the right entity — if the domain/name is
   ambiguous, note it in `scan_meta.confidence_notes` and set low confidence rather
   than guessing.
2. Gather from **automatable sources only** (see Source policy): the client's own
   site (tech stack, page inventory, PageSpeed/SEO scores), public search results,
   public review listings (Google, Trustpilot, niche directories).
3. Gather **manual-only sources** (LinkedIn, Instagram, Facebook) by having a human
   browse and paste findings into `manual-inputs/`. Mark each such `socials[]` entry
   `"source": "manual"`. Automatable entries are `"source": "auto"`.
4. Summarize gaps and red flags into `gaps[]`.
5. Write the JSON, stamp `generated_by` and `scan_meta.date`, then validate:
   `node scripts/validate-artifact.mjs <slug> 01-footprint-report.json`
6. Also write `01-footprint-report.md` (human-readable) for the light async review.
7. **Docs:** append the internal fragment (what was found, gaps identified, sources +
   confidence) to `docs/project-record.md` under "Stage 1" (skeleton:
   `templates/docs/project-record-template.md`; raw copy optionally in
   `docs/fragments/stage-1-internal.md` for re-runs). See PLAN.md "Documentation Tracks".

## Source policy (hard split — never automate the right column)
| Safe to automate | Always manual |
|---|---|
| Client's own site, public pages, Google/Trustpilot listings, open directories, SERPs | LinkedIn; any platform whose ToS **prohibits** scraping (Instagram, Facebook in practice) |

## Human checkpoint
None (no hard gate). Light async review of `01-footprint-report.md` for wrong-entity
or stale data before Stage 2 runs.

## Fallback (AI output unusable)
Wrong entity or empty scan → a human fills a blank report from `manual-inputs/`,
set `generated_by: "manual-fallback"`. Zero-footprint client → minimal report with
empty arrays and a `gaps` entry noting "no existing footprint".

## Tooling (lean-first)
Playwright/fetch + Claude extraction · Google PageSpeed API · SerpAPI/Brave (free
tiers = prototyping only) · Firecrawl.
