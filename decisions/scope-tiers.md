# Decision: Scope-Tier Taxonomy

- **Status:** DECIDED (proposed default, accepted 2026-07-03)
- **Version:** 1.0.0
- **Resolves:** PLAN.md Open Decision #1
- **Machine copy:** `decisions/vocab.json → scopeTiers`
- **Consumed by:** Stage 4 (proposes a tier), Stage 6 (tier → page list), Stage 7 (tier → stack/backend), Stage 9 (tier → load-test thresholds); `build-brief` and `qa-report` schemas.

The tier is declared at Checkpoint A and travels in `direction-inputs.json` and
`build-brief.json`. It is the single lever that says how much backend a build gets.

| Tier | Name | Backend | What it includes | Load test |
|------|------|---------|------------------|-----------|
| **T1** | Brochure | none | Static site, ≤ ~5 pages, no forms beyond `mailto:`, no CMS. | Not required |
| **T2** | Brochure+ | serverless forms | Everything in T1 + optional git-based CMS + contact/lead forms handled by a serverless function. | Not required (target ~20 concurrent) |
| **T3** | Transactional | SaaS integration | Everything in T2 + a booking flow (Cal.com) **or** e-commerce (Snipcart / Stripe), including webhook handling. | Required (target ~50 concurrent) |
| **T4** | Custom | custom API | Bespoke backend/API, database, auth as needed. **Scoped and priced separately** from the standard pipeline — Stage 7 flags it for a dedicated engagement rather than templating it. | Required (target ~100 concurrent) |

## Rationale
- Mirrors the T1–T4 sketch already in PLAN.md Stage 4 so no new vocabulary is introduced.
- The backend axis (`none → serverless → SaaS → custom`) is what actually drives
  Stage 7 tooling choices and Stage 9 load thresholds, so it is the primary sort key.
- T4 is deliberately an escape hatch, not a template — keeps the automated pipeline
  honest about where "backend where feasible" stops.

## If this changes
Bump `version` in `vocab.json`, update this table, and re-run affected clients'
Stage 4 onward. Any `build-brief.json` whose `vocabVersions.scopeTiers` no longer
matches will be reported stale by `pipeline-status`.
