---
name: stage-07-website-build
description: Stage 7 — build the website from the approved build brief. Astro + Tailwind consuming the design tokens directly; backend per scope tier. Requires Checkpoint B approved and not stale.
---

# Stage 7 — Website Build

**Precondition:** Checkpoint B approved AND not stale
(`node scripts/pipeline-status.mjs <slug>` shows Checkpoint B: approved).
**Input:** `artifacts/06-build-brief.json`.
**Outputs:**
- `clients/<slug>/site/` — the working site (Astro + Tailwind by default)
- `artifacts/07-build-manifest.json` → schema `build-manifest`

## Steps
1. Scaffold the site in `site/`. Drop `design.tokens` straight into
   `tailwind.config` under `theme.extend` — **no translation** (that's why tokens are
   already Tailwind-shaped).
2. Implement one component per `block_type` used, mapping copy blocks 1:1 so post-review
   copy edits re-apply mechanically. Generate a page per `copy.pages[]` entry.
3. Backend by tier (`decisions/scope-tiers.md`):
   - **T1** none · **T2** serverless form handler (Cloudflare Worker) · **T3** integrate
     Cal.com (booking) or Snipcart/Stripe (commerce) + webhooks · **T4** custom API,
     scoped separately — flag, don't improvise.
   Record any per-client secrets as names in `env_vars[]` (values live in `.env`).
4. Write `07-build-manifest.json`: stack, `staging_url`, `site_dir`, components,
   integrations, env_vars, known_limitations. Stamp all three vocab versions.
5. Validate: `node scripts/validate-artifact.mjs <slug> 07-build-manifest.json`.

## Human checkpoint
No mid-build gate (brief was approved at B). Output is gated at Checkpoint C.
Optional early-staging preview after the first page for T3/T4.

## Fallback
Repeated AI build failure at a tier → hand-assemble pages from the component library
using the copy deck (tedious, not creative); drop that tier to human-built until the
template/prompts improve.

## Tooling
Astro + Tailwind (default) · Next.js only when a tier needs Next-specific server
features · Cloudflare Workers/Pages · Cal.com/Snipcart/Stripe · Decap CMS (note: Decap
implies a git repo → GitHub-compatible hosting).
