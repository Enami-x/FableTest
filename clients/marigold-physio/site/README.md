# Astro Site Template (Stage 7)

The reusable, **data-driven** frontend template for client website builds. Replaces
the old per-page static-HTML generator (`scripts/build-site.mjs`): instead of
copy-pasted markup per page, every page is composed from one shared component library.

## How it works
- `src/data/build-brief.json` — the **only** per-client input (copied from
  `clients/<slug>/artifacts/06-build-brief.json`). It carries the design tokens and
  the copy-deck pages/blocks.
- `tailwind.config.mjs` reads `design.tokens` straight from that JSON — the tokens
  ARE a Tailwind `theme.extend` object, so a client swap re-themes everything with
  zero code changes (see `decisions/design-tokens.md`).
- `src/components/BlockRenderer.astro` maps each `block_type` 1:1 to a component
  (same vocabulary as `decisions/block-types.md`).
- `BaseLayout.astro` provides the global Header (with mobile menu), Footer, font
  loading (derived from the tokens), and the scroll-reveal observer.

## Per-client build
```bash
cp clients/<slug>/artifacts/06-build-brief.json templates/astro-site/src/data/build-brief.json
cd templates/astro-site
npm install
npm run dev      # http://localhost:4321  — live preview
npm run build    # dist/ — static output for deploy (Cloudflare Pages)
```
(Or instantiate per client into `clients/<slug>/site/`, as done for bloom-bakery.)

## Quality bar
Every build must meet `skills/07-website-build/build-quality-bar/SKILL.md`
(responsive/mobile menu, hover+focus states, motion + reduced-motion, responsive
images with alt text, token-based spacing/type rhythm) before Checkpoint C.

## Component library
- **Primitives:** `Button`, `Card`, `Section`, `Placeholder`, `Header`, `Footer`
- **Blocks** (`src/components/blocks/`): `Hero`, `Stats`, `FeatureGrid`,
  `FeatureSplit`, `Testimonial`, `LogoCloud`, `Pricing`, `Faq`, `CtaBand`, `Gallery`,
  `Team`, `ContactForm`, `RichText` — one per block type in the vocabulary.

## Note on this environment
`npm install` requires network access to the npm registry. Where that isn't
available, `preview-homepage.html` (in a built client's `site/`) is a standalone,
no-build mirror of the homepage for visual review; the Astro project is the real
deliverable.
