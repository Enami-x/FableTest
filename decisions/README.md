# Versioned Decisions (🔒 schema-locking)

These files pin down the three cross-cutting schema decisions the plan marks as
🔒 "touching every stage that speaks it" (PLAN.md → Open Decisions #1–#3). Every
stage that references a scope tier, a content block type, or a design token reads
its vocabulary from here. **Change a vocabulary in one place, bump its `version`,
and the pipeline treats downstream artifacts built against the old version as
stale** (see `scripts/lib/checkpoint.mjs`).

| File | Locks | Consumed by |
|------|-------|-------------|
| [scope-tiers.md](scope-tiers.md) | T1–T4 tier definitions | Stages 4, 6, 7, 9 + build-brief / qa-report schemas |
| [block-types.md](block-types.md) | Content block vocabulary | Stage 6 copy-deck ↔ Stage 7 components |
| [design-tokens.md](design-tokens.md) | Design-token canonical form | Stage 5 mood boards ↔ Stage 7 `tailwind.config` |

The machine-readable copies the scripts actually load live in
[`vocab.json`](vocab.json) — keep it in sync with these docs (the docs are the
rationale; `vocab.json` is the source of truth the validator imports).
