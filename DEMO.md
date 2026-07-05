# Demo — Run a New Client Through the Pipeline, Stage by Stage

This walkthrough starts from **nothing prebuilt**. The client is
`aurora-yoga` (Aurora Yoga Studio — a synthetic Hackney yoga studio, T3
booking scope). You run each stage yourself, review its output, and approve
each checkpoint personally — so by the time you present, you've tested every
gate the judges will ask about.

Everything runs from the `FableTest/` folder:

```powershell
cd "C:\PRACHETH FILES\pipeline automation project\FableTest"
```

The finished clients (`bloom-bakery`, `marigold-physio`) stay untouched as
"here's one we made earlier" references.

## Already done (step 0)

The workspace was scaffolded with:

```bash
node scripts/new-client.mjs aurora-yoga "Aurora Yoga Studio" aurorayoga.co.uk
```

and `clients/aurora-yoga/intake.json` was seeded with the initial-contact
notes (booking via Instagram DMs, no real site, competitor "MoreYoga",
budget signals → likely T3). Check it now — it's the only input Stage 1 gets.

## How stages run

Each stage is a Claude Code skill in `skills/NN-*/SKILL.md`. In a Claude Code
session opened in `FableTest/`, trigger a stage like:

> "Run the Stage 1 footprint scan (skills/01-footprint-scan/SKILL.md) for
> client aurora-yoga."

Since aurora-yoga is synthetic, tell Claude to generate **clearly-marked
fixture data** where the real world would be consulted (searches, review
sites) — same as the other demo clients. After every stage, validate:

```bash
node scripts/validate-artifact.mjs aurora-yoga
node scripts/pipeline-status.mjs aurora-yoga
```

---

## Layer 1 — Intake & Research

### Stage 1 — Footprint scan
- **Run:** the skill above.
- **Produces:** `artifacts/01-footprint-report.json` + `.md`.
- **You review:** the `.md` report — right business? plausible gaps? Note how
  Instagram/Facebook entries are marked `"source": "manual"` (the ToS policy).

