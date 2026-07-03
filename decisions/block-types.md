# Decision: Content Block-Type Vocabulary

- **Status:** DECIDED (proposed default, accepted 2026-07-03)
- **Version:** 1.0.0
- **Resolves:** PLAN.md Open Decision #2
- **Machine copy:** `decisions/vocab.json → blockTypes`
- **Consumed by:** Stage 6 (`copy-deck.json` block `block_type` enum) ↔ Stage 7 (one component per block type).

This is the contract between copy and build: Stage 6 may only emit blocks whose
`block_type` is in this list, and Stage 7's component library must implement exactly
these. Adding a block type is a coordinated change to both sides.

| block_type | Purpose | Key copy fields |
|------------|---------|-----------------|
| `hero` | Above-the-fold headline + primary CTA | heading, subhead, cta, media_hint |
| `feature-grid` | 3–6 short feature cards | heading, items[] (icon/heading/body) |
| `feature-split` | Alternating image/text feature rows | heading, body, media_hint, cta? |
| `testimonial` | Single or carousel of quotes | items[] (quote, attribution) |
| `logo-cloud` | Client/partner logo strip | heading?, media_hint |
| `stats` | Metric tiles (e.g. "500+ clients") | items[] (value, label) |
| `pricing` | Pricing tiers/table | items[] (name, price, features[], cta) |
| `faq` | Question/answer accordion | items[] (q, a) |
| `cta-band` | Full-width conversion band | heading, body?, cta |
| `gallery` | Image grid / portfolio | media_hint, items[]? |
| `team` | Team member cards | items[] (name, role, media_hint) |
| `contact-form` | Lead/contact form (needs T2+ backend) | heading, fields[], submit_label |
| `rich-text` | Long-form prose (about, legal pages) | heading?, body (markdown) |
| `footer` | Site footer: nav, legal links, contact | nav[], legal[], contact |

## Rationale
- Covers the common marketing-site surface with distinct, non-overlapping components
  so an AI build maps blocks → components 1:1 with no interpretation.
- `rich-text` intentionally carries the legal/compliance pages authored in Stage 6
  (PLAN.md Stage 6 "owns the legal/compliance pages").
- `contact-form` is the one block that implies a backend — a `contact-form` block in
  a T1 build is a validation error the pipeline should catch (see build-brief schema note).

## If this changes
Bump `version` in `vocab.json`, update this table **and** the Stage 7 component
library together. Copy decks built against an old version are reported stale.
