---
name: stage-07-website-build
description: Stage 7 — build the website from the approved build brief, wave by wave per the approved deployment wave plan. Astro + Tailwind consuming the design tokens directly; backend per scope tier. Each wave ships to production after its own Checkpoint C pass. Requires Checkpoint B approved and not stale.
---

# Stage 7 — Website Build (in deployment waves)

**Precondition:** Checkpoint B approved AND not stale
(`node scripts/pipeline-status.mjs <slug>` shows Checkpoint B: approved).
**Inputs:** `artifacts/06-build-brief.json` + `artifacts/06-deployment-waves.json`
(the wave plan approved at B).
**Outputs:**
- `clients/<slug>/site/` — the working site (Astro + Tailwind by default), grown wave by wave
- `artifacts/07-build-manifest.json` → schema `build-manifest`, with `staging_urls[]`
  keyed by wave (one preview per wave — there is no single staging URL anymore)

## Steps
1. Scaffold the site in `site/` (once, at wave 1). Drop `design.tokens` straight into
   `tailwind.config` under `theme.extend` — **no translation** (that's why tokens are
   already Tailwind-shaped).
2. **Build in wave order** (`waves[]`, honoring `depends_on`). Per wave: implement one
   component per `block_type` used *by that wave's pages*, mapping copy blocks 1:1 so
   post-review copy edits re-apply mechanically. Generate only that wave's
   `copy.pages[]` entries. Waves are **additive**: new routes appear; existing pages
   may be enhanced by later waves (e.g., wave 1's static hero gains wave 3's booking
   widget).
3. Backend by tier (`decisions/scope-tiers.md`), landing in whichever wave declares the
   integration:
   - **T1** none · **T2** serverless form handler (Cloudflare Worker) · **T3** integrate
     Cal.com (booking) or Snipcart/Stripe (commerce) + webhooks · **T4** custom API,
     scoped separately — flag, don't improvise.
   Record any per-client secrets as names in `env_vars[]` (values live in `.env`).
4. Per wave, when its build is done: publish a staging preview, record it in the
   manifest's `staging_urls[]` and the wave's `staging_url`, set the wave's `status:
   "in-review"`, then hand to Stage 8 for that wave's Checkpoint C pass. **A wave
   deploys to production only after its own C approval** — then set `status: "live"`
   and stamp `deployed_to_production_at`. Wave 1 establishes the production URL per
   `production_url_strategy`; rollback is per-wave (revert to the previous wave's
   state without taking down earlier waves).
5. Maintain `07-build-manifest.json` as waves land: stack, `staging_url` (the
   production/primary URL once wave 1 is live), `staging_urls[]`, `site_dir`,
   components, integrations, env_vars, known_limitations. Stamp all three vocab
   versions. Validate after each wave:
   `node scripts/validate-artifact.mjs <slug> 07-build-manifest.json`.
6. **Docs (per wave):** append the internal fragment (stack, component map,
   integration details, env var names, wave deployment log) to
   `docs/project-record.md` under the wave's subsection, and the **site guide
   fragment** (page inventory, how each feature works, third-party service logins,
   CMS instructions if applicable) to `docs/client-guide.md`.

## Human checkpoint
No mid-build gate *within* a wave (the brief and wave plan were approved at B); each
wave's output is gated at its own Checkpoint C pass (Stage 8) before that wave
deploys. Wave 1 is the early course-correction the old "optional interim preview"
tried to be — except it ships to production.

## Fallback
A failing wave blocks only itself — earlier waves stay live. Repeated failure on one
wave → descope it (set `status: "descoped"` + `descope_reason`, move the intent to
`post_launch_enhancements[]`) so the rest still reaches handoff. Repeated AI build
failure at a tier → hand-assemble that wave's pages from the component library using
the copy deck (tedious, not creative — and now wave-sized); drop that tier to
human-built until the template/prompts improve.

## Tooling
Astro + Tailwind (default) · Next.js only when a tier needs Next-specific server
features · Cloudflare Workers/Pages · Cal.com/Snipcart/Stripe · Decap CMS (note: Decap
implies a git repo → GitHub-compatible hosting).
