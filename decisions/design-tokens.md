# Decision: Design-Token Canonical Form

- **Status:** DECIDED (default from PLAN.md — "largely settled"; accepted 2026-07-03)
- **Version:** 1.0.0
- **Resolves:** PLAN.md Open Decision #3
- **Machine copy:** `decisions/vocab.json → designTokens`
- **Consumed by:** Stage 5 (mood boards emit tokens) ↔ Stage 7 (drops them into `tailwind.config`).

## The form
A **Tailwind `theme.extend` object**. Stage 5 emits, per mood board option, a
`tokens` object shaped exactly like the value of `theme.extend` in a Tailwind
config, so Stage 7 spreads it in with **no translation step**:

```js
// Stage 7: tailwind.config.js
export default {
  theme: { extend: /* selected-direction.json → tokens */ {
    colors:       { brand: { DEFAULT: "#...", ... }, ink: "#...", surface: "#..." },
    fontFamily:   { heading: ["...","sans-serif"], body: ["...","sans-serif"] },
    fontSize:     { /* optional scale overrides */ },
    borderRadius: { DEFAULT: "..." },
    spacing:      { /* optional rhythm overrides */ }
  } }
}
```

**Required top-level keys** (validated): `colors`, `fontFamily`, `fontSize`,
`borderRadius`, `spacing`. Imagery direction is carried separately as
`imagery_direction` metadata on the mood board, **not** inside `tokens` (it is not
a Tailwind concept).

## Why Tailwind-object over CSS custom properties
- Stage 7's default stack is Astro + Tailwind (PLAN.md), so a Tailwind fragment is
  zero-friction. CSS custom properties would need a mapping layer at build time.
- Still portable: a `theme.extend` object is trivially serializable to CSS variables
  later if a non-Tailwind build ever needs it (reverse direction is the lossy one).

## If this changes
Only the *serialization* was open (Tailwind-object vs CSS-vars); the token *content*
is stable. Switching to CSS-vars means bumping `version` and adding a converter in
the Stage 7 skill.