### Stage 2 — Questionnaire
- **Run:** "Run Stage 2 (skills/02-questionnaire) for aurora-yoga."
- **Produces:** `02-questionnaire.json`, then (playing the client, or asking
  Claude to simulate the client's answers) `02-client-profile.json`.
- **You review:** do the questions target the scan's gaps instead of asking
  generic ones? That's the stage's whole point.

### Stage 3 — Competitive research
- **Run:** "Run Stage 3 (skills/03-competitive-research) for aurora-yoga."
- **Produces:** `03-competitive-research.json` (competitors, patterns,
  positioning gaps, audience profile).
- **You review:** the audience profile — it becomes the single source of
  truth for mood boards and copy.

### Stage 4 — Findings presentation → ✋ CHECKPOINT A
- **Run:** "Run Stage 4 (skills/04-findings-presentation) for aurora-yoga."
- **Produces:** `04-findings-deck.md` + `04-direction-inputs.json`.
- **You review:** the deck — positioning angle, proposed scope tier (expect
  T3), risks. Edit `04-direction-inputs.json` if you disagree; downstream
  stages inherit *your reviewed version*, not the raw AI output.
- **Approve the gate:**
  ```bash
  node scripts/checkpoint-approve.mjs aurora-yoga A "Your Name" "direction + T3 confirmed"
  ```

## Layer 2 — Direction Setting

### Stage 5 — Mood boards
- **Run:** "Run Stage 5 (skills/05-mood-boards) for aurora-yoga."
- **Produces:** 3–4 options in `artifacts/moodboards/` — JSON design tokens
  + an HTML board per option. Validate: `node scripts/validate-moodboards.mjs aurora-yoga`
- **You review:** open the HTML boards side by side in a browser, pick one.
  The selection is written to `05-selected-direction.json`.

### Stage 6 — Copywriting → ✋ CHECKPOINT B
- **Run:** "Run Stage 6 (skills/06-copywriting) for aurora-yoga."
- **Produces:** `06-copy-deck.json` (sitemap + per-page blocks + SEO + legal
  pages). Then compose the build brief and the proposed wave plan:
  ```bash
  node scripts/assemble-build-brief.mjs aurora-yoga
  ```
- **You review:** the copy deck (facts right? voice right?) and
  `06-deployment-waves.json` — reorder, merge, or split waves if you want;
  this is the reviewer's prerogative at B.
- **Approve the gate:**
  ```bash
  node scripts/checkpoint-approve.mjs aurora-yoga B "Your Name" "brief + wave plan approved"
  ```

## Layer 3 — Build & QA

### Stage 7 — Build
```bash
node scripts/build-site.mjs aurora-yoga        # first run installs deps (~1 min)
```
- **Produces:** a real Astro + Tailwind site in `clients/aurora-yoga/site/`
  + `07-build-manifest.json`. Your chosen mood board's tokens ARE the theme.
- **See it:**
  ```bash
  cd clients/aurora-yoga/site && npm run preview    # http://localhost:4321
  ```

### Stage 8 — Pre-deploy review → ✋ CHECKPOINT C (per wave)
- **Run:** "Run Stage 8 (skills/08-predeploy-review) for aurora-yoga wave-1."
- **You review:** walk the preview on desktop + narrow window against the
  brief; the punch list lives in `08-predeploy-review.json`.
- **Approve and deploy wave by wave:**
  ```bash
  node scripts/checkpoint-approve.mjs aurora-yoga C:wave-1 "Your Name" "wave 1 reviewed"
  node scripts/deploy-wave.mjs aurora-yoga wave-1 --dry-run
  ```
  Try deploying a later wave first, or before approving it — the script
  refuses. That refusal is the safety story.
- **Try the feedback loop** (optional but a good demo beat):
  ```bash
  node scripts/collect-feedback.mjs aurora-yoga --wave 1   # generates a review form
  # edit docs/feedback-wave-1.md — request a text change
  node scripts/apply-feedback.mjs aurora-yoga --wave 1     # auto-applies it to the brief
  node scripts/build-site.mjs aurora-yoga --skip-install   # rebuild with the change
  ```
  Note `pipeline-status` now shows Checkpoint B **⚠ STALE** — the approval
  hashed the old brief. Re-approve after reviewing the diff. Gates can never
  silently cover work the reviewer didn't see.

### Stage 9 — QA & handoff
- **Run:** `node scripts/linkcheck.mjs aurora-yoga` (real measurement) and
  "Run Stage 9 (skills/09-stress-test-handoff) for aurora-yoga" for the QA
  report and assembled handoff docs (`docs/client-guide.md` grew from Stage 5
  onward; Stage 9 just assembles it).

---

## Presenting to judges

Two ways to use this:

1. **Live-run a slice.** Stages 1–4 take a few minutes each with fixture
   data. Running Stage 5 live and picking a mood board in front of judges,
   then `build-site` + preview, is the strongest 10 minutes — they watch a
   design choice become a themed website.
2. **Pre-run everything, replay the gates.** Do the full run beforehand;
   in front of judges show `pipeline-status`, the mood boards, the site
   preview, one gate refusal (`deploy-wave` on an unapproved wave), and one
   staleness re-arm. Use `bloom-bakery` as proof the same template produced
   a completely different site.

Either way, close with: `node scripts/selftest.mjs` — the machinery tests itself.

## Component reference

| Component | Command | What it does |
|---|---|---|
| Scaffold | `node scripts/new-client.mjs <slug> "<Name>" [domain]` | Creates `clients/<slug>/` workspace with intake.json |
| Skills 01–09 | ask Claude Code to run `skills/NN-*/SKILL.md` for the slug | Each stage reads prior artifacts, writes the next |
| Validate | `node scripts/validate-artifact.mjs <slug>` | Every artifact against its JSON schema |
| Mood boards | `node scripts/validate-moodboards.mjs <slug>` | Validates the 3–4 design options |
| Build brief | `node scripts/assemble-build-brief.mjs <slug>` | Composes tokens + copy + tier into the Stage 7 contract + drafts the wave plan |
| Build | `node scripts/build-site.mjs <slug> [--preview] [--skip-install]` | Astro + Tailwind site from the brief |
| Approve | `node scripts/checkpoint-approve.mjs <slug> <A\|B\|C:wave-N> "<who>" "notes"` | Records a human gate with artifact hashes |
| Deploy wave | `node scripts/deploy-wave.mjs <slug> <wave-id> [--dry-run]` | Refuses to ship without that wave's approval + dependency order |
| Full deploy loop | `node scripts/deploy-pipeline.mjs <slug>` | Interactive: preview → approve → deploy, wave by wave |
| Feedback | `node scripts/collect-feedback.mjs <slug> --wave <n>` → edit form → `node scripts/apply-feedback.mjs <slug> --wave <n>` | Structured review form; text changes auto-apply to the brief |
| Iterate | `node scripts/iteration-loop.mjs <slug>` | Interactive menu: deploy / feedback / rebuild / stop |
| Status | `node scripts/pipeline-status.mjs <slug>` | Progress + gate staleness + vocab drift |
| Link check | `node scripts/linkcheck.mjs <slug>` | Real internal-link verification of the built site |
| Self-test | `node scripts/selftest.mjs` | Tests the machinery itself |

## Anticipated judge questions

- **"Is the site real?"** Yes — a real Astro project with working API routes
  (contact, newsletter, booking); `npm run preview` serves it on localhost.
  The *clients* are synthetic and clearly marked; link data is really
  measured, Lighthouse/load numbers are labeled `representative-fixture`.
- **"Where's the AI?"** Stages run as Claude Code skills (`skills/01–09`)
  that read and write the artifact files; the scripts are the deterministic
  scaffolding, validation, and gate enforcement around the AI.
- **"What stops the AI going rogue?"** Schemas (`additionalProperties:
  false`), hashed human checkpoints that go stale on any upstream change,
  and a hard source policy — ToS-prohibiting platforms (LinkedIn/Instagram/
  Facebook) are always human-gathered, never scraped.
- **"Why waves?"** The client sees something real early, QA covers a small
  surface per pass, and a broken booking integration can't block brand pages
  that already shipped. Rollback is per-wave.
- **"Why files, no dashboard?"** Deliberate scope: diffable, versionable,
  AI-native, zero infrastructure. A dashboard is an explicit future project.
