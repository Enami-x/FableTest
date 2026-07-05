---
name: build-quality-bar
description: The visual and interaction quality bar every client website build must meet in Stage 7, before it can pass Checkpoint C. Applies to the Astro component template (templates/astro-site). Use this whenever building or reviewing a client site's frontend.
---

# Stage 7 — Website Build Quality Bar

Non-negotiable standards for every client build. A site that misses any of these is
**not** ready for Checkpoint C. These apply to the shared Astro template
(`templates/astro-site` / a client's `site/`), so meeting them once in a component
benefits every client — fix the component, not the page.

## 1. Responsive breakpoints — nav must genuinely collapse
- The primary nav **collapses into a working toggleable mobile menu below 768px**
  (Tailwind `md`), not just shrinks or wraps. Desktop links `hidden md:flex`; a
  hamburger `md:hidden` toggles a real menu panel.
- The toggle sets `aria-expanded` and `aria-controls`, and its label flips
  Open/Close. Menu is keyboard-operable and closes/opens on Enter/Space (it's a
  `<button>`).
- Verify at 375px, 768px, and 1280px. No horizontal scroll at any width. Grids step
  down (`lg:grid-cols-3 → sm:grid-cols-2 → 1`), they don't overflow.
- Reference: `src/components/Header.astro`.

## 2. Interactive states — hover AND focus, never static
- Every interactive element (buttons, nav links, cards, form fields, FAQ summaries)
  has a visible **hover** state and a visible **keyboard focus** state.
- Focus uses `:focus-visible` (not `:focus`) so it shows for keyboard users without
  firing on mouse click. A global `:focus-visible` ring is defined in
  `global.css`; don't remove outlines without replacing the ring.
- Cards lift on `hover:` **and** `focus-within:` (keyboard users tabbing to a link
  inside the card get the same affordance).
- Reference: `Button.astro`, `Card.astro`, `Faq.astro`.

## 3. Motion — subtle scroll-reveal, reduced-motion honored
- Sections fade/slide in on entry via the `.reveal` class + the IntersectionObserver
  in `BaseLayout.astro`. **Expected on the hero and feature sections**; use elsewhere
  with restraint — not every element needs to move.
- Motion is subtle: ~0.6s ease, small translate (≤ 1.5rem), opacity. No bounces,
  no long or janky animations, nothing that delays content being readable.
- **`prefers-reduced-motion: reduce` disables all reveal and smooth-scroll** (handled
  in `global.css` + the observer fallback). Never ship motion that ignores this.

## 4. Images — responsive, alt text, no broken paths
- Every image has meaningful `alt` text (decorative-only images get `alt=""`).
- Images are responsive (fluid width, correct aspect-ratio box so layout doesn't
  shift as they load). Use `astro:assets` `<Image>` for real assets (automatic
  responsive `srcset` + lazy loading).
- Until real assets are supplied, use `Placeholder.astro` — an accessible,
  aspect-ratio-locked box carrying the `media_hint` as its label. **No `src` to a
  file that doesn't exist**, ever. Run `node scripts/linkcheck.mjs <slug>` to confirm
  no broken internal paths.

## 5. Spacing & typography rhythm — use the token scale, not ad-hoc values
- Vertical rhythm comes from the token `spacing.section` value via the `.section`
  class (`py-section`). Don't hand-pick `py-16` on one section and `py-24` on another.
- Headings use the token `fontSize` scale (`text-hero`, `text-h2`) and the token
  `fontFamily` (`font-heading` / `font-body`). Don't introduce off-scale sizes or
  fonts not in the design tokens.
- Body copy stays readable: constrained measure (`max-w-2xl` / `max-w-5xl`
  container), `leading-relaxed` for long text.
- Colors come only from the token palette (`brand`, `accent`, `ink`, `surface`,
  `muted` + shades). No hardcoded hexes in components.

## Pre-Checkpoint-C self-check
- [ ] Mobile menu opens/closes with mouse and keyboard at ≤767px; desktop nav at ≥768px
- [ ] Tab through the whole page — every stop has a visible focus ring
- [ ] Hover states present on buttons, links, cards, FAQ
- [ ] Hero + feature sections reveal on scroll; reduced-motion turns it off
- [ ] All images have alt text; `linkcheck` reports 0 broken
- [ ] Only token colors/fonts/spacing used; sections share one rhythm
- [ ] No horizontal scroll at 375 / 768 / 1280px

## Tooling for verification
Astro dev server (`npm run dev`) for live checks · Lighthouse CI + pa11y (Stage 8
pre-checks) · `scripts/linkcheck.mjs` (internal links) · browser devtools responsive
mode / `prefers-reduced-motion` emulation.
