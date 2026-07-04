# PyroSynergy Pipeline

Local-only client onboarding-to-website pipeline. Implements [PLAN.md](PLAN.md):
9 stages in 3 layers, driven by Claude Code **skills** over a per-client file
workspace, with three internal human checkpoints. The pipeline tool itself has **no
frontend, backend, or deployment** — every stage reads and writes files, and
checkpoints are reviewed by opening local files. (Client *websites* built in Stage 7
deploy normally; the pipeline does not.)

## Requirements
Node.js ≥ 20. **Zero npm dependencies** — the validator is hand-rolled so the whole
thing runs with plain `node`. (Swap in `ajv`, Astro, Lighthouse, k6 etc. for
production per the skills; they're optional tooling, not required to run the machinery.)

## Layout
```
decisions/     🔒 versioned schema decisions (scope-tiers, block-types, design-tokens) + vocab.json
schemas/       JSON schemas for all 12 artifacts + the checkpoint record
skills/        one Claude Code skill per stage (01–09) — the human triggers these
scripts/       machinery: validation, checkpoints, status, + stage helpers
  lib/         schema-validate · client-paths · checkpoint (hashing/staleness) · vocab
templates/
  docs/        skeletons for the two documentation tracks (project record, client guide)
clients/<slug>/
  intake.json  seed input for Stage 1
  artifacts/   NN-*.json stage outputs (+ moodboards/), incl. 06-deployment-waves.json
  checkpoints/ checkpoint-A/B.json + checkpoint-C-wave-N.json (C fires per deployment wave)
  docs/        project-record.md (internal) · client-guide.md (client-facing) — grow each stage
  site/        Stage 7 build output (built + deployed wave by wave)
  .env         per-client secrets (git-ignored)
```

## Run a client
```bash
node scripts/new-client.mjs acme "Acme Ltd" acme.com     # scaffold workspace
# invoke skills 01→09 in order (they read prior artifacts, write the next)
node scripts/validate-artifact.mjs acme                  # validate all artifacts present
node scripts/validate-moodboards.mjs acme                # validate the 3–4 mood boards
node scripts/assemble-build-brief.mjs acme               # Stage 6: compose build brief
node scripts/build-site.mjs acme                         # Stage 7: build site + manifest
node scripts/linkcheck.mjs acme                          # QA: internal links (real check)
node scripts/checkpoint-approve.mjs acme A "you" "notes" # record a human gate (A|B|C|C:wave-N)
node scripts/pipeline-status.mjs acme                    # progress + checkpoint staleness
node scripts/selftest.mjs                                # test the machinery itself
```

## How the pieces enforce the plan
- **Schemas + validator** hold every stage to its contract (`don't improvise fields`
  is enforced by `additionalProperties: false`).
- **🔒 vocabularies** (`decisions/vocab.json`) are the single source of truth for
  scope tiers, block types, and design-token shape. Artifacts stamp the versions they
  were built against; `pipeline-status` flags drift if a vocabulary is bumped.
- **Checkpoints** hash the artifacts they approve. If an upstream artifact changes,
  the gate is reported **STALE** and re-arms — this is PLAN.md's "re-run semantics".
- **Source policy** (Stages 1 & 3) is a hard split: `source: "auto"` vs `"manual"` on
  every social/competitor entry; ToS-prohibiting platforms are human-gathered.

## Worked example
`clients/marigold-physio/` — a synthetic T3 physiotherapy client run through all 9
stages (all artifacts valid, all three checkpoints approved). Fixtures are clearly
marked; Stage 8 link data is really measured, while Lighthouse/load figures are
representative (`data_source: "representative-fixture"`) since this environment can't
deploy or load-test.
