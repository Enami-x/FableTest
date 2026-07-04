---
name: stage-05-mood-boards
description: Stage 5 — generate 3–4 mood board options (palette, type, imagery, layout) as design-token sets from the audience profile, spanning a deliberate conventional→bold range. Capture the selected direction.
---

# Stage 5 — Mood Boards (3–4 options)

**Inputs:** `artifacts/04-direction-inputs.json` (audience, positioning, cliches to avoid).
**Outputs:**
- `artifacts/moodboards/moodboard-{1..N}.json` → schema `moodboard` (N = 3 or 4)
- `artifacts/moodboards/moodboard-{n}.html` (visual board for review)
- `artifacts/05-selected-direction.json` → schema `selected-direction` (after selection)

## Steps
1. Produce 3–4 options spanning a range: set `spread_position` to
   `conventional | balanced | bold | experimental` (don't ship four of the same).
2. Each option's `tokens` MUST be a **Tailwind `theme.extend` object** with keys
   `colors, fontFamily, fontSize, borderRadius, spacing` (see `decisions/design-tokens.md`).
   Imagery goes in `imagery_direction[]`, NOT in `tokens`. Stamp `vocabVersions.designTokens`.
3. Render each as an HTML board (palette swatches, type specimens, sample hero).
4. Validate each: `node scripts/validate-artifact.mjs <slug>` (validates all present).
5. On selection, write `05-selected-direction.json` = chosen option's `tokens` +
   `imagery_direction` + `selected_option` + any `tweaks`. Validate it.
6. **Docs:** append the internal fragment (which option was selected and why; rejected
   options with reasons) to `docs/project-record.md`, and start `docs/client-guide.md`
   (skeleton: `templates/docs/client-guide-template.md`) with the **brand guide
   fragment** — colors with hex values, fonts, imagery style, tone words, written for
   a non-designer.

## Human checkpoint
Selection is required, but the formal hard gate is Checkpoint B (with copy). Reviewed
artifact here: the 3–4 HTML boards side by side.

## Fallback
All options miss → human writes a short art-direction memo (3 adjectives, 2 reference
sites, 1 palette seed); regenerate constrained by it. Second miss → assemble one board
in Figma and extract tokens.

## Tooling
Claude-generated HTML boards · Coolors/Google Fonts as raw material · Unsplash/Pexels
(free) · optional image-gen · Figma (free) for manual refinement.
