---
name: stage-06-copywriting
description: Stage 6 — write sitemap + page-by-page copy matched to brand voice and audience, owning the legal/compliance pages, then assemble the build brief and hold Checkpoint B (pre-build gate).
---

# Stage 6 — Copywriting & Build Brief ✋ Checkpoint B

**Inputs:** `artifacts/05-selected-direction.json`, `04-direction-inputs.json`,
`02-client-profile.json`, scope tier.
**Outputs:**
- `artifacts/06-copy-deck.json` → schema `copy-deck`
- `artifacts/06-copy-deck.md` (readable per-page render for review)
- `artifacts/06-build-brief.json` → schema `build-brief` (selected-direction + copy-deck + tier)

## Steps
1. Build the `pages[]` sitemap for the scope tier. Each page has ordered `blocks[]`
   whose `block_type` MUST be in `decisions/block-types.md`. Fill heading/body/cta/
   media_hint/items/fields per block. Add per-page `seo`.
2. **Own the legal/compliance pages** — privacy, terms, cookies, imprint as needed:
   generate from jurisdiction templates as `rich-text` blocks on `is_legal: true`
   pages, and list them in `legal_pages[]` with `review_status` (default
   `template-unreviewed`; mark `placeholder` if the template didn't fit).
3. Constraint: a `contact-form` block requires tier **T2+** (it needs a backend). A
   `contact-form` in a T1 build is an error to fix here, not in Stage 7.
4. Stamp `vocabVersions.blockTypes` + `.scopeTiers`. Validate the copy deck.
5. Assemble `06-build-brief.json` = `{ scope_tier, design:{tokens,imagery_direction},
   copy:{pages,voice_notes,legal_pages} }`, stamping all three vocab versions. Validate.

## ✋ Checkpoint B (hard gate, internal — pre-build)
Review the full build brief: selected mood board + copy deck + sitemap + tier. Apply
edits to `06-copy-deck.json` and re-assemble the brief before approving:
```
node scripts/checkpoint-approve.mjs <slug> B "<reviewer>" "notes"
```
Nothing is built until B is approved. (Whether the client also gets an async look
here is PLAN.md Open Decision #6 — currently internal-only.)

## Fallback
Wrong/off-voice copy → regenerate or hand-rewrite individual blocks (never full deck).
Legal template doesn't fit → escalate to a human/lawyer; leave `placeholder` pages so
Checkpoint C blocks deployment until real.

## Tooling
Claude + block schema · legal template set · textstat readability · markdown preview.
