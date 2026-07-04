# PyroSynergy — Client Onboarding-to-Website Pipeline

## Overview

An AI-driven pipeline that takes a new client from first contact to a deployed, stress-tested website. Each stage is run primarily by AI agents/tooling; internal humans review at three hard gates (after research findings, before build, and before each deployment wave ships). Artifacts flow between stages as structured data in a per-client workspace, so any stage can be re-run without redoing the ones before it.

**Guiding constraints:**
- Lean/low-cost: prefer free tiers, open source, and tools already in hand (Claude Code / Claude API).
- Site scope varies per client (brochure → booking → e-commerce → custom API), so the build stage works from a declared **scope tier** rather than one fixed stack.
- All hard checkpoints are internal by default. Whether the client gets an async approval touchpoint before handoff is an **open decision** (see Open Decisions #6) — it is deliberately *not* assumed here.
- The pipeline tool itself is **local-only**: scripts/skills reading and writing files in a client folder. No frontend, no backend, no deployment of the pipeline itself (client websites in Stage 7 still deploy normally).

**Pipeline at a glance:**

```
LAYER 1: INTAKE & RESEARCH
  1. Pre-call footprint scan
  2. Onboarding questionnaire (auto-generated)
  3. Competitive research
  4. Internal findings presentation ──► ✋ CHECKPOINT A

LAYER 2: DIRECTION SETTING
  5. Mood boards (3–4 options)
  6. Copywriting ──► ✋ CHECKPOINT B (build brief approval)

LAYER 3: BUILD & QA
  7. Website build — in deployment waves (wave plan approved at B)
  8. Pre-deploy review ──► ✋ CHECKPOINT C (fires PER WAVE;
                              approved waves go live while later waves build)
  9. Stress testing & handoff — QA after each wave;
                              load test + handoff after the last wave

DOCS (cross-cutting): every stage appends a fragment →
  docs/project-record.md (internal, Stages 1–9)
  docs/client-guide.md   (client-facing, Stages 5–9)
  …assembled into the handoff docs at Stage 9
```

---

# Layer 1 — Intake & Research

## Stage 1: Pre-call Digital Footprint Scan

### What it does
**Inputs:** client name, current domain (if any), known social handles, industry/location hints from initial contact.
**Outputs:** a footprint report covering: existing web presence and its tech stack, SEO snapshot (indexed pages, rankings for obvious terms, meta quality), social media presence and activity level, review-site presence (Google, Trustpilot, niche directories), brand consistency across channels, and obvious gaps/red flags.

### Data passed forward
`footprint-report.json` + human-readable `footprint-report.md`:
- `client`: name, domain, contacts, industry guess, location
- `web_presence`: current site URL, tech stack, page inventory, performance/SEO scores
- `socials[]`: platform, handle, follower count, activity level, tone notes
- `reviews[]`: platform, rating, volume, recurring themes
- `gaps[]`: missing channels, inconsistencies, weaknesses
- `scan_meta`: date, sources checked, confidence notes, which sources were gathered manually
- `docs_fragment` (internal): summary of what was found, gaps identified, data sources + confidence — appended to `docs/project-record.md` (see Documentation Tracks under Tech Stack)

### Human checkpoint
No hard gate. Light async review: a team member skims `footprint-report.md` for factual errors (wrong business, stale data) before the questionnaire is generated from it. Reviewed artifact: the markdown report.

### Source policy (hard split, not a tuning knob)
- **Safe to automate:** the client's own site, public business pages, review sites with public listings (Google Maps, Trustpilot), open directories, public search results.
- **Always manual, never scripted:** LinkedIn, and any platform whose ToS actively *prohibits* scraping (not merely rate-limits it) — Instagram and Facebook profiles fall here in practice. A human browses these and pastes findings into the report; the `scan_meta` field records which entries came in manually.

### Open questions / tradeoffs
- **Scan depth vs. cost/time:** quick automated sweep vs. deep crawl with SEO tooling — how much pre-call effort is justified before the client has committed?
- **Manual-source workflow:** how the human-gathered entries (LinkedIn etc.) get captured — free-form paste vs. a small template the report generator merges in.
- **Wrong-entity risk:** how to confirm you've found *this* client and not a same-named business — automated confidence score or mandatory human confirm?
- **Clients with zero footprint:** what's the minimum viable report when there's nothing to scan?

### Tech/tooling options
- Crawling/scraping (automatable sources only): Playwright scripts, plain `fetch` + Claude for extraction, Firecrawl (free tier)
- SEO snapshot: Google PageSpeed Insights API (free), Lighthouse CLI, free tiers of Ubersuggest/Serpstat vs. manual SERP checks
- Search: SerpAPI free tier, Brave Search API, or manual searches captured by an agent
- Synthesis: Claude API to merge raw + manual data into the report schema

---

## Stage 2: Auto-Generated Onboarding Questionnaire

### What it does
**Inputs:** `footprint-report.json`.
**Outputs:** a client-tailored onboarding questionnaire (skips what the scan already answered, digs into gaps and red flags) plus an internal call agenda highlighting what to probe live vs. what the form can capture.

### Data passed forward
`questionnaire.json` (question set with rationale per question and mapping to which report gap it addresses) → after the call: `onboarding-answers.json` + `call-transcript.md` / `call-notes.md`. Combined into a `client-profile.json`: business goals, target audience, brand voice keywords, budget/scope signals, stated competitors, must-have features, content the client will supply vs. what we produce. Plus a `docs_fragment` (internal): the client's stated goals, key quotes from the call/form, and areas of ambiguity.

### Human checkpoint
Light async review: whoever runs the call skims the generated questionnaire and agenda before sending/using it — badly targeted questions damage credibility on the first call. Reviewed artifact: the questionnaire draft.

### Open questions / tradeoffs
- **Delivery format:** send as a form before the call (structured answers, but lower completion) vs. use it as a live call script (richer answers, needs transcription)? Hybrid?
- **Transcript capture:** record + transcribe the call (consent needed, tooling needed) vs. structured note-taking during/after?
- **Question count ceiling:** how long can the questionnaire be before clients disengage?
- **Fixed core + generated tail** vs. fully generated: a stable core section makes downstream schemas predictable; fully generated adapts better per client.

### Tech/tooling options
- Generation: Claude API from footprint report + a question-bank prompt
- Form delivery: Tally (generous free tier), Google Forms, Typeform free tier
- Transcription: Whisper (local, free), or meeting tools' built-ins (Google Meet/Zoom transcripts)
- Answer structuring: Claude API to normalize answers into `client-profile.json`

---

## Stage 3: Competitive Research

### What it does
**Inputs:** `client-profile.json` (esp. stated competitors, niche, audience, positioning goals), `footprint-report.json`.
**Outputs:** competitor matrix (stated competitors + discovered ones), analysis of their sites (design patterns, messaging, features, pricing display, CTAs), positioning-gap analysis, and a refined **niche/audience profile** that drives mood boards and copy.

### Data passed forward
`competitive-research.json`:
- `competitors[]`: name, URL, tier (direct/aspirational/adjacent), design notes, messaging themes, feature list, screenshots refs
- `patterns`: table-stakes features in this niche, common design conventions, overused clichés to avoid
- `positioning_gaps[]`: underserved angles the client could own
- `audience_profile`: demographics, sophistication level, decision drivers, objections — the single source of truth for Stages 5–6
- `docs_fragment` (internal): competitor landscape summary + positioning rationale

### Human checkpoint
No separate gate — this stage's output is reviewed as part of Checkpoint A (Stage 4).

### Source policy (same hard split as Stage 1)
Competitor *websites* are safe to crawl and screenshot. Competitor *social presence* on ToS-prohibiting platforms (LinkedIn, Instagram, Facebook) is gathered manually by a human, always — no exceptions for "just this once" automation.

### Open questions / tradeoffs
- **Competitor count:** how many to analyze deeply (3–5 deep vs. 10 shallow)?
- **Discovered vs. stated competitors:** clients often name aspirational rather than actual competitors — should the pipeline auto-discover and how are conflicts surfaced?
- **Screenshot/visual capture:** store competitor screenshots for the mood board stage (useful, but storage + potential copyright care in client-facing docs)?
- **Freshness:** research done at onboarding may be stale by build time on slow projects — re-run policy (see also "Re-run semantics" under Tech Stack)?

### Tech/tooling options
- Site analysis: Playwright crawl + Claude analysis, Firecrawl; manual browse for JS-heavy sites and manual-only sources
- Screenshots: Playwright full-page capture (free)
- SERP/discovery: Brave Search API, SerpAPI free tier
- Synthesis: Claude API with a structured analysis prompt per competitor, then a cross-competitor merge pass

---

## Stage 4: Internal Findings Presentation

### What it does
**Inputs:** all Layer 1 outputs (`footprint-report`, `client-profile`, `competitive-research`).
**Outputs:** a concise internal deck/summary: who the client is, what they want, what the market looks like, recommended positioning angle, proposed **site scope tier**, and flagged risks (budget mismatch, unrealistic expectations, thin content).

### Data passed forward
`findings-deck` (slides or structured markdown) + `direction-inputs.json` — the distilled subset Layer 2 consumes: audience profile, positioning angle, brand voice guardrails, scope tier, content inventory (what exists vs. what must be written), and any checkpoint edits. Plus a `docs_fragment` (internal): approved direction, scope-tier rationale, reviewer notes.

### Human checkpoint
**✋ CHECKPOINT A — hard gate.** Internal team reviews the findings deck before any direction work starts. This is where humans correct AI misreads of the client, veto the positioning angle, and confirm the scope tier. Reviewed artifact: the findings deck. Corrections are written back into `direction-inputs.json` so downstream stages inherit the *reviewed* version, not the raw AI output.

### Open questions / tradeoffs
- **Deck vs. document:** slides are better for a team walkthrough; a structured doc is easier to diff/version and feed downstream. Both?
- **Scope-tier taxonomy:** define the tiers now (e.g., T1 brochure / T2 brochure+CMS+forms / T3 booking or e-commerce / T4 custom backend) — this vocabulary is used by every later stage.
- **Checkpoint mechanics:** how are reviewer edits captured — annotated doc, form, or direct edit of `direction-inputs.json`?
- **Solo-operator mode:** if one person runs everything, what stops checkpoint A from becoming a rubber stamp?

### Tech/tooling options
- Deck generation: Marp or Slidev (markdown → slides, free, versionable), Gamma (free tier, prettier but less controllable)
- Doc alternative: plain markdown summary in the client folder
- Review capture: markdown comments in-file, or a lightweight checklist template the reviewer fills

---

## Layer 1 — Failure & fallback path

When a stage's AI output isn't usable, the pipeline degrades to manual, not to a halt:
- **Bad/wrong footprint scan (Stage 1):** human fills a blank copy of the report template from manual searching (~30–60 min). Wrong-entity results are deleted, not edited, to avoid contamination.
- **Off-target questionnaire (Stage 2):** fall back to a stable core question bank (the fixed-core option) and hand-pick the tail questions.
- **Shallow/wrong competitive research (Stage 3):** human names 3 competitors and fills the matrix manually; the audience profile can be drafted from the call notes alone.
- **Unusable findings deck (Stage 4):** the reviewer writes `direction-inputs.json` directly from the raw Layer 1 files — the deck is a presentation convenience, not a data dependency.

Open question: are these fallbacks documented as ready-to-use templates from day one, or written the first time each failure actually happens?

---

# Layer 2 — Direction Setting

## Stage 5: Mood Boards (3–4 Options)

### What it does
**Inputs:** `direction-inputs.json` (audience profile, positioning angle, niche conventions/clichés from competitive research).
**Outputs:** 3–4 distinct mood board options, each with: color palette, typography pairing, imagery style, layout references, tone words, and a one-paragraph rationale tying it to the audience. Options should span a deliberate range (e.g., safe-conventional → bold-differentiated), not four flavors of the same idea.

### Data passed forward
Per option: `moodboard-{n}.json` — machine-readable **design tokens in Tailwind theme-extension format** (a `theme.extend`-shaped object: `colors`, `fontFamily`, `fontSize` scale, `borderRadius`, `spacing` feel, plus imagery-direction keywords as metadata) + a visual artifact (HTML page or image board) for human review. After selection: `selected-direction.json` = chosen option's tokens + any requested tweaks. Because the tokens are already a Tailwind fragment (or equivalently CSS custom properties), Stage 7 drops them into `tailwind.config` with **no translation step**. Plus `docs_fragment`s: internal (which option was selected and why; rejected options with reasons) and the **first client-facing fragment** — a brand guide written for a non-designer: colors with hex values, fonts, imagery style, tone words.

### Human checkpoint
Selection is required (someone must pick one), but the formal hard gate is Checkpoint B after copy — mood board choice and copy approval are reviewed together as the build brief. Reviewed artifact here: the 3–4 visual boards side by side.

### Open questions / tradeoffs
- **Rendering medium:** AI-generated HTML boards (free, tokens fall out naturally, on-brand for a web deliverable) vs. Figma boards (designer-friendly, manual) vs. image-gen collages (fast, but tokens must be re-extracted)?
- **Imagery sourcing:** stock (Unsplash/Pexels free), AI-generated imagery (consistency and licensing questions), or client-supplied — and does the mood board commit to one?
- **How different should options be?** Wide spread finds the client's taste faster; narrow spread is safer but makes the choice cosmetic.
- **Who selects, on what criteria** — gut feel vs. a scored rubric against the audience profile?

### Tech/tooling options
- HTML mood boards: Claude generating a single-page board per option (palette swatches, type specimens, sample hero)
- Palette/type tools: free (Coolors, Google Fonts pairings) as raw material for the generator
- Imagery: Unsplash/Pexels APIs (free), optional image-gen for bespoke hero concepts
- Figma (free tier) if a human designer wants to refine an option

---

## Stage 6: Copywriting

### What it does
**Inputs:** `selected-direction.json` (tone words constrain voice), `direction-inputs.json` (audience, positioning, brand voice guardrails), `client-profile.json` (offers, proof points, must-say facts), scope tier (determines page list).
**Outputs:** proposed sitemap + page-by-page copy: headlines, subheads, body blocks, CTAs, microcopy (forms, buttons, error states), and SEO metadata (titles, descriptions) per page. **Also owns the legal/compliance pages** (privacy policy, terms, cookie notice, imprint where required): produced here from jurisdiction-appropriate templates with client specifics filled in, and explicitly flagged in the copy deck as template-derived, not legal advice — Stage 8's checklist then verifies their *presence*, not their authorship.

### Data passed forward
`copy-deck.json` — the structured half of the build brief:
- `sitemap[]`: pages with slugs, purpose, priority (legal pages included)
- per page: ordered content blocks `{block_type, heading, body, cta, media_hint}` — block types map to the build stage's component vocabulary
- `seo`: per-page title/description, target phrases
- `voice_notes`: do/don't list for future edits
- `legal_pages[]`: template source, jurisdiction assumed, fields filled, review status
- `docs_fragment`: internal (approved sitemap, voice/tone guidelines, SEO targets) + client (content guide: how copy is structured, voice do/don't list, where editable content lives)

Together, `selected-direction.json` + `copy-deck.json` + scope tier = **`build-brief.json`**, the input contract for Stage 7. Assembling the brief also mechanically drafts **`deployment-waves.json`** — the proposed wave plan (sitemap + scope tier → waves; see "Staged Deployment Model" under Tech Stack) — so Checkpoint B reviews the *how it ships*, not just the *what*.

### Human checkpoint
**✋ CHECKPOINT B — hard gate (pre-build).** Internal review of the complete build brief: chosen mood board direction + full copy deck + sitemap + scope tier + **the proposed deployment wave plan** (the reviewer can reorder, merge, or split waves). Nothing gets built until this is approved, because build rework is the most expensive kind. Reviewed artifacts: a rendered copy document (readable, per-page) alongside the selected mood board and `deployment-waves.json`. Edits are applied to `copy-deck.json` before approval is recorded. Whether the client also gets an async look at this point is Open Decision #6.

### Open questions / tradeoffs
- **Factual accuracy:** AI copy will assert things about the client's business — verification step against `client-profile.json`, or human fact-check as part of Checkpoint B?
- **Block vocabulary:** define the shared block-type list (hero, feature-grid, testimonial, pricing, FAQ, contact…) now — it couples copy structure to build components, so it's effectively a schema decision.
- **Client-supplied content:** how does existing client copy/photos merge with generated copy — and who reconciles conflicts?
- **SEO ambition:** basic metadata vs. keyword-researched copy (needs Stage 1/3 SEO data to flow further than currently planned)?
- **Legal templates:** which template source per jurisdiction, and at what client size/risk level does "template + disclaimer" stop being enough and a lawyer review becomes the recommendation?

### Tech/tooling options
- Generation: Claude API with audience profile + tone constraints + block schema
- Legal pages: maintained template set per jurisdiction, filled by the generator, flagged for human eyes at Checkpoint B
- Review rendering: markdown/HTML preview of the copy deck for the reviewer
- Optional checks: readability scoring (textstat, free), duplicate/cliché check against competitor messaging from Stage 3

---

## Layer 2 — Failure & fallback path

- **All mood boards miss (Stage 5):** human writes a short art-direction memo (3 adjectives, 2 reference sites, 1 palette seed) and the stage re-runs constrained by it; second miss → a human assembles one board manually in Figma and tokens are extracted from it.
- **Copy is factually wrong or off-voice (Stage 6):** the copy deck is block-structured, so bad blocks are regenerated or hand-rewritten individually — never a full-deck rewrite. Persistent voice failure → human writes the homepage as a gold-standard sample and the rest regenerates against it.
- **Legal templates don't fit the client's jurisdiction/industry:** escalate out of the pipeline to a human/lawyer task; the build proceeds with placeholder pages clearly marked, and Checkpoint C blocks deployment until they're real.

---

# Layer 3 — Build & QA

## Stage 7: Website Build

### What it does
**Inputs:** `build-brief.json` (design tokens + copy blocks + sitemap + scope tier) + `deployment-waves.json` (the wave plan approved at Checkpoint B — see "Staged Deployment Model" under Tech Stack).
**Outputs:** the website, built and shipped **wave by wave** rather than as one monolithic drop. Each wave is a meaningful, client-visible slice (pages + components + integrations) that gets its own staging preview, its own Checkpoint C pass, and then deploys to production — while later waves are still being built. Frontend always; backend/API where the scope tier calls for it (forms → serverless handler; booking/e-commerce → integrate or build per tier; custom API → scoped separately). Also outputs a build manifest: stack used, components, env vars, third-party services, known limitations, and per-wave staging URLs.

### Data passed forward
- The repo/codebase itself (per-client)
- `build-manifest.json` (stack, integrations, env/secrets list, CMS access if any) with `staging_urls[]` keyed by wave — one preview per wave, not a single staging URL
- `deployment-waves.json`, updated with per-wave status as waves build, ship, or get descoped
- Content mapped 1:1 from copy-deck blocks → components, so copy edits after review can be re-applied mechanically
- `docs_fragment` (per wave): internal (stack, component map, integration details, env vars, wave deployment log) + client (site guide: page inventory, how each feature works, third-party service logins, CMS instructions if applicable) + *optional* client-facing **wave update note** (what just went live, what's next, link) if waves are client-visible (#45)

### Human checkpoint
No mid-build gate *within* a wave (the brief and wave plan were approved at B); each wave's output is gated at its own Checkpoint C pass before that wave deploys. The old idea of an optional early-staging interim check for T3/T4 is largely superseded: wave 1 *is* the early check — and it ships to production rather than sitting on staging.

### Open questions / tradeoffs
- **One base stack + tiers, or stack-per-project?** A single template repo (e.g., Astro/Next + component library keyed to the block vocabulary) makes AI builds reliable and cheap; per-project freedom fits odd clients but kills repeatability. This is the biggest build decision.
- **Wave granularity (Open Decision #43):** how many waves per tier, and what's the minimum viable wave — is a single page enough, or must each wave be a coherent user journey?
- **Per-wave completeness standard:** if waves are client-visible (#45), each wave must render a coherent, navigable site — no dead links, no placeholder nav. Define what "visually complete for its scope" means per wave.
- **"Backend where feasible":** define it per tier — integrate SaaS (Cal.com, Snipcart, Stripe Payment Links) vs. build custom? Where's the line where you decline/scope separately?
- **CMS or not:** do clients get editing ability (adds CMS choice + training to handoff) or is post-launch editing a service?
- **Who owns hosting accounts** — agency-owned (simpler ops, you're a dependency) vs. client-owned (cleaner handoff, messier setup)?

### Tech/tooling options
- Frontend: Astro (static-first, cheap hosting), Next.js (only when the tier needs Next-specific server features), template repo + Tailwind consuming the Stage 5 token fragment directly
- Backend per tier: serverless functions (Cloudflare Workers) for forms; Cal.com (booking), Snipcart/Shopify Lite/Stripe (commerce); custom API only at T4
- CMS options: Decap (free, git-based — **note:** choosing Decap presumes the client build lives in a git repo, which in turn steers hosting toward GitHub-compatible platforms; that's a downstream consequence of the CMS pick, not a decision to make now), Sanity/Payload free tiers
- Build driver: Claude Code building from the brief inside the template repo

---

## Stage 8: Pre-Deploy Review

### What it does
**Inputs:** the current wave's staging preview + build manifest + build brief and wave plan (as the acceptance criteria).
**Outputs:** per wave: a review verdict + punch list scoped to that wave's pages/components; after fixes, a per-wave approval record that unlocks *that wave's* production deploy. This stage now runs once per wave, not once per project.

### Data passed forward
`predeploy-review.json` (per wave): checklist results scoped to the wave's pages/components (brief conformance, copy accuracy vs. approved deck, responsive behavior, forms/integrations tested, legal pages present *and non-placeholder* — content authored in Stage 6), plus a **docs coherence** line item (do the documentation fragments so far hang together? An incoherent record usually means shaky stage reasoning). Punch-list items with status, approver + date. Per-wave approvals are stored in `checkpoints/checkpoint-C-wave-{n}.json` and travel into the handoff documentation.
Plus a `docs_fragment` (internal): Checkpoint C results per wave, punch-list items and their resolutions.

### Human checkpoint
**✋ CHECKPOINT C — hard gate, fired per wave (pre-deployment).** Internal reviewer walks the wave's staging preview against the approved build brief on desktop + mobile. The gate is unchanged in spirit — no wave ships without its own approval — but the scope changed: an approved wave goes live in production while later waves are still being built, so the first slice of the site can be live days before the last. Reviewed artifacts: the wave's staging preview + a checklist report scoped to that wave (optionally AI-pre-filled with screenshots per page/viewport so the human verifies rather than hunts). Approval recorded in `checkpoints/checkpoint-C-wave-{n}.json`.

### Open questions / tradeoffs
- **Checklist definition:** what's on the mandatory list (a11y level? browser matrix?)?
- **AI pre-review:** have an agent do a first pass (screenshots, link check, brief-vs-site diff) so the human reviews exceptions — or keep the human pass fully manual for accountability?
- **Fix loop bounds:** how many fix→re-review cycles (now per wave) before it escalates from checklist item to scope conversation — and at what point does a stuck wave get descoped instead?
- **Per-wave staleness:** later waves touch shared surfaces (nav, layout, tokens) — when does that re-arm an earlier wave's approval? Whole-artifact hashing is noisy here (couples with Open Decisions #7 and #43).

### Tech/tooling options
- Screenshot matrix: Playwright across viewports (free)
- Automated pre-checks: Lighthouse CI, pa11y (a11y), linkinator (broken links)
- Checklist tracking: markdown checklist in the client folder, or GitHub issues if repos are on GitHub

---

## Stage 9: Stress Testing & Handoff

### What it does
**Inputs:** each approved wave as it deploys (then the full live site), build manifest, wave plan, and the documentation accumulated across Stages 1–8.
**Outputs:** QA is **cumulative**: Lighthouse/pa11y/link checks run after *each* wave deploys, not only at the end, with results keyed by wave in `qa-report.json`. Load testing (k6) still runs **once, after all waves are live** — it only means anything against the full site under realistic traffic. Handoff is the final event after the last wave deploys and passes QA — but by then the client has already been seeing (and using) the earlier waves in production. The handoff docs are *assembled* from the fragments Stages 1–8 already wrote (see "Documentation Tracks" under Tech Stack), not authored from scratch here.

### Data passed forward (terminal stage)
- `qa-report.md/json`: per-wave Lighthouse/a11y/link results keyed by wave, plus the end-of-project load test vs. thresholds and uptime monitor confirmation
- Handoff package: credentials (password manager transfer), DNS/hosting docs, maintenance expectations, and the **assembled client guide** (`docs/client-guide.md` → PDF and/or a clean HTML page the client can bookmark). The final assembly pass adds a table of contents, resolves placeholder references between fragments, and normalizes formatting — the CMS guide and "what we built" content are fragments Stages 5–8 already wrote
- `docs/project-record.md` gets a closing summary (timeline, budget vs. actual, lessons learned) and is archived with the client folder
- `docs_fragment`: internal (QA results, performance baselines, known limitations) + client (maintenance: who to contact, what's monitored, domain/service renewal dates)

### Human checkpoint
No new hard gate — each wave's Checkpoint C already approved its deployment. Light gate: a human confirms the QA report meets thresholds and personally sends the handoff (an AI shouldn't fire-and-forget the client-facing handoff email).

### Open questions / tradeoffs
- **"Basic stress testing" thresholds:** define pass/fail numbers per tier (e.g., static T1 barely needs load testing; T3 booking flow does). What concurrency is realistic for these clients? And with waves: do per-wave QA gates use the same Lighthouse/a11y thresholds as the final full-site pass, or looser interim numbers? (Open Decision #40.)
- **Test target:** load-test staging (safe, but different infra) vs. production pre-announcement (real numbers, small risk)?
- **Post-handoff monitoring:** does the pipeline end at handoff, or include uptime monitoring/maintenance as a product decision?
- **Credential transfer mechanics:** secure handoff method for a lean stack?

### Tech/tooling options
- Load: k6 (free, scriptable), autocannon for quick checks
- Perf/a11y: Lighthouse CI, pa11y-ci
- Links/forms: linkinator, Playwright form-submission scripts
- Monitoring (if kept): UptimeRobot free tier, Cloudflare analytics

---

## Layer 3 — Failure & fallback path

Failure is now **per wave**, not per site — a broken wave blocks itself, nothing that already shipped:

- **A wave's build fails or Checkpoint C rejects it (Stages 7–8):** only that wave is blocked; earlier waves remain live in production. The fix loop runs on the blocked wave alone. If a wave *repeatedly* fails, it can be **descoped** — moved to a post-launch enhancement list (recorded in `deployment-waves.json`) — so the rest of the site still reaches handoff.
- **A shipped wave breaks something live:** rollback is per-wave — revert to the previous wave's state while fixing, without taking down the waves before it.
- **Build doesn't match the brief (Stage 7):** the template repo is the safety net — worst case, a human hand-assembles pages from the component library using the copy deck; the brief's block structure means this is tedious, not creative, work — and it's now wave-sized, not site-sized. If AI builds fail repeatedly at a given tier, that tier drops to human-built until the template/prompts improve.
- **A wave's Checkpoint C keeps failing past the fix-loop bound (Stage 8):** first try descoping the wave (see above). If it isn't descopeable — it's the core of the site — stop iterating and reconvene against the build brief: either the brief was wrong (loop back to Checkpoint B artifacts) or the scope tier was wrong (loop back to Checkpoint A).
- **Stress test fails (Stage 9):** deployment holds; perf issues route back to Stage 7 as punch-list items. If the failure is hosting-tier-related (traffic beyond free tier), that's a scope conversation with the client, not a code fix.

---

# Tech Stack (Cross-Cutting)

Options with tradeoffs. **🔒 = locks in downstream stages if picked now; ♻️ = reversible later at low cost.** One decision (orchestration) is now locked in; the rest remain open.

## Orchestration between stages — ✅ DECIDED

**Chosen: client folder + Claude Code skills.** One skill per stage; a human triggers each stage and is the scheduler. This is an internal experiment, not a hosted product, so:

- The pipeline tool itself has **no frontend, no backend, and no deployment**. Every stage is a local script or Claude Code skill that reads and writes files in the per-client folder.
- Checkpoints A/B/C are reviewed by **opening local files** (markdown, HTML boards, the staging site URL) — no dashboard, no approval app. Approval is recorded by writing to a checkpoint file in the client folder.
- **Scope boundary:** if the pipeline proves itself and an internal dashboard (multi-client view, one-click approvals) becomes desirable, that is an explicit **future project — out of scope for this round**.
- This local-only scope applies to the pipeline tool only. **Stage 7 client websites are unaffected** — they deploy normally per the Deployment target section below.

Reversibility: ♻️ — because stage logic lives in prompts/scripts over shared file artifacts, a CLI runner or workflow platform (n8n, Trigger.dev) can be layered on later without rewriting stages.

## Default scripting runtime

**Node.js is the default** for all stage scripts and skills — it matches the JS-based build stack (Astro/Next/Tailwind/Playwright), so the whole pipeline stays in one toolchain. Drop to Python only where there's no good alternative (e.g., local Whisper transcription). ♻️ per-script, but mixing runtimes casually adds setup friction — treat exceptions as exceptions.

## Per-stage tool/API candidates (summary)

| Stage | Lean default | Alternatives |
|---|---|---|
| 1. Footprint scan | Playwright/fetch + Claude, PageSpeed API | Firecrawl, SerpAPI/Brave Search free tiers |
| 2. Questionnaire | Claude generation + Tally | Google Forms, Typeform; Whisper for call transcripts |
| 3. Competitive research | Playwright crawl + screenshots + Claude | Firecrawl, paid SEO tools if budget appears |
| 4. Findings deck | Marp/Slidev (markdown slides) | Gamma free tier, plain markdown doc |
| 5. Mood boards | Claude-generated HTML boards + Unsplash | Figma free tier, image-gen for hero concepts |
| 6. Copywriting | Claude with block schema + markdown preview | textstat readability checks; legal-page template set |
| 7. Build | Template repo (Astro + Tailwind) driven by Claude Code | Next.js when tier demands it; Cal.com, Snipcart, Stripe; Decap/Sanity for CMS |
| 8. Pre-deploy review | Playwright screenshots + Lighthouse CI + pa11y + human checklist | GitHub issues for punch list |
| 9. Stress test & handoff | k6 + Lighthouse + linkinator; UptimeRobot | autocannon, Cloudflare analytics |

All per-stage tool choices are ♻️ **reversible** — each stage only has to honor its input/output schema, so swapping the tool inside a stage never breaks neighbors. The exceptions live in the schemas themselves (below).

**⚠️ Free-tier ceiling:** Firecrawl, SerpAPI, Tally, and Cal.com free tiers are **prototyping-tier only**. Running ~3+ clients concurrently will likely exceed their limits — budget for paid tiers at that point rather than contorting around quotas.

**API keys, clarified:** a single **Claude API key** (from console.anthropic.com — separate from a Claude.ai subscription) covers every AI-reasoning step in the pipeline (scan synthesis, questionnaire generation, research analysis, mood boards, copy, build driving). It does **not** substitute for third-party service keys — SerpAPI, Unsplash, Cal.com, Stripe, etc. remain separate per-service credentials.

**Secrets/env management:** per-client API keys and service credentials (image APIs, Cal.com, Stripe, hosting tokens) live in a per-client `.env` file inside that client's folder — consistent with the file-based storage approach. Keep client `.env` files out of any git repo and out of AI context except the specific stage that needs them.

## Staged Deployment Model (client sites ship in waves)

The site does not deploy once at the end — it deploys to production **incrementally, in waves**. Each wave is a meaningful, client-visible slice of the site (pages + components + integrations) that goes live independently after its own Checkpoint C pass. Why: the client sees something real early, so taste/scope mismatch surfaces when it's cheap to fix instead of at handoff; each QA pass covers a small surface, so a bug in the hero no longer blocks deployment of everything; and T3/T4 builds lose the long dark period between Checkpoint B approval and anything being live.

**The wave plan.** `deployment-waves.json` is drafted mechanically when the build brief is assembled (sitemap + scope tier → proposed waves) and reviewed at Checkpoint B — the reviewer can reorder, merge, or split waves. Stage 7 then executes it in order. Schema: `schemas/deployment-waves.schema.json`. Each wave:

```json
{
  "wave_id": "wave-1",
  "label": "Core landing experience",
  "pages": ["index", "about"],
  "components": ["hero", "feature-grid", "cta-band", "footer"],
  "integrations": [],
  "deploy_target": "production",
  "depends_on": null
}
```

**Per-tier wave defaults** (starting points to calibrate on the pilots, not law — see Open Decision #43):

| Tier | Waves | Typical composition |
|---|---|---|
| T1 (brochure) | 1–2 | Homepage first, inner pages second — simple enough that 1 wave may suffice |
| T2 (+CMS+forms) | 2–3 | Static pages → CMS-driven pages → forms/contact |
| T3 (booking/e-commerce) | 3–4 | Marketing pages → product/service listings → booking/cart flow → transactional emails/confirmations |
| T4 (custom backend) | 4+ | Frontend shell → API integrations one at a time → admin/dashboard if applicable |

**How it changes the gates and QA:**
- Checkpoint B now also approves the wave plan (it's part of the build-brief review surface).
- Checkpoint C fires **per wave**: staging preview → checklist scoped to that wave's pages/components → punch list + fix loop → approval in `checkpoints/checkpoint-C-wave-{n}.json`. The hard gate is unchanged in spirit — no wave ships without its approval — but wave 1 can be live in production while wave 3 is still being built.
- Stage 9 QA is cumulative: Lighthouse/pa11y/link checks after each wave deploys (keyed by wave in `qa-report.json`); load testing (k6) once at the end against the full live site.

**Production URL strategy.** The production URL is live from wave 1: deploy to the production domain, or a temporary subdomain if DNS isn't transferred yet (with a recorded redirect plan for when it is). Subsequent waves are **additive** — new pages/routes appear; existing ones may be enhanced (wave 1's static hero gains wave 3's dynamic booking widget). Rollback is **per-wave**: if wave 3 breaks something, roll back to the wave-2 state while fixing, without taking down waves 1–2.

**Wave visibility.** Whether each wave is communicated to the client as a visible milestone or remains an internal deployment detail is an open decision (#45) with tier-dependent implications — and it constrains wave composition directly: client-visible waves must each look finished (no dead nav links, no "coming soon"), while internal waves can ship as small and scrappy as is useful. See Open Decisions.

**The tradeoff, stated plainly:** N waves means N Checkpoint C review cycles instead of one. Each cycle is smaller and its blast radius is a fraction of a monolithic review, but the coordination overhead is real — which is why T1 defaults to 1–2 waves, not 4. Wave granularity, the minimum viable wave, and per-wave approval staleness are Open Decision #43.

## Documentation Tracks (docs are a pipeline output, not an afterthought)

Every stage produces a **documentation fragment** as part of its normal output ("Data passed forward" now lists a `docs_fragment` per stage). Fragments accumulate into two documents that exist from the start and grow — nothing is written from scratch at handoff.

**Track 1 — internal project record** (`docs/project-record.md`): what we found, what we decided, why, and what the client said. For PyroSynergy's own records — revisiting the project months later, case studies, and learning what the pipeline gets right/wrong. The raw stage JSON stays the machine contract; this is the version a human actually reads in six months.

**Track 2 — client deliverable documentation** (`docs/client-guide.md`): the handoff doc the client receives. How their site works, how to update content, brand guidelines distilled from the mood board selection, who to contact for changes, what third-party services are integrated and how credentials are managed. Grows from Stage 5 onward — Stages 1–4 are internal-only.

**Per-stage fragments:**

| Stage | Internal record fragment | Client guide fragment |
|---|---|---|
| 1. Footprint scan | What was found, gaps identified, data sources + confidence | — |
| 2. Questionnaire | Client's stated goals, key quotes from call/form, areas of ambiguity | — |
| 3. Competitive research | Competitor landscape summary, positioning rationale | — |
| 4. Findings + Checkpoint A | Approved direction, scope-tier rationale, reviewer notes | — |
| 5. Mood boards | Selected option and why; rejected options with reasons | Brand guide: colors (hex values), fonts, imagery style, tone words — for a non-designer |
| 6. Copy + Checkpoint B | Approved sitemap, voice/tone guidelines, SEO targets | Content guide: how copy is structured, voice do/don't list, where editable content lives |
| 7. Build (per wave) | Stack, component map, integration details, env vars, wave deployment log | Site guide: page inventory, how each feature works, third-party logins, CMS instructions |
| 8. Pre-deploy review | Checkpoint C results per wave, punch-list items + resolutions | — |
| 9. Stress test + handoff | QA results, performance baselines, known limitations | Maintenance: who to contact, what's monitored, domain/service renewal dates |

**Per-wave client updates (conditional).** If waves are client-visible (Open Decision #45 — option (a), or (c) at T3/T4), each wave deploy is accompanied by a brief client-facing update (email or message): what just went live, what's coming next, and a link. This is not a new document — it's a micro-fragment generated from `deployment-waves.json` status fields, an optional output of the Stage 7 docs fragment. A human sends it, same rule as the handoff email.

**Assembly.** After each stage, the stage skill appends its fragment to the track file(s); raw fragments can optionally be kept in `docs/fragments/` so a re-run can regenerate one stage's fragment without hand-editing the assembled doc. At handoff, Stage 9 runs a final pass over the client guide: table of contents, placeholder references between fragments resolved, consistent formatting, then conversion to the handoff format (PDF and/or a clean HTML page the client can bookmark). The internal record gets a closing summary (timeline, budget vs. actual, lessons learned) and is archived with the client folder. Skeletons live in `templates/docs/project-record-template.md` and `templates/docs/client-guide-template.md`.

**Docs at checkpoints.** At each gate the reviewer also skims the fragments generated so far — not a separate review, a quality signal: if the internal record is incoherent, the stage's reasoning was probably shaky too. "Docs coherence" is a line item on the A/B/C checklists.

**Client folder layout (with docs):**

```
clients/{name}/
  artifacts/                    stage outputs (NN-*.json / .md, moodboards/)
  checkpoints/
    checkpoint-A.json
    checkpoint-B.json
    checkpoint-C-wave-1.json    per-wave Checkpoint C approvals
    checkpoint-C-wave-2.json
  docs/
    project-record.md           internal, grows every stage
    client-guide.md             client-facing, grows from Stage 5 onward
    fragments/                  raw fragments before assembly (optional, for re-runs)
  site/                         Stage 7 build output
  .env                          per-client secrets (git-ignored)
```

How polished the client guide should be — functional reference vs. friendly walkthrough vs. tiered by scope tier, branded vs. plain — is Open Decision #44.

## Data storage & handoff format between stages

| Option | Tradeoffs | Lock-in |
|---|---|---|
| **Per-client folder of JSON + markdown** (`clients/{name}/stage-outputs…`) | Free, diffable, versionable, AI-native, pairs naturally with the chosen orchestration; no querying across clients, discipline needed on naming | ♻️ Easy to migrate into a DB later by importing files |
| **Database (SQLite/Postgres)** | Cross-client queries, integrity; schema migrations, harder for humans to eyeball at checkpoints | 🔒 Semi-locking — every stage tool must speak to it |
| **Notion/Airtable as the store** | Nice human review surface built-in; API limits, vendor dependency, awkward for large artifacts (screenshots, repos) | 🔒 Semi-locking — review workflow gets built around it |

**The real 🔒 decisions here are the schemas, not the store:**
- **Block-type vocabulary** — the Stage 6 ↔ Stage 7 component contract.
- **Design-token format** — largely settled: a **Tailwind theme-extension object** (`theme.extend` shape) or equivalent CSS custom properties, emitted by Stage 5 and dropped into Stage 7's `tailwind.config` with no translation step. Remaining choice is only Tailwind-object vs. CSS-vars as the canonical form.
- **Scope-tier taxonomy** — spoken by Stages 4, 6, 7, and 9.

Changing any of these later means touching every stage that speaks it. Decide them early and version them.

## Re-run semantics & checkpoint staleness

Any stage can re-run, but approvals must not silently survive stale inputs. Proposed rule (to confirm): every checkpoint approval records the **content hashes of the artifacts it approved**; if an upstream stage re-runs and changes an artifact a checkpoint depended on, that checkpoint flips to `stale` and the gate re-arms. A human can then either re-approve quickly (diff review, not full review) or waive with a recorded reason. The open decision is granularity: full re-approval per re-run vs. diff-based fast re-approval vs. field-level dependency tracking (probably overkill for this round).

## Cost/time budget (rough targets — guesses to calibrate on the first pilot client)

| Stage | Elapsed time target | API/tooling spend target |
|---|---|---|
| 1. Footprint scan | ~30–60 min (incl. manual sources) | < $2 |
| 2. Questionnaire | ~20 min gen + call time | < $1 |
| 3. Competitive research | ~1–2 h | $2–5 |
| 4. Findings deck + Checkpoint A | ~30 min gen + 30 min review | < $1 |
| 5. Mood boards | ~1 h | $2–4 |
| 6. Copywriting + Checkpoint B | ~1–2 h gen + 1 h review | $2–5 |
| 7. Website build | **per wave:** ~0.5–1 day · T1 = 1–2 waves (~1 day total), T2 = 2–3 waves (~1–2 days), T3 = 3–4 waves (~2–3 days), T4 = 4+ waves (3+ days) | $10–30 total across waves |
| 8. Pre-deploy review (Checkpoint C, per wave) | ~1–2 h per wave incl. fix loop (≈ 2–4 h total at T1/T2, more at T3/T4) | < $2 |
| 9. Stress test & handoff | ~30 min QA per wave (as each deploys) + 2–3 h final (load test + docs assembly + handoff) | < $2 |
| **Full run** | **≤ 1 week elapsed (T1–T2)** | **< $50/client** (excl. paid-tier subscriptions once concurrency demands them) |

These numbers exist to force tier decisions ("is this feature worth blowing the budget?") — treat them as budgets to defend, not estimates to report against. Revisit after the first two pilot clients.

**Note on waves:** wave-based deployment adds N review cycles (one Checkpoint C per wave) versus one monolithic review — total review time stays roughly flat, but each cycle's blast radius is a fraction of the site, and the first wave is earning client feedback while later ones are still in build.

## Deployment target (for client sites — the pipeline itself deploys nowhere)

| Option | Tradeoffs | Lock-in |
|---|---|---|
| **Cloudflare Pages (+ Workers)** — *default* | Free tier is generous and allows commercial use; fast; Workers cover form/API needs for T1–T3 | ♻️ Static output is portable |
| **Vercel** | Best Next.js fit, previews built in — but Hobby (free) tier **prohibits commercial use, including paid client work**; any client site on Vercel means **Pro at $20/seat/month** as a real cost line | 🔒 Cost commitment + Vercel-specific features (ISR, edge config) reduce portability |
| **Netlify** | Similar to Pages, mature built-in forms handling | ♻️ Portable, forms feature is sticky |
| **VPS (Hetzner/DO)** | Needed if T4 custom backends become common; you own ops, patching, uptime | 🔒 Locking-ish — ops practices build up around it |

**Default: Cloudflare Pages**, unless a specific client build genuinely needs Next.js-only features (ISR, server actions) — in which case the $20/month Vercel Pro cost gets priced into that client's engagement. Deployment choice still couples to the frontend framework decision (Stage 7, Open Decision) and hosting ownership (agency vs. client account) — decide those together.

---

# Definition of Done — for the pipeline itself

The pipeline is "working" (and worth further investment, e.g., the future dashboard) if, after 2–3 pilot clients, it beats the manual process on measurable terms. Candidate metrics to pick from (Open Decision #9):

- **Time saved:** total person-hours per client vs. the current manual baseline (target: ≥ 50% reduction, excluding call time).
- **Revision count:** number of fix→re-review loops at Checkpoints B and C (target: ≤ 2 per gate).
- **Gate quality:** how often a checkpoint catches a real problem vs. rubber-stamps (a gate that never rejects anything is decoration).
- **Client satisfaction / handoff friction:** post-handoff change requests in the first 30 days.
- **Budget adherence:** actual vs. target cost/time table above.

Baseline the manual process (even roughly) before the first pilot, or "time saved" is unmeasurable.

---

# Open Decisions

Consolidated from all stages — work through these one at a time. Roughly ordered so earlier answers unblock later ones. (Orchestration is already decided: client folder + Claude Code skills, local-only, no pipeline dashboard this round.)

### Cross-cutting (decide first — these include the 🔒 schema decisions)
1. **Scope-tier taxonomy** — define T1–T4 (brochure / +CMS+forms / booking+e-commerce / custom backend) and what each includes. Used by Stages 4, 6, 7, 9.
2. **Block-type vocabulary** — the shared list of content block types coupling copy (Stage 6) to build components (Stage 7).
3. **Design-token canonical form** — Tailwind `theme.extend` object vs. CSS custom properties (the schema itself is settled; pick the canonical serialization).
4. **Storage** — per-client file folder vs. DB vs. Notion/Airtable (file folder pairs naturally with the decided orchestration; recommend deferring DB until files hurt).
5. **Checkpoint mechanics** — how reviewer edits/approvals are captured in checkpoint files at gates A/B/C (and how gates stay meaningful in solo-operator mode).
6. **Client touchpoint before handoff** — does Checkpoint B include an async client-facing approval step (mood board + copy), or does everything stay internal until handoff? Zero client touchpoints risks a taste mismatch discovered only at handoff — the point where it is most expensive to fix.
7. **Re-run/re-approval policy** — when an upstream stage re-runs after a checkpoint was approved: full re-approval vs. diff-based fast re-approval vs. (probably overkill) field-level dependency tracking. Confirm the artifact-hash staleness rule.
8. **Cost/time budgets** — confirm or adjust the per-stage targets table, and decide what happens when a stage blows its budget (proceed, escalate, or descope).
9. **Success metrics for the pipeline** — pick which Definition-of-Done metrics count, set their targets, and capture the manual-process baseline before pilot #1.
10. **Fallback readiness** — pre-write the manual fallback templates per layer now vs. write each the first time its failure actually occurs.

### Layer 1 — Intake & Research
11. Scan depth vs. pre-call effort budget (Stage 1).
12. Manual-source capture workflow for ToS-prohibited platforms — free-form paste vs. small template merged by the generator (Stages 1 & 3; the automate/manual split itself is fixed policy, not open).
13. Wrong-entity confirmation: automated confidence vs. mandatory human check (Stage 1).
14. Minimum viable report for zero-footprint clients (Stage 1).
15. Questionnaire delivery: pre-call form vs. live call script vs. hybrid (Stage 2).
16. Call transcript: record+transcribe (consent, tooling) vs. structured notes (Stage 2).
17. Question count ceiling / fixed-core-plus-generated-tail vs. fully generated (Stage 2).
18. Competitor analysis depth: 3–5 deep vs. ~10 shallow (Stage 3).
19. Auto-discovered vs. client-stated competitors — how conflicts are surfaced (Stage 3).
20. Competitor screenshot storage and usage boundaries (Stage 3).
21. Research freshness / re-run policy on slow projects (Stage 3, resolves with #7).
22. Findings format: deck vs. structured doc vs. both (Stage 4).

### Layer 2 — Direction Setting
23. Mood board medium: HTML boards vs. Figma vs. image-gen collages (Stage 5).
24. Imagery sourcing policy: stock vs. AI-generated vs. client-supplied (Stage 5).
25. Spread of mood board options: wide/bold range vs. narrow/safe (Stage 5).
26. Mood board selection criteria: gut feel vs. rubric scored against audience profile (Stage 5).
27. Copy fact-checking: automated verification vs. human check at Checkpoint B (Stage 6).
28. Merging client-supplied content with generated copy — reconciliation owner (Stage 6).
29. SEO ambition: basic metadata vs. keyword-driven copy fed from Stage 1/3 data (Stage 6).
30. Legal-page template sources per jurisdiction, and the threshold where lawyer review is recommended over template+disclaimer (Stage 6).

### Layer 3 — Build & QA
31. **One template repo + tiers vs. stack-per-project** — the biggest build decision (Stage 7).
32. "Backend where feasible" line per tier: SaaS integration vs. custom build vs. decline (Stage 7).
33. CMS for clients: yes (which? note Decap's git-repo/hosting consequence) vs. edits-as-a-service (Stage 7).
34. Hosting account ownership: agency vs. client (Stage 7, couples with #35).
35. Deployment target: confirm Cloudflare Pages as default; define when Next.js-only needs justify Vercel Pro's $20/seat/month (couples with #31, #34).
36. Optional early-staging interim check for T3/T4 builds (Stage 7) — largely superseded by the staged deployment model (wave 1 *is* the early check, and it ships to production); anything left here folds into #43.
37. Pre-deploy checklist contents: a11y level, browser matrix (Stage 8; legal pages now covered by Stage 6 + #30).
38. AI pre-review pass vs. fully manual human review at Checkpoint C (Stage 8).
39. Fix-loop bounds before punch list escalates to a scope conversation (Stage 8).
40. Stress-test pass/fail thresholds per tier, and staging vs. production as the test target (Stage 9). With waves, this splits: per-wave QA thresholds (Lighthouse/pa11y after each wave deploys) vs. full-site thresholds at the end — same numbers or looser interim ones, and does a per-wave miss block only that wave or the queue behind it?
41. Post-handoff monitoring/maintenance: in-scope product or pipeline ends at handoff (Stage 9).
42. Secure credential transfer method at handoff (Stage 9).
43. **Wave granularity per tier** (Stages 7–8): how many waves per tier, and what's the minimum viable wave — is a single page enough, or must each wave be a coherent user journey? Includes per-wave approval staleness: later waves touch shared surfaces (nav, layout, tokens), so when does that re-arm an earlier wave's Checkpoint C? (Couples with #7 and #36.)
44. **Client guide format & depth** (Stage 9 / Documentation Tracks): (a) functional reference doc assuming technical comfort, (b) friendly walkthrough with screenshots — more effort, better for non-technical clients, or (c) tiered by scope tier (T1 gets a one-pager, T3/T4 a full guide)? And does the guide get a branded cover page matching the site's visual identity, or stay a plain functional doc?

### Wave Visibility & Client Communication (Layer 3)
45. **Are deployment waves client-visible milestones, or internal implementation detail?** This constrains wave composition directly and couples with #6 (client touchpoints) and #43 (wave granularity):
    - **(a) Client-visible milestones.** Each wave is communicated to the client as a deliverable ("your homepage is live this week, booking flow next week"). Pro: builds trust, gives the client something concrete early, creates natural feedback moments. Con: every wave must look finished — no dead nav links, no placeholder sections, no "coming soon" — which constrains wave composition and may force larger waves than technically necessary. Also sets a cadence expectation the client may hold you to.
    - **(b) Internal implementation detail.** The client gets a single "your site is live" moment at the end. Pro: waves can be as small and scrappy as useful (ship a hero section alone to test deployment, even if it's not a coherent page yet); no per-wave expectation management. Con: loses the early-trust benefit, and the client still sees nothing until the end — one of the problems waves were supposed to solve.
    - **(c) Tier-dependent.** T1/T2: waves are internal — the site is small enough that the gap between wave 1 and final is days, not weeks, so there's little benefit to client-facing waves. T3/T4: waves are client-facing milestones, because the build takes long enough that radio silence is a real risk.

    **Recommendation (to confirm on pilot): (c), tier-dependent.** The pilot client tests whichever branch their tier falls into. If (a) or (c) is confirmed, each wave deploy also emits a brief client-facing update note generated from `deployment-waves.json` status fields (see Documentation Tracks).
