# Quickstart — Running a New Client Through the Pipeline

Exact commands, in order, for a new client. Verified against the current
scripts/schemas in this repo (teammate's wave-deployment update). See
[PLAN.md](PLAN.md) for the design rationale and [README.md](README.md) for
the architecture overview.

## ⚠️ Known gap before you start
`scripts/new-client.mjs` does **not** yet create `docs/` or `docs/fragments/`,
even though `scripts/lib/client-paths.mjs` defines those paths and the Stage 5–9
skills expect to append fragments there. Until that's fixed, create them by hand
right after scaffolding:
```bash
mkdir -p clients/<slug>/docs/fragments
cp templates/docs/client-guide-template.md clients/<slug>/docs/client-guide.md
cp templates/docs/project-record-template.md clients/<slug>/docs/project-record.md
```

---

## 0. Scaffold the client workspace
```bash
node scripts/new-client.mjs <slug> "<Business Name>" [domain]
```
Creates `clients/<slug>/` with `intake.json`, `.env`, `artifacts/`, `artifacts/moodboards/`,
`checkpoints/`, `site/`, `manual-inputs/`. (Apply the docs/ workaround above.)

---

## Layer 1 — Intake & Research

| Step | Action | Writes |
|---|---|---|
| 1 | Invoke **Stage 1** skill (`skills/01-footprint-scan/SKILL.md`) | `artifacts/01-footprint-report.json` |
| 2 | Invoke **Stage 2** skill (`skills/02-questionnaire/SKILL.md`) — generates questionnaire, then (after the call) the client profile | `artifacts/02-questionnaire.json`, `artifacts/02-client-profile.json` |
| 3 | Invoke **Stage 3** skill (`skills/03-competitive-research/SKILL.md`) | `artifacts/03-competitive-research.json` |
| 4 | Invoke **Stage 4** skill (`skills/04-findings-presentation/SKILL.md`) | `artifacts/04-findings-deck.md`, `artifacts/04-direction-inputs.json` |

```bash
node scripts/validate-artifact.mjs <slug> 01-footprint-report.json
node scripts/validate-artifact.mjs <slug> 02-questionnaire.json
node scripts/validate-artifact.mjs <slug> 02-client-profile.json
node scripts/validate-artifact.mjs <slug> 03-competitive-research.json
node scripts/validate-artifact.mjs <slug> 04-direction-inputs.json
```

### ✋ Checkpoint A (hard gate)
Human reviews `artifacts/04-findings-deck.md`, confirms/edits `04-direction-inputs.json`
(scope tier + positioning), then:
```bash
node scripts/checkpoint-approve.mjs <slug> A "<approver>" "notes"
```

---

## Layer 2 — Direction Setting

| Step | Action | Writes |
|---|---|---|
| 5 | Invoke **Stage 5** skill (`skills/05-mood-boards/SKILL.md`) — 3–4 options, then selection | `artifacts/moodboards/moodboard-{1..N}.json` (+ `.html`), `artifacts/05-selected-direction.json` |
| 6 | Invoke **Stage 6** skill (`skills/06-copywriting/SKILL.md`) — copy deck **and** deployment wave plan | `artifacts/06-copy-deck.json`, `artifacts/06-deployment-waves.json` |

```bash
node scripts/validate-moodboards.mjs <slug>
node scripts/validate-artifact.mjs <slug> 05-selected-direction.json
node scripts/validate-artifact.mjs <slug> 06-copy-deck.json
node scripts/validate-artifact.mjs <slug> 06-deployment-waves.json

# Assemble the build brief from selected-direction + copy-deck + tier:
node scripts/assemble-build-brief.mjs <slug>
```

### ✋ Checkpoint B (hard gate — pre-build)
Human reviews the full build brief (mood board + copy + sitemap + **wave plan**):
```bash
node scripts/checkpoint-approve.mjs <slug> B "<approver>" "notes"
```
This hashes `05-selected-direction.json`, `06-copy-deck.json`, `06-build-brief.json`,
**and** `06-deployment-waves.json` — editing any of the four re-arms this gate.

---

## Layer 3 — Build & QA (wave-aware)

| Step | Action | Writes |
|---|---|---|
| 7 | Invoke **Stage 7** skill (`skills/07-website-build/SKILL.md`) — builds all waves | `site/`, `artifacts/07-build-manifest.json` |

```bash
node scripts/build-site.mjs <slug>
node scripts/validate-artifact.mjs <slug> 07-build-manifest.json
node scripts/linkcheck.mjs <slug>
```

### ✋ Checkpoint C — fires **once per wave**, not once per project
Invoke **Stage 8** skill (`skills/08-predeploy-review/SKILL.md`) scoped to a
single wave, producing/overwriting `artifacts/08-predeploy-review.json` for
that wave, then:
```bash
node scripts/checkpoint-approve.mjs <slug> C:wave-1 "<approver>" "notes"
# ...repeat per wave as each is built and reviewed:
node scripts/checkpoint-approve.mjs <slug> C:wave-2 "<approver>" "notes"
```
Plain `C` (no wave suffix) is still accepted for single-wave T1 builds.
An approved wave can go live in production while later waves are still
in `building`/`in-review` status in `06-deployment-waves.json`.

| Step | Action | Writes |
|---|---|---|
| 9 | Invoke **Stage 9** skill (`skills/09-stress-test-handoff/SKILL.md`) — cumulative QA per wave as it deploys, one full-site load test after the last wave, then assembles the handoff docs from the `docs/` fragments Stages 5–8 wrote | `artifacts/09-qa-report.json` (per-wave `waves[]` + full-site fields), assembled `docs/client-guide.md`, closed-out `docs/project-record.md`, `artifacts/09-handoff.md` |

```bash
node scripts/validate-artifact.mjs <slug> 09-qa-report.json
```
Precondition: Checkpoint C approved (and not stale) for **every non-descoped wave**
before Stage 9's final handoff pass runs.

---

## Anytime: full status check
```bash
node scripts/validate-artifact.mjs <slug>       # validate every artifact present
node scripts/validate-moodboards.mjs <slug>     # validate the 3–4 mood boards
node scripts/pipeline-status.mjs <slug>         # progress + per-wave checkpoint staleness
```

## Once (not per-client): verify the machinery itself
```bash
node scripts/selftest.mjs
```

---

## What changed vs. the original single-build design
- Stage 6 now also produces `06-deployment-waves.json` — the sitemap is split
  into waves (`wave-1`, `wave-2`, …) with `depends_on` ordering, each shippable
  to production independently.
- Checkpoint C is **per wave** (`checkpoint-C-wave-N.json` files), not a single
  project-wide gate — see `scripts/lib/checkpoint.mjs`. Note the checkpoint
  hashing deliberately does **not** include the wave plan's live status changes
  (documented as PLAN.md Open Decision #43 — re-approval granularity per wave).
- Stage 9 is now cumulative: QA runs as each wave goes live, with one full-site
  load test at the end, rather than a single one-shot QA pass.
- Two running documents (`docs/client-guide.md`, `docs/project-record.md`) are
  built incrementally by Stages 5–8 from `templates/docs/*.md`, then assembled
  by Stage 9 — don't write handoff docs from scratch at Stage 9.
